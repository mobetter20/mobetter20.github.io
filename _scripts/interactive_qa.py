"""Local Playwright checks shared by the interactive release and draft preview."""
import base64
from dataclasses import dataclass, field
from html import escape
from urllib.parse import urlsplit

SIZES = ((375, 620), (390, 844), (768, 1024), (1280, 800))
ACTIVE = 'main.surface:not([inert])'

# Only exercise known controls. Each pair names a control and a NEW visible state.
# A newly registered work without steps still gets layout, navigation and load checks.
STEPS = {
    'breakfast-reading': [('[data-act=turn]', '[data-carton="0"][aria-pressed=true]')],
    'an-accidental-education': [('[data-go=time]', '#time'), ('#time footer [data-go=entry]', '#entry:has(h1:focus)')],
    'personal-boundaries': [('#revoke', '#level:text-is("Privileged access")')],
    'comfort-engineering': [('#tab1', '#seat'), ('#tab0', '#ride')],
    'the-shape-of-us': [('#next', '#figure-number:text-is("Fig. 2")'),
                        ('#previous', '#figure-number:text-is("Fig. 1")')],
    'a-life-in-seasons': [('#play', '#slider:not([aria-valuenow="1999"])'),
                          ('#play', '#action:text-is("Resume")'),
                          ('#forward', '#back:enabled'), ('#back', '#back:disabled')],
    'wireless-charging': [('button[aria-label="Show completed cartoon"]', 'button[aria-label="Replay charging"]'),
                          ('button[aria-label="Replay charging"]', 'button[aria-label="Show completed cartoon"]')],
    'unobstructed-views': [('.av-actions button', '[data-place=outside]'),
                           ('.av-actions button:text-is("Check in")', '[data-place=inside]')],
    'skip-silence': [('#now', '#history'), ('#again', '#player')],
    'manage-grudges': [('header button', '#choices'), ('#choices button:text-is("30 days")', 'footer button:text-is("Undo")')],
    'take-out-earbud': [('.ep-controls button', '.ep-controls button:text-is("Take out earbud")')],
    'outlook-on-life': [('#action', '#count:text-is("4 bites remaining")')],
}


def standalone(item):
    """Prefer the actual standalone route, dropping embed-only flags. Never visit a remote original."""
    url = item.get('url', '')
    if url.startswith('/') and not urlsplit(url).netloc and not url.startswith('//'):
        return 'standalone', url
    return 'local copy', item['frame']


def local_context(browser, origin, size, errors, scale=1):
    width, height = size
    ctx = browser.new_context(viewport={'width': width, 'height': height},
                              is_mobile=width < 1000, has_touch=width < 1000,
                              device_scale_factor=scale, service_workers='block')

    def local_only(route):
        url = route.request.url
        host = urlsplit(url).hostname or ''
        if any(host == domain or host.endswith('.' + domain) for domain in
               ('google-analytics.com', 'googletagmanager.com', 'analytics.google.com')):
            errors.append('tracking attempted on ' + host)
        if url.startswith(origin + '/'):
            route.continue_()
        else:
            route.abort()

    ctx.add_init_script("try {localStorage.setItem('_notrack','1')} catch {}")
    ctx.route('**/*', local_only)
    ctx.route_web_socket('**/*', lambda ws: ws.close())
    ctx.on('response', lambda r: errors.append(f'{r.status} {urlsplit(r.url).path}') if r.status >= 400 else None)
    ctx.on('weberror', lambda event: errors.append(str(event.error)))
    return ctx


# Measure the document and its controls, not decorative off-stage animation layers.
# A naturally tall story is valid. A fixed-height document hiding its controls is not.
LAYOUT = """() => {
  const root = document.documentElement, width = root.clientWidth, height = root.clientHeight;
  const issues = [];
  if (root.scrollWidth > width + 1) issues.push('horizontal overflow +' + (root.scrollWidth - width) + ' px');
  if (width > innerWidth + 1 || width < 2 || height < 2) issues.push('invalid viewport');
  const locked = ['hidden','clip'].includes(getComputedStyle(root).overflowY);
  for (const el of document.querySelectorAll('button, input:not([type=hidden]), select, [role=button], [role=slider]')) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || el.closest('[hidden],[inert],[aria-hidden=true]') ||
        !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
    if (r.left < -1 || r.right > width + 1 ||
        ((locked || getComputedStyle(el).position === 'fixed') && (r.top < -1 || r.bottom > height + 1))) {
      const name = el.id || el.getAttribute('aria-label') || el.textContent.trim() || el.tagName;
      issues.push('check clipping on ' + name.slice(0,50));
    }
  }
  for (const im of document.images) {
    if (im.currentSrc && im.complete && !im.naturalWidth && im.getClientRects().length)
      issues.push('unreadable image ' + im.currentSrc.split('/').pop().slice(-70));
  }
  return [...new Set(issues)].slice(0,5);
}"""


@dataclass
class Result:
    title: str
    mode: str
    size: tuple
    issues: list = field(default_factory=list)
    notes: list = field(default_factory=list)
    shots: list = field(default_factory=list)
    action: str = ''

    def capture(self, page, label):
        image = page.screenshot(type='jpeg', quality=86, scale='css', timeout=4000)
        self.shots.append((label, base64.b64encode(image).decode('ascii')))

    def layout(self, frame, label):
        for issue in frame.evaluate(LAYOUT):
            # A slider panel can intentionally be parked off screen. Test actual taps separately.
            target = self.notes if issue.startswith('check clipping') else self.issues
            message = f'{label} {issue}'
            if message not in target:
                target.append(message)


def press(locator, touch):
    if touch:
        locator.tap()
    else:
        locator.click()


def check_motion(frame, selector):
    """Sample a fixed region of the visible artwork. No access to the work's internal variables."""
    area = frame.locator(selector)
    first = area.screenshot(timeout=3500)
    for pause in (240, 500, 1000):
        frame.page.wait_for_timeout(pause)
        if first != area.screenshot(timeout=3500):
            return
    raise ValueError(f'no visible motion in {selector}')


def exercise(frame, slug, steps, touch, result, motion):
    if not steps and not motion and slug == 'a-long-way-back':
        frame.locator('article canvas').first.wait_for()
        frame.locator('footer img').scroll_into_view_if_needed()
        frame.wait_for_function("""() => scrollY > 0 && document.querySelector('footer img').naturalWidth > 0""")
        return 'Scrolled to the loaded final scene'
    if not steps and not motion:
        return 'Manual interaction check needed'
    for control, state in steps:
        button = frame.locator(control)
        if slug == 'unobstructed-views':
            # The offscreen canvas worker may still be painting the four layers.
            frame.locator('.av-actions button:enabled').wait_for(timeout=15000)
        button.wait_for()
        after = frame.locator(state)
        if after.is_visible():
            raise ValueError(f'{state} already visible before {control}')
        press(button, touch)
        after.wait_for()
        result.layout(frame, 'piece')
    label = f'{len(steps)} verified action' + ('s' if len(steps) != 1 else '')
    if motion:
        check_motion(frame, motion)
        return (label if steps else 'Manual interaction check needed') + ' · Visible motion confirmed'
    return label


def navigation(page, turns, slug, touch):
    seq, pieces = turns['sequence'], turns['pieces']
    i = seq.index(slug) if slug in seq else -1
    next_slug = seq[(i + 1) % len(seq)]
    for selector, target in [('[rel=prev]', seq[max(0, i) - 1]), ('[data-random]', None), ('[rel=next]', next_slug)]:
        link = page.locator('.paging a' + selector)
        rect = link.bounding_box()
        if not rect or rect['x'] < -1 or rect['y'] < -1 or any(
                rect[axis] + rect[dim] > page.viewport_size[dim] + 1 for axis, dim in [('x', 'width'), ('y', 'height')]):
            raise ValueError(f'{selector} off screen')
        if target and link.evaluate('a => a.pathname') != pieces[target]['url']:
            raise ValueError(f'wrong {selector} destination')
        link.click(trial=True)
    press(page.locator('.paging a[rel=next]'), touch)
    page.wait_for_function("""([id, path]) => document.body.dataset.pieceId === id &&
        location.pathname === path && document.querySelector('main.surface:not([inert])')?.dataset.turn === id""",
                           arg=[next_slug, pieces[next_slug]['url']])


def inspect(browser, origin, path, mode, slug, item, size, turns, capture=False, steps=None, motion=None):
    """Check one isolated opening. Keep the next viewport useful even on failure."""
    from playwright.sync_api import Error
    result = Result(item.get('title', slug), mode, size)
    ctx = local_context(browser, origin, size, result.issues)
    page = ctx.new_page()
    page.set_default_timeout(7000)
    viewer = mode == 'viewer'
    touch = size[0] < 1000
    phase = 'opening'
    try:
        page.goto(origin + path, wait_until='load', timeout=30000)
        width = page.evaluate('document.documentElement.clientWidth')
        if width > size[0] + 1:
            result.issues.append(f'expected {size[0]} px viewport, got {width} px')
        frame = page.main_frame
        if viewer:
            page.locator(ACTIVE + f'[data-turn="{slug}"]').wait_for()
            result.layout(frame, 'viewer')
            if not item.get('entrance_card'):
                embed = page.locator(ACTIVE + ' iframe[data-browse-embed]')
                embed.wait_for()
                frame = embed.element_handle().content_frame()
                if not frame or embed.get_attribute('src') != item['frame']:
                    raise ValueError('missing or unexpected viewer frame')
        frame.wait_for_function('document.body && document.body.childElementCount && document.readyState === "complete"')
        frame.wait_for_function("document.fonts.status === 'loaded'")
        page.wait_for_timeout(160)
        result.layout(frame, 'piece')
        if capture:
            result.capture(page, 'Opening')
        phase = 'interaction'
        if viewer and item.get('entrance_card'):
            page.locator(ACTIVE + ' a.full-link').click(trial=True)
            result.action = 'Entrance link reachable'
        else:
            actions = STEPS.get(slug, []) if steps is None else steps
            if slug == 'wireless-charging' and steps is None and not motion:
                motion = 'canvas'
            result.action = exercise(frame, slug, actions, touch, result, motion)
            if actions or motion or slug == 'a-long-way-back':
                page.wait_for_timeout(300)
                result.layout(frame, 'piece')
                if capture:
                    result.capture(page, 'After interaction' if actions or not motion else 'Later frame')
        if viewer:
            phase = 'viewer navigation'
            navigation(page, turns, slug, touch)
    except (Error, ValueError) as exc:
        detail = ' '.join(line.strip() for line in str(exc).splitlines()[:3])
        result.issues.append(f'{phase} · {detail[:230]}')
        if capture and not page.is_closed():
            try:
                result.capture(page, 'At failure')
            except Error:
                pass
    finally:
        ctx.close()
    return result


def summarize(slug, results):
    problems = {}
    for row in results:
        for level, messages in [('FAIL', row.issues), ('REVIEW', row.notes)]:
            for message in messages:
                problems.setdefault((level, message), []).append(f'{row.mode} {row.size[0]}')
    for (level, message), locations in problems.items():
        print(f'{level} {slug} · {message} ({", ".join(dict.fromkeys(locations))})')
    successes = sum(not r.issues for r in results)
    actions = sorted({r.action for r in results if not r.issues and r.action})
    nav = sum(not r.issues and r.mode == 'viewer' for r in results)
    if nav:
        actions.append(f'Next navigation at {nav} ' + ('size' if nav == 1 else 'sizes'))
    print(' · '.join([slug, f'{successes}/{len(results)} layouts passed', *actions]), flush=True)
    return successes == len(results)


def write_report(path, results, timings):
    """One portable file. No dependencies, external assets or website scripts."""
    failed = sum(bool(r.issues) for r in results)
    review = sum(bool(r.notes) for r in results)
    title = results[0].title if len({r.title for r in results}) == 1 else 'Interactive pieces'
    cold = sum(t.startswith(('REVIEW:', '::warning::', 'FAIL ')) for t in timings)
    parts = ["""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<title>ajin.im | Interactive review</title>
<style>
*{box-sizing:border-box}body{max-width:1040px;margin:auto;padding:22px;background:#f6f5f0;color:#20261f;
font:16px/1.5 system-ui,sans-serif}header{padding:12px 0 20px;border-top:3px solid}
h1{font:normal clamp(32px,6vw,60px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:.3em 0}
p{margin:.45em 0;overflow-wrap:anywhere}small,figcaption{color:#555c54}
h2{font:normal 26px Georgia,serif;padding-top:16px;border-top:1px solid #a6aaa2}
section{margin:14px 0;padding:14px 18px;border-radius:10px;background:white}
b{font-variant-numeric:tabular-nums}em{font:600 13px system-ui;color:#176346;float:right}
.bad{color:#a62c27}.review{color:#8d540d}summary{cursor:pointer;padding:7px 0}
div{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr))}
figure{margin:0;text-align:center}img{width:100%;max-width:var(--width);height:auto;border:1px solid #ddd}
figcaption{font-size:14px;margin:4px 0 10px}details p{font-size:14px}
@media(max-width:540px){body{padding:12px}section{padding:10px}}
</style><header><small>ajin.im &nbsp; / &nbsp; Local Chromium review</small>""",
             f'<h1>{escape(title)}</h1><b>{len(results)-failed} of {len(results)} layout checks passed</b>',
             f'<p>{failed} failed · {review} with possible clipping'
             + (f' · Loading warnings {cold}' if timings else '') + '</p>',
             '<small>Emulated sizes in CSS pixels. Screens show the local build. External requests were blocked.</small></header>']
    if timings:
        parts.append('<details open><summary>Cold opening on a simulated mobile connection</summary>'
                     '<small>Review first paint over 1.5 s, load over 2 s or transfers over 800 kB.</small>')
        for timing in timings:
            style = 'bad' if timing.startswith('FAIL ') else 'review' if timing.startswith(('REVIEW:', '::warning::')) else ''
            parts.append(f'<p class="{style}">{escape(timing)}</p>')
        parts.append('</details>')
    previous = None
    for row in results:
        group = (row.title, row.mode)
        if previous != group:
            parts.append(f'<h2>{escape(row.title)} · {escape(row.mode)}</h2>')
            previous = group
        width, height = row.size
        badge = ('bad', 'Failed') if row.issues else ('review', 'Review') if row.notes else ('', 'Passed')
        parts.append(f'<section><em class="{badge[0]}">{badge[1]}</em><b>{width} × {height}</b>')
        parts.extend(f'<p class="bad">{escape(m)}</p>' for m in row.issues)
        parts.extend(f'<p class="review">{escape(m)}</p>' for m in row.notes)
        parts.append(f'<p>{escape(row.action)}</p>')
        if row.mode == 'viewer' and not row.issues:
            parts.append('<small>Previous, Random and Next reachable. Next opened the expected piece.</small>')
        if row.shots:
            expand = ' open' if row.issues or row.notes or row.size == SIZES[0] else ''
            parts.append(f'<details{expand}><summary>View screenshots</summary><div>')
            for caption, data in row.shots:
                alt = escape(f'{row.title}, {row.mode}, {width} by {height}, {caption}')
                parts.append(f'<figure><figcaption>{escape(caption)}</figcaption>'
                             f'<img style="--width:{width}px" width="{width}" height="{height}" '
                             f'alt="{alt}" src="data:image/jpeg;base64,{data}"></figure>')
            parts.append('</div></details>')
        parts.append('</section>')
    path.write_text('\n'.join(parts) + '</html>\n', encoding='utf-8')
