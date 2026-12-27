"""Check an interactive work in the ajin.im reader and on its own, or preview a local draft."""
import argparse
import functools
import gzip
import http.server
import json
import mimetypes
import os
from pathlib import Path
import re
import shutil
import socket
from statistics import median
import subprocess
import threading
from urllib.parse import quote, unquote, urlsplit

import interactive_qa as qa

ROOT = Path(__file__).resolve().parents[1]
CATALOG = 'content/browse.json'


def selected(catalog, previous, files):
    """Ignore regenerated pagers and pure reordering. Watch each work's own directory."""
    def active(data):
        # New viewer-ready works join through their category, outside the baseline.
        if "categories" not in data:
            return set(data["sequence"])
        return {s for s, item in data["entries"].items()
                if data["categories"].get(s, "archive" if item.get("archive_viewer") else "regular") != "archive"}

    def touched(path):
        source = urlsplit(path).path.lstrip('/')
        prefix = source if source.endswith('/') else source.rpartition('/')[0] + '/'
        return any(f == source or f.startswith(prefix) for f in files)

    viewers = active(catalog)
    existing = active(previous)
    for slug, item in catalog['entries'].items():
        frame = item.get('frame')
        if not frame or not (slug in viewers or item.get('archive_viewer')):
            continue
        old = previous['entries'].get(slug, {})
        added = (slug in viewers and slug not in existing) or (
            item.get('archive_viewer') and not old.get('archive_viewer'))
        if (added or frame != old.get('frame') or item.get('url') != old.get('url') or
                touched(frame) or touched(qa.standalone(item)[1])):
            yield slug


def changed(catalog, base):
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT).decode()
    old = json.loads(git('show', f'{base}:{CATALOG}'))
    files = git('diff', '--name-only', '-z', base, '--').split('\0')
    files += git('ls-files', '--others', '--exclude-standard', '-z').split('\0')
    return targets(catalog, old, set(files))


def targets(catalog, old, files):
    slugs = sorted(selected(catalog, old, files))
    # Keep the browser check alive when a PR changes only the checker itself.
    runner = {'_scripts/check_interactive.py', '_scripts/interactive_qa.py'}
    if not slugs and runner.intersection(files) and catalog['entries'].get('wireless-charging', {}).get('frame'):
        return ['wireless-charging']
    return slugs


@functools.lru_cache(maxsize=128)
def payload(path):
    data = path.read_bytes()
    mime = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    compress = mime.startswith('text/') or mime in ('application/javascript', 'application/json', 'image/svg+xml')
    return gzip.compress(data, compresslevel=6) if compress else data, mime, compress


class Preview(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except ConnectionResetError:
            # A cold run closes its context even if background transfers are pending.
            pass

    def do_GET(self):
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        request = unquote(urlsplit(self.path).path).lstrip('/')
        draft = getattr(self.server, 'draft', None)
        if draft and request != '__draft__.html':
            self.send_error(404)
            return
        path = draft or ROOT / request
        if path.is_dir():
            path /= 'index.html'
        path = path.resolve()
        if not draft and (not path.is_relative_to(ROOT) or not path.is_file() or
                          any(part.startswith('.') for part in path.relative_to(ROOT).parts)):
            self.send_error(404)
            return
        data, mime, encoded = payload(path)
        self.send_response(200)
        self.send_header('Content-Type', mime)
        if encoded:
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'max-age=600')
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass


# The outer viewer also reports the iframe document. Count that navigation once.
# Exclude speculative neighbour fetches started by the viewer's load handler.
TIMINGS = """() => {
  const nav = performance.getEntriesByType('navigation')[0]
  const time = performance.timeOrigin
  const paint = performance.getEntriesByName('first-contentful-paint')[0]
  const requests = [nav, ...performance.getEntriesByType('resource')]
    .filter(e => e.initiatorType !== 'iframe' && e.name.startsWith(location.origin + '/'))
    .map(e => [time + e.startTime, e.transferSize, new URL(e.name).pathname])
  return {start: time, load: time + nav.loadEventStart,
          paint: paint && time + paint.startTime, requests}
}"""


def measure(browser, origin, path, embedded):
    errors = []
    context = qa.local_context(browser, origin, (375, 620), errors, scale=2.6)
    try:
        page = context.new_page()
        cdp = context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', dict(
            offline=False, latency=120, downloadThroughput=500000, uploadThroughput=200000,
            connectionType='cellular4g'))
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 2})
        page.goto(origin + path, wait_until='load', timeout=30000)
        inner = page.frame(name='original') if embedded else page.main_frame
        if not inner:
            raise ValueError(f'{path}: missing viewer frame')
        page.wait_for_timeout(300)
        outer = page.evaluate(TIMINGS)
        work = inner.evaluate(TIMINGS) if embedded else outer
        if errors:
            raise ValueError(f'{path}: {errors[0]}')
        requests = outer['requests'] + (work['requests'] if embedded else [])
        initial = [(size, name) for start, size, name in requests if start < outer['load']]
        paint = work.get('paint')
        return (round(paint - outer['start']) if paint else None,
                round(outer['load'] - outer['start']),
                round(sum(size for size, _ in initial) / 1000),
                max(initial, default=(0, 'none'))[1])
    finally:
        context.close()


def report(label, samples):
    paints = [r[0] for r in samples if r[0] is not None]
    paint = median(paints) if paints else None
    load = median(r[1] for r in samples)
    amount = median(r[2] for r in samples)
    first = f'{paint:.0f} ms' if paint is not None else 'unreported'
    line = (f'{label}: content {first}, load {load:.0f} ms, {amount:.0f} kB. '
            f'Largest request: {samples[0][3]}')
    if len(paints) != len(samples) or paint > 1500 or load > 2000 or amount > 800:
        prefix = '::warning::' if os.getenv('GITHUB_ACTIONS') else 'REVIEW: '
        line = prefix + line
    print(line, flush=True)
    return line


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('slugs', nargs='*', help='default: interactive works changed against the base')
    parser.add_argument('--base', default='HEAD')
    parser.add_argument('--list', action='store_true', help='only list affected slugs')
    parser.add_argument('--runs', type=int, default=3, choices=range(1, 11))
    parser.add_argument('--quick', action='store_true', help='skip cold timing samples during iteration')
    parser.add_argument('--report', type=Path, help='save a self-contained HTML review outside the checkout')
    parser.add_argument('--draft', type=Path, help='check a trusted local HTML file before registration')
    parser.add_argument('--motion', metavar='SELECTOR', help='require visible change in a fixed artwork area')
    parser.add_argument('--step', nargs=2, action='append', metavar=('CONTROL', 'NEW_STATE'),
                        help='tap/click then require a newly visible selector. Repeat for a sequence.')
    args = parser.parse_args()
    draft = None
    if args.draft:
        path = args.draft.resolve()
        if args.slugs or not path.is_file() or path.suffix.lower() != '.html':
            parser.error('--draft expects a local HTML file and no slugs')
        if path.is_relative_to(ROOT):
            url = '/' + quote(path.relative_to(ROOT).as_posix())
        else:
            draft = path  # Only serve this specific file outside the checkout.
            url = '/__draft__.html'
        slugs = ['draft']
        entries = {'draft': {'frame': url, 'url': url, 'title': path.stem}}
    else:
        catalog = json.loads((ROOT / CATALOG).read_text())
        entries = catalog['entries']
        slugs = list(dict.fromkeys(args.slugs)) or changed(catalog, args.base)
    if (args.step or args.motion) and len(slugs) != 1:
        parser.error('--step and --motion expect one work')
    if args.report and (args.report.resolve().is_relative_to(ROOT) or args.report.suffix.lower() != '.html'
                        or args.report.resolve() == draft):
        parser.error('choose a separate .html report file outside the repository')
    if not slugs:
        return
    for slug in slugs:
        item = entries.get(slug, {})
        if not re.fullmatch('[a-z0-9-]+', slug) or not item.get('frame'):
            parser.error(f'Unknown interactive piece: {slug}')
    if args.list:
        print(*slugs, sep='\n')
        return
    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError:
        parser.error('Interactive changes found. Install Playwright and Chromium as described in MAINTENANCE.md.')
    chrome = os.getenv('AJIN_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
    turns = {} if args.draft else json.loads((ROOT / 'browse/turns.json').read_text())
    results, timings = [], []
    failed = False
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Preview) as server, sync_playwright() as pw:
        server.draft = draft
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=chrome)
        try:
            for slug in slugs:
                item = entries[slug]
                routes = [('draft', item['url'])] if args.draft else [
                    ('viewer', f'/browse/{slug}.html'), qa.standalone(item)]
                rows = []
                for mode, path in routes:
                    if not args.quick:
                        embedded = mode == 'viewer' and not item.get('entrance_card')
                        label = f'{slug} ({mode})'
                        try:
                            line = report(label, [measure(browser, origin, path, embedded)
                                                 for _ in range(args.runs)])
                        except (ValueError, Error) as exc:
                            failed = True
                            line = f'FAIL {label} · {str(exc).splitlines()[0]}'
                            print(line, flush=True)
                        timings.append(line)
                    for size in qa.SIZES:
                        rows.append(qa.inspect(browser, origin, path, mode, slug, item, size, turns,
                                               capture=bool(args.report), steps=args.step, motion=args.motion))
                if not qa.summarize(slug, rows):
                    failed = True
                results.extend(rows)
        finally:
            browser.close()
            server.shutdown()
    if args.report:
        qa.write_report(args.report, results, timings)
        print('Review saved to', args.report)
    if failed:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
