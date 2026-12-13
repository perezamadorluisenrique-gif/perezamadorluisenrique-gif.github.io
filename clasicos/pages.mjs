#!/usr/bin/env node
// Clásicos en español: one static page per public-domain work, an index and a sitemap.
//
//   node clasicos/pages.mjs --out _site        # after catalog/build.mjs (adds a Sitemap line to robots.txt)
//
// The books themselves are built offline by clasicos/tools/build.sh (Book Studio engine) and committed in
// clasicos/files/; catalog.json holds the facts and built.json what the build and the checks recorded.
// Spanish only. Facts only: never "safe", never a claim the checks did not record.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { head, footFor, esc, SITE } from '../catalog/build.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BASE = `${SITE}/clasicos/`;
const PDM = 'https://creativecommons.org/publicdomain/mark/1.0/deed.es';
const BOOK_STUDIO = `${SITE}/book-studio/`;
const OG = `${SITE}/catalog/og-default.png`;
const foot = footFor('es');

export function load(dir = HERE) {
	const catalog = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json'), 'utf8'));
	const builtFile = path.join(dir, 'built.json');
	const built = fs.existsSync(builtFile) ? JSON.parse(fs.readFileSync(builtFile, 'utf8')) : {};
	return { works: catalog.works, built, dir };
}

/** Death year of the author, from the `years` text ("1836–1870", "c. 1470–1541"). Anonymous works have none. */
export function deathYear(w) {
	const m = /[–-]\s*(\d{4})\s*$/.exec(w.years);
	return m ? Number(m[1]) : null;
}

export const kb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.round(n / 1024)} KB`);
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const gutenberg = (w) => `https://www.gutenberg.org/ebooks/${w.pg}`;

function titleFor(w) {
	let t = `${w.title}, de ${w.author}: EPUB y PDF gratis`;
	if (t.length > 70) t = `${w.title}: EPUB y PDF gratis`;
	if (t.length > 70) t = `${w.title}: descarga gratis`;
	return t.length > 70 ? `${w.title.slice(0, 66).trim()}…` : t;
}

function descFor(w) {
	const base = `${w.summary} Descarga gratis ${w.title} en EPUB 3 accesible y PDF.`;
	if (base.length <= 200) return base;
	return `${w.title}, de ${w.author}, gratis en EPUB 3 accesible y PDF. Obra de dominio público.`;
}

function related(w, works, n = 4) {
	const same = works.filter((x) => x.slug !== w.slug && x.author === w.author);
	const genre = works.filter((x) => x.slug !== w.slug && x.author !== w.author && x.genre === w.genre);
	const era = works.filter((x) => x.slug !== w.slug && x.author !== w.author && x.genre !== w.genre && Math.abs(x.year - w.year) < 40);
	return [...same, ...genre, ...era, ...works.filter((x) => x.slug !== w.slug)].filter((x, i, a) => a.indexOf(x) === i).slice(0, n);
}

export function renderWork(w, ctx) {
	const { works, built, files } = ctx;
	const b = built[w.slug] || {};
	const url = `${BASE}${w.slug}/`;
	const title = titleFor(w);
	const description = descFor(w);
	const cover = `/clasicos/covers/${w.slug}.jpg`;
	const epub = `/clasicos/files/${w.slug}.epub`;
	const pdf = `/clasicos/files/${w.slug}.pdf`;
	const ex = (name, mime, f, size) => ({ '@type': 'Book', name: `${w.title} (${name})`, bookFormat: 'https://schema.org/EBook', encodingFormat: mime, url: `${SITE}${f}`, inLanguage: 'es', isAccessibleForFree: true, ...(size ? { contentSize: kb(size) } : {}) });
	const jsonld = {
		'@context': 'https://schema.org',
		'@type': 'Book',
		name: w.title,
		author: { '@type': 'Person', name: w.author },
		inLanguage: 'es',
		datePublished: String(w.year),
		genre: w.genre,
		description: w.summary,
		url,
		image: `${SITE}${cover}`,
		license: PDM,
		isAccessibleForFree: true,
		isBasedOn: gutenberg(w),
		publisher: { '@type': 'Organization', name: 'Hidden Problems Lab', url: `${SITE}/` },
		workExample: [ex('EPUB 3', 'application/epub+zip', epub, files[`${w.slug}.epub`]), ex('PDF', 'application/pdf', pdf, files[`${w.slug}.pdf`])],
	};
	let h = head({ title, description, canonical: url, image: `${SITE}${cover}`, jsonld, lang: 'es' });
	const death = deathYear(w);
	const rights = death ? `${esc(w.author)} murió en ${death}, hace más de 80 años: la obra es de dominio público en España, en Estados Unidos y en la mayoría de los países.` : `Obra anónima del siglo XVI: es de dominio público.`;
	const checks = [];
	if (b.epubcheck) checks.push('EPUBCheck 5.2.1 sin errores ni avisos');
	if (b.ace) checks.push('Ace by DAISY sin violaciones');
	h += `<p class="crumbs"><a href="/">Inicio</a> › <a href="/clasicos/">Clásicos en español</a> › ${esc(w.title)}</p>
<p class="eyebrow">${esc(w.genre)} · ${w.year}</p>
<h1>${esc(w.title)}</h1>
<figure class="media" style="float:right;margin:0 0 16px 20px;max-width:200px"><img src="${cover}" alt="Portada de ${esc(w.title)}, de ${esc(w.author)}: fondo oscuro con el título y el autor en letras claras." width="200" height="300"></figure>
<p class="lead">${esc(w.author)} (${esc(w.years)}). ${esc(w.summary)}</p>
<p class="actions"><a class="btn" href="${epub}" download>Descargar EPUB · ${kb(files[`${w.slug}.epub`])}</a><a class="btn alt" href="${pdf}" download>Descargar PDF · ${kb(files[`${w.slug}.pdf`])}</a></p>
<section>
<h2>Esta edición</h2>
<dl class="facts">
<dt>Autor</dt><dd>${esc(w.author)} (${esc(w.years)})</dd>
<dt>Primera edición</dt><dd>${w.year}</dd>
<dt>Género</dt><dd>${esc(w.genre)}</dd>
<dt>EPUB</dt><dd>EPUB 3 con índice navegable, metadatos de accesibilidad schema.org y texto que se adapta a tu lector${checks.length ? `. Comprobado: ${checks.join('; ')}` : ''}.</dd>
${b.pages ? `<dt>PDF</dt><dd>${b.pages} páginas, formato ${esc(b.trim || '5,5 × 8,5 in')}, listo para imprimir.</dd>` : ''}
<dt>Texto</dt><dd><a href="${gutenberg(w)}" rel="noopener">Proyecto Gutenberg, libro n.º ${w.pg}</a>, con su ortografía original.</dd>
<dt>Derechos</dt><dd>${rights} <a href="${PDM}" rel="license noopener">Marca de dominio público</a>.</dd>
</dl>
</section>
<section>
<h2>Cómo leerlo</h2>
<ul>
<li><strong>Kindle:</strong> envía el EPUB desde la página «Enviar a Kindle» de Amazon, o desde su aplicación.</li>
<li><strong>iPhone, iPad y Mac:</strong> abre el EPUB con Apple Books.</li>
<li><strong>Android y otros lectores:</strong> Kobo, Google Play Libros o Thorium Reader abren EPUB directamente.</li>
<li><strong>Papel:</strong> el PDF está en formato de bolsillo (5,5 × 8,5 in) y se puede imprimir tal cual.</li>
</ul>
</section>
<section>
<h2>Maquetado con Book Studio</h2>
<p>Este libro lo compuso <a href="${BOOK_STUDIO}">Book Studio</a>, una herramienta gratuita que convierte notas en Markdown en un EPUB 3 accesible y un PDF para imprimir. Si quieres publicar tu propio libro, la <a href="${BOOK_STUDIO}">web de Book Studio</a> funciona en el navegador, sin cuenta ni servidor.</p>
</section>
<section>
<h2>Más clásicos</h2>
<ul class="related">
${related(w, works)
	.map((x) => `<li><a href="/clasicos/${x.slug}/">${esc(x.title)}</a> · ${esc(x.author)}</li>`)
	.join('\n')}
</ul>
</section>
`;
	return h + foot;
}

export function renderIndex(works, ctx) {
	const title = 'Clásicos en español gratis: EPUB accesible y PDF';
	const description = `${works.length} clásicos de la literatura en español, de dominio público, para descargar gratis en EPUB 3 accesible y PDF: Cervantes, Galdós, Bécquer, Darío, Quiroga y más.`;
	const jsonld = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: title,
		description,
		url: BASE,
		inLanguage: 'es',
		mainEntity: { '@type': 'ItemList', itemListElement: works.map((w, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}${w.slug}/`, name: w.title })) },
	};
	let h = head({ title, description, canonical: BASE, image: OG, jsonld, lang: 'es' });
	const byAuthor = [...works].sort((a, b) => a.author.replace(/^Anónimo$/, '~').localeCompare(b.author.replace(/^Anónimo$/, '~'), 'es') || a.year - b.year);
	h += `<h1>Clásicos en español gratis</h1>
<p class="lead">${works.length} obras de dominio público, listas para leer en el móvil, en un lector de libros electrónicos o en papel. Cada una se descarga en EPUB 3 accesible y en PDF.</p>
<p class="note">Los textos vienen de las transcripciones del <a href="https://www.gutenberg.org/" rel="noopener">Proyecto Gutenberg</a> y conservan su ortografía original. Los autores murieron hace más de 80 años, así que las obras son de dominio público. Las maquetó <a href="${BOOK_STUDIO}">Book Studio</a>, una herramienta gratuita para publicar libros.</p>
<section class="group">
<h2>Por autor <span class="count">${works.length}</span></h2>
<ul class="related">
`;
	for (const w of byAuthor) h += `<li><a href="/clasicos/${w.slug}/">${esc(w.title)}</a> · ${esc(w.author)} (${w.year}) · ${esc(w.genre)}</li>\n`;
	h += `</ul>
</section>
<section>
<h2>Preguntas frecuentes</h2>
<h3>¿Puedo copiar y compartir estos libros?</h3>
<p>Sí. Son obras de dominio público: puedes leerlas, imprimirlas y compartirlas sin pedir permiso.</p>
<h3>¿Por qué el EPUB es «accesible»?</h3>
<p>Lleva índice navegable, estructura de encabezados en orden de lectura, metadatos de accesibilidad y texto que se adapta al tamaño y a la fuente que elijas. Cada EPUB se comprueba con EPUBCheck y con Ace by DAISY.</p>
<h3>¿Por qué la ortografía es antigua en algunos libros?</h3>
<p>Se conserva la de la edición transcrita, para no alterar el texto. Por eso verás, por ejemplo, la preposición «á» en textos de finales del siglo XIX.</p>
</section>
`;
	return h + foot;
}

export function renderSitemap(urls, date) {
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}

/** Writes <out>/clasicos/: pages, files and sitemap.xml. Returns the list of URLs. */
export function generate({ out, dir = HERE, date = new Date().toISOString().slice(0, 10) }) {
	const { works, built } = load(dir);
	const root = path.join(out, 'clasicos');
	fs.mkdirSync(path.join(root, 'files'), { recursive: true });
	fs.mkdirSync(path.join(root, 'covers'), { recursive: true });
	const files = {};
	for (const w of works) {
		for (const ext of ['epub', 'pdf']) {
			const src = path.join(dir, 'files', `${w.slug}.${ext}`);
			if (!fs.existsSync(src)) throw new Error(`missing ${w.slug}.${ext}: run clasicos/tools/build.sh`);
			fs.copyFileSync(src, path.join(root, 'files', `${w.slug}.${ext}`));
			files[`${w.slug}.${ext}`] = fs.statSync(src).size;
		}
	}
	for (const w of works) fs.copyFileSync(path.join(dir, 'covers', `${w.slug}.jpg`), path.join(root, 'covers', `${w.slug}.jpg`));
	const ctx = { works, built, files };
	const urls = [BASE];
	fs.writeFileSync(path.join(root, 'index.html'), renderIndex(works, ctx));
	for (const w of works) {
		fs.mkdirSync(path.join(root, w.slug), { recursive: true });
		fs.writeFileSync(path.join(root, w.slug, 'index.html'), renderWork(w, ctx));
		urls.push(`${BASE}${w.slug}/`);
	}
	fs.writeFileSync(path.join(root, 'sitemap.xml'), renderSitemap(urls, date));
	const robots = path.join(out, 'robots.txt');
	const line = `Sitemap: ${BASE}sitemap.xml`;
	if (fs.existsSync(robots)) {
		const t = fs.readFileSync(robots, 'utf8');
		if (!t.includes(line)) fs.writeFileSync(robots, t.replace(/\n*$/, '\n') + line + '\n');
	}
	return urls;
}

/** The checks a crawler would make, plus: every file linked exists. */
export function validate(out) {
	const errs = [];
	const root = path.join(out, 'clasicos');
	const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
	const pages = [];
	for (const d of fs.readdirSync(root, { withFileTypes: true })) {
		if (d.isDirectory() && d.name !== 'files' && d.name !== 'covers') pages.push(path.join(root, d.name, 'index.html'));
	}
	pages.push(path.join(root, 'index.html'));
	for (const p of pages) {
		const rel = path.relative(out, p);
		const h = fs.readFileSync(p, 'utf8');
		const need = (ok, msg) => ok || errs.push(`${rel}: ${msg}`);
		const title = /<title>([^<]+)<\/title>/.exec(h);
		need(title && title[1].length <= 70, 'title missing or over 70 chars');
		const d = /<meta name="description" content="([^"]*)"/.exec(h);
		need(d && d[1].length >= 50 && d[1].length <= 200, 'description missing or not 50-200 chars');
		need((h.match(/<h1[ >]/g) || []).length === 1, 'needs exactly one h1');
		for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) need(h.includes(`property="${k}"`), `missing ${k}`);
		const can = /rel="canonical" href="([^"]+)"/.exec(h);
		need(can && sitemap.includes(`<loc>${can[1]}</loc>`), 'canonical not in sitemap');
		for (const m of h.matchAll(/<img\b[^>]*>/g)) need(/\balt="[^"]{5,}"/.test(m[0]), 'img without alt');
		need(!/<script(?![^>]*application\/ld\+json)/.test(h), 'no scripts allowed');
		need(!/claude\.ai/i.test(h), 'claude.ai link');
		for (const m of h.matchAll(/application\/ld\+json">([\s\S]*?)<\/script>/g)) {
			try {
				JSON.parse(m[1]);
			} catch {
				errs.push(`${rel}: invalid JSON-LD`);
			}
		}
		for (const m of h.matchAll(/(?:src|href)="(\/clasicos\/[^"#]+)"/g)) {
			const f = path.join(out, m[1]);
			need(fs.existsSync(f) || fs.existsSync(path.join(f, 'index.html')), `broken link ${m[1]}`);
		}
	}
	return { pages: pages.length, errors: errs };
}

export const hashes = (dir = HERE) => {
	const { works } = load(dir);
	const o = {};
	for (const w of works) o[w.slug] = sha(path.join(dir, 'files', `${w.slug}.epub`));
	return o;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const i = process.argv.indexOf('--out');
	if (i < 0) {
		console.error('Usage: pages.mjs --out <dir>');
		process.exit(2);
	}
	const out = path.resolve(process.argv[i + 1]);
	fs.mkdirSync(out, { recursive: true });
	const urls = generate({ out });
	const v = validate(out);
	console.log(`clasicos: ${urls.length - 1} books, ${v.pages} pages validated, ${v.errors.length} problems`);
	for (const e of v.errors.slice(0, 30)) console.log('  ' + e);
	process.exit(v.errors.length ? 1 : 0);
}
