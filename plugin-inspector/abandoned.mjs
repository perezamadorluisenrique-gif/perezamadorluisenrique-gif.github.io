// "How to tell if an Obsidian plugin is abandoned": a guide, a checker for your own plugin list and a live list of
// popular plugins whose last release is two years old or more. English at /plugin-inspector/abandoned/ and
// Spanish at /plugin-inspector/es/abandonados/. Generated in the deploy by pages.mjs and never committed.
//
// Facts only: dates and counts from the directory files, each with the date of the data. A plugin with no
// recent release can be finished, not abandoned; the page says so and never gives a verdict on one plugin.
// Every figure comes from the data given to render(); the hand-written text below has no digits
// (test/abandoned.test.js checks both). Text from the directory is HTML-escaped before it goes in.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { head, footFor, esc, SITE } from '../catalog/build.mjs';
import { fmtDate, fmtNum } from '../catalog/i18n.mjs';

const require = createRequire(import.meta.url);
const I = require('./inspect.js');

export const URLS = {
	en: `${SITE}/plugin-inspector/abandoned/`,
	es: `${SITE}/plugin-inspector/es/abandonados/`,
};
export const UPDATE_RADAR_URL = 'https://community.obsidian.md/plugins/update-radar';
export const UPDATE_RADAR_DEEP = 'obsidian://show-plugin?id=update-radar';
export const KEY_PHRASE = 'A plugin with no recent release can be finished, not abandoned: it is a prompt to look, not a verdict.';

// All the hand-written text. No digits: figures come from the data.
export const S = {
	en: {
		title: 'How to tell if an Obsidian plugin is abandoned',
		desc: (n, d) => `Six signs to check before you rely on a community plugin, a checker for your own plugin list and ${n} popular plugins with no release in two years, from the directory as of ${d}.`,
		eyebrow: 'Guide',
		h1: 'How to tell if an Obsidian plugin is abandoned',
		lead: (total, asOf) => `Plugins that stop getting releases are one of the quiet risks of a vault: they keep working until an Obsidian update breaks them. Here are the signs worth checking, a checker for the plugins you have, and a list of the ${total} most downloaded plugins whose last release is two years old or more (directory data as of ${asOf}).`,
		key: KEY_PHRASE,
		signsH: 'Six signs to look at',
		signsLead: 'No single sign decides it. Look at two or three together.',
		signs: [
			['Date of the last release', 'Open the plugin’s Releases page on GitHub, or its page in the Plugin Inspector. A long gap is a reason to look further, not an answer: some plugins are small and finished.'],
			['Archived repository', 'GitHub shows a banner at the top of the repository when the author has archived it. An archived repository takes no more changes from its author.'],
			['Issues and pull requests with no reply', 'On the Issues tab, sort by recently updated. Bug reports that sit for a long time with no answer from the author tell you more than the date alone.'],
			['Removed from the directory', 'The directory keeps a list of removed plugins with the reason (community-plugins-removed.json in the obsidian-releases repository). The checker below reads it.'],
			['Asks for a different Obsidian version than yours', 'Read minAppVersion in the manifest of the latest release. A plugin that needs a much older or much newer app than the one you run may not match your setup.'],
			['Forks with recent releases', 'On the repository’s Forks page, a fork that publishes new releases often means the community moved on to it. Check that the fork is listed in the directory before you switch.'],
		],
		checkH: 'Check all your plugins',
		checkLead: 'Your list of installed community plugins is the file community-plugins.json inside the .obsidian folder of your vault. Paste its contents here, or type plugin ids separated by commas or lines.',
		checkLabel: 'Plugin ids or the contents of community-plugins.json',
		checkBtn: 'Check my plugins',
		checkPrivacy: 'This runs in your browser. The only requests are three public files from the Obsidian directory on GitHub; your list is never sent anywhere.',
		checkNoJs: 'The checker needs JavaScript. The list below works without it.',
		listH: 'Popular plugins with no release in two years',
		listLead: (shown, total, asOf) => `The ${shown} most downloaded of the ${total} directory plugins with at least one thousand downloads whose last release is two years old or more, as of ${asOf}. It is a list of prompts to look, not of verdicts: some of these plugins are finished and still work well.`,
		cols: ['Plugin', 'Downloads', 'Last release', 'Repository', 'Maintained plugins that do the same'],
		daysAgo: (n) => `${fmtNum(n)} days ago`,
		archived: 'Archived',
		notArchived: 'Not archived',
		unknown: 'Not checked',
		none: 'None found',
		listNote: 'The repository column was read from GitHub when this page was built. Maintained means a release in the last year.',
		optout: 'Author of a listed plugin? Open an issue in the site’s repository and it comes off the list.',
		optoutLink: 'Open an issue',
		radarH: 'Get these checks inside Obsidian',
		radarP: 'Get these checks inside Obsidian, for every plugin you have, automatically:',
		radarLink: 'Update Radar (free)',
		radarOpen: 'Open it in Obsidian',
		faqH: 'Questions',
		faq: [
			['How long without a release means a plugin is abandoned?', 'There is no fixed number. This page lists plugins whose last release is two years old or more because that is long enough to be worth a look. A small plugin that does one thing can be finished and still work.'],
			['Where is the list of plugins I have installed?', 'In your vault, in the file .obsidian/community-plugins.json. Obsidian keeps the ids of your enabled community plugins there. Paste its contents into the checker above.'],
			['What if a plugin I use was removed from the directory?', 'The files stay in your vault, but the directory no longer offers the plugin for new installs or updates. The reason is in the removed list, and the checker shows it next to the plugin.'],
		],
		sourcesH: 'Where the numbers come from',
		sources: (asOf) => `Downloads and release dates come from the Obsidian community directory files (community-plugin-stats.json, community-plugins.json and community-plugins-removed.json) as of ${asOf}. Nothing on this page rates any plugin as safe or unsafe.`,
		inspectorLink: 'Plugin Inspector',
		tagsOf: { listed: 'In the directory', removed: 'Removed from the directory', 'not-listed': 'Not in the directory' },
		crumbs: 'Plugin Inspector',
	},
	es: {
		title: 'Cómo saber si un plugin de Obsidian está abandonado',
		desc: (n, d) => `Seis señales para revisar antes de depender de un plugin, un comprobador para tu lista y ${n} plugins populares sin versión en dos años (directorio a ${d}).`,
		eyebrow: 'Guía',
		h1: 'Cómo saber si un plugin de Obsidian está abandonado',
		lead: (total, asOf) => `Los plugins que dejan de recibir versiones son uno de los riesgos silenciosos de una bóveda: siguen funcionando hasta que una actualización de Obsidian los rompe. Aquí tienes las señales que conviene mirar, un comprobador para los plugins que tienes y la lista de los ${total} plugins más descargados cuya última versión tiene dos años o más (datos del directorio a ${asOf}).`,
		key: 'Un plugin sin versión reciente puede estar terminado, no abandonado: es un aviso para mirar, no un veredicto.',
		signsH: 'Seis señales para mirar',
		signsLead: 'Ninguna decide por sí sola. Mira dos o tres juntas.',
		signs: [
			['Fecha de la última versión', 'Abre la página de Releases del plugin en GitHub, o su página en el Plugin Inspector. Un hueco largo es motivo para mirar más, no una respuesta: hay plugins pequeños que están terminados.'],
			['Repositorio archivado', 'GitHub muestra un aviso arriba del repositorio cuando su autor lo archivó. Un repositorio archivado ya no recibe cambios de su autor.'],
			['Issues y pull requests sin respuesta', 'En la pestaña Issues, ordena por actividad reciente. Errores que llevan mucho tiempo sin respuesta del autor dicen más que la fecha sola.'],
			['Retirado del directorio', 'El directorio guarda una lista de plugins retirados con el motivo (community-plugins-removed.json, en el repositorio obsidian-releases). El comprobador de abajo la lee.'],
			['Pide una versión de Obsidian distinta a la tuya', 'Lee minAppVersion en el manifiesto de la última versión. Un plugin que pide una app mucho más vieja o mucho más nueva que la tuya puede no encajar con tu instalación.'],
			['Forks con versiones recientes', 'En la página de Forks del repositorio, un fork que publica versiones nuevas suele indicar que la comunidad se mudó a él. Comprueba que el fork esté en el directorio antes de cambiarte.'],
		],
		checkH: 'Comprueba todos tus plugins',
		checkLead: 'Tu lista de plugins de la comunidad instalados es el archivo community-plugins.json, dentro de la carpeta .obsidian de tu bóveda. Pega aquí su contenido, o escribe ids de plugins separados por comas o por líneas.',
		checkLabel: 'Ids de plugins o el contenido de community-plugins.json',
		checkBtn: 'Comprobar mis plugins',
		checkPrivacy: 'Esto corre en tu navegador. Las únicas peticiones son tres archivos públicos del directorio de Obsidian en GitHub; tu lista no se envía a ninguna parte.',
		checkNoJs: 'El comprobador necesita JavaScript. La lista de abajo funciona sin él.',
		listH: 'Plugins populares sin versión en dos años',
		listLead: (shown, total, asOf) => `Los ${shown} más descargados de los ${total} plugins del directorio con al menos mil descargas cuya última versión tiene dos años o más, a ${asOf}. Es una lista de avisos para mirar, no de veredictos: algunos de estos plugins están terminados y siguen funcionando bien.`,
		cols: ['Plugin', 'Descargas', 'Última versión', 'Repositorio', 'Plugins mantenidos que hacen lo mismo'],
		daysAgo: (n) => `hace ${fmtNum(n, 'es')} días`,
		archived: 'Archivado',
		notArchived: 'No archivado',
		unknown: 'Sin comprobar',
		none: 'Ninguno encontrado',
		listNote: 'La columna del repositorio se leyó de GitHub al generar esta página. Mantenido significa con una versión en el último año.',
		optout: '¿Eres autor de un plugin de la lista? Abre un issue en el repositorio del sitio y sale de la lista.',
		optoutLink: 'Abrir un issue',
		radarH: 'Lleva estas comprobaciones a Obsidian',
		radarP: 'Lleva estas comprobaciones dentro de Obsidian, para todos tus plugins y de forma automática:',
		radarLink: 'Update Radar (gratis)',
		radarOpen: 'Abrirlo en Obsidian',
		faqH: 'Preguntas',
		faq: [
			['¿Cuánto tiempo sin versiones significa que un plugin está abandonado?', 'No hay una cifra fija. Esta página lista plugins con la última versión de hace dos años o más porque es tiempo suficiente para mirarlos. Un plugin pequeño que hace una sola cosa puede estar terminado y seguir funcionando.'],
			['¿Dónde está la lista de plugins que tengo instalados?', 'En tu bóveda, en el archivo .obsidian/community-plugins.json. Obsidian guarda ahí los ids de tus plugins de la comunidad activados. Pega su contenido en el comprobador de arriba.'],
			['¿Y si un plugin que uso fue retirado del directorio?', 'Los archivos siguen en tu bóveda, pero el directorio ya no ofrece el plugin para instalaciones nuevas ni actualizaciones. El motivo está en la lista de retirados y el comprobador lo muestra junto al plugin.'],
		],
		sourcesH: 'De dónde salen las cifras',
		sources: (asOf) => `Las descargas y las fechas de versión salen de los archivos del directorio de la comunidad de Obsidian (community-plugin-stats.json, community-plugins.json y community-plugins-removed.json) a ${asOf}. Nada en esta página califica a ningún plugin como seguro o inseguro.`,
		inspectorLink: 'Plugin Inspector',
		tagsOf: { listed: 'En el directorio', removed: 'Retirado del directorio', 'not-listed': 'No está en el directorio' },
		crumbs: 'Plugin Inspector',
	},
};

const pluginLink = (id, pageIds) => (pageIds && pageIds.has(id) ? `/plugin-inspector/p/${encodeURIComponent(id)}/` : `/plugin-inspector/?q=${encodeURIComponent(id)}`);

// data: { rows: [{plugin, downloads, lastRelease, days, archived?, alternatives}], total, asOf, pageIds }
export function render(lang, data) {
	const t = S[lang];
	const other = lang === 'en' ? 'es' : 'en';
	const asOf = fmtDate(Date.parse(data.asOf), lang);
	const n = (x) => fmtNum(x, lang);
	const url = URLS[lang];
	const faqs = t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }));
	const jsonld = [
		{
			'@context': 'https://schema.org',
			'@type': 'Article',
			headline: t.h1,
			inLanguage: lang,
			dateModified: data.asOf,
			mainEntityOfPage: url,
			author: { '@type': 'Organization', name: 'Hidden Problems Lab', url: `${SITE}/` },
		},
		{ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: faqs },
		{
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Plugin Inspector', item: `${SITE}/plugin-inspector/` },
				{ '@type': 'ListItem', position: 2, name: t.h1, item: url },
			],
		},
	];
	let h = head({ title: t.title, description: t.desc(n(data.rows.length), asOf), canonical: url, image: `${SITE}/catalog/og-default.png`, jsonld, lang, alts: [{ lang: other, url: URLS[other] }] });
	h += `<nav class="crumbs" aria-label="Breadcrumb"><a href="/plugin-inspector/">${esc(t.crumbs)}</a></nav>
<p class="eyebrow">${esc(t.eyebrow)}</p>
<h1>${esc(t.h1)}</h1>
<p class="lead">${esc(t.lead(n(data.rows.length), asOf))}</p>
<p class="note"><strong>${esc(t.key)}</strong></p>
<section>
<h2>${esc(t.signsH)}</h2>
<p>${esc(t.signsLead)}</p>
<ol class="related">
${t.signs.map(([a, b]) => `<li><strong>${esc(a)}.</strong> ${esc(b)}</li>`).join('\n')}
</ol>
</section>
<section id="check" class="checker" data-lang="${lang}">
<h2>${esc(t.checkH)}</h2>
<p>${esc(t.checkLead)}</p>
<p class="hint">${esc(t.checkPrivacy)}</p>
<noscript><p class="note">${esc(t.checkNoJs)}</p></noscript>
<label for="ids" class="sr">${esc(t.checkLabel)}</label>
<textarea id="ids" rows="6" spellcheck="false" autocomplete="off" placeholder='["dataview", "calendar", "arrows"]' aria-describedby="check-status"></textarea>
<p><button type="button" id="run" class="btn" disabled>${esc(t.checkBtn)}</button></p>
<p id="check-status" class="hint" role="status" aria-live="polite"></p>
<div id="check-out" class="tablewrap"></div>
</section>
<section id="list">
<h2>${esc(t.listH)}</h2>
<p>${esc(t.listLead(n(data.rows.length), n(data.total), asOf))}</p>
<div class="tablewrap"><table class="compare stale">
<thead><tr>${t.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
<tbody>
${data.rows.map((r) => renderRow(r, t, data.pageIds, n)).join('\n')}
</tbody></table></div>
<p class="hint">${esc(t.listNote)}</p>
<p class="hint">${esc(t.optout)} <a href="https://github.com/perezamadorluisenrique-gif/perezamadorluisenrique-gif.github.io/issues/new" rel="noopener">${esc(t.optoutLink)}</a></p>
</section>
<section id="radar">
<h2>${esc(t.radarH)}</h2>
<p>${esc(t.radarP)} <a href="${UPDATE_RADAR_URL}" rel="noopener">${esc(t.radarLink)}</a> · <a href="${UPDATE_RADAR_DEEP}">${esc(t.radarOpen)}</a></p>
</section>
<section>
<h2>${esc(t.faqH)}</h2>
${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}
</section>
<section>
<h2>${esc(t.sourcesH)}</h2>
<p>${esc(t.sources(asOf))}</p>
</section>
`;
	return h + footFor(lang).replace('</body>', '<script src="/plugin-inspector/inspect.js"></script>\n<script src="/plugin-inspector/abandoned.js" defer></script>\n</body>');
}

function renderRow(r, t, pageIds, n) {
	const repo = r.archived === true ? t.archived : r.archived === false ? t.notArchived : t.unknown;
	const alts = r.alternatives.length
		? `<ul class="alts">${r.alternatives.map((a) => `<li><a href="${pluginLink(a.plugin.id, pageIds)}">${esc(a.plugin.name)}</a></li>`).join('')}</ul>`
		: esc(t.none);
	return `<tr><th scope="row"><a href="${pluginLink(r.plugin.id, pageIds)}">${esc(r.plugin.name)}</a></th><td>${esc(n(r.downloads))}</td><td>${esc(r.lastRelease)} (${esc(t.daysAgo(r.days))})</td><td>${esc(repo)}</td><td>${alts}</td></tr>`;
}

// Reads `archived` for each row's repository from the GitHub API, a few at a time, once per run.
// Never throws: a row whose lookup fails keeps `archived` undefined and the page says "not checked".
export async function addArchived(rows, { token, fetchFn = fetch, concurrency = 6 } = {}) {
	const cache = new Map();
	const todo = rows.filter((r) => r.plugin.repo && /^[\w.-]+\/[\w.-]+$/.test(r.plugin.repo));
	let i = 0;
	const work = async () => {
		while (i < todo.length) {
			const r = todo[i++];
			const repo = r.plugin.repo;
			if (!cache.has(repo)) {
				// The promise goes in the cache before the request, so two rows for one repository share it.
				cache.set(
					repo,
					(async () => {
						try {
							const res = await fetchFn(`https://api.github.com/repos/${repo}`, {
								headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'plugin-inspector-build', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
							});
							return res.ok ? Boolean((await res.json()).archived) : undefined;
						} catch {
							return undefined;
						}
					})(),
				);
			}
			r.archived = await cache.get(repo);
		}
	};
	await Promise.all(Array.from({ length: concurrency }, work));
	return rows;
}

// Builds the list rows: the stale plugins with their maintained alternatives (at most three).
export function buildRows({ plugins, stats, now, optout = [], safeId, limit = 100 }) {
	const opts = { limit, exclude: new Set(optout), safeId };
	const all = I.staleList(plugins, stats, now, { ...opts, limit: Infinity });
	const rows = all.slice(0, limit).map((r) => ({ ...r, alternatives: I.maintainedAlternatives(r.plugin, plugins, stats, now, { limit: 3, safeId }) }));
	return { rows, total: all.length };
}

// Writes both pages under <out>/plugin-inspector/ and returns their canonical URLs.
export function writePages({ out, data }) {
	const written = [];
	for (const lang of ['en', 'es']) {
		const dir = path.join(out, 'plugin-inspector', ...(lang === 'en' ? ['abandoned'] : ['es', 'abandonados']));
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(path.join(dir, 'index.html'), render(lang, data));
		written.push(URLS[lang]);
	}
	return written;
}

// Static checks for the two pages, like pages.mjs validate(): what a crawler or Lighthouse would flag.
export function validate(out, sitemapText) {
	const errs = [];
	const BANNED = /\b(is|are|looks?|seems?|considered|es|son|parece)\s+(safe|unsafe|trusted|dangerous|secure|insecure|seguro|inseguro|peligroso)\b/i;
	for (const lang of ['en', 'es']) {
		const file = path.join(out, 'plugin-inspector', ...(lang === 'en' ? ['abandoned'] : ['es', 'abandonados']), 'index.html');
		const rel = path.relative(out, file);
		if (!fs.existsSync(file)) {
			errs.push(`${rel}: missing`);
			continue;
		}
		const h = fs.readFileSync(file, 'utf8');
		const need = (ok, msg) => ok || errs.push(`${rel}: ${msg}`);
		const title = /<title>([^<]+)<\/title>/.exec(h);
		need(title && title[1].replace(/&[a-z#0-9]+;/g, "x").length <= 70, 'title missing or over 70 chars');
		const d = /<meta name="description" content="([^"]*)"/.exec(h);
		need(d && d[1].length >= 50 && d[1].length <= 200, 'description missing or not 50-200 chars');
		need((h.match(/<h1[ >]/g) || []).length === 1, 'needs exactly one h1');
		for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) need(h.includes(`property="${k}"`), `missing ${k}`);
		const can = /rel="canonical" href="([^"]+)"/.exec(h);
		need(can && can[1] === URLS[lang], 'canonical wrong');
		if (sitemapText) need(can && sitemapText.includes(`<loc>${can[1]}</loc>`), 'canonical not in sitemap');
		need(h.includes(`hreflang="${lang === 'en' ? 'es' : 'en'}" href="${URLS[lang === 'en' ? 'es' : 'en']}"`), 'missing hreflang pair');
		need(h.includes('hreflang="x-default"'), 'missing x-default');
		need(h.includes('"@type":"FAQPage"') && h.includes('"@type":"Article"'), 'missing Article or FAQPage JSON-LD');
		for (const m of h.matchAll(/application\/ld\+json">([\s\S]*?)<\/script>/g)) {
			try {
				JSON.parse(m[1]);
			} catch {
				errs.push(`${rel}: invalid JSON-LD`);
			}
		}
		const scripts = [...h.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]).filter((s) => !/ld\+json/.test(s));
		need(scripts.every((s) => /src="\/plugin-inspector\/(inspect|abandoned)\.js"/.test(s)) && scripts.length === 2, 'unexpected script');
		const text = h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
		need(!BANNED.test(text), 'verdict wording');
		need(text.includes(lang === 'en' ? KEY_PHRASE : S.es.key), 'key phrase missing');
		need(h.includes(UPDATE_RADAR_URL) && h.includes(UPDATE_RADAR_DEEP), 'Update Radar links missing');
		need(!/\bPro\b/.test(text), 'mentions Pro');
		need((h.match(/<tr>/g) || []).length >= 1, 'no list rows');
	}
	return errs;
}
