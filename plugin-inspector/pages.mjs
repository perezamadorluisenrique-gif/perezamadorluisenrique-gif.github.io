#!/usr/bin/env node
// One static page per popular Obsidian community plugin, so a search for "obsidian <plugin>" can land
// on real facts: /plugin-inspector/p/<id>/. Runs in the daily deploy and is never committed.
//
//   node plugin-inspector/pages.mjs --out _site [--limit 500]
//
// Only facts from the directory files (downloads, rank, last release date, version downloads), each
// with the date of the data. No verdicts: the page never says a plugin is safe or unsafe.
// Text from the directory is HTML-escaped (esc) before it goes in; the pages run no script.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { head, footFor, esc, SITE } from '../catalog/build.mjs';
import * as guide from './abandoned.mjs';
import * as state from './state.mjs';
import * as broken from './broken.mjs';

const require = createRequire(import.meta.url);
const I = require('./inspect.js');
const { SAFE_ID } = require('./badges.js');

export const BASE = `${SITE}/plugin-inspector/p/`;
const OURS_AUTHOR = 'siulved54';
// Wording that reads as a verdict on safety. A plugin's own description is echoed on other plugins' pages, so a
// description that says "this plugin is dangerous" (a joke plugin does) is left out rather than quoted.
const BANNED = /\b(is|are|looks?|seems?|considered)\s+(safe|unsafe|trusted|dangerous|secure|insecure)\b/i;
const unescapeHtml = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const url = (id) => `${BASE}${encodeURIComponent(id)}/`;

export function renderPlugin(f, ctx) {
	const { title, description } = I.pageMeta(f);
	const canonical = url(f.id);
	const jsonld = [
		I.pageJsonLd(f, canonical),
		{
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Plugin Inspector', item: `${SITE}/plugin-inspector/` },
				{ '@type': 'ListItem', position: 2, name: 'Popular plugins', item: BASE },
				{ '@type': 'ListItem', position: 3, name: f.name, item: canonical },
			],
		},
	];
	let h = head({ title, description, canonical, image: `${SITE}/catalog/og-default.png`, jsonld });
	const link = (p) => (ctx.pageIds.has(p.id) ? `/plugin-inspector/p/${encodeURIComponent(p.id)}/` : `/plugin-inspector/?q=${encodeURIComponent(p.id)}`);
	h += `<nav class="crumbs" aria-label="Breadcrumb"><a href="/plugin-inspector/">Plugin Inspector</a> <span aria-hidden="true">/</span> <a href="/plugin-inspector/p/">Popular plugins</a></nav>
<p class="eyebrow">Obsidian community plugin</p>
<h1>${esc(f.name)}</h1>
<p class="lead">${esc(f.description)}${f.author ? ` By ${esc(f.author)}.` : ''}</p>
<section>
<h2>Downloads and rank</h2>
<ul class="facts">
<li><strong>${esc(I.formatNumber(f.downloads))}</strong> downloads in total</li>
<li>Rank <strong>#${f.rank}</strong> of ${esc(I.formatNumber(f.total))} plugins in the directory, by downloads</li>
${f.updated ? `<li>Last release on <strong>${esc(f.updated)}</strong>${f.release && f.release.days !== null ? ` (${esc(I.formatNumber(f.release.days))} days ago)` : ''}${f.latest ? `, version ${esc(f.latest)}` : ''}</li>` : ''}
${f.repo ? `<li>Source: <a href="https://github.com/${esc(f.repo)}" rel="noopener">github.com/${esc(f.repo)}</a></li>` : ''}
</ul>
<p class="note">Numbers come from the Obsidian community directory (community-plugin-stats.json) as of ${esc(f.asOf)}. They are download counts, not a recommendation.</p>
</section>
`;
	if (f.versions.length) {
		h += `<section>
<h2>Downloads by version</h2>
<div class="tablewrap"><table class="compare">
<thead><tr><th scope="col">Version</th><th scope="col">Downloads</th></tr></thead>
<tbody>
${f.versions.map((v) => `<tr><th scope="row">${esc(v.version)}</th><td>${esc(I.formatNumber(v.downloads))}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
`;
	}
	if (f.similar.length) {
		h += `<section>
<h2>Similar plugins</h2>
<ul class="related">
${f.similar.map((p) => `<li><a href="${link(p)}">${esc(p.name)}</a>${p.author ? ` by ${esc(p.author)}` : ''}: ${esc(I.clipText(p.description, 110))}</li>`).join('\n')}
</ul>
</section>
`;
	}
	if (f.release && f.release.days !== null && f.release.days >= I.STALE_DAYS) {
		h += `<section>
<h2>Maintained plugins that do the same</h2>
<p>The last release of ${esc(f.name)} is ${esc(I.formatNumber(f.release.days))} days old. That is a prompt to look, not a verdict: a small plugin can be finished and still work. ${f.alts.length ? 'These plugins do a similar job and have had a release in the last year:' : 'No similar plugin with a release in the last year turned up in the directory.'} See <a href="/plugin-inspector/abandoned/">how to tell if an Obsidian plugin is abandoned</a>.</p>
${f.alts.length ? `<ul class="related">
${f.alts.map((a) => `<li><a href="${link(a.plugin)}">${esc(a.plugin.name)}</a>${a.plugin.author ? ` by ${esc(a.plugin.author)}` : ''} (last release ${esc(a.lastRelease)}): ${esc(I.clipText(a.plugin.description, 110))}</li>`).join('\n')}
</ul>` : ''}
</section>
`;
	}
	if (f.ours.length) {
		h += `<section>
<h2>From the same author as this inspector</h2>
<ul class="related">
${f.ours.map((p) => `<li><a href="${link(p)}">${esc(p.name)}</a>: ${esc(I.clipText(p.description, 110))}</li>`).join('\n')}
</ul>
</section>
`;
	}
	h += `<section>
<h2>Check the plugin in detail</h2>
<p>The <a href="/plugin-inspector/?q=${encodeURIComponent(f.id)}">Plugin Inspector</a> adds a live release check for ${esc(f.name)}: manifest, release assets and README, read from its repository today. To see what changed in the plugins you already use before you update them, try <a href="/catalog/update-radar/">Update Radar</a>, a free Obsidian plugin.</p>
</section>
`;
	return h + footFor('en');
}

export function renderIndex(rows, asOf) {
	const title = 'Most downloaded Obsidian plugins: stats and similar plugins';
	const description = `Downloads, rank and version history for the ${rows.length} most downloaded Obsidian community plugins, from the official directory as of ${asOf}.`;
	const jsonld = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: title,
		url: BASE,
		inLanguage: 'en',
	};
	let h = head({ title, description, canonical: BASE, image: `${SITE}/catalog/og-default.png`, jsonld });
	h += `<nav class="crumbs" aria-label="Breadcrumb"><a href="/plugin-inspector/">Plugin Inspector</a></nav>
<h1>Most downloaded Obsidian plugins</h1>
<p class="lead">Downloads, rank and version history of the ${rows.length} most downloaded community plugins. Data from the official directory as of ${esc(asOf)}. For any other plugin, use the <a href="/plugin-inspector/">Plugin Inspector</a>. Relying on a plugin that has not had a release in a while? Read <a href="/plugin-inspector/abandoned/">how to tell if an Obsidian plugin is abandoned</a>, or the <a href="/plugin-inspector/state-2026/">State of Obsidian plugins report</a>.</p>
<ol class="related">
${rows.map((r) => `<li><a href="/plugin-inspector/p/${encodeURIComponent(r.plugin.id)}/">${esc(r.plugin.name)}</a>: ${esc(I.formatNumber(r.downloads))} downloads</li>`).join('\n')}
</ol>
`;
	return h + footFor('en');
}

export function renderSitemap(urls, date) {
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}

// Writes the pages, the index and p/sitemap.xml under <out>/plugin-inspector/p/. Returns the page count.
// `guide`, when given, is {rows, total} from abandoned.mjs buildRows: its two pages are written and listed in the sitemap.
export function generate({ plugins, stats, out, limit = 500, now = Date.now(), date = new Date(now).toISOString().slice(0, 10), guide: guideData = null, state: stateReport = null }) {
	plugins = plugins.map((p) => (BANNED.test(String(p.description || '')) ? { ...p, description: '' } : p));
	const rk = I.ranks(stats);
	const top = I.topPlugins(plugins, stats, limit, SAFE_ID);
	const ids = new Set(top.map((r) => r.plugin.id));
	const ours = plugins.filter((p) => String(p.author || '').toLowerCase() === OURS_AUTHOR);
	const root = path.join(out, 'plugin-inspector', 'p');
	fs.mkdirSync(root, { recursive: true });
	const urls = [BASE];
	for (const r of top) {
		const f = I.pageFacts(r.plugin, plugins, stats, rk, date);
		f.release = I.releaseAge(r.plugin.id, stats, now);
		f.alts = f.release.days !== null && f.release.days >= I.STALE_DAYS ? I.maintainedAlternatives(r.plugin, plugins, stats, now, { limit: 3, safeId: SAFE_ID }) : [];
		// Our own plugins that are about the same thing, if the similarity finds any, never the plugin itself.
		const simIds = new Set(f.similar.map((p) => p.id));
		f.ours = I.similar(r.plugin, ours, 3, stats).map((x) => x.plugin).filter((p) => p.id !== r.plugin.id && !simIds.has(p.id));
		const dir = path.join(root, r.plugin.id);
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(path.join(dir, 'index.html'), renderPlugin(f, { pageIds: ids }));
		urls.push(url(r.plugin.id));
	}
	fs.writeFileSync(path.join(root, 'index.html'), renderIndex(top, date));
	if (guideData) urls.push(...guide.writePages({ out, data: { ...guideData, asOf: date, pageIds: ids } }));
	if (stateReport) urls.push(...state.writePages({ out, report: stateReport }));
	urls.push(...broken.writePages({ out }));
	fs.writeFileSync(path.join(root, 'sitemap.xml'), renderSitemap(urls, date));
	// robots.txt is written by the catalog build; a second Sitemap line points crawlers at ours.
	const robots = path.join(out, 'robots.txt');
	const line = `Sitemap: ${BASE}sitemap.xml`;
	if (fs.existsSync(robots)) {
		const t = fs.readFileSync(robots, 'utf8');
		if (!t.includes(line)) fs.writeFileSync(robots, t.replace(/\n*$/, '\n') + line + '\n');
	}
	return top.length;
}

// Same static checks as catalog/build.mjs: what a crawler or Lighthouse would flag.
export function validate(out, stateReport = null) {
	const errs = [];
	const root = path.join(out, 'plugin-inspector', 'p');
	const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
	const files = [path.join(root, 'index.html')];
	for (const d of fs.readdirSync(root, { withFileTypes: true })) if (d.isDirectory()) files.push(path.join(root, d.name, 'index.html'));
	for (const p of files) {
		const rel = path.relative(out, p);
		const h = fs.readFileSync(p, 'utf8');
		const need = (ok, msg) => ok || errs.push(`${rel}: ${msg}`);
		const title = /<title>([^<]+)<\/title>/.exec(h);
		need(title && unescapeHtml(title[1]).length <= 70, 'title missing or over 70 chars');
		const d = /<meta name="description" content="([^"]*)"/.exec(h);
		need(d && unescapeHtml(d[1]).length >= 50 && unescapeHtml(d[1]).length <= 200, 'description missing or not 50-200 chars');
		need((h.match(/<h1[ >]/g) || []).length === 1, 'needs exactly one h1');
		for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) need(h.includes(`property="${k}"`), `missing ${k}`);
		const can = /rel="canonical" href="([^"]+)"/.exec(h);
		need(can && sitemap.includes(`<loc>${can[1]}</loc>`), 'canonical not in sitemap');
		for (const m of h.matchAll(/<img\b[^>]*>/g)) need(/\balt="/.test(m[0]), 'img without alt');
		for (const m of h.matchAll(/application\/ld\+json">([\s\S]*?)<\/script>/g)) {
			try {
				JSON.parse(m[1]);
			} catch {
				errs.push(`${rel}: invalid JSON-LD`);
			}
		}
		need(!/<script(?![^>]*ld\+json)/.test(h), 'unexpected script');
		need(!BANNED.test(h.replace(/<[^>]+>/g, ' ')), 'verdict wording (safe/unsafe)');
	}
	const guideFiles = [path.join(out, 'plugin-inspector', 'abandoned', 'index.html'), path.join(out, 'plugin-inspector', 'es', 'abandonados', 'index.html')];
	if (guideFiles.some((g) => fs.existsSync(g))) errs.push(...guide.validate(out, sitemap));
	const stateFiles = [path.join(out, 'plugin-inspector', 'state-2026', 'index.html'), path.join(out, 'plugin-inspector', 'es', 'estado-2026', 'index.html')];
	const hasState = stateFiles.some((g) => fs.existsSync(g));
	if (hasState) errs.push(...state.validate(out, sitemap, stateReport));
	errs.push(...broken.validate(out, sitemap));
	return { pages: files.length + 2 + (guideFiles.some((g) => fs.existsSync(g)) ? 2 : 0) + (hasState ? 2 : 0), errors: errs };
}

async function main(argv) {
	const arg = (n, d) => {
		const i = argv.indexOf(n);
		return i >= 0 ? argv[i + 1] : d;
	};
	const out = arg('--out');
	if (!out) {
		console.error('Usage: pages.mjs --out <dir> [--limit 500] [--min n] [--no-guide]');
		return 2;
	}
	const get = async (f) => {
		const r = await fetch(I.DIRECTORY + f);
		if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
		return r.json();
	};
	const [plugins, stats, themes] = await Promise.all([get('community-plugins.json'), get('community-plugin-stats.json'), get('community-css-themes.json')]);
	const now = Date.now();
	let guideData = null;
	if (!argv.includes('--no-guide')) {
		const optout = JSON.parse(fs.readFileSync(fileURLToPath(new URL('./optout.json', import.meta.url)), 'utf8'));
		guideData = guide.buildRows({ plugins, stats, now, optout, safeId: SAFE_ID });
		const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
		await guide.addArchived(guideData.rows, { token });
		const unknown = guideData.rows.filter((r) => r.archived === undefined).length;
		if (unknown) console.log(`guide: ${unknown} of ${guideData.rows.length} repositories could not be read from GitHub`);
	}
	let stateReport = null;
	if (!argv.includes('--no-state')) {
		const baseline = await state.fetchBaseline({ token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN });
		if (!baseline) console.log('state: no snapshot from the start of the year; new and growth sections left out');
		stateReport = state.computeReport({ plugins, stats, themes, baseline, now });
	}
	const n = generate({ plugins, stats, out: path.resolve(out), limit: Number(arg('--limit', 500)), now, guide: guideData, state: stateReport });
	const v = validate(path.resolve(out), stateReport);
	console.log(`plugin pages: ${n} written, ${v.pages} validated, ${v.errors.length} problems`);
	for (const e of v.errors.slice(0, 30)) console.log('  ' + e);
	return v.errors.length || n < Number(arg('--min', 1)) ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => (console.error(e.message), process.exit(1)));
