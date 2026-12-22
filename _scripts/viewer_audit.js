// Measure every embedded piece in the viewer. Local addresses only. See VIEWER.md.
//   PLAYWRIGHT_CORE=/path/to/playwright-core [CHROME=/path/to/chrome] \
//     node _scripts/viewer_audit.js http://127.0.0.1:8745
const fs = require('fs');
const path = require('path');

const base = new URL(process.argv[2] || 'http://127.0.0.1:8745');
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) {
  console.error('Local addresses only: a live visit would pollute analytics.');
  process.exit(2);
}
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const {sequence, entries} = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'content', 'browse.json'), 'utf8'));
const slugs = sequence.filter(s => entries[s] && (entries[s].frame || entries[s].clipping));

// Runs inside the viewer page.
function measure() {
  const frame = document.querySelector('.surface:not([inert]) iframe[data-browse-embed]');
  const surface = document.querySelector('.surface:not([inert])');
  if (!frame) {
    const still = surface.querySelector('.entrance-card img');
    if (!still?.complete || !still.naturalWidth) throw new Error('Missing embed or entrance-card image');
    for (const selector of ['.opening-actions .full-link', '.opening-actions .piece-engagement', '.paging']) {
      const rect = document.querySelector(selector).getBoundingClientRect();
      if (!rect.height || rect.top < 0 || rect.bottom > innerHeight || rect.left < 0 || rect.right > innerWidth) {
        throw new Error('Entrance-card controls outside the viewport: ' + selector);
      }
    }
    return {frame: 'entrance card', outside: surface.scrollHeight - surface.clientHeight};
  }
  const doc = frame.contentDocument;
  const page = doc.scrollingElement;
  const home = [...doc.querySelectorAll('a[href]')].filter(a => {
    const u = new URL(a.href, doc.baseURI);
    const site = u.origin === location.origin || /^https?:\/\/ajin\.im$/.test(u.origin);
    return site && ['/', '/index.html'].includes(u.pathname) && a.offsetParent;
  });
  return {
    frame: frame.clientWidth + 'x' + frame.clientHeight,
    inside: page.scrollHeight - page.clientHeight,
    outside: surface.scrollHeight - surface.clientHeight,
    homeLinks: home.length,
    background: frame.contentWindow.getComputedStyle(doc.body).backgroundColor,
  };
}

// Use browser touch input so a listener attached only to the outer page fails.
async function checkSwipes(browser) {
  const context = await browser.newContext({
    viewport: {width: 375, height: 620}, isMobile: true, hasTouch: true,
  });
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === base.origin
      ? route.continue() : route.abort());
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    async function swipe(x, y, dx) {
      for (let step = 0; step <= 4; step++) {
        await session.send('Input.dispatchTouchEvent', {
          type: step ? 'touchMove' : 'touchStart', touchPoints: [{x: x + step * dx / 4, y}],
        });
      }
      await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    }
    async function turn(x, y, dx) {
      const rel = dx < 0 ? 'next' : 'prev';
      const link = page.locator('.paging a[rel="' + rel + '"]');
      const destination = new URL(await link.getAttribute('href'), base);
      await swipe(x, y, dx);
      await page.waitForURL(destination.href, {timeout: 5000});
    }
    await page.goto(new URL('/browse/the-shape-of-us.html', base).href);
    const frame = page.frameLocator('#piece');
    await frame.locator('#next').tap();
    await frame.getByText('Fig. 2', {exact: true}).waitFor({timeout: 3000});
    await turn(200, 240, -88);

    await page.goto(new URL('/browse/a-life-in-seasons.html', base).href);
    const seek = frame.getByRole('slider');
    const rect = await seek.boundingBox();
    await swipe(rect.x + rect.width * 0.65, rect.y + rect.height / 2, -80);
    await page.waitForTimeout(300);
    if (!page.url().endsWith('/a-life-in-seasons.html')) throw new Error('Scrubbing left the work');
    const rail = await page.locator('.paging').boundingBox();
    await turn(132, rail.y + rail.height / 2, 88);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  let tracking = 0, errors = 0;
  for (const [width, height] of [[1280, 800], [768, 1024], [390, 844]]) {
    const context = await browser.newContext({viewport: {width, height}});
    await context.addInitScript(() => { try { localStorage.setItem('_notrack', '1'); } catch (_) {} });
    await context.route(/google-analytics\.com|googletagmanager\.com|analytics\.google\.com/,
      route => { tracking++; return route.abort(); });
    const page = await context.newPage();
    const rows = {};
    for (const slug of slugs) {
      try {
        await page.goto(new URL(`/browse/${slug}.html`, base).href, {timeout: 20000});
        await page.waitForTimeout(1200);
        rows[slug] = await page.evaluate(measure);
      } catch (error) {
        errors++;
        rows[slug] = {note: String(error).slice(0, 80)};
      }
    }
    console.log(`\n${width}x${height}`);
    console.table(rows);
    await context.close();
  }
  await checkSwipes(browser);
  await browser.close();
  console.log(`${slugs.length} viewer openings, ${errors} errors, ${tracking} tracking requests attempted`);
  process.exit(tracking || errors ? 1 : 0);
})();
