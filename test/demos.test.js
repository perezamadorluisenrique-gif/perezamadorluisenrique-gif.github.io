import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEMOS, demoPath, demosOf, hasDemo, renderDemo } from '../catalog/demos.mjs';
import { SOURCES } from '../catalog/demos/build.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalog', 'demos');
const prod = { name: 'Demo Plugin', repoUrl: 'https://github.com/x/y', install: { label: 'Install', url: 'https://community.obsidian.md/plugins/x' } };

test('every demo has a committed bundle, an entry and a recorded source commit', () => {
	const sources = JSON.parse(fs.readFileSync(path.join(ROOT, 'sources.json'), 'utf8'));
	for (const slug of Object.keys(DEMOS)) {
		assert.ok(SOURCES[slug], `${slug} missing from SOURCES`);
		assert.ok(fs.existsSync(path.join(ROOT, `${slug}.js`)), `${slug}.js not built`);
		assert.ok(fs.existsSync(path.join(ROOT, 'src', `${slug}.ts`)), `${slug} entry missing`);
		assert.match(sources[slug].commit, /^[0-9a-f]{12}$/);
		assert.ok(fs.readFileSync(path.join(ROOT, `${slug}.js`), 'utf8').startsWith(`/* ${SOURCES[slug]} @ ${sources[slug].commit}`), `${slug}.js header does not match sources.json`);
	}
});

test('bundles carry no Pro code, claude.ai links or private paths', () => {
	for (const slug of Object.keys(DEMOS)) {
		const js = fs.readFileSync(path.join(ROOT, `${slug}.js`), 'utf8');
		assert.doesNotMatch(js, /claude\.ai|licen[cs]e key|\/home\/|-pro\b/i, slug);
	}
});

test('entries write user text with textContent only', () => {
	for (const slug of Object.keys(DEMOS)) {
		const ts = fs.readFileSync(path.join(ROOT, 'src', `${slug}.ts`), 'utf8');
		assert.doesNotMatch(ts, /innerHTML|insertAdjacentHTML|document\.write/, slug);
	}
});

test('pages: both languages, every id the script needs, no Pro or prices', () => {
	for (const slug of Object.keys(DEMOS)) {
		assert.ok(hasDemo(DEMOS[slug].product || slug));
		for (const lang of ['en', 'es']) {
			const h = renderDemo(slug, prod, lang);
			assert.equal((h.match(/<h1[ >]/g) || []).length, 1);
			assert.match(h, new RegExp(`<script src="/catalog/demos/${slug}\\.js" defer>`));
			assert.match(h, /id="in"/);
			// Every element the script asks for by id is in the page, in both languages.
			const entry = fs.readFileSync(path.join(ROOT, 'src', `${slug}.ts`), 'utf8');
			const ids = [...entry.matchAll(/\$(?:<[^>]+>)?\('([\w-]+)'\)/g)].map((m) => m[1]);
			assert.ok(ids.length > 1, slug);
			for (const id of ids) assert.match(h, new RegExp(`id="${id}"`), `${slug} ${lang}: #${id}`);
			if (!DEMOS[slug].product) assert.match(h, /id="(out|tree)"/);
			assert.match(h, /hreflang="(en|es)"/);
			assert.match(h, lang === 'es' ? /<a [^>]*hreflang="en"[^>]*>English<\/a>/ : /<a [^>]*hreflang="es"[^>]*>Español<\/a>/, 'the link to the other language is written in that language');
			assert.doesNotMatch(h, /\bpro\b|pricing|\$\s?\d+\s*(USD|\/)|claude\.ai/i);
			const title = /<title>([^<]+)<\/title>/.exec(h)[1];
			assert.ok(title.length <= 70, title);
			const d = /<meta name="description" content="([^"]*)"/.exec(h)[1];
			assert.ok(d.length >= 50 && d.length <= 200, `${slug} ${lang} description ${d.length}`);
		}
	}
});

test('a second demo of a product has its own address inside that product', () => {
	assert.equal(demoPath('text-format', 'en'), '/catalog/text-format/demo/');
	assert.equal(demoPath('same-fix', 'en'), '/catalog/text-format/same-fix/');
	assert.equal(demoPath('same-fix', 'es'), '/catalog/es/text-format/same-fix/');
	assert.deepEqual(demosOf('text-format'), ['same-fix', 'text-format']);
	assert.equal(hasDemo('same-fix'), false, 'a demo is not a product');
});

test('same-fix: each example marks a line that exists, and the correction changes it', () => {
	for (const lang of ['en', 'es']) {
		for (const [name, text, line, want] of DEMOS['same-fix'].examples[lang]) {
			const was = text.split('\n')[line - 1];
			assert.ok(was, name);
			assert.notEqual(was, want, name);
		}
	}
});
