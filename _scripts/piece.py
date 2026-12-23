"""Prepare image content, check a batch, and verify its public deployment.

No AI calls, Git writes, publishing, or background service. See --help and
PUBLISHING.md for the short agent workflow. Pillow is needed only to prepare art.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from urllib.request import urlopen
from zoneinfo import ZoneInfo

import build_comedy
import browse_order
import cartoon_displays
import image_pieces

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*\Z')


def prepare(args, root: Path = ROOT) -> str:
    """Prepare one source addition. Reject conflicts; an identical retry is safe."""
    lock = root / 'content/.piece.lock'
    try:
        with lock.open('x') as output:
            output.write(str(os.getpid()))
    except FileExistsError as error:
        raise ValueError('another preparation holds content/.piece.lock; check that process before retrying') from error
    try:
        return _prepare(args, root)
    finally:
        lock.unlink()


def _prepare(args, root: Path) -> str:
    from PIL import Image

    slug = args.slug if args.mode == 'illustrate' else args.slug or build_comedy.slugify(args.title)
    if not SLUG.fullmatch(slug):
        raise ValueError('provide a safe lowercase --slug with hyphens')
    if not args.alt.strip() or (args.mode == 'add' and not args.title.strip()):
        raise ValueError('title and alt must contain text')
    path = root / ('content/image-pieces.json' if args.mode == 'add' else 'content/comedy.json')
    before = path.read_bytes()
    data = json.loads(before)
    if args.mode == 'add':
        image_pieces.load_catalog(path, root)
        existing = next((p for p in data['pieces'] if p['slug'] == slug), None)
        if not existing and (root / 'is/writing' / slug).exists():
            raise ValueError(f'route already exists: {slug}')
        route = f'/is/writing/{slug}/'
        asset = f'/assets/paper/pieces/{slug}.webp'
    else:
        build_comedy.load_medium_data(path, root=root)
        post = next((p for p in data['posts'] if p['slug'] == slug), None)
        if post is None:
            raise ValueError(f'no existing comedy article: {slug}')
        existing = post.get('illustration')
        route = f'/wrote/{slug}/'
        asset = f'/assets/paper/illustrations/{slug}.webp'
    if existing:
        asset = existing['image']
    target = root / asset.lstrip('/')
    if not target.resolve().is_relative_to(root.resolve() / 'assets'):
        raise ValueError('asset must stay inside this checkout')

    with Image.open(args.image) as source:
        if getattr(source, 'n_frames', 1) != 1:
            raise ValueError('animated images need a separate presentation decision')
        if source.getexif().get(274, 1) != 1:
            raise ValueError('image has orientation metadata; normalize and review it before adding')
        source.load()
        original = source.convert('RGBA')
        color_profile = source.info.get('icc_profile', b'')
    width, height = original.size
    art = dict(image=asset, width=width, height=height, alt=args.alt.strip())
    if args.mode == 'add':
        today = datetime.now(ZoneInfo('Asia/Seoul')).date()
        stamp = args.date or (existing or {}).get('published_date') or today.isoformat()
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', stamp):
            raise ValueError('date must be yyyy-mm-dd')
        if date.fromisoformat(stamp) > today:
            raise ValueError('future publication dates are not supported')
        record = dict(slug=slug, title=args.title.strip(), published_date=stamp,
                      **art, caption=args.caption, featured=False)
        if args.show_title:
            record['show_title'] = True
        if args.mobile_panels:
            if width != 2 * height:
                raise ValueError('two square mobile panels require a 2:1 image')
            record['mobile_panels'] = 2
    else:
        record = art

    if existing:
        with Image.open(target) as saved:
            identical = saved.size == original.size and saved.convert('RGBA').tobytes() == original.tobytes()
        if existing == record and identical:
            return f'UNCHANGED {route}'
        raise ValueError(f'{slug} already exists with different content; review the replacement explicitly')

    # Conversion and all candidate validation precede the catalog replacement.
    # Exclusive asset creation cannot overwrite another batch's file.
    with tempfile.TemporaryDirectory(prefix='ajin-piece-') as directory:
        encoded = Path(directory) / 'image.webp'
        original.save(encoded, format='WEBP', lossless=True, quality=100, method=6,
                      exact=True, icc_profile=color_profile)
        with Image.open(encoded) as saved:
            if saved.size != original.size or saved.convert('RGBA').tobytes() != original.tobytes():
                raise ValueError('lossless conversion did not preserve the source pixels')
        # A killed preparation may leave a complete asset before its catalog
        # replacement. Reuse only the exact expected bytes, including metadata.
        recovered = target.exists()
        if recovered and target.read_bytes() != encoded.read_bytes():
            raise ValueError(f'asset already exists with different content: {asset}')
        target.parent.mkdir(parents=True, exist_ok=True)
        created = False
        candidate = None
        try:
            if not recovered:
                with target.open('xb') as output:
                    created = True
                    output.write(encoded.read_bytes())
            if args.mode == 'add':
                data['pieces'].insert(0, record)
            else:
                post['illustration'] = record
            with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent,
                                             prefix='.piece-', suffix='.json', delete=False) as output:
                candidate = Path(output.name)
                json.dump(data, output, ensure_ascii=False, indent=2)
                output.write('\n')
                output.flush()
                os.fsync(output.fileno())
            if args.mode == 'add':
                image_pieces.load_catalog(candidate, root)
            else:
                build_comedy.load_medium_data(candidate, root=root)
            if path.read_bytes() != before:
                raise ValueError('catalog changed during preparation; retry from current state')
            os.replace(candidate, path)
        except BaseException:
            if created:
                target.unlink(missing_ok=True)
            raise
        finally:
            if candidate:
                candidate.unlink(missing_ok=True)
    return f'READY {route} ({width}×{height}; {target.stat().st_size:,} bytes; pixels preserved)'


def run(command: list[str]) -> str:
    result = subprocess.run(command, cwd=ROOT, text=True, capture_output=True)
    if result.returncode:
        raise ValueError(f"{' '.join(command)} failed:\n{result.stdout}{result.stderr}")
    return result.stdout + result.stderr


def direct_mac_upload():
    # Keep the installed Mac launcher working without an extra dialog.
    return sys.platform == 'darwin' and not any(os.environ.get(key) for key in (
        'CODEX_THREAD_ID', 'CODEX_SESSION_ID', 'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT'))


def check_categories(shared):
    """Compare the placements discussed with Ajin to a read-only viewer build."""
    import build_browse
    record = json.loads((ROOT / build_browse.RECORD).read_text())
    sequence, entries = build_browse.catalogue(record)
    # A preview may have already generated or committed the release record.
    remote = subprocess.run(['git', 'show-ref', '--verify', '--quiet', 'refs/remotes/origin/master'],
                            cwd=ROOT)
    base = 'origin/master' if remote.returncode == 0 else 'HEAD'
    previous = json.loads(run(['git', 'show', f'{base}:{build_browse.RECORD}']))
    added = record['published'].keys() - previous['published'].keys()
    # An older Mac checkout can invoke this newer helper in its isolated worktree.
    if (added and not shared and direct_mac_upload() and ROOT.name == 'worktree'
            and ROOT.parent.parent == Path.home() / '.local/share/cartoon-publisher'):
        state = json.loads((ROOT.parent / 'state.json').read_text())
        if state['phase'] == 'prepared' and added == {state['slug']}:
            shared = [state['slug'] + '=regular']
    declared = {}
    for value in shared:
        slug, _, role = value.partition('=')
        if slug not in entries or slug == 'about' or role not in browse_order.CATEGORIES:
            raise ValueError(f'Expected --category-shared SLUG=opener|regular|deep|archive. Got {value!r}')
        if slug in declared:
            raise ValueError(f'{slug}: give one final category per piece')
        declared[slug] = role
    missing = sorted(added - declared.keys())
    if missing:
        raise ValueError(f'{", ".join(missing)}: recommend a viewer category and placement to Ajin '
                         'with the preview or title options before publishing. Then pass '
                         '--category-shared SLUG=ROLE for each new work. Never assume Regular.')
    for slug, role in declared.items():
        actual = entries[slug]['category']
        if actual != role:
            raise ValueError(f'{slug}: shared {role}, viewer uses {actual}. Check the choice and '
                             f'run piece.py category {slug} {role} if appropriate before building.')
        if slug in added and record['published'][slug] != role:
            raise ValueError(f'{slug}: stale preview placement. Rebuild from the published release '
                             'record after discarding only the unpublished placement changes.')
        position = 'outside rotation'
        if slug in sequence:
            index = sequence.index(slug)
            position = 'Home' if index == 0 else f"#{index + 1} after {entries[sequence[index - 1]]['title']}"
        print(f'{slug} — {role}, {position}')


def check(shared=()) -> None:
    """One full batch check, with quiet successful builders and useful failures."""
    check_categories(shared)
    cartoon_displays.generate(image_pieces.load_catalog(), ROOT)
    for script in ('build_comedy.py', 'build_essays.py', 'build_writes.py',
                   'build_wrote.py', 'build_root.py', 'build_sitemap.py'):
        run([sys.executable, f'_scripts/{script}'])
    report = run([sys.executable, '-m', 'unittest', 'discover', '-s', '_scripts', '-p', 'test_*.py'])
    print(next((line for line in report.splitlines() if line.startswith('Ran ')), 'Tests passed'))
    run(['node', '--test', '_scripts/test_cartoon_swipe.js', '_scripts/test_cartoon_navigation.js', '_scripts/test_analytics.js', '_scripts/test_share.js',
         '_scripts/test_browse_random.js', '_scripts/test_browse_visits.js'])
    run([sys.executable, '_scripts/build_sections.py', '--check'])
    print(run([sys.executable, '_scripts/build_browse.py', '--check']).rstrip())
    run([sys.executable, '_scripts/build_root.py', '--check-home'])
    links = run([sys.executable, '_scripts/check_links.py'])
    print(next((line for line in links.splitlines() if line.startswith('OK:')), links.strip()))
    print(run([sys.executable, '_scripts/check_turns.py', '--changed']).rstrip())
    timing = run([sys.executable, '_scripts/check_interactive.py'])
    if timing:
        print(timing.rstrip())
    run(['git', 'diff', '--check'])
    print('PASS: generated pages, sources and sitemap rebuilt. Review changed artwork before publishing.')


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        value = values.get('src') if tag in ('img', 'script') else values.get('href') if tag == 'link' and values.get('rel') == 'stylesheet' else None
        urls = [value] if value else []
        if tag in ('img', 'source'):
            urls.extend(part.strip().split()[0] for part in values.get('srcset', '').split(',') if part.strip())
        href = values.get('href', '')
        if tag == 'a' and href.startswith('/assets/') and href.split('?', 1)[0].endswith(('.webp', '.png')):
            urls.append(href)  # Keep the exact public tap-to-enlarge original checked.
        self.paths.update(url for url in urls if url.startswith('/') and not url.startswith('//'))


def local_path(route: str, root: Path) -> Path:
    if not route.startswith('/') or route.startswith('//') or any(c in route for c in ('?', '#', '\\')):
        raise ValueError(f'expected a root-relative path without query or fragment: {route}')
    path = root / route.lstrip('/')
    path = path / 'index.html' if route.endswith('/') else path
    path = path.resolve()
    if not path.is_relative_to(root.resolve()) or not path.is_file():
        raise ValueError(f'local file is missing or outside this checkout: {route}')
    return path


def fetch(route: str) -> bytes:
    with urlopen('https://ajin.im' + route, timeout=20) as response:
        if response.status != 200:
            raise ValueError(f'{route}: HTTP {response.status}')
        return response.read()


def verify_live(routes: list[str], *, root: Path = ROOT, reader=fetch, cartoon_slug=None) -> int:
    paths = set(routes) | {'/', '/is/writing/'}
    for route in list(paths):
        if not route.endswith(('/', '.html')):
            raise ValueError('supply reader routes ending in / or .html')
        parser = Assets()
        source = local_path(route, root).read_text()
        parser.feed(source)
        if '/assets/browse/turns.js?' in source:
            paths.update(('/assets/browse/turns.js', '/browse/turns.json'))
        paths.update(url for url in parser.paths if
                     not cartoon_slug or not url.startswith(f'/{cartoon_displays.BASE}/') or
                     url.startswith(f'/{cartoon_displays.BASE}/{cartoon_slug}/'))
    if cartoon_slug and not any(path.startswith(f'/{cartoon_displays.BASE}/{cartoon_slug}/') for path in paths):
        raise ValueError(f'no live responsive artwork to check for {cartoon_slug}')
    expected = {route: local_path(route.split('?', 1)[0], root).read_bytes() for route in paths}

    def compare(route):
        if hashlib.sha256(reader(route)).digest() != hashlib.sha256(expected[route]).digest():
            raise ValueError(f'{route}: public bytes differ from this checkout')

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(compare, sorted(paths)))
    return len(paths)


def set_category(slug, role):
    """Record one editorial choice. Leave the publication date and opener order alone."""
    import build_browse
    if role not in browse_order.CATEGORIES or slug == 'about':
        raise ValueError('Expected a work and an editorial category')
    path = ROOT / 'content/browse.json'
    original = path.read_text()
    saved = json.loads(original)
    _, entries = build_browse.catalogue()
    if slug not in entries:
        raise ValueError(f'Unknown work: {slug}. Add the source first.')
    item = entries[slug]
    saved['categories'][slug] = role
    # Keep a former prose reader address even when its preview was auto-generated.
    if role == 'archive' and item.get('opening') and slug not in saved['entries']:
        saved['entries'][slug] = {k: item[k] for k in ('title','kind','group','day','url')}
        saved['entries'][slug]['archive_viewer'] = True
    if role != 'archive' and not any(item.get(k) for k in ('frame','opening','art','clipping')) and not item['url'].startswith(('/writes/', '/wrote/')):
        raise ValueError('Prepare this piece’s viewer opening before promoting it.')
    saved['categories'] = dict(sorted(saved['categories'].items()))
    if path.read_text() != original:
        raise ValueError('Browse settings changed during preparation. Retry.')
    path.write_text(json.dumps(saved, ensure_ascii=False, indent=2) + '\n')
    print(f'{slug} — {role}. For a new work, confirm this was shared with Ajin before '
          f'running piece.py check --category-shared {slug}={role}.')


def parser() -> argparse.ArgumentParser:
    result = argparse.ArgumentParser(description=__doc__)
    commands = result.add_subparsers(dest='mode', required=True)
    for mode in ('add', 'illustrate'):
        command = commands.add_parser(mode, help='add a cartoon' if mode == 'add' else 'illustrate an existing comedy article')
        command.add_argument('image', type=Path)
        command.add_argument('--alt', required=True)
        command.add_argument('--slug', required=mode == 'illustrate')
        if mode == 'add':
            command.add_argument('--title', required=True)
            command.add_argument('--date', help='defaults to today in Asia/Seoul')
            command.add_argument('--caption', default='')
            command.add_argument('--show-title', action='store_true', help='show the external title only when Ajin explicitly requests it')
            command.add_argument('--mobile-panels', type=int, choices=[2])
    edit = commands.add_parser('category', help='record a viewer category before the batch check')
    edit.add_argument('slug')
    edit.add_argument('role', choices=browse_order.CATEGORIES)
    batch = commands.add_parser('check', help='rebuild and validate once for the entire batch')
    batch.add_argument('--category-shared', action='append', default=[], metavar='SLUG=ROLE',
                       help='category discussed with Ajin at preview or title selection, once per new work')
    live = commands.add_parser('verify-live', help='read-only public page and asset checks')
    live.add_argument('routes', nargs='+')
    live.add_argument('--cartoon-slug', type=str, help='check display variants for only this newly released cartoon')
    live.add_argument('--wait', type=int, default=0, metavar='SECONDS', help='bounded wait for CDN propagation')
    return result


def main() -> None:
    args = parser().parse_args()
    try:
        if args.mode in ('add', 'illustrate', 'category'):
            branch = run(['git', 'branch', '--show-current']).strip()
            if not branch or branch in ('master', 'main'):
                raise ValueError('prepare changes on a feature branch, not the live checkout')
            if args.mode == 'category':
                set_category(args.slug, args.role)
            else:
                result = prepare(args)
                print(result)
                if args.mode == 'add' and result.startswith('READY'):
                    print('Share a category and placement with Ajin alongside the title before release. '
                          'Use check --category-shared SLUG=ROLE for each new work.')
        elif args.mode == 'check':
            check(args.category_shared)
        else:
            if not 0 <= args.wait <= 600:
                raise ValueError('--wait must be between 0 and 600 seconds')
            deadline = time.monotonic() + args.wait
            while True:
                try:
                    count = verify_live(args.routes, cartoon_slug=args.cartoon_slug)
                    print(f'LIVE: {count} public pages/assets match this checkout; Home and Writing included.')
                    break
                except (OSError, ValueError):
                    if time.monotonic() >= deadline:
                        raise
                    time.sleep(min(10, max(0, deadline - time.monotonic())))
    except (OSError, ValueError, ImportError) as error:
        print(f'ERROR: {error}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
