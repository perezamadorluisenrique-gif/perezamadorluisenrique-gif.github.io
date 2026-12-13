// "State of Obsidian plugins 2026" (plugin-inspector/state.mjs): offline, on a small fixture. Every number on the page
// must come from the data; a number typed by hand fails the test.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const load = () => import('../plugin-inspector/state.mjs');
const NOW = Date.UTC(2026, 11, 13);
const d = (y, m, day) => Date.UTC(y, m - 1, day);
const PLUGINS = [
  { id: 'big', name: 'Big Plugin 2', author: 'a', description: 'x', repo: 'a/big' },
  { id: 'old', name: 'Old One', author: 'b', description: 'x', repo: 'b/old' },
  { id: 'fresh', name: 'Fresh', author: 'c', description: 'x', repo: 'c/fresh' },
  { id: 'rising', name: 'Rising', author: 'c', description: 'x', repo: 'c/rising' },
  { id: 'Bad_ID', name: 'Bad', author: 'c', description: 'x', repo: 'c/bad' },
  { id: 'nostats', name: 'No stats', author: 'c', description: 'x', repo: 'c/n' },
];
const STATS = {
  big: { downloads: 1234567, updated: d(2026, 11, 1) },
  old: { downloads: 54321, updated: d(2022, 3, 4) },
  fresh: { downloads: 700, updated: d(2026, 12, 1) },
  rising: { downloads: 9000, updated: d(2026, 9, 1) },
  Bad_ID: { downloads: 99999999, updated: d(2026, 1, 1) },
};
const THEMES = [{ name: 'T1' }, { name: 'T2' }, { name: 'T3' }];
const BASE = {
  date: '2026-01-01',
  plugins: [PLUGINS[0], PLUGINS[1], PLUGINS[3], PLUGINS[4]],
  stats: { big: { downloads: 1000000 }, old: { downloads: 54000 }, rising: { downloads: 3000 }, Bad_ID: { downloads: 1 } },
  themes: [{ name: 'T1' }],
};

test('computeReport counts only what the data holds', async () => {
  const { computeReport } = await load();
  const r = computeReport({ plugins: PLUGINS, stats: STATS, themes: THEMES, baseline: BASE, now: NOW });
  assert.strictEqual(r.plugins, 6);
  assert.strictEqual(r.withStats, 5);
  assert.strictEqual(r.themes, 3);
  assert.strictEqual(r.totalDownloads, 1234567 + 54321 + 700 + 9000 + 99999999);
  assert.strictEqual(r.stale.m24.count, 1);
  assert.strictEqual(r.stale.m6.count, 2); // old and Bad_ID (January 2026)
  assert.deepStrictEqual(r.top.map((p) => p.id), ['big', 'old', 'rising', 'fresh']); // unsafe id left out
  assert.strictEqual(r.baseline.newPlugins, 2); // fresh, nostats
  assert.strictEqual(r.baseline.newThemes, 2);
  assert.strictEqual(r.baseline.absolute[0].id, 'big');
  assert.strictEqual(r.baseline.relative[0].id, 'rising'); // +200 %
  assert.strictEqual(r.baseline.relative[0].rel, 200);
  assert.ok(!computeReport({ plugins: PLUGINS, stats: STATS, themes: THEMES, now: NOW }).baseline);
});

test('every number on the pages comes from the report, in both languages', async () => {
  const { computeReport, render, unsupportedNumbers } = await load();
  for (const baseline of [BASE, null]) {
    const r = computeReport({ plugins: PLUGINS, stats: STATS, themes: THEMES, baseline, now: NOW });
    for (const lang of ['en', 'es']) {
      const html = render(lang, r);
      assert.deepStrictEqual(unsupportedNumbers(html, r, lang), [], lang);
      assert.match(html, lang === 'es' ? /1\.234\.567/ : /1,234,567/);
      assert.strictEqual((html.match(/<svg\b/g) || []).length, 3);
      assert.ok(!/<script(?![^>]*ld\+json)/.test(html), 'no script');
      assert.strictEqual(/Fastest growth|Mayor crecimiento/.test(html), Boolean(baseline));
      // a claim that is not in the data is caught
      assert.deepStrictEqual(unsupportedNumbers(html.replace('<h1>', '<p>Over 9,999 users.</p><h1>'), r, lang), ['9,999']);
    }
  }
});

test('pages are written, in the sitemap and validate', async () => {
  const P = await import('../plugin-inspector/pages.mjs');
  const { computeReport } = await load();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-state-'));
  fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\n');
  const r = computeReport({ plugins: PLUGINS, stats: STATS, themes: THEMES, baseline: BASE, now: NOW });
  P.generate({ plugins: PLUGINS, stats: STATS, out, limit: 500, date: '2026-12-13', state: r });
  const v = P.validate(out, r);
  assert.deepStrictEqual(v.errors, []);
  const sm = fs.readFileSync(path.join(out, 'plugin-inspector', 'p', 'sitemap.xml'), 'utf8');
  assert.ok(sm.includes('/plugin-inspector/state-2026/') && sm.includes('/plugin-inspector/es/estado-2026/'));
  const f = path.join(out, 'plugin-inspector', 'state-2026', 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<h1>', '<p>This plugin is safe</p><h1>'));
  assert.ok(P.validate(out, r).errors.some((e) => /verdict/.test(e)));
});

test('fetchBaseline returns null when the history cannot be read', async () => {
  const { fetchBaseline } = await load();
  assert.strictEqual(await fetchBaseline({ fetchFn: async () => ({ ok: false }) }), null);
  assert.strictEqual(await fetchBaseline({ fetchFn: async () => { throw new Error('x'); } }), null);
});
