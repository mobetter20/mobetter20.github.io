// The shared order must also work with scripts disabled or a stale turns.json.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const {sequence, pieces} = JSON.parse(read('browse/turns.json'));
const page = id => read(id === 'about' ? 'about/index.html' : pieces[id].url);

function checkLinks(html, id) {
  const index = sequence.indexOf(id);
  const before = sequence.at(Math.max(0, index) - 1);
  const after = sequence[(index+1) % sequence.length];
  assert.ok(html.includes('data-piece-id="' + id + '"'), id);
  assert.ok(html.includes('href="' + pieces[before].url + '" target="_self" rel="prev"'), id);
  assert.ok(html.includes('href="' + pieces[after].url + '" target="_self" rel="next"'), id);
  const pool = html.match(/data-random="([^"]+)"/)[1].split(',');
  assert.deepEqual(pool, sequence.filter(s => s !== id));
  assert.doesNotMatch(html, /data-home-visit|browse\/rotation\.js|ajin-reading-v1|ajin-route-v1/);
}

test('Home and every direct viewer agree with the published order', () => {
  checkLinks(read('index.html'), sequence[0]);
  assert.equal(new Set(sequence).size, sequence.length);
  for (const id of sequence) checkLinks(page(id), id);
});

test('Archive viewers exit to the ends of the shared list and stay out of Random', () => {
  const archived = Object.keys(pieces).filter(id => !sequence.includes(id));
  assert.ok(archived.length);
  for (const id of archived) checkLinks(page(id), id);
});

test('Swiping never consults a personalised order or browser reading history', () => {
  assert.doesNotMatch(read('assets/browse/turns.js'), /ajinVisitOrder|ajin-reading-v1|ajin-route-v1/);
});
