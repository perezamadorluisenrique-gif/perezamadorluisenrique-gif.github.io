// The author panel (plugin-inspector/author/) and its pure logic in inspect.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const I = require('../plugin-inspector/inspect.js');

const NOW = Date.UTC(2026, 11, 29);
const DAY = 86400000;
const PLUGINS = [
  { id: 'a-one', name: 'A | [One]', author: 'Ann', repo: 'ann-dev/one' },
  { id: 'a-two', name: 'A Two', author: 'Ann', repo: 'Ann-Dev/two' },
  { id: 'a-three', name: 'A Three', author: 'Ann', repo: 'ann-dev/three' },
  { id: 'b-one', name: 'B One', author: 'Bob Annison', repo: 'bob/one' },
];
const STATS = {
  'a-one': { downloads: 10, updated: NOW - 800 * DAY, '1.0.0': 10 },
  'a-two': { downloads: 500, updated: NOW - 5 * DAY, '0.2.0': 1, '0.10.0': 2 },
  'b-one': { downloads: 9000, updated: NOW - 400 * DAY },
};

test('accounts groups by GitHub owner, ignoring case, and ranks by total downloads', () => {
  const all = I.accounts(PLUGINS, STATS);
  assert.strictEqual(all.size, 2);
  assert.deepStrictEqual([all.get('ann-dev').plugins.length, all.get('ann-dev').downloads, all.get('ann-dev').rank], [3, 510, 2]);
  assert.strictEqual(all.get('bob').rank, 1);
});

test('findAccounts takes a user name, a profile URL or the author name', () => {
  const all = I.accounts(PLUGINS, STATS);
  const logins = (q) => I.findAccounts(q, all).map((a) => a.login);
  for (const q of ['ann-dev', '@Ann-Dev', 'https://github.com/ann-dev/one', 'github.com/ann-dev']) assert.deepStrictEqual(logins(q), ['ann-dev'], q);
  assert.deepStrictEqual(logins('Ann'), ['ann-dev']);
  assert.deepStrictEqual(logins('annis'), ['bob']);
  assert.deepStrictEqual(logins('zzz'), []);
  assert.deepStrictEqual(logins(''), []);
});

test('relatedAccounts finds the same author name under another account', () => {
  const all = I.accounts(PLUGINS.concat({ id: 'org-x', name: 'X', author: 'ann', repo: 'ann-org/x' }), STATS);
  assert.deepStrictEqual(I.relatedAccounts(all.get('ann-dev'), all).map((a) => a.login), ['ann-org']);
  assert.deepStrictEqual(I.relatedAccounts(all.get('bob'), all), []);
});

test('accountFacts totals and rows, including a plugin with no stats yet', () => {
  const f = I.accountFacts(I.accounts(PLUGINS, STATS).get('ann-dev'), STATS, I.ranks(STATS), NOW);
  assert.deepStrictEqual(f.rows.map((r) => r.id), ['a-two', 'a-one', 'a-three']);
  assert.strictEqual(f.rows[0].latest, '0.10.0');
  assert.deepStrictEqual([f.rows[2].downloads, f.rows[2].rank, f.rows[2].lastRelease, f.rows[2].days], [0, 0, '', null]);
  assert.deepStrictEqual([f.recent, f.stale, f.downloads], [1, 1, 510]);
});

test('accountMarkdown keeps a plugin name from breaking the table', () => {
  const md = I.accountMarkdown(I.accountFacts(I.accounts(PLUGINS, STATS).get('ann-dev'), STATS, I.ranks(STATS), NOW));
  assert.ok(md.includes('| [A \\| \\[One\\]](https://obsidian.md/plugins?id=a-one) | 10 | 1.0.0 |'), md);
  assert.strictEqual(md.trim().split('\n').length, 5);
  const dated = I.accountMarkdown(I.accountFacts(I.accounts(PLUGINS, STATS).get('bob'), STATS, I.ranks(STATS), NOW), I.dataDate(STATS), 'https://x/');
  assert.ok(dated.includes('as of 2026-12-24 · [current figures](https://x/)'), dated);
});

test('the page renders directory text with textContent only and is linked from the Inspector', () => {
  const root = path.join(__dirname, '..', 'plugin-inspector');
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(fs.readFileSync(path.join(root, 'author/author.js'), 'utf8')));
  const html = fs.readFileSync(path.join(root, 'author/index.html'), 'utf8');
  for (const s of ['<script src="../inspect.js">', '<script src="author.js">', 'rel="canonical"', '<h1>']) assert.ok(html.includes(s), s);
  assert.match(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), /href="\/plugin-inspector\/author\/"/);
});
