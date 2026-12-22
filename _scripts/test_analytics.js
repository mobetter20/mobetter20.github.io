/* Run with: node --test _scripts/test_analytics.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'analytics.js'), 'utf8');
const ID = 'G-60PV5XGMSX';

function link(href, { target = '', rel = '' } = {}) {
  return {
    target, rel,
    getAttribute: name => name === 'href' ? href : null,
  };
}

function storage(seed = {}, throws = false) {
  const values = new Map(Object.entries(seed));
  const check = () => { if (throws) throw new Error('storage denied'); };
  return {
    values,
    getItem(key) { check(); return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { check(); values.set(key, String(value)); },
    removeItem(key) { check(); values.delete(key); },
  };
}

function run({ frameElement, origin = 'https://ajin.im', search = '', webdriver = false, store, links = [], piece, embedded = false } = {}) {
  const appended = [];
  const listeners = new Map();
  const document = {
    readyState: 'complete',
    querySelector: () => piece ? {dataset:piece} : null,
    querySelectorAll: selector => {
      assert.equal(selector, 'a[href]');
      return links;
    },
    addEventListener: (name, handler) => listeners.set(name, handler),
    createElement: tag => ({ tagName: tag }),
    head: { appendChild: node => appended.push(node) },
  };
  const window = { location: { origin, search }, frameElement };
  window.self = window; window.top = embedded ? {} : window;
  const context = {
    window, document, navigator: { webdriver }, localStorage: store || storage(),
    URLSearchParams, Date, encodeURIComponent,
  };
  vm.runInNewContext(SOURCE, context);
  return { window, appended, store: context.localStorage, links, listeners };
}

test('normal production browser loads the existing GA4 property and configuration', () => {
  for (const origin of ['https://ajin.im', 'http://ajin.im']) {
    const result = run({ origin });
    assert.equal(result.appended.length, 1);
    assert.equal(result.appended[0].src, `https://www.googletagmanager.com/gtag/js?id=${ID}`);
    const calls = result.window.dataLayer.map(call => Array.from(call));
    assert.equal(calls[0][0], 'js');
    assert.equal(calls[1][0], 'config');
    assert.equal(calls[1][1], ID);
    assert.equal(calls[1][2].allow_google_signals, false);
    assert.equal(calls[1][2].allow_ad_personalization_signals, false);
  }
});

test('manual opt-out wins over track and track only reverses stored manual opt-out', () => {
  const optedOut = storage({ _notrack: '1' });
  assert.equal(run({ store: optedOut }).appended.length, 0);

  const tracked = storage({ _notrack: '1' });
  assert.equal(run({ search: '?track', store: tracked }).appended.length, 1);
  assert.equal(tracked.values.has('_notrack'), false);

  const both = storage({ _notrack: '1' });
  assert.equal(run({ search: '?notrack&track', store: both }).appended.length, 0);
  assert.equal(both.values.get('_notrack'), '1');
});

test('local, preview, file, port and automation contexts never load GA4', () => {
  for (const origin of [
    'https://ajin.im.evil.example', 'https://ajin.im:8745', 'http://localhost:8745',
    'http://127.0.0.1:8745', 'http://[::1]:8745', 'https://preview.ajin.im', 'null',
  ]) assert.equal(run({ origin }).appended.length, 0, origin);
  assert.equal(run({ webdriver: true }).appended.length, 0);
  assert.equal(run({ origin: 'http://localhost:8745', search: '?track' }).appended.length, 0);
});

test('storage denial fails closed, including the current ?notrack visit', () => {
  assert.equal(run({ store: storage({}, true) }).appended.length, 0);
  assert.equal(run({ search: '?notrack', store: storage({}, true) }).appended.length, 0);
  assert.equal(run({ search: '?track', store: storage({}, true) }).appended.length, 0);
});

test('navigation retargeting remains active when analytics is blocked', () => {
  const ordinary = link('/is/writing/');
  const explicit = link('/is/running/', { target: '_self', rel: 'author' });
  const anchor = link('#all');
  const result = run({ origin: 'http://localhost:8745', links: [ordinary, explicit, anchor] });
  assert.equal(result.appended.length, 0);
  assert.equal(ordinary.target, '_blank');
  assert.equal(ordinary.rel, 'noopener noreferrer');
  assert.equal(explicit.target, '_self');
  assert.equal(explicit.rel, 'author');
  assert.equal(anchor.target, '');
});

test('the browse wrapper counts only one page view per arrival', () => {
  const host = { hasAttribute: name => name === 'data-browse-embed' };
  const child = run({ frameElement: host });
  assert.equal(child.appended.length, 0);
  assert.equal(run({ frameElement: { hasAttribute: () => false } }).appended.length, 1);
});

test('piece events are allowlisted and keyed consistently, not extra page views', () => {
  const piece = {pieceId:'dear-seoul', pieceFormat:'essay', pieceSurface:'preview'};
  const r = run({piece});
  r.window.ajinPieceEvent('page_view', 'dear-seoul');
  r.window.ajinPieceEvent('piece_share_request', 'wrong-piece');
  r.window.ajinPieceEvent('piece_continue_reading', 'dear-seoul');
  const events = Array.from(r.window.dataLayer).slice(2).map(call => Array.from(call));
  assert.equal(events.length, 1);
  assert.equal(events[0][1], 'piece_continue_reading');
  assert.deepEqual({...events[0][2]}, {piece_id:'dear-seoul',piece_format:'essay',piece_surface:'preview',transport_type:'beacon'});
  r.store.setItem('_notrack','1');
  r.window.ajinPieceEvent('piece_copy_link','dear-seoul');
  assert.equal(r.window.dataLayer.length,3);
  assert.equal(run({piece, webdriver:true}).window.ajinPieceEvent,undefined);
  assert.equal(run({piece, embedded:true, frameElement:{hasAttribute:()=>true}}).window.ajinPieceEvent,undefined);
});

test('swipes stay separate from taps and respect owner exclusion', () => {
  const r = run({piece: {pieceId:'thin-walls', pieceFormat:'cartoon', pieceSurface:'home'}});
  const names = ['piece_swipe_next', 'piece_swipe_previous',
                 'piece_swipe_up_no_scroll', 'piece_swipe_down_no_scroll'];
  r.window.ajinPieceEvent('piece_swipe_up_no_scroll', 'inactive-piece');
  for (const name of names) r.window.ajinPieceEvent(name);
  r.store.setItem('_notrack', '1');
  for (const name of names) r.window.ajinPieceEvent(name);
  const events = Array.from(r.window.dataLayer).slice(2);
  assert.deepEqual(events.map(call => call[1]), names);
  for (const event of events) {
    assert.deepEqual({...event[2]}, {piece_id:'thin-walls', piece_format:'cartoon',
                                     piece_surface:'home', transport_type:'beacon'});
  }
});
