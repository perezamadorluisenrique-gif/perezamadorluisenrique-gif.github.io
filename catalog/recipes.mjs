// "Pick and copy" page for Obsidian Bases: /catalog/bases-recipes/ (and /es/recetas-bases/). The blocks come
// from recipes/recipes.js, the same file the page runs and verify.mjs checks in the real app; the pictures
// in recipes/img/ are what Obsidian drew for each default block.
import { T } from './i18n.mjs';
import { esc, head, footFor, SITE } from './build.mjs';
import { RECIPES, defaults } from './recipes/recipes.js';

export const recipesPath = (lang) => (lang === 'es' ? '/catalog/es/recetas-bases/' : '/catalog/bases-recipes/');

const L = {
	en: {
		title: 'Obsidian Bases recipes: pick one and copy',
		h1: 'Obsidian Bases recipes',
		desc: 'Ready-made Bases blocks for Obsidian: forgotten notes, due dates, reading list, birthdays, backlinks and more. Change a field, copy, paste into a note.',
		lead: 'Copy a block, paste it on an empty line of any note, and click elsewhere to see it. Nothing to install: Bases is part of Obsidian.',
		how: 'Tested in Obsidian 1.16.2 with sample notes; the pictures are those results. Bases is on by default (Settings → Core plugins).',
		needs: 'Your notes need', copy: 'Copy block', copied: 'Copied', fail: 'Select the text and copy it', shot: (n) => `The “${n}” recipe in Obsidian, with sample notes`,
		dv: 'Coming from Dataview?', dvText: 'Paste a query and get the Bases version', dvLink: 'Dataview to Bases converter', on: 'Recipes on this page',
		note: 'Bases lists notes, not the checkbox tasks inside them. For due dates, give the note a property.',
	},
	es: {
		title: 'Recetas de Bases para Obsidian: elige y copia',
		h1: 'Recetas de Bases para Obsidian',
		desc: 'Bloques de Bases listos para Obsidian: notas olvidadas, fechas límite, lecturas pendientes, cumpleaños, enlaces y más. Cambia un dato, copia y pega.',
		lead: 'Copia un bloque, pégalo en una línea vacía de cualquier nota y haz clic fuera para verlo. No hay que instalar nada: Bases viene con Obsidian.',
		how: 'Probadas en Obsidian 1.16.2 con notas de ejemplo; las imágenes son esos resultados, con Obsidian en inglés. Bases viene activado (Ajustes → Complementos principales).',
		needs: 'Tus notas necesitan', copy: 'Copiar bloque', copied: 'Copiado', fail: 'Selecciona el texto y cópialo', shot: (n) => `La receta «${n}» en Obsidian, con notas de ejemplo`,
		dv: '¿Vienes de Dataview?', dvText: 'Pega una consulta y obtén la versión para Bases', dvLink: 'conversor de Dataview a Bases', on: 'Recetas de esta página',
		note: 'Bases lista notas, no las casillas de tareas que hay dentro. Para fechas límite, pon una propiedad en la nota.',
	},
};

const prop = (lines) => `---\n${lines}\n---`;
const INFO = {
	'recently-edited': { en: ['Recently edited notes', 'What did I work on this week?', 'Nothing. It uses the date each file was last changed.'], es: ['Notas editadas hace poco', '¿En qué trabajé esta semana?', 'Nada. Usa la fecha del último cambio de cada archivo.'], labels: { days: ['Changed in the last (days)', 'Cambiadas en los últimos (días)'], folder: ['Only this folder (optional)', 'Solo esta carpeta (opcional)'] } },
	'forgotten-notes': { en: ['Forgotten notes', 'Which notes have I not touched in months?', 'Nothing. Sync tools and copies can reset the change date of a file.'], es: ['Notas olvidadas', '¿Qué notas no toco desde hace meses?', 'Nada. Algunas sincronizaciones o copias cambian la fecha de los archivos.'], labels: { days: ['Untouched for (days)', 'Sin tocar desde hace (días)'], folder: ['Only this folder (optional)', 'Solo esta carpeta (opcional)'] } },
	'due-soon': { en: ['Due soon', 'What is due this week, and what is already late?', 'A due date property (YYYY-MM-DD) and a status property you set to done. Capital letters count.'], es: ['Vence pronto', '¿Qué vence esta semana y qué va atrasado?', 'Una propiedad con la fecha límite (AAAA-MM-DD) y otra de estado que pongas en done. Las mayúsculas cuentan.'], example: (at) => prop(`due: ${at(3)}\nstatus: doing`), labels: { date: ['Date property', 'Propiedad con la fecha'], days: ['Due within (days)', 'Vence en (días)'], status: ['Status property', 'Propiedad de estado'], done: ['Value that means finished', 'Valor que significa terminado'] } },
	'reading-list': { en: ['Reading list', 'Which books are still waiting?', 'A tag on each book and a status property. Capital letters count.'], es: ['Lecturas pendientes', '¿Qué libros me faltan por leer?', 'Una etiqueta en cada libro y una propiedad de estado. Las mayúsculas cuentan.'], example: prop('tags: [book]\nstatus: to-read\nauthor: Jane Austen'), labels: { tag: ['Tag', 'Etiqueta'], status: ['Status property', 'Propiedad de estado'], value: ['Value to show', 'Valor que mostrar'], author: ['Author property', 'Propiedad de autor'] } },
	'cover-gallery': { en: ['Cover gallery', 'My books as a wall of covers.', 'A tag, and a cover property with an image link: "[[cover.jpg]]" or a web address.'], es: ['Galería de portadas', 'Mis libros como una pared de portadas.', 'Una etiqueta y una propiedad con la imagen: "[[portada.jpg]]" o una dirección web.'], example: prop('tags: [book]\ncover: "[[dune.jpg]]"'), labels: { tag: ['Tag', 'Etiqueta'], cover: ['Cover property', 'Propiedad de la portada'], author: ['Author property', 'Propiedad de autor'] } },
	birthdays: { en: ['Upcoming birthdays', 'Who has a birthday soon, and how old will they be?', 'A birthday property with the full date of birth (YYYY-MM-DD).'], es: ['Próximos cumpleaños', '¿Quién cumple años pronto y cuántos cumple?', 'Una propiedad con la fecha de nacimiento completa (AAAA-MM-DD).'], example: (at) => prop(`birthday: 1990-${at(20).slice(5)}`), labels: { date: ['Birthday property', 'Propiedad de cumpleaños'], days: ['Within (days)', 'En los próximos (días)'] } },
	'links-here': { en: ['Notes that link here', 'A table of backlinks inside the note itself. Good for project and people notes.', 'Nothing. Paste it into the note other notes link to.'], es: ['Notas que enlazan aquí', 'Los enlaces entrantes como tabla dentro de la nota. Sirve para proyectos y personas.', 'Nada. Pégalo en la nota a la que enlazan las demás.'], labels: {} },
	'folder-index': { en: ['Index of this folder', 'A table of the notes that sit next to this one.', 'Nothing. Paste it into an index note inside the folder.'], es: ['Índice de esta carpeta', 'Una tabla con las notas que están junto a esta.', 'Nada. Pégalo en una nota índice dentro de la carpeta.'], labels: {} },
	untagged: { en: ['Notes with no tags', 'What still needs filing?', 'Nothing.'], es: ['Notas sin etiquetas', '¿Qué me queda por ordenar?', 'Nada.'], labels: { folder: ['Only this folder (optional)', 'Solo esta carpeta (opcional)'] } },
};
export const recipeInfo = INFO;

// The skip field reads the same in every recipe that has it.
const SKIP = ['Leave out this folder, e.g. Templates (optional)', 'Dejar fuera esta carpeta, p. ej. Plantillas (opcional)'];
for (const r of RECIPES) if (r.fields.some(([key]) => key === 'skip')) INFO[r.id].labels.skip = SKIP;

// Width and height of a PNG, so the page does not jump while pictures load.
export const pngSize = (buf) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });

// `converter`: link the Dataview converter only when this build has its demo page.
export function renderRecipes(lang, sizes, converter = true, today = new Date().toISOString().slice(0, 10)) {
	// Example dates stay inside each recipe's window: the site is rebuilt every day.
	const at = (days) => new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
	const l = L[lang];
	const t = T[lang];
	const i = lang === 'es' ? 1 : 0;
	const url = SITE + recipesPath(lang);
	const other = lang === 'es' ? 'en' : 'es';
	const image = `${SITE}/catalog/og-default.png`;
	const jsonld = {
		'@context': 'https://schema.org', '@type': 'CollectionPage', name: l.title, description: l.desc, url, inLanguage: lang,
		hasPart: RECIPES.map((r) => ({ '@type': 'CreativeWork', name: INFO[r.id][lang][0], url: `${url}#${r.id}` })),
		author: { '@type': 'Organization', name: 'Hidden Problems Lab', url: SITE + '/' },
	};
	let h = head({ title: l.title, description: l.desc, canonical: url, image, jsonld, lang, alts: [{ lang: other, url: SITE + recipesPath(other) }] });
	h += `<h1>${esc(l.h1)}</h1>\n<p class="lead">${esc(l.lead)}</p>\n<p class="hint">${esc(l.how)} ${esc(l.note)}</p>\n`;
	h += `<nav aria-label="${esc(l.on)}"><ul class="toc">${RECIPES.map((r) => `<li><a href="${recipesPath(lang)}#${r.id}">${esc(INFO[r.id][lang][0])}</a></li>`).join('')}</ul></nav>\n`;
	for (const r of RECIPES) {
		const info = INFO[r.id];
		const [name, question, needs] = info[lang];
		const size = sizes[r.id];
		h += `<section class="recipe" id="${r.id}" data-recipe="${r.id}">\n<h2 id="h-${r.id}">${esc(name)}</h2>\n<p>${esc(question)}</p>\n`;
		// Pictures are 2x. A tap opens them full size, which a phone needs.
		if (size) h += `<a href="/catalog/bases-recipes/img/${r.id}.png"><img class="shot" src="/catalog/bases-recipes/img/${r.id}.png" width="${Math.round(size.width / 2)}" height="${Math.round(size.height / 2)}" alt="${esc(l.shot(name))}" loading="lazy"></a>\n`;
		h += `<p><button type="button" class="btn" data-copy aria-describedby="h-${r.id}" data-done="${esc(l.copied)}" data-fail="${esc(l.fail)}">${esc(l.copy)}</button> <span class="sr" role="status"></span></p>\n`;
		h += `<p class="needs"><strong>${esc(l.needs)}:</strong> ${esc(needs)}</p>\n`;
		const example = typeof info.example === 'function' ? info.example(at) : info.example;
		if (example) h += `<pre class="example">${esc(example)}</pre>\n`;
		if (r.fields.length) h += `<div class="ctl">${r.fields.map(([key, kind, value]) => `<label>${esc(info.labels[key][i])} <input data-field="${key}" type="${kind}" value="${esc(value)}"${kind === 'number' ? ` min="${r.id === 'due-soon' ? 0 : 1}" max="3650" class="num"` : ' class="txt" spellcheck="false" autocapitalize="off"'}></label>`).join('')}</div>\n`;
		h += `<pre class="block" tabindex="0" role="region" aria-labelledby="h-${r.id}">${esc(r.build(defaults(r), lang))}</pre>\n</section>\n`;
	}
	if (converter) h += `<section><h2>${esc(l.dv)}</h2>\n<p>${esc(l.dvText)}: <a href="/catalog/${lang === 'es' ? 'es/' : ''}dataview-to-bases/demo/">${esc(l.dvLink)}</a>.</p></section>\n`;
	h += `<script type="module" src="/catalog/bases-recipes/page.js"></script>\n`;
	return h + footFor(lang);
}
