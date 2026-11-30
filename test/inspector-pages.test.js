// Plugin Inspector static pages (plugin-inspector/pages.mjs): offline, on a small fixture.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const I = require('../plugin-inspector/inspect.js');

const PLUGINS = [
  { id: 'dataview', name: 'Dataview', author: 'Michael Brenan', description: 'Complex data views for the data-obsessed.', repo: 'blacksmithgu/obsidian-dataview' },
  { id: 'section-numbering', name: 'Section Numbering', author: 'Siulved54', description: 'Number headings as an outline and keep links working.', repo: 'perezamadorluisenrique-gif/section-numbering' },
  { id: 'number-headings-obsidian', name: 'Number Headings', author: 'k', description: 'Automatically number or re-number headings in a document.', repo: 'k/number-headings' },
  { id: 'evil', name: 'Evil <script>alert(1)</script>', author: 'x"y', description: 'Headings <img src=x onerror=alert(1)> numbering.', repo: 'x/evil' },
  { id: 'Bad_ID', name: 'Skipped', author: 'k', description: 'Uppercase ids are not written as folders.', repo: 'k/skipped' },
  { id: 'nostats', name: 'No stats', author: 'k', description: 'Not in the stats file.', repo: 'k/nostats' },
];
const STATS = {
  dataview: { downloads: 3000000, updated: Date.UTC(2025, 3, 7), '0.5.9': 10, '0.5.10': 20 },
  'section-numbering': { downloads: 2667, updated: Date.UTC(2026, 10, 1), '0.1.0': 96, '0.8.2': 197 },
  'number-headings-obsidian': { downloads: 90000, updated: Date.UTC(2024, 0, 2) },
  evil: { downloads: 5, updated: 0 },
  Bad_ID: { downloads: 99999999 },
};

test('topPlugins ranks by downloads and drops unsafe ids and plugins without stats', () => {
  const top = I.topPlugins(PLUGINS, STATS, 10);
  assert.deepStrictEqual(top.map((r) => r.plugin.id), ['dataview', 'number-headings-obsidian', 'section-numbering', 'evil']);
  assert.strictEqual(I.topPlugins(PLUGINS, STATS, 2).length, 2);
});

test('pageMeta keeps title and description inside the limits', () => {
  const rk = I.ranks(STATS);
  const long = Object.assign({}, PLUGINS[0], { name: 'A'.repeat(120), description: 'x '.repeat(300) });
  for (const p of [PLUGINS[0], PLUGINS[3], long]) {
    const m = I.pageMeta(I.pageFacts(p, PLUGINS, STATS, rk, '2026-11-30'));
    assert.ok(m.title.length <= 70, m.title);
    assert.ok(m.description.length >= 50 && m.description.length <= 200, m.description.length + '');
  }
});

test('pages are written, escaped, sitemapped and validate', async () => {
  const P = await import('../plugin-inspector/pages.mjs');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-pages-'));
  fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: https://example.test/sitemap.xml\n');
  const n = P.generate({ plugins: PLUGINS, stats: STATS, out, limit: 500, date: '2026-11-30' });
  assert.strictEqual(n, 4);
  const root = path.join(out, 'plugin-inspector', 'p');
  assert.ok(!fs.existsSync(path.join(root, 'Bad_ID')));
  const v = P.validate(out);
  assert.deepStrictEqual(v.errors, []);
  assert.strictEqual(v.pages, 5);
  const evil = fs.readFileSync(path.join(root, 'evil', 'index.html'), 'utf8');
  assert.ok(!evil.includes('<script>alert') && !evil.includes('<img src=x'), 'directory text is escaped');
  const dv = fs.readFileSync(path.join(root, 'dataview', 'index.html'), 'utf8');
  assert.ok(dv.includes('3,000,000') && dv.includes('#2 of') && dv.includes('2025-04-07'));
  assert.ok(dv.includes('/catalog/update-radar/'));
  const sm = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.ok(sm.includes('/plugin-inspector/p/dataview/') && sm.includes('/plugin-inspector/p/</loc>'));
  const robots = fs.readFileSync(path.join(out, 'robots.txt'), 'utf8');
  assert.strictEqual(robots.split('plugin-inspector/p/sitemap.xml').length, 2);
  P.generate({ plugins: PLUGINS, stats: STATS, out, limit: 500, date: '2026-11-30' });
  assert.strictEqual(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8').split('plugin-inspector/p/sitemap.xml').length, 2, 'robots line is not duplicated');
});

test('validate fails on verdict wording', async () => {
  const P = await import('../plugin-inspector/pages.mjs');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-pages-'));
  P.generate({ plugins: PLUGINS, stats: STATS, out, limit: 1, date: '2026-11-30' });
  const f = path.join(out, 'plugin-inspector', 'p', 'dataview', 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<h2>Downloads and rank</h2>', '<h2>This plugin is safe</h2>'));
  assert.ok(P.validate(out).errors.some((e) => /verdict/.test(e)));
});
