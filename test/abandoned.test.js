// The "is this plugin abandoned?" guide (plugin-inspector/abandoned.mjs) and its pure logic in inspect.js:
// offline, on a small fixture. Figures on the pages must come from the data, never from hand-written text.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const I = require('../plugin-inspector/inspect.js');

const NOW = Date.UTC(2026, 11, 7);
const D = 86400000;
const PLUGINS = [
  { id: 'old-calendar', name: 'Old Calendar', author: 'a', description: 'Calendar view of your daily notes with a month grid.', repo: 'a/old-calendar' },
  { id: 'new-calendar', name: 'New Calendar', author: 'b', description: 'Calendar view of your daily notes with a month grid and week numbers.', repo: 'b/new-calendar' },
  { id: 'other-calendar', name: 'Other Calendar', author: 'c', description: 'A month grid calendar view for daily notes.', repo: 'c/other-calendar' },
  { id: 'stale-calendar', name: 'Stale Calendar', author: 'd', description: 'Month grid calendar view for daily notes, last updated long ago.', repo: 'd/stale-calendar' },
  { id: 'tiny-old', name: 'Tiny Old', author: 'e', description: 'Something nobody downloads.', repo: 'e/tiny-old' },
  { id: 'fresh-tool', name: 'Fresh Tool', author: 'f', description: 'Rename files in bulk with patterns.', repo: 'f/fresh-tool' },
  { id: 'joke', name: 'Joke', author: 'g', description: 'This plugin is dangerous! Write or lose it.', repo: 'g/joke' },
  { id: 'Bad_ID', name: 'Bad Id', author: 'h', description: 'Uppercase ids are never page folders.', repo: 'h/bad' },
];
const STATS = {
  'old-calendar': { downloads: 500000, updated: NOW - 2000 * D },
  'new-calendar': { downloads: 90000, updated: NOW - 30 * D },
  'other-calendar': { downloads: 200000, updated: NOW - 300 * D },
  'stale-calendar': { downloads: 40000, updated: NOW - 900 * D },
  'tiny-old': { downloads: 50, updated: NOW - 3000 * D },
  'fresh-tool': { downloads: 7000, updated: NOW - 5 * D },
  joke: { downloads: 15000, updated: NOW - 1500 * D },
  Bad_ID: { downloads: 9000000, updated: NOW - 4000 * D },
};
const REMOVED = [{ id: 'arrows', name: 'Arrows', reason: 'Archived repository' }];

test('releaseAge gives the date and whole days, and nothing when there is no date', () => {
  assert.deepStrictEqual(I.releaseAge('new-calendar', STATS, NOW), { lastRelease: new Date(NOW - 30 * D).toISOString().slice(0, 10), days: 30 });
  assert.deepStrictEqual(I.releaseAge('nope', STATS, NOW), { lastRelease: '', days: null });
  assert.strictEqual(I.releaseAge('x', { x: { downloads: 3 } }, NOW).days, null);
});

test('staleList keeps popular plugins two years or more without a release, most downloaded first', () => {
  const ids = I.staleList(PLUGINS, STATS, NOW).map((r) => r.plugin.id);
  assert.deepStrictEqual(ids, ['Bad_ID', 'old-calendar', 'stale-calendar', 'joke']);
  assert.deepStrictEqual(I.staleList(PLUGINS, STATS, NOW, { limit: 2 }).length, 2);
  assert.ok(!I.staleList(PLUGINS, STATS, NOW).some((r) => r.plugin.id === 'tiny-old'), 'under a thousand downloads is left out');
  assert.deepStrictEqual(I.staleList(PLUGINS, STATS, NOW, { exclude: new Set(['old-calendar']), safeId: /^[a-z0-9-]+$/ }).map((r) => r.plugin.id), ['stale-calendar', 'joke']);
});

test('maintainedAlternatives are similar plugins with a release in the last year, never the plugin itself', () => {
  const alts = I.maintainedAlternatives(PLUGINS[0], PLUGINS, STATS, NOW, { limit: 5 });
  assert.deepStrictEqual(alts.map((a) => a.plugin.id), ['other-calendar', 'new-calendar']);
  assert.strictEqual(alts[0].days, 300);
  assert.ok(!alts.some((a) => a.plugin.id === 'old-calendar' || a.plugin.id === 'stale-calendar'));
});

test('parsePluginList reads community-plugins.json, or ids split by commas, spaces and lines', () => {
  const known = new Set(['dataview', 'calendar']);
  assert.deepStrictEqual(I.parsePluginList('["dataview", "calendar", "mine"]', known), { ids: ['dataview', 'calendar', 'mine'], unknown: ['mine'] });
  assert.deepStrictEqual(I.parsePluginList('dataview, calendar\n\ncalendar  dataview;x', known).ids, ['dataview', 'calendar', 'x']);
  assert.deepStrictEqual(I.parsePluginList('', known), { ids: [], unknown: [] });
  assert.deepStrictEqual(I.parsePluginList('[broken', known).ids, ['broken']);
  assert.deepStrictEqual(I.parsePluginList('[1, "a", null, "a"]').ids, ['a']);
});

test('checkList says what the directory says: listed, removed (with reason), or not listed', () => {
  const rows = I.checkList(['old-calendar', 'arrows', 'zzz', 'fresh-tool'], PLUGINS, STATS, REMOVED, NOW);
  assert.deepStrictEqual(rows.map((r) => [r.id, r.status, r.stale]), [['old-calendar', 'listed', true], ['arrows', 'removed', false], ['zzz', 'not-listed', false], ['fresh-tool', 'listed', false]]);
  assert.strictEqual(rows[0].days, 2000);
  assert.deepStrictEqual(rows[0].alternatives.map((a) => a.plugin.id), ['other-calendar', 'new-calendar']);
  assert.strictEqual(rows[1].reason, 'Archived repository');
  assert.strictEqual(rows[1].name, 'Arrows');
  assert.deepStrictEqual(rows[3].alternatives, []);
  assert.deepStrictEqual(I.checkList(['arrows'], PLUGINS, STATS, new Map([['arrows', { name: 'A', reason: 'r' }]]), NOW)[0].reason, 'r');
});

// ---- the pages ----

async function build() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'abandoned-'));
  const { generate, validate } = await import('../plugin-inspector/pages.mjs');
  const { buildRows } = await import('../plugin-inspector/abandoned.mjs');
  const { SAFE_ID } = require('../plugin-inspector/badges.js');
  const guide = buildRows({ plugins: PLUGINS, stats: STATS, now: NOW, optout: [], safeId: SAFE_ID });
  guide.rows[0].archived = true;
  guide.rows[1].archived = false;
  const n = generate({ plugins: PLUGINS, stats: STATS, out, limit: 10, now: NOW, guide });
  return { out, n, guide, validate };
}

test('the guide is written in English and Spanish, validated, and listed in the sitemap', async () => {
  const { out, validate } = await build();
  const v = validate(out);
  assert.deepStrictEqual(v.errors, []);
  const en = fs.readFileSync(path.join(out, 'plugin-inspector/abandoned/index.html'), 'utf8');
  const es = fs.readFileSync(path.join(out, 'plugin-inspector/es/abandonados/index.html'), 'utf8');
  const sm = fs.readFileSync(path.join(out, 'plugin-inspector/p/sitemap.xml'), 'utf8');
  for (const u of ['/plugin-inspector/abandoned/', '/plugin-inspector/es/abandonados/']) assert.ok(sm.includes(u));
  assert.ok(en.includes('A plugin with no recent release can be finished, not abandoned: it is a prompt to look, not a verdict'));
  assert.ok(es.includes('puede estar terminado, no abandonado'));
  assert.ok(en.includes('obsidian://show-plugin?id=update-radar') && en.includes('community.obsidian.md/plugins/update-radar'));
  assert.ok(en.includes('hreflang="es"') && es.includes('hreflang="en"') && es.includes('<html lang="es">'));
  assert.ok(!/\bPro\b/.test(en + es), 'no Pro mention');
  assert.ok(en.includes('Archived') && en.includes('Not archived'));
  assert.ok(/<a href="\/plugin-inspector\/\?q=old-calendar">|<a href="\/plugin-inspector\/p\/old-calendar\/">/.test(en));
});

test('every number on the guide comes from the data', async () => {
  const { out, guide } = await build();
  for (const [lang, file] of [['en', 'abandoned'], ['es', 'es/abandonados']]) {
    const h = fs.readFileSync(path.join(out, 'plugin-inspector', file, 'index.html'), 'utf8');
    const text = h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<head>[\s\S]*?<\/head>/, ' ').replace(/<[^>]+>/g, ' ');
    const allowed = new Set(['2026']);
    const sep = lang === 'es' ? '.' : ',';
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    allowed.add('7'); // the build date, 7 December 2026
    allowed.add(String(guide.rows.length)).add(fmt(guide.total));
    for (const r of guide.rows) {
      allowed.add(fmt(r.downloads)).add(String(r.days)).add(fmt(r.days));
      r.lastRelease.split('-').forEach((x) => allowed.add(x).add(String(Number(x))));
    }
    const nums = text.match(/\d[\d.,]*\d|\d/g) || [];
    const bad = nums.filter((x) => !allowed.has(x.replace(/[.,]$/, '')));
    assert.deepStrictEqual(bad, [], `${lang}: numbers not in the data`);
  }
});

test('the hand-written guide text has no digits', async () => {
  const { S } = await import('../plugin-inspector/abandoned.mjs');
  const texts = [];
  const walk = (v) => {
    if (typeof v === 'string') texts.push(v);
    else if (typeof v === 'function') texts.push(v('X', 'Y', 'Z'));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(S);
  for (const t of texts.filter((x) => !/^(hace )?0 d/.test(x))) assert.ok(!/\d/.test(t.replace(/obsidian-releases|community-plugin\S*\.json|\.obsidian/g, '')), `digits in: ${t}`);
});

test('an author on the opt-out list comes off the list', async () => {
  const { buildRows } = await import('../plugin-inspector/abandoned.mjs');
  const { rows } = buildRows({ plugins: PLUGINS, stats: STATS, now: NOW, optout: ['old-calendar'], safeId: /^[a-z0-9-]+$/ });
  assert.ok(!rows.some((r) => r.plugin.id === 'old-calendar'));
});

test('addArchived reads each repository once and never throws', async () => {
  const { addArchived } = await import('../plugin-inspector/abandoned.mjs');
  const calls = [];
  const rows = [{ plugin: { repo: 'a/x' } }, { plugin: { repo: 'a/x' } }, { plugin: { repo: 'b/y' } }, { plugin: { repo: 'c/z' } }, { plugin: { repo: 'bad repo' } }];
  const fetchFn = async (u) => {
    calls.push(u);
    if (u.endsWith('b/y')) throw new Error('network');
    if (u.endsWith('c/z')) return { ok: false };
    return { ok: true, json: async () => ({ archived: true }) };
  };
  await addArchived(rows, { fetchFn, token: 't' });
  assert.deepStrictEqual(rows.map((r) => r.archived), [true, true, undefined, undefined, undefined]);
  assert.strictEqual(calls.filter((c) => c.endsWith('a/x')).length, 1);
});

test('a plugin page shows the age of its last release; an old one points to the guide and to maintained plugins', async () => {
  const { out } = await build();
  const old = fs.readFileSync(path.join(out, 'plugin-inspector/p/old-calendar/index.html'), 'utf8');
  assert.ok(old.includes('2,000 days ago'));
  assert.ok(old.includes('Maintained plugins that do the same'));
  assert.ok(old.includes('/plugin-inspector/abandoned/'));
  assert.ok(old.includes('New Calendar') && old.includes('Other Calendar'));
  assert.ok(!/is abandoned/.test(old.replace(/<[^>]+>/g, ' ').replace(/how to tell if an Obsidian plugin is abandoned/i, '')));
  const fresh = fs.readFileSync(path.join(out, 'plugin-inspector/p/fresh-tool/index.html'), 'utf8');
  assert.ok(fresh.includes('5 days ago'));
  assert.ok(!fresh.includes('Maintained plugins that do the same'));
});

test('a description that reads as a verdict is left out instead of quoted', async () => {
  const { out } = await build();
  const all = fs.readdirSync(path.join(out, 'plugin-inspector/p')).map((d) => path.join(out, 'plugin-inspector/p', d, 'index.html')).filter(fs.existsSync);
  for (const f of all) assert.ok(!/plugin is dangerous/i.test(fs.readFileSync(f, 'utf8')), f);
});
