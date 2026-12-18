/* Run with node --test _scripts/test_browse_random.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets/browse/random.js'), 'utf8');
const key = 'ajin-random-visit-v1';
const idle = 30 * 60 * 1000;
const route = id => '/browse/' + id + '.html';

function tab() {
  const values = new Map();
  const storage = {
    getItem: k => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
  };
  let now = 10 * idle;
  function open(pieceId, { hidden = false, embedded = false } = {}) {
    const events = {};
    const on = (name, fn) => { events[name] = fn; };
    const window = { addEventListener: on };
    window.top = embedded ? {} : window;
    const document = {
      body: { dataset: { pieceId } },
      visibilityState: hidden ? 'hidden' : 'visible',
      addEventListener: on, querySelector: () => null,
    };
    let assigned;
    const math = Object.create(Math);
    vm.runInNewContext(source, {
      window, document, sessionStorage: storage, Date: { now: () => now }, Math: math,
      location: { assign: url => { assigned = url; } },
    });
    return {
      show() { document.visibilityState = 'visible'; events.visibilitychange(); },
      restore() { events.pageshow({ persisted: true }); },
      click(random, draw = 0, props = {}) {
        assigned = undefined;
        math.random = () => draw;
        const event = {
          target: { closest: () => ({ dataset: { random } }) },
          preventDefault() { this.defaultPrevented = true; }, ...props,
        };
        events.click(event);
        assert.equal(!!event.defaultPrevented, !!assigned || !!props.defaultPrevented);
        return assigned;
      },
    };
  }
  return { open, values, storage, wait: ms => { now += ms; } };
}

test('About uses its canonical route and counts as seen on arrival', () => {
  const t = tab();
  assert.equal(t.open('skip-silence').click('about,outlook-on-life'), '/about/');
  assert.equal(t.open('about').click('skip-silence,outlook-on-life'), route('outlook-on-life'));
  assert.equal(t.open('outlook-on-life').click('about,next'), route('next'));
});

test('each unseen rail ID gets an equal interval, including a new publication', () => {
  const t = tab();
  t.open('withdrawn');
  t.open('a');
  const page = t.open('b');
  const pick = n => page.click('a,b,c,new,d', n);
  assert.deepEqual([0, 0.33, 0.34, 0.66, 0.67, 0.999].map(pick),
    ['c', 'c', 'new', 'new', 'd', 'd'].map(route));
  // A click alone does not count as a display.
  assert.deepEqual(JSON.parse(t.values.get(key)).seen, ['withdrawn', 'a', 'b']);
});

test('visible displays share IDs across routes and history reads the latest visit', () => {
  const t = tab();
  const home = t.open('a');
  t.open('a');
  t.open('b');
  t.open('frame', { embedded: true });
  const background = t.open('c', { hidden: true });
  home.restore();
  assert.equal(home.click('b,c,frame'), route('c'));
  background.show();
  home.restore();
  assert.equal(home.click('b,c,frame'), route('frame'));
  assert.equal(t.open().click('a,b,c,d'), route('d')); // About
  assert.equal(tab().open('a').click('b,c,d'), route('b'));
});

test('exhaustion starts a new cycle with the current work already seen', () => {
  const t = tab();
  t.open('a');
  t.open('b');
  assert.equal(t.open('c').click('a,b'), route('a'));
  assert.equal(t.open('a').click('c,b'), route('b'));
});

test('idle expiry works on an open page and after restoring history', () => {
  const t = tab();
  t.open('a');
  const page = t.open('b');
  t.wait(idle - 1);
  assert.equal(page.click('a,c'), route('c'));
  t.wait(idle);
  assert.equal(page.click('a,c'), route('a'));
  t.open('a');
  t.wait(idle);
  page.restore();
  assert.equal(page.click('a,c'), route('a'));
});

test('bad, inaccessible or unwritable storage leaves ordinary Random usable', () => {
  const t = tab();
  const page = t.open('b');
  for (const value of ['{', '{"time":18000000,"seen":"a"}', '{"time":999999999,"seen":["a"]}']) {
    t.values.set(key, value);
    assert.equal(page.click('a,c'), route('a'));
  }
  t.open('a');
  const denied = () => { throw Error('denied'); };
  t.storage.setItem = denied;
  assert.equal(page.click('a,c'), route('a'));
  t.storage.getItem = denied;
  assert.equal(t.open('a').click('b,c', 0.9), route('c'));
});

test('modified clicks, handled events and empty rails retain native behavior', () => {
  const t = tab();
  const page = t.open('a');
  const before = t.values.get(key);
  t.wait(100);
  for (const props of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true },
      { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    assert.equal(page.click('b,c', 0, props), undefined);
  }
  assert.equal(page.click(''), undefined);
  assert.equal(t.values.get(key), before);
});
