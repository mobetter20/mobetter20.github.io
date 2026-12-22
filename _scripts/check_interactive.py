"""Cold mobile openings of local interactive works in the actual ajin.im reader."""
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
from urllib.parse import unquote, urlsplit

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
    viewers = active(catalog)
    existing = active(previous)
    for slug, item in catalog['entries'].items():
        frame = item.get('frame')
        if not frame or not (slug in viewers or item.get('archive_viewer')):
            continue
        old = previous['entries'].get(slug, {})
        source = urlsplit(frame).path.lstrip('/')
        prefix = source if source.endswith('/') else source.rpartition('/')[0] + '/'
        added = (slug in viewers and slug not in existing) or (
            item.get('archive_viewer') and not old.get('archive_viewer'))
        if (added or frame != old.get('frame') or
                any(f == source or f.startswith(prefix) for f in files)):
            yield slug


def changed(catalog, base):
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT).decode()
    old = json.loads(git('show', f'{base}:{CATALOG}'))
    files = git('diff', '--name-only', '-z', base, '--').split('\0')
    files += git('ls-files', '--others', '--exclude-standard', '-z').split('\0')
    return sorted(selected(catalog, old, set(files)))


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
        path = ROOT / unquote(urlsplit(self.path).path).lstrip('/')
        if path.is_dir():
            path /= 'index.html'
        path = path.resolve()
        if (not path.is_relative_to(ROOT) or not path.is_file() or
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
    context = browser.new_context(viewport={'width': 375, 'height': 620},
                                  is_mobile=True, has_touch=True, device_scale_factor=2.6,
                                  service_workers='block')
    errors = []
    try:
        context.add_init_script("""if (['https://ajin.im','http://ajin.im'].includes(location.origin))
          localStorage.setItem('_notrack', '1')""")
        # Only localhost. Keep analytics, third-party scripts and network noise out.
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin + '/') else r.abort())
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('slugs', nargs='*', help='default: interactive works changed against the base')
    parser.add_argument('--base', default='HEAD')
    parser.add_argument('--list', action='store_true', help='only list affected slugs')
    parser.add_argument('--runs', type=int, default=3, choices=range(1, 11))
    args = parser.parse_args()
    catalog = json.loads((ROOT / CATALOG).read_text())
    slugs = args.slugs or changed(catalog, args.base)
    if not slugs:
        return
    if args.list:
        print(*slugs, sep='\n')
        return
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        parser.error('Interactive changes found. Install Playwright and Chromium as described in MAINTENANCE.md.')
    chrome = os.getenv('AJIN_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Preview) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=chrome)
        try:
            for slug in slugs:
                item = catalog['entries'].get(slug, {})
                if not re.fullmatch('[a-z0-9-]+', slug) or not item.get('frame'):
                    parser.error(f'Unknown interactive piece: {slug}')
                routes = [('standalone', item['frame'], False)]
                routes.insert(0, ('viewer', f'/browse/{slug}.html', not item.get('entrance_card')))
                for mode, path, embedded in routes:
                    report(f'{slug} ({mode})', [measure(browser, origin, path, embedded)
                                                for _ in range(args.runs)])
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
