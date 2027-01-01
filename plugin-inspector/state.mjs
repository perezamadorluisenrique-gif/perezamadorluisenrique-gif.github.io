// "State of Obsidian Plugins 2026": a yearly report built from the directory files, English at
// /plugin-inspector/state-2026/ and Spanish at /plugin-inspector/es/estado-2026/. Generated in the deploy by
// pages.mjs and never committed.
//
// Facts only. Every figure comes from the data given to computeReport(); the hand-written text below has no
// digits except the year (test/state.test.js fails on any number the data does not hold). A plugin with no
// recent release can be finished, not abandoned: the page says so and never rates a plugin.
// Sections that need an earlier snapshot of the directory (new in the year, growth) appear only when one is given.
// Charts are static SVG, no script. Text from the directory is HTML-escaped before it goes in.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { head, footFor, esc, SITE } from '../catalog/build.mjs';
import { fmtDate, fmtNum } from '../catalog/i18n.mjs';

const require = createRequire(import.meta.url);
const I = require('./inspect.js');

export const YEAR = 2026;
export const URLS = {
	en: `${SITE}/plugin-inspector/state-2026/`,
	es: `${SITE}/plugin-inspector/es/estado-2026/`,
};
const DAY = 86400000;
const CUTS = [
	['m6', 183],
	['m12', 365],
	['m24', 730],
];

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const safe = (id) => /^[a-z0-9][a-z0-9._-]{0,99}$/.test(String(id));

// Pure: the directory files in, the figures out. `baseline` ({plugins, stats, themes, date}) is the same three files
// from an earlier day (the start of the year); without it there are no new-in-the-year or growth figures.
export function computeReport({ plugins, stats, themes = [], baseline = null, now, date = new Date(now).toISOString().slice(0, 10) }) {
	const live = plugins.filter((p) => p && stats[p.id]);
	const total = live.length;
	const rows = live.map((p) => ({ plugin: p, downloads: stats[p.id].downloads || 0, updated: stats[p.id].updated || 0 }));
	const dated = rows.filter((r) => r.updated > 0);
	const r = {
		year: YEAR,
		asOf: date,
		plugins: plugins.length,
		withStats: total,
		themes: themes.length,
		totalDownloads: rows.reduce((s, x) => s + x.downloads, 0),
		dated: dated.length,
		stale: {},
		byYear: [],
		top: [],
		baseline: null,
	};
	for (const [k, days] of CUTS) {
		const n = dated.filter((x) => (now - x.updated) / DAY >= days).length;
		r.stale[k] = { count: n, pct: pct(n, dated.length) };
	}
	const years = new Map();
	for (const x of dated) {
		const y = new Date(x.updated).getUTCFullYear();
		years.set(y, (years.get(y) || 0) + 1);
	}
	r.byYear = [...years.entries()].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({ year, count, pct: pct(count, dated.length) }));
	r.top = rows
		.filter((x) => safe(x.plugin.id))
		.sort((a, b) => b.downloads - a.downloads)
		.slice(0, 10)
		.map((x) => ({ id: x.plugin.id, name: x.plugin.name, downloads: x.downloads }));
	if (baseline) {
		const ids = new Set(baseline.plugins.map((p) => p.id));
		const tids = new Set((baseline.themes || []).map((t) => t.name));
		const newPlugins = plugins.filter((p) => !ids.has(p.id));
		const growth = live
			.filter((p) => safe(p.id) && baseline.stats[p.id])
			.map((p) => ({ id: p.id, name: p.name, before: baseline.stats[p.id].downloads || 0, now: stats[p.id].downloads || 0 }))
			.map((g) => ({ ...g, gain: g.now - g.before }));
		r.baseline = {
			date: baseline.date,
			newPlugins: newPlugins.length,
			newThemes: themes.filter((t) => !tids.has(t.name)).length,
			newDownloads: newPlugins.reduce((s, p) => s + ((stats[p.id] && stats[p.id].downloads) || 0), 0),
			gainTotal: growth.reduce((s, g) => s + g.gain, 0),
			absolute: [...growth].sort((a, b) => b.gain - a.gain).slice(0, 20),
			relative: growth
				.filter((g) => g.before >= 1000 && g.gain > 0)
				.map((g) => ({ ...g, rel: Math.round((g.gain / g.before) * 100) }))
				.sort((a, b) => b.rel - a.rel)
				.slice(0, 20),
		};
	}
	return r;
}

const S = {
	en: {
		title: `State of Obsidian plugins ${YEAR}: a data report`,
		desc: (n, d) => `${n} community plugins by last release, downloads and growth, from the official directory as of ${d}. Facts only, no ratings.`,
		eyebrow: 'Report',
		h1: `State of Obsidian plugins ${YEAR}`,
		lead: (r, d) => `${fmtNum(r.plugins)} community plugins and ${fmtNum(r.themes)} themes, with ${fmtNum(r.totalDownloads)} downloads in total. Every figure on this page is computed from the files of the official Obsidian directory as of ${d}.`,
		key: 'A plugin with no recent release can be finished, not abandoned: it is a prompt to look, not a verdict.',
		numsH: 'The directory in numbers',
		nums: [
			['plugins', 'community plugins in the directory'],
			['themes', 'community themes'],
			['totalDownloads', 'downloads of plugins, in total'],
		],
		newH: (y) => `New in ${y}`,
		newP: (b, y, d) => `Compared with the directory as of ${d}: ${fmtNum(b.newPlugins)} plugins and ${fmtNum(b.newThemes)} themes were added during ${y}. Those new plugins add up to ${fmtNum(b.newDownloads)} downloads, and all plugins together gained ${fmtNum(b.gainTotal)} downloads since that day.`,
		staleH: 'How long since the last release',
		staleP: (r) => `Of the ${fmtNum(r.dated)} plugins with a release date, ${r.stale.m6.pct}% have had no release in six months (${fmtNum(r.stale.m6.count)}), ${r.stale.m12.pct}% none in twelve months (${fmtNum(r.stale.m12.count)}) and ${r.stale.m24.pct}% none in two years (${fmtNum(r.stale.m24.count)}).`,
		staleNote: 'Many small plugins do one thing and are finished. Read how to tell if a plugin is abandoned:',
		staleLink: 'the guide',
		cols6: ['No release in six months', 'No release in twelve months', 'No release in two years'],
		chart1: 'Plugins by year of their last release',
		chart2: 'Share of plugins with no release for six, twelve and twenty-four months',
		chart3: 'The ten most downloaded plugins',
		yearH: 'Year of the last release',
		topH: 'Most downloaded plugins',
		growthH: 'Fastest growth',
		absH: 'Top twenty by downloads gained',
		relH: 'Top twenty by relative growth',
		relNote: 'Only plugins that already had one thousand downloads at the start.',
		gcols: ['Plugin', 'Before', 'Now', 'Gained'],
		rcols: ['Plugin', 'Before', 'Now', 'Growth'],
		since: (d) => `Growth is measured against the directory as of ${d}.`,
		sourcesH: 'Where the numbers come from',
		sources: (d, b) => `community-plugins.json, community-plugin-stats.json and community-css-themes.json from the obsidianmd/obsidian-releases repository as of ${d}${b ? `; the earlier snapshot is from ${b}` : ''}. Release dates are the last release date in the stats file. Downloads include updates. Nothing on this page rates any plugin as safe or unsafe.`,
		inspector: 'Plugin Inspector',
		popular: 'Popular plugins',
		crumbs: 'Plugin Inspector',
		tableCap: 'Data table',
		unit: 'plugins',
		dl: 'downloads',
	},
	es: {
		title: `Estado de los plugins de Obsidian ${YEAR}: informe`,
		desc: (n, d) => `${n} plugins de la comunidad según su última versión, descargas y crecimiento, del directorio oficial a ${d}. Solo hechos, sin valoraciones.`,
		eyebrow: 'Informe',
		h1: `Estado de los plugins de Obsidian ${YEAR}`,
		lead: (r, d) => `${fmtNum(r.plugins, 'es')} plugins de la comunidad y ${fmtNum(r.themes, 'es')} temas, con ${fmtNum(r.totalDownloads, 'es')} descargas en total. Todas las cifras de esta página se calculan con los archivos del directorio oficial de Obsidian a ${d}.`,
		key: 'Un plugin sin versión reciente puede estar terminado, no abandonado: es un aviso para mirar, no un veredicto.',
		numsH: 'El directorio en cifras',
		nums: [
			['plugins', 'plugins de la comunidad en el directorio'],
			['themes', 'temas de la comunidad'],
			['totalDownloads', 'descargas de plugins en total'],
		],
		newH: (y) => `Novedades de ${y}`,
		newP: (b, y, d) => `Comparado con el directorio a ${d}: se añadieron ${fmtNum(b.newPlugins, 'es')} plugins y ${fmtNum(b.newThemes, 'es')} temas durante ${y}. Esos plugins nuevos suman ${fmtNum(b.newDownloads, 'es')} descargas, y todos los plugins juntos ganaron ${fmtNum(b.gainTotal, 'es')} descargas desde ese día.`,
		staleH: 'Cuánto hace de la última versión',
		staleP: (r) => `De los ${fmtNum(r.dated, 'es')} plugins con fecha de versión, el ${r.stale.m6.pct}% no ha publicado en seis meses (${fmtNum(r.stale.m6.count, 'es')}), el ${r.stale.m12.pct}% en doce meses (${fmtNum(r.stale.m12.count, 'es')}) y el ${r.stale.m24.pct}% en dos años (${fmtNum(r.stale.m24.count, 'es')}).`,
		staleNote: 'Muchos plugins pequeños hacen una sola cosa y están terminados. Lee cómo saber si un plugin está abandonado:',
		staleLink: 'la guía',
		cols6: ['Sin versión en seis meses', 'Sin versión en doce meses', 'Sin versión en dos años'],
		chart1: 'Plugins por año de su última versión',
		chart2: 'Porcentaje de plugins sin versión en seis, doce y veinticuatro meses',
		chart3: 'Los diez plugins más descargados',
		yearH: 'Año de la última versión',
		topH: 'Plugins más descargados',
		growthH: 'Mayor crecimiento',
		absH: 'Los veinte con más descargas ganadas',
		relH: 'Los veinte con mayor crecimiento relativo',
		relNote: 'Solo plugins que ya tenían mil descargas al empezar.',
		gcols: ['Plugin', 'Antes', 'Ahora', 'Ganadas'],
		rcols: ['Plugin', 'Antes', 'Ahora', 'Crecimiento'],
		since: (d) => `El crecimiento se mide contra el directorio a ${d}.`,
		sourcesH: 'De dónde salen las cifras',
		sources: (d, b) => `community-plugins.json, community-plugin-stats.json y community-css-themes.json del repositorio obsidianmd/obsidian-releases a ${d}${b ? `; la foto anterior es del ${b}` : ''}. La fecha de versión es la última que consta en el archivo de estadísticas. Las descargas incluyen actualizaciones. Nada en esta página califica a un plugin de seguro o inseguro.`,
		inspector: 'Plugin Inspector',
		popular: 'Plugins populares',
		crumbs: 'Plugin Inspector',
		tableCap: 'Tabla de datos',
		unit: 'plugins',
		dl: 'descargas',
	},
};

const guideUrl = (lang) => (lang === 'en' ? '/plugin-inspector/abandoned/' : '/plugin-inspector/es/abandonados/');

// ---- Static SVG charts: bars, no script. Numbers in the labels are the report's own. ----
function barChart({ label, items, lang, w = 640, fmt }) {
	const rowH = 28;
	const left = 190;
	const h = items.length * rowH + 8;
	const max = Math.max(1, ...items.map((i) => i.value));
	const bars = items
		.map((i, k) => {
			const bw = Math.max(1, Math.round(((w - left - 90) * i.value) / max));
			const y = k * rowH + 4;
			return `<text x="${left - 8}" y="${y + 17}" text-anchor="end" font-size="13" fill="currentColor">${esc(i.label)}</text><rect x="${left}" y="${y + 3}" width="${bw}" height="18" rx="3" fill="#1d4ed8"/><text x="${left + bw + 6}" y="${y + 17}" font-size="13" fill="currentColor">${esc(fmt(i))}</text>`;
		})
		.join('');
	return `<figure class="chart"><svg role="img" aria-label="${esc(label)}" viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;height:auto"><title>${esc(label)}</title>${bars}</svg><figcaption>${esc(label)}</figcaption></figure>`;
}

const table = (cols, rows) => `<div class="tablewrap"><table class="compare">
<thead><tr>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
<tbody>
${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`;

const pluginLink = (p) => `<a href="/plugin-inspector/p/${encodeURIComponent(p.id)}/">${esc(p.name)}</a>`;

export function render(lang, r) {
	const t = S[lang];
	const n = (v) => fmtNum(v, lang);
	const asOf = fmtDate(Date.parse(r.asOf), lang);
	const canonical = URLS[lang];
	const other = lang === 'en' ? 'es' : 'en';
	const dataset = {
		'@context': 'https://schema.org',
		'@type': 'Dataset',
		name: t.title,
		description: t.desc(n(r.plugins), r.asOf),
		url: canonical,
		inLanguage: lang,
		dateModified: r.asOf,
		isAccessibleForFree: true,
		creator: { '@type': 'Organization', name: 'Hidden Problems Lab', url: `${SITE}/` },
		license: 'https://creativecommons.org/publicdomain/zero/1.0/',
		distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: 'https://raw.githubusercontent.com/obsidianmd/obsidian-releases/HEAD/community-plugin-stats.json' }],
		variableMeasured: ['downloads', 'last release date'],
	};
	const article = { '@context': 'https://schema.org', '@type': 'Article', headline: t.h1, inLanguage: lang, dateModified: r.asOf, mainEntityOfPage: canonical, author: { '@type': 'Organization', name: 'Hidden Problems Lab' } };
	let h = head({ title: t.title, description: t.desc(n(r.plugins), r.asOf), canonical, image: `${SITE}/catalog/og-default.png`, jsonld: [article, dataset], lang, alts: [{ lang: other, url: URLS[other] }] });
	h += `<nav class="crumbs" aria-label="Breadcrumb"><a href="/plugin-inspector/">${esc(t.crumbs)}</a></nav>
<p class="eyebrow">${esc(t.eyebrow)}</p>
<h1>${esc(t.h1)}</h1>
<p class="lead">${esc(t.lead(r, asOf))}</p>
<p class="note">${esc(t.key)}</p>
<section>
<h2>${esc(t.numsH)}</h2>
<ul class="facts">
${t.nums.map(([k, label]) => `<li><strong>${esc(n(r[k]))}</strong> ${esc(label)}</li>`).join('\n')}
</ul>
</section>
`;
	if (r.baseline) {
		h += `<section>
<h2>${esc(t.newH(r.year))}</h2>
<p>${esc(t.newP(r.baseline, r.year, fmtDate(Date.parse(r.baseline.date), lang)))}</p>
</section>
`;
	}
	h += `<section>
<h2>${esc(t.staleH)}</h2>
<p>${esc(t.staleP(r))}</p>
${barChart({ label: t.chart2, lang, fmt: (i) => `${i.pct}%`, items: CUTS.map(([k], i) => ({ label: t.cols6[i], value: r.stale[k].pct, pct: r.stale[k].pct })) })}
<p>${esc(t.staleNote)} <a href="${guideUrl(lang)}">${esc(t.staleLink)}</a>.</p>
<h3>${esc(t.yearH)}</h3>
${barChart({ label: t.chart1, lang, fmt: (i) => `${n(i.count)} (${i.pct}%)`, items: r.byYear.map((y) => ({ label: String(y.year), value: y.count, count: y.count, pct: y.pct })) })}
</section>
<section>
<h2>${esc(t.topH)}</h2>
${barChart({ label: t.chart3, lang, fmt: (i) => n(i.value), items: r.top.map((p) => ({ label: p.name.length > 24 ? p.name.slice(0, 23) + '…' : p.name, value: p.downloads })) })}
${table([t.gcols[0], t.dl], r.top.map((p) => [pluginLink(p), n(p.downloads)]))}
</section>
`;
	if (r.baseline) {
		const b = r.baseline;
		h += `<section>
<h2>${esc(t.growthH)}</h2>
<p>${esc(t.since(fmtDate(Date.parse(b.date), lang)))}</p>
<h3>${esc(t.absH)}</h3>
${table(t.gcols, b.absolute.map((g) => [pluginLink(g), n(g.before), n(g.now), n(g.gain)]))}
<h3>${esc(t.relH)}</h3>
<p>${esc(t.relNote)}</p>
${table(t.rcols, b.relative.map((g) => [pluginLink(g), n(g.before), n(g.now), `${n(g.rel)}%`]))}
</section>
`;
	}
	h += `<section>
<h2>${esc(t.sourcesH)}</h2>
<p>${esc(t.sources(asOf, r.baseline ? fmtDate(Date.parse(r.baseline.date), lang) : ''))}</p>
</section>
`;
	return h + footFor(lang);
}

// Every number written in the page's text must be one the report holds (formatted for the language), a year or a date.
export function unsupportedNumbers(html, r, lang) {
	const ok = new Set([String(r.year)]);
	const add = (v) => {
		if (typeof v === 'number') {
			ok.add(String(v));
			ok.add(fmtNum(v, lang));
		} else if (typeof v === 'string') (v.match(/\d+/g) || []).forEach((d) => ok.add(d));
		else if (v && typeof v === 'object') Object.values(v).forEach(add);
	};
	add(r);
	for (const d of String(r.asOf).split('-')) ok.add(String(Number(d)));
	if (r.baseline) for (const d of String(r.baseline.date).split('-')) ok.add(String(Number(d)));
	const text = html
		.replace(/<script[\s\S]*?<\/script>/g, ' ')
		.replace(/<head>[\s\S]*?<\/head>/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&[a-z#0-9]+;/g, ' ');
	const bad = [];
	for (const m of text.matchAll(/\d[\d.,]*\d|\d/g)) {
		const tok = m[0];
		if (!ok.has(tok) && !tok.split(/[.,]/).every((p) => ok.has(p) || ok.has(String(Number(p))))) bad.push(tok);
		else if (!ok.has(tok) && /[.,]/.test(tok) && !ok.has(tok)) bad.push(tok);
	}
	return [...new Set(bad)];
}

export function writePages({ out, report }) {
	const written = [];
	for (const lang of ['en', 'es']) {
		const dir = path.join(out, 'plugin-inspector', ...(lang === 'en' ? ['state-2026'] : ['es', 'estado-2026']));
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(path.join(dir, 'index.html'), render(lang, report));
		written.push(URLS[lang]);
	}
	return written;
}

const BANNED = /\b(is|are|looks?|seems?|considered|es|son|parece)\s+(safe|unsafe|trusted|dangerous|secure|insecure|seguro|inseguro|peligroso)\b/i;

export function validate(out, sitemapText, report) {
	const errs = [];
	for (const lang of ['en', 'es']) {
		const file = path.join(out, 'plugin-inspector', ...(lang === 'en' ? ['state-2026'] : ['es', 'estado-2026']), 'index.html');
		const rel = path.relative(out, file);
		if (!fs.existsSync(file)) {
			errs.push(`${rel}: missing`);
			continue;
		}
		const h = fs.readFileSync(file, 'utf8');
		const need = (ok, msg) => ok || errs.push(`${rel}: ${msg}`);
		const title = /<title>([^<]+)<\/title>/.exec(h);
		need(title && title[1].replace(/&[a-z#0-9]+;/g, 'x').length <= 70, 'title missing or over 70 chars');
		const d = /<meta name="description" content="([^"]*)"/.exec(h);
		need(d && d[1].length >= 50 && d[1].length <= 200, 'description missing or not 50-200 chars');
		need((h.match(/<h1[ >]/g) || []).length === 1, 'needs exactly one h1');
		for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) need(h.includes(`property="${k}"`), `missing ${k}`);
		const can = /rel="canonical" href="([^"]+)"/.exec(h);
		need(can && can[1] === URLS[lang], 'canonical wrong');
		if (sitemapText) need(can && sitemapText.includes(`<loc>${can[1]}</loc>`), 'canonical not in sitemap');
		need(h.includes(`hreflang="${lang === 'en' ? 'es' : 'en'}" href="${URLS[lang === 'en' ? 'es' : 'en']}"`), 'missing hreflang pair');
		need(h.includes('"@type":"Dataset"'), 'missing Dataset JSON-LD');
		for (const m of h.matchAll(/application\/ld\+json">([\s\S]*?)<\/script>/g)) {
			try {
				JSON.parse(m[1]);
			} catch {
				errs.push(`${rel}: invalid JSON-LD`);
			}
		}
		need(!/<script(?![^>]*ld\+json)/.test(h), 'unexpected script');
		need((h.match(/<svg\b/g) || []).length >= 3, 'fewer than three charts');
		need(!BANNED.test(h.replace(/<[^>]+>/g, ' ')), 'verdict wording');
		need(!/\bPro\b/.test(h.replace(/<[^>]+>/g, ' ')), 'mentions Pro');
		if (report) need(unsupportedNumbers(h, report, lang).length === 0, `numbers not in the data: ${unsupportedNumbers(h, report, lang).join(', ')}`);
	}
	return errs;
}

// The directory files as of the first day of the year, from the commit history of obsidian-releases (needs the
// GitHub API; a token avoids the anonymous rate limit). Returns null when it cannot be read: the report then
// leaves out new-in-the-year and growth rather than guess.
export async function fetchBaseline({ year = YEAR, token, fetchFn = fetch } = {}) {
	const H = { Accept: 'application/vnd.github+json', 'User-Agent': 'plugin-inspector-build', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
	try {
		const files = {};
		for (const f of ['community-plugins.json', 'community-plugin-stats.json', 'community-css-themes.json']) {
			const c = await fetchFn(`https://api.github.com/repos/obsidianmd/obsidian-releases/commits?path=${f}&until=${year}-01-01T00:00:00Z&per_page=1`, { headers: H });
			if (!c.ok) return null;
			const sha = (await c.json())[0]?.sha;
			if (!sha) return null;
			const raw = await fetchFn(`https://raw.githubusercontent.com/obsidianmd/obsidian-releases/${sha}/${f}`);
			if (!raw.ok) return null;
			files[f] = await raw.json();
		}
		return { plugins: files['community-plugins.json'], stats: files['community-plugin-stats.json'], themes: files['community-css-themes.json'], date: `${year}-01-01` };
	} catch {
		return null;
	}
}
