"""Exercise the real viewer over loopback, with mobile touch input and no outside traffic."""
import argparse
import http.server
import json
import os
import re
import shutil
import threading
import time

from check_interactive import ROOT, Preview, changed

ACTIVE = 'main.surface:not([inert])'
READY = """id => {
  const a = document.querySelector('main.surface:not([inert])');
  if (!a || a.dataset.turn !== id || document.body.dataset.pieceId !== id) return false;
  const f = a.querySelector('iframe'), img = a.querySelector('img.whole');
  return !a.querySelector('.turn-cover:not([hidden])') &&
    (!img || img.naturalWidth > 0) && (!f || (f.contentDocument?.URL !== 'about:blank' &&
     f.contentDocument?.readyState === 'complete' && f.contentDocument.body.childElementCount));
}"""


def swipe(cdp, x=268, y=591, dx=-160, dy=0):
    start = time.time() - .2
    for i in range(5):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove' if i else 'touchStart',
                 'timestamp': start + i * .041, 'touchPoints': [{'x': x + dx*i/4, 'y': y + dy*i/4}]})
        time.sleep(.014)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'timestamp': start+.19, 'touchPoints': []})


def run(browser, origin, full=False, slow=False, targets=()):
    catalog = json.loads((ROOT / 'browse/turns.json').read_text())
    seq, pieces = catalog['sequence'], catalog['pieces']
    context = browser.new_context(viewport={'width':375, 'height':620}, has_touch=True, is_mobile=True,
                                  device_scale_factor=2, service_workers='block')
    errors = []
    def local(route):
        url = route.request.url
        if re.search(r'(google-analytics|googletagmanager|analytics\.google)\.com', url):
            errors.append('Tracking attempted ' + url)
        if url.startswith(origin+'/'):
            route.continue_()
        else:
            route.abort()
    context.route('**/*',local)
    context.add_init_script("""try {localStorage.setItem('_notrack','1')} catch {}
        window.views=[];window.ajinPieceEvent=(action,id)=>views.push([action,id||document.body.dataset.pieceId]);""")
    page = context.new_page()
    page.set_default_timeout(15000 if slow else 7000)
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.on('response',lambda r: errors.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
    cdp = context.new_cdp_session(page)
    if slow:
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions',dict(offline=False,latency=120,
                 downloadThroughput=500000,uploadThroughput=200000,connectionType='cellular4g'))
        cdp.send('Emulation.setCPUThrottlingRate',{'rate':2})
    def check(id, home=False):
        page.wait_for_function(READY,arg=id)
        actual = page.evaluate("""() => {
          const a = document.querySelector('main.surface:not([inert])');
          const r = a.getBoundingClientRect(), nav = document.querySelector('.paging').getBoundingClientRect();
          return [location.pathname,document.querySelectorAll('main.surface').length,
            document.querySelectorAll('main.surface:not([inert])').length,document.querySelectorAll('#piece').length,
            Math.round(r.width), Math.round(r.height), Math.round(nav.bottom),
            document.querySelector('a[rel=next]').pathname,document.querySelector('a[rel=prev]').pathname,
            views.filter(e=>e[0]==='piece_view').at(-1)?.[1],innerWidth,document.documentElement.scrollWidth];
        }""")
        i = seq.index(id) if id in seq else -1
        assert actual[0] == ('/' if home else pieces[id]['url']), (id,actual)
        assert actual[1] <= 3 and actual[2] == 1 and actual[3] <= 1, (id,actual)
        assert actual[4] == 355 and actual[5] >= 500 and actual[6] <= 620, (id,actual)
        assert actual[7:] == [pieces[seq[(i+1)%len(seq)]]['url'],pieces[seq[max(i,0)-1]]['url'],id,375,375], (id,actual)
        if id in seq:
            assert page.evaluate("JSON.parse(localStorage.getItem('ajin-reading-v1')).seen.at(-1)") == id, id
        assert page.evaluate("window.ajinVisitOrder") == seq
        if errors:
            raise AssertionError((id,errors[:6]))
    def open_at(id=None):
        page.goto(origin+(pieces[id]['url'] if id else '/'),wait_until='domcontentloaded')
        page.wait_for_function('!!window.ajinTurn')
        check(id or seq[0],not id)
    def click(selector):
        page.evaluate("s=>document.querySelector('.paging '+s).click()",selector)
    def step(id):
        click('[rel=next]')
        check(id)
    def vertical_events():
        return page.evaluate("views.filter(([name])=>name.endsWith('_no_scroll'))")
    try:
        open_at()
        swipe(cdp,dx=-22)
        page.wait_for_timeout(290)
        check(seq[0],True)
        assert page.evaluate("JSON.parse(localStorage.getItem('ajin-reading-v1')).seen") == seq[:1]
        assert page.evaluate("JSON.parse(sessionStorage.getItem('ajin-random-visit-v1')).seen") == seq[:1]
        swipe(cdp)
        check(seq[1])
        page.go_back()
        check(seq[0],True)
        page.go_forward()
        check(seq[1])
        click('[data-random]')
        chosen = page.evaluate('document.body.dataset.pieceId')
        assert chosen in seq and chosen not in seq[:2]
        check(chosen)
        print('PASS cancel, swipe, Back, Forward, Random, rail geometry and views',flush=True)
        open_at(seq[0])
        # A controlled nested scroller keeps this independent of the chosen opener.
        page.locator(ACTIVE).evaluate("""a => {
          a.style.overflow = 'auto';
          a.style.display = 'block';
          a.innerHTML = '<div id="scroll-check" style="height:100%;overflow:auto">' +
            '<div style="height:100%"></div></div>';
        }""")
        def vertical_swipe(dy, dx=0):
            swipe(cdp,x=180,y=320,dx=dx,dy=dy)
            page.wait_for_timeout(160)
        vertical_swipe(-28)
        vertical_swipe(-110,85)
        assert not vertical_events()
        vertical_swipe(-150)
        vertical_swipe(150)
        still = [['piece_swipe_up_no_scroll',seq[0]],['piece_swipe_down_no_scroll',seq[0]]]
        assert vertical_events() == still, vertical_events()
        box = page.locator('#scroll-check')
        box.evaluate("el=>el.firstChild.style.height='115%'")
        vertical_swipe(-150)
        page.wait_for_function("""() => {
            const el = document.querySelector('#scroll-check');
            return el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop <= 1;
        }""")
        assert vertical_events() == still, vertical_events()
        vertical_swipe(-150)
        still.append(['piece_swipe_up_no_scroll', seq[0]])
        assert vertical_events() == still, vertical_events()
        box.evaluate("el=>el.setAttribute('data-no-viewer-swipe','')")
        vertical_swipe(-150)
        assert vertical_events() == still, vertical_events()
        check(seq[0])
        print('PASS vertical edge swipes, scroll to bottom, short and diagonal drags, reserved areas',flush=True)
        # Inspect the transition itself. READY intentionally waits until any
        # placeholder has disappeared, so it cannot catch a title flashing.
        for id, path in [('maternal-override', '/assets/paper/cartoon-display/maternal-override/*'),
                         ('unobstructed-views', '/is/writing/unobstructed-views/')]:
            if id not in seq:
                continue
            held = []
            page.route(origin+path, lambda route: held.append(route), times=1)
            open_at(seq[seq.index(id)-1])
            swipe(cdp)
            cover = page.locator(ACTIVE+' .turn-cover')
            cover.wait_for(state='visible')
            assert cover.evaluate('c=>c.parentElement.dataset.turn') == id
            assert cover.text_content() == ''
            page.wait_for_timeout(850)
            assert cover.is_visible() and cover.text_content() == ''
            dots = cover.locator('.load-dots i')
            assert dots.count() == 3
            assert dots.evaluate_all("""els => els.map(el =>
                getComputedStyle(el).animationDelay)""") == ['0s','0.18s','0.36s']
            assert page.locator('.reader-rail [role=status]').text_content() == 'Loading'
            page.emulate_media(reduced_motion='reduce')
            assert dots.evaluate_all("els=>els.every(el=>getComputedStyle(el).animationName==='none')")
            page.emulate_media(reduced_motion='no-preference')
            assert len(held) == 1, (id,held)
            if id == 'maternal-override':
                held[0].abort()
                retry = cover.get_by_role('button',name='Try again')
                retry.wait_for(state='visible')
                assert not dots.count()
                reason = cover.locator('.load-error p')
                assert reason.inner_text() == 'This piece couldn’t load.'
                assert retry.get_attribute('aria-describedby') == reason.get_attribute('id')
                assert retry.bounding_box()['height'] >= 44
                retry.tap()
            else:
                held[0].continue_()
            check(id)
            assert not dots.count() and not cover.is_visible()
            assert page.evaluate("views.filter(e=>e[0]==='piece_view').length") == 2
            print('PASS delayed opening without a title flash',id,flush=True)
        if full and 'sillok' in seq:
            # Exercise the viewer side of the origin boundary without a network
            # request or a second copy of the Sillok reader in this repository.
            daily = 'https://sillok.ajin.im/day.html'
            def mock_day(route):
                route.fulfill(content_type='text/html', body="""<!doctype html><body>
                  <script>
                  const send = (kind, extra = {}) => parent.postMessage(
                    {channel:'sillok-day-v1', kind, ...extra}, '*');
                  function drag(dx) {
                    send('start', {time: 0});
                    send('move', {time: 100, dx, dy: 0});
                    send('end', {time: 180});
                  }
                  </script></body>""")
            page.route(daily, mock_day)
            i = seq.index('sillok')
            open_at(seq[i-1])
            step('sillok')
            # The previous interactive frame may still be mounted under the same name.
            bridge = page.locator(ACTIVE + ' iframe#piece').element_handle().content_frame()
            assert bridge and bridge.url == origin + '/browse/original/sillok/', bridge
            child = next(f for f in bridge.child_frames if f.url == daily)
            bridge.wait_for_selector('.turn-cover .load-dots i:nth-child(3)', state='visible')
            child.evaluate("send('ready')")
            bridge.wait_for_selector('.turn-cover[hidden]', state='attached')
            child.evaluate('drag(-20)')
            page.wait_for_timeout(310)
            check('sillok')
            child.evaluate('drag(-155)')
            check(seq[(i+1)%len(seq)])
            click('[rel=prev]')
            check('sillok')
            # The active ID changes at the start of the turn. A drag in the
            # returning frame is only possible once it has slid into view.
            page.wait_for_function("""() => {
              const box = document.querySelector('#piece').getBoundingClientRect();
              return Math.abs(box.left + box.width/2 - innerWidth/2) < 1;
            }""")
            child.evaluate('drag(155)')
            check(seq[i-1])
            page.unroute(daily, mock_day)
            print('PASS Sillok viewer bridge, short drag and both directions',flush=True)
        for id in targets:
            if id in seq:
                open_at(seq[seq.index(id)-1])
                step(id)
            else:
                open_at(id)
            swipe(cdp)
            check(seq[(seq.index(id)+1)%len(seq)] if id in seq else seq[0])
            print('PASS changed viewer',id,flush=True)
        open_at()
        for i in range(1,(len(seq) if full else min(6,len(seq)))+1):
            id = seq[i%len(seq)]
            if full:
                swipe(cdp)
                check(id)
            else:
                step(id)
            if i%20==0:
                print('Reached',i,id,flush=True)
        assert page.evaluate("views.filter(e=>e[0]==='piece_view').length") == i+1
        print('PASS',i,'swipe turns' if full else 'Next turns', 'with URLs, openings, one view per turn, at most three mounted',flush=True)
        if full:
            for id in pieces.keys()-set(seq):
                open_at(id)
                step(seq[0])
            print('PASS',len(pieces)-len(seq),'archive-only entries and exits',flush=True)
        open_at()
        for i in range(1,31):
            click('[rel=next]')
        check(seq[30%len(seq)])
        page.wait_for_timeout(400)
        check(seq[30%len(seq)])
        print('PASS 30 rapid turns',flush=True)
        for id in ['a-long-way-back','breakfast-reading','wireless-charging','the-shape-of-us','unobstructed-views']:
            if id not in seq:
                continue
            open_at(id)
            page.wait_for_timeout(350)
            frame = page.frame(name='original')
            frame.evaluate('window.sessionMarker=17')
            if id=='the-shape-of-us':
                bounds = frame.locator('#graph').bounding_box()
                swipe(cdp,x=round(bounds['x']+bounds['width']*.7),y=round(bounds['y']+bounds['height']/2))
                check(id)
            if id=='unobstructed-views':
                frame.locator('.av-actions button').tap()
                frame.wait_for_selector('[data-place=outside]')
                frame.locator('.av-actions button').wait_for()
                frame.wait_for_function("document.querySelector('.av-actions button').textContent==='Check in'")
                frame.locator('.av-actions button').tap()
                frame.wait_for_selector('[data-place=inside]')
                assert frame.locator('.av-actions button').bounding_box()['y'] < 525
            if id=='breakfast-reading':
                frame.locator('[data-act=turn]').tap()
                before=frame.locator('#piece').inner_html()
            y=190 if id=='a-long-way-back' else 590
            swipe(cdp,y=y)
            check(seq[(seq.index(id)+1)%len(seq)])
            page.wait_for_timeout(310)
            swipe(cdp,x=88,dx=158)
            check(id)
            assert page.locator(ACTIVE+' iframe').evaluate('f=>f.contentWindow.sessionMarker') == 17
            if id=='unobstructed-views':
                assert frame.locator('[data-place=inside]').count()==1
            if id=='breakfast-reading':
                assert before==frame.locator('#piece').inner_html()
            print('PASS out and back',id,flush=True)
        page.emulate_media(reduced_motion='reduce')
        open_at()
        step(seq[1])
        assert page.locator(ACTIVE).evaluate('n=>n.getAnimations().length')==0
        page.evaluate("Object.defineProperty(navigator,'share',{value:d=>{window.shared=d;return Promise.resolve()}})")
        page.locator(ACTIVE+' .share-button').click()
        assert page.evaluate('window.shared?.url')=='https://ajin.im'+pieces[seq[1]]['url']
        print('PASS reduced motion and current Share URL',flush=True)
        # Start a new visit with the same local reading history. Keep the
        # chosen visit order, including protected groups, across in-place turns.
        first = seq
        page.evaluate("""ids => {
          localStorage.setItem('ajin-reading-v1', JSON.stringify({initial:ids,seen:ids.slice(0,4)}));
          sessionStorage.clear();
        }""",first)
        page.goto(origin+'/',wait_until='commit')
        page.wait_for_url('**/browse/*.html',wait_until='domcontentloaded')
        page.wait_for_function('!!window.ajinTurn')
        seq = page.evaluate('window.ajinVisitOrder')
        assert set(seq)==set(first) and len(seq)==len(first) and seq[0] not in first[:4]
        check(seq[0])
        assert page.evaluate("JSON.parse(localStorage.getItem('ajin-reading-v1')).seen") == first[:4]+seq[:1]
        swipe(cdp)
        check(seq[1])
        step(seq[2])
        click('[rel=prev]')
        check(seq[1])
        swipe(cdp,x=85,dx=175)
        check(seq[0])
        page.go_back()
        check(seq[1])
        page.go_forward()
        check(seq[0])
        click('[data-random]')
        chosen = page.evaluate('document.body.dataset.pieceId')
        assert chosen in seq and chosen not in seq[:3]
        check(chosen)
        step(seq[(seq.index(chosen)+1)%len(seq)])
        open_at(seq[7])
        step(seq[8])
        archive = next(iter(pieces.keys()-set(seq)),None)
        if archive:
            open_at(archive)
            step(seq[0])
        print('PASS return opener, swipe, links, history, Random, direct and archive arrivals',flush=True)
        assert not errors,errors[:5]
    except Exception:
        print('Failure at',page.url,errors[:4],page.evaluate("({slug:document.body.dataset.slug,views:window.views?.slice(-4)})"),flush=True)
        raise
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--all',action='store_true',help='walk every stop and archive viewer')
    parser.add_argument('--slow',action='store_true',help='simulate 4 Mbps, 120 ms latency and 2x CPU slowdown')
    parser.add_argument('--changed',action='store_true',help='include edited interactives during local publication')
    args = parser.parse_args()
    targets = changed(json.loads((ROOT / 'content/browse.json').read_text()), 'HEAD') if args.changed else []
    if args.changed and not targets and not args.all:
        print('No changed interactive pieces. Full viewer traversal runs on release PRs.')
        return
    from playwright.sync_api import sync_playwright
    chrome = os.getenv('AJIN_CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Preview) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=chrome)
        try:
            run(browser,'http://127.0.0.1:'+str(server.server_port),args.all,args.slow,targets)
        finally:
            browser.close()
            server.shutdown()


if __name__=='__main__':
    main()
