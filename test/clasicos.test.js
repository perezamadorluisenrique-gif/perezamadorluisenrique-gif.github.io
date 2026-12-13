// Clásicos en español (clasicos/): the catalog's rules, the committed books and the generated pages. Offline.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const DIR = path.join(__dirname, '..', 'clasicos');
const catalog = JSON.parse(fs.readFileSync(path.join(DIR, 'catalog.json'), 'utf8'));
const built = JSON.parse(fs.readFileSync(path.join(DIR, 'built.json'), 'utf8'));
const mod = import('../clasicos/pages.mjs');

test('the catalog only lists works that are in the public domain in Spain and the United States', async () => {
	const { deathYear } = await mod;
	const year = new Date().getUTCFullYear();
	assert.ok(catalog.works.length >= 30, 'at least 30 works');
	const seen = new Set();
	for (const w of catalog.works) {
		assert.match(w.slug, /^[a-z0-9-]+$/);
		assert.ok(!seen.has(w.slug), `duplicate slug ${w.slug}`);
		seen.add(w.slug);
		assert.ok(Number.isInteger(w.pg) && w.pg > 0, `${w.slug}: Gutenberg number`);
		assert.ok(w.year <= 1930, `${w.slug}: first published ${w.year}, after 1930 is not public domain in the United States`);
		const death = deathYear(w);
		if (death === null) assert.ok(w.author === 'Anónimo' && w.year < 1700, `${w.slug}: only old anonymous works may lack a death year`);
		else assert.ok(death + 80 < year, `${w.slug}: author died in ${death}, less than 80 years ago (Spain)`);
		assert.ok(w.summary.length >= 60 && w.summary.length <= 260, `${w.slug}: summary length`);
		assert.ok(w.title && w.author && w.genre, `${w.slug}: title, author and genre`);
	}
});

test('every work has an EPUB and a PDF, and the EPUB passed EPUBCheck and Ace as committed', () => {
	for (const w of catalog.works) {
		const epub = path.join(DIR, 'files', `${w.slug}.epub`);
		const pdf = path.join(DIR, 'files', `${w.slug}.pdf`);
		assert.ok(fs.existsSync(epub) && fs.existsSync(pdf), `${w.slug}: files`);
		const b = built[w.slug];
		assert.ok(b, `${w.slug}: not in built.json`);
		assert.strictEqual(b.epubcheck, true, `${w.slug}: EPUBCheck not recorded as passed`);
		assert.strictEqual(b.ace, true, `${w.slug}: Ace not recorded as passed`);
		const sha = crypto.createHash('sha256').update(fs.readFileSync(epub)).digest('hex');
		assert.strictEqual(b.sha256, sha, `${w.slug}: the EPUB changed after it was checked; run clasicos/tools/check.sh`);
		assert.strictEqual(fs.readFileSync(pdf).subarray(0, 5).toString(), '%PDF-', `${w.slug}: not a PDF`);
		assert.ok(b.pages > 5, `${w.slug}: pages`);
	}
});

test('no file under clasicos/ links to claude.ai (public repo rule)', () => {
	for (const f of ['catalog.json', 'built.json']) assert.ok(!/claude\.ai/i.test(fs.readFileSync(path.join(DIR, f), 'utf8')), f);
});

test('the pages validate: titles, descriptions, one h1, JSON-LD, canonical in the sitemap, links resolve', async () => {
	const { generate, validate } = await mod;
	const out = fs.mkdtempSync(path.join(os.tmpdir(), 'clasicos-'));
	fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
	const urls = generate({ out, date: '2026-12-13' });
	assert.strictEqual(urls.length, catalog.works.length + 1);
	const v = validate(out);
	assert.deepStrictEqual(v.errors, []);
	assert.match(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), /Sitemap: .*\/clasicos\/sitemap\.xml/);
	const page = fs.readFileSync(path.join(out, 'clasicos', catalog.works[0].slug, 'index.html'), 'utf8');
	const ld = JSON.parse(/application\/ld\+json">([\s\S]*?)<\/script>/.exec(page)[1]);
	assert.strictEqual(ld['@type'], 'Book');
	assert.strictEqual(ld.inLanguage, 'es');
	assert.ok(ld.workExample.length === 2 && ld.workExample[0].url.endsWith('.epub'));
	assert.match(page, /Book Studio/);
});

test('page text escapes the catalog fields', async () => {
	const { renderWork } = await mod;
	const w = { slug: 'x', pg: 1, title: '<b>T</b> & "q"', author: '<i>A</i>', years: '1800–1850', year: 1850, summary: '<script>alert(1)</script> '.repeat(4), genre: 'G' };
	const html = renderWork(w, { works: [w], built: {}, files: { 'x.epub': 1000, 'x.pdf': 2000 } });
	assert.ok(!html.includes('<script>alert'));
	assert.ok(!html.includes('<b>T</b>'));
});
