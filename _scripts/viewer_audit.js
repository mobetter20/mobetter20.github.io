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
  const frame = document.querySelector('iframe[data-browse-embed]');
  const surface = document.querySelector('.surface');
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
  await browser.close();
  console.log(`${slugs.length} viewer openings, ${errors} errors, ${tracking} tracking requests attempted`);
  process.exit(tracking || errors ? 1 : 0);
})();
