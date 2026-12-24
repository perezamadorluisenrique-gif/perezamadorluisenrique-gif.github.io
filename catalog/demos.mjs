// "Try it in your browser" pages: the plugin's own pure logic (committed bundles in demos/, built by
// demos/build.mjs from the public repos) behind a small form. Nothing is uploaded; there is no server.
// Pro features are never part of a demo.
import { T } from './i18n.mjs';
import { esc, head, footFor, SITE } from './build.mjs';

/** A demo lives in its product's folder: `demo/`, or its own name for a second demo of the same product. */
export const demoPath = (slug, lang) => `/catalog/${lang === 'es' ? 'es/' : ''}${productOf(slug)}/${DEMOS[slug].product ? slug : 'demo'}/`;
export const demoUrl = (slug, lang) => SITE + demoPath(slug, lang);
const productOf = (slug) => DEMOS[slug].product || slug;
/** Every demo of a product, the newest idea first. */
export const demosOf = (product) => Object.keys(DEMOS).filter((slug) => productOf(slug) === product).sort((a, b) => (DEMOS[b].product ? 1 : 0) - (DEMOS[a].product ? 1 : 0));

const L = {
	en: { try: 'Try it in your browser', copy: 'Copy result', copied: 'Copied', fail: 'Select the text and copy it', input: 'Your text', result: 'Result', local: 'This runs the plugin’s own code in this page. Nothing you type leaves your browser.', install: 'Install it in Obsidian', about: 'About this plugin', note: 'The demo shows the core of the plugin; the plugin itself does this inside your notes, as you work.' },
	es: { try: 'Pruébalo en el navegador', copy: 'Copiar resultado', copied: 'Copiado', fail: 'Selecciona el texto y cópialo', input: 'Tu texto', result: 'Resultado', local: 'Esto ejecuta el código del propio plugin en esta página. Lo que escribes no sale de tu navegador.', install: 'Instalar en Obsidian', about: 'Sobre este plugin', note: 'La demo muestra el núcleo del plugin; el plugin hace esto dentro de tus notas, mientras trabajas.' },
};

const copyBtn = (l) => `<button type="button" id="copy" class="btn alt" data-done="${esc(l.copied)}" data-fail="${esc(l.fail)}">${esc(l.copy)}</button>`;
const sel = (id, label, opts) => `<label>${label} <select id="${id}">${opts.map(([v, t, s]) => `<option value="${esc(v)}"${s ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const chk = (id, label, on = true) => `<label class="check"><input type="checkbox" id="${id}"${on ? ' checked' : ''}> ${esc(label)}</label>`;
const area = (id, label, text) => `<label class="area">${esc(label)}<textarea id="${id}" rows="12" spellcheck="false">${esc(text)}</textarea></label>`;
const out = (l, tag = 'pre') => `<div class="area"><span class="lbl" id="outl">${esc(l.result)}</span><${tag} id="out" class="out" aria-labelledby="outl" aria-live="polite"></${tag}>${copyBtn(l)}</div>`;

const STYLES = ['1', 'A', 'I', 'a', 'i'];

// Each demo: copy per language plus the controls and the sample. Plugin text stays English where the plugin is.
export const DEMOS = {
	'typography-as-you-type': {
		en: { title: 'Typography as You Type: live demo', desc: 'Type or paste text with straight quotes, double hyphens and three dots, and see the curly quotes, dashes and symbols the plugin writes for you.', lead: 'Straight quotes, "--", "..." and "->" become the real characters, with the quote style of your language.' },
		es: { title: 'Typography as You Type: demo en vivo', desc: 'Escribe o pega texto con comillas rectas, dobles guiones y tres puntos, y mira las comillas, rayas y símbolos que el plugin escribe por ti.', lead: 'Las comillas rectas, "--", "..." y "->" se convierten en los caracteres correctos, con las comillas de tu idioma.' },
		sample: { en: `"It's a quote," she said -- and then... nothing.\nPress A -> B, or A <-> B; 5 >= 3 and 2 != 3.\n\n'Single quotes' work too, and so do dates like 1999--2004.`, es: `"Es una cita", dijo -- y luego... nada.\nPulsa A -> B, o A <-> B; 5 >= 3 y 2 != 3.\n\nLas 'comillas simples' también, y fechas como 1999--2004.` },
		controls: (lang) => [
			sel('quotes', lang === 'es' ? 'Comillas' : 'Quotes', [['english', 'English “ ” ‘ ’', lang === 'en'], ['spanish', 'Español « » “ ”', lang === 'es'], ['german', 'Deutsch „ “ ‚ ‘'], ['french', 'Français « » ‹ ›'], ['swedish', 'Svenska ” ” ’ ’'], ['polish', 'Polski „ ” ‚ ’'], ['russian', 'Русский « » „ “'], ['off', lang === 'es' ? 'Sin cambiar' : 'Leave as typed']]),
			chk('dashes', lang === 'es' ? 'Rayas (-- ---)' : 'Dashes (-- ---)'), chk('ellipsis', lang === 'es' ? 'Puntos suspensivos (...)' : 'Ellipsis (...)'), chk('arrows', lang === 'es' ? 'Flechas (-> <-)' : 'Arrows (-> <-)'), chk('math', lang === 'es' ? 'Matemáticas (>= !=)' : 'Math (>= !=)'), chk('apos', lang === 'es' ? 'Apóstrofos' : 'Apostrophes'), chk('caps', lang === 'es' ? 'Mayúscula al empezar frase' : 'Capital at sentence start', false),
		],
	},
	'section-numbering': {
		en: { title: 'Section Numbering: live demo', desc: 'Paste Markdown with headings and see them numbered 1, 1.1, 1.2.1 or A, I, a. Pick the styles, separator, depth and a Chapter template, then copy the result.', lead: 'Headings get numbers that follow the outline, in the styles you choose. Run it again after editing and the numbers update in place.' },
		es: { title: 'Section Numbering: demo en vivo', desc: 'Pega Markdown con títulos y míralos numerados 1, 1.1, 1.2.1 o A, I, a. Elige estilos, separador, profundidad y una plantilla «Capítulo», y copia el resultado.', lead: 'Los títulos reciben números que siguen el esquema, con los estilos que elijas. Al repetirlo tras editar, los números se actualizan en su sitio.' },
		sample: { en: `# My book\n\n## Introduction\n\n## Method\n\n### Data\n\n### Analysis\n\n#### Checks\n\n## Results\n\n## Notes ^skipped\n`, es: `# Mi libro\n\n## Introducción\n\n## Método\n\n### Datos\n\n### Análisis\n\n#### Comprobaciones\n\n## Resultados\n\n## Notas ^skipped\n` },
		controls: (lang) => [
			sel('top', lang === 'es' ? 'Estilo del primer nivel' : 'Top-level style', STYLES.map((s, i) => [s, s === '1' ? '1, 2, 3' : s === 'A' ? 'A, B, C' : s === 'I' ? 'I, II, III' : s === 'a' ? 'a, b, c' : 'i, ii, iii', i === 0])),
			sel('other', lang === 'es' ? 'Estilo de los demás' : 'Other levels style', STYLES.map((s, i) => [s, s === '1' ? '1, 2, 3' : s === 'A' ? 'A, B, C' : s === 'I' ? 'I, II, III' : s === 'a' ? 'a, b, c' : 'i, ii, iii', i === 0])),
			sel('sep', lang === 'es' ? 'Separador' : 'Separator', [['.', '1.'], [')', '1)'], [':', '1:'], [' —', '1 —'], ['', lang === 'es' ? 'ninguno' : 'none']]),
			sel('max', lang === 'es' ? 'Profundidad máxima' : 'Deepest level', [1, 2, 3, 4, 5, 6].map((n) => [String(n), `H${n}`, n === 6])),
			`<label>${lang === 'es' ? 'Empezar en' : 'Start at'} <input id="start" type="number" min="1" max="999" value="1" class="num"></label>`,
			`<label>${lang === 'es' ? 'Plantilla del primer nivel' : 'Top-level template'} <input id="tpl" type="text" value="{n}" class="txt" aria-describedby="tplh"></label><span id="tplh" class="hint">${lang === 'es' ? 'Prueba «Capítulo {n}.»' : 'Try “Chapter {n}.”'}</span>`,
		],
		extra: (l, lang) => `<p class="hint">${lang === 'es' ? 'Títulos cambiados:' : 'Headings changed:'} <strong id="count">0</strong>. ${lang === 'es' ? 'Un título que termina en <code>^skipped</code> se queda sin número.' : 'A heading that ends in <code>^skipped</code> stays unnumbered.'}</p>`,
	},
	'spreadsheet-to-table': {
		en: { title: 'Spreadsheet to Table: live demo', desc: 'Paste cells copied from Excel or Google Sheets, a CSV or JSON, and get a clean Markdown table with aligned columns and right-aligned numbers.', lead: 'Copy cells from a spreadsheet and paste them below. The plugin reads tabs, commas, semicolons and JSON, and writes the Markdown table.' },
		es: { title: 'Spreadsheet to Table: demo en vivo', desc: 'Pega celdas copiadas de Excel o Google Sheets, un CSV o JSON, y obtén una tabla Markdown limpia con columnas alineadas y números a la derecha.', lead: 'Copia celdas de una hoja de cálculo y pégalas abajo. El plugin lee tabuladores, comas, punto y coma y JSON, y escribe la tabla Markdown.' },
		sample: { en: `Item\tQty\tPrice\nPens\t12\t$1.50\nNotebooks\t4\t$12.00\nStaplers | big\t1\t$18.25`, es: `Artículo\tCant.\tPrecio\nBolígrafos\t12\t1,50 €\nCuadernos\t4\t12,00 €\nGrapadoras | grandes\t1\t18,25 €` },
		controls: (lang) => [chk('header', lang === 'es' ? 'La primera fila es el encabezado' : 'First row is the header'), chk('numbers', lang === 'es' ? 'Alinear números a la derecha' : 'Right-align numbers'), chk('pad', lang === 'es' ? 'Alinear columnas en el código' : 'Pad columns in the source')],
		inLabel: { en: 'Paste from a spreadsheet, CSV or JSON', es: 'Pega desde una hoja de cálculo, CSV o JSON' },
		extra: (l, lang) => `<div class="area"><span class="lbl">${lang === 'es' ? 'Cómo se verá' : 'How it looks'}</span><div id="preview" class="tablewrap preview"></div></div>`,
	},
	'text-format': {
		en: { title: 'Text Case and Cleanup: live demo', desc: 'Change text to UPPER, lower, Title or Sentence case and clean pasted text: broken lines, double spaces, ligatures and invisible characters. Try it on your own text.', lead: 'Pick a case, tick the cleanup steps, and see the result. Acronyms like NASA and links stay as they are.' },
		es: { title: 'Text Case and Cleanup: demo en vivo', desc: 'Pasa el texto a MAYÚSCULAS, minúsculas, Título o frase y limpia texto pegado: líneas cortadas, espacios dobles, ligaduras y caracteres invisibles. Pruébalo con tu texto.', lead: 'Elige un tipo de letra, marca los pasos de limpieza y mira el resultado. Siglas como NASA y los enlaces se respetan.' },
		sample: { en: `the quick brown fox jumps over the lazy dog\nand the NASA team was  there too, with the\nco-\noperation of a  ​few  friends.\n\n\n\nLast line   `, es: `el zorro marrón rápido salta sobre el perro perezoso\ny el equipo de la NASA estaba  allí también, con la\ncolabo-\nración de  ​unos  amigos.\n\n\n\nÚltima línea   ` },
		controls: (lang) => [
			sel('case', lang === 'es' ? 'Tipo de letra' : 'Case', [['none', lang === 'es' ? 'Sin cambiar' : 'Leave as is'], ['upper', 'UPPER CASE'], ['lower', 'lower case'], ['title', 'Title Case', lang === 'en'], ['sentence', 'Sentence case', lang === 'es'], ['sentences', lang === 'es' ? 'Mayúscula tras cada punto' : 'Capitalize sentences'], ['words', 'Capitalize Each Word']]),
			chk('s-invisibles', lang === 'es' ? 'Quitar caracteres invisibles' : 'Remove invisible characters'), chk('s-ligatures', lang === 'es' ? 'Sustituir ligaduras (ﬁ, ﬂ)' : 'Replace ligatures (ﬁ, ﬂ)'), chk('s-join', lang === 'es' ? 'Unir líneas cortadas y palabras con guion' : 'Join wrapped lines and split words'), chk('s-spaces', lang === 'es' ? 'Colapsar espacios múltiples' : 'Collapse repeated spaces'), chk('s-trailing', lang === 'es' ? 'Quitar espacios al final de línea' : 'Remove trailing spaces'), chk('s-blank', lang === 'es' ? 'Colapsar líneas en blanco' : 'Collapse blank lines'),
		],
	},
	'same-fix': {
		product: 'text-format',
		en: { title: 'Fix one line, and the rest follow: live demo', button: 'Fix one line, see the rest follow', desc: 'Correct one line of a list by hand and the editor works out the same fix for the others: dates, names, bold labels, links. No patterns to write and no AI. Try it here.', lead: 'Correct one line by hand. The editor works out what you did, finds the other lines that need it, and shows you the changes before making them. No patterns to write, no AI.' },
		es: { title: 'Corrige una línea y las demás la siguen: demo en vivo', button: 'Corrige una línea y mira las demás', desc: 'Corrige a mano una línea de una lista y el editor deduce el mismo arreglo para las demás: fechas, nombres, etiquetas en negrita, enlaces. Sin patrones y sin IA. Pruébalo.', lead: 'Corrige una línea a mano. El editor deduce qué hiciste, busca las demás líneas que lo necesitan y te enseña los cambios antes de hacerlos. Sin escribir patrones y sin IA.' },
		examples: {
			en: [
				['Dates', '# Trips\n- 03/14/2025 Flight to Lisbon\n- 04/02/2025 Train to Porto\n- 04/19/2025 Back home\n- 06/27/2025 Lake weekend\n- No date yet: Kyoto\n- 09/05/2025 Conference\n- 11/30/2025 Family dinner', 2, '- 2025-03-14 Flight to Lisbon'],
				['Films', '# Watched\n- Alien (1979) - Ridley Scott\n- Paprika (2006) - Satoshi Kon\n- Something with Noor, ask her\n- Portrait of a Lady on Fire (2019) - Céline Sciamma\n- Roma (2018) - Alfonso Cuarón', 2, '- Ridley Scott, *Alien* (1979)'],
				['Bold labels', '# Project\n- Budget: 1,200 for the first phase\n- Deadline: end of March\n- Call the printer\n- Owner: Priya\n- Next step: a sample on thicker paper', 2, '- **Budget:** 1,200 for the first phase'],
				['Links', '# To read\n- Tidal power - https://example.org/tidal\n- A history of maps - https://example.org/maps\n- Ask Noor for the third one\n- Sourdough basics - https://example.org/bread\n- Night trains - https://example.org/trains', 2, '- [Tidal power](https://example.org/tidal)'],
			],
			es: [
				['Fechas', '# Viajes\n- 14/03/2025 Vuelo a Lisboa\n- 02/04/2025 Tren a Oporto\n- 19/04/2025 Vuelta a casa\n- 27/06/2025 Fin de semana en el lago\n- Sin fecha: Kioto\n- 05/09/2025 Congreso\n- 30/11/2025 Cena familiar', 2, '- 2025-03-14 Vuelo a Lisboa'],
				['Películas', '# Vistas\n- Alien (1979) - Ridley Scott\n- Paprika (2006) - Satoshi Kon\n- Una con Noor, preguntarle\n- Retrato de una mujer en llamas (2019) - Céline Sciamma\n- Roma (2018) - Alfonso Cuarón', 2, '- Ridley Scott, *Alien* (1979)'],
				['Etiquetas en negrita', '# Proyecto\n- Presupuesto: 1.200 para la primera fase\n- Entrega: finales de marzo\n- Llamar a la imprenta\n- Responsable: Priya\n- Siguiente paso: una prueba en papel más grueso', 2, '- **Presupuesto:** 1.200 para la primera fase'],
				['Enlaces', '# Para leer\n- Energía de las mareas - https://example.org/mareas\n- Historia de los mapas - https://example.org/mapas\n- Preguntar a Noor por el tercero\n- Pan de masa madre - https://example.org/pan\n- Trenes nocturnos - https://example.org/trenes', 2, '- [Energía de las mareas](https://example.org/mareas)'],
			],
		},
		custom: (l, lang, d) => {
			const es = lang === 'es';
			const list = d.examples[lang];
			const status = es
				? { start: 'Corrige la línea marcada: déjala como «{want}».', label: 'Lo ha deducido. Pulsa la etiqueta para ver los cambios.', preview: 'Todavía no ha cambiado nada. Pulsa un cambio para dejarlo fuera; «Aplicar» (o Enter) hace el resto.', done: 'Hecho: tú corregiste una y el resto cambió solo ({count} más). «Deshacer» las devuelve todas de una vez.', undone: 'Deshecho. Solo queda tu propia corrección.', quiet: 'No está lo bastante seguro como para ofrecerlo por su cuenta. En Obsidian hay una orden para pedírselo igualmente:', none: 'No encuentra otra línea con la misma forma. Prueba con otra corrección, o corrige una segunda línea igual que la primera.', own: 'Tu propia lista. Corrige a mano una de sus líneas.' }
				: { start: 'Correct the marked line so it reads “{want}”.', label: 'It worked out what you did. Press the label to see the changes.', preview: 'Nothing has changed yet. Click a change to leave it out; Apply (or Enter) makes the rest.', done: 'Done: you corrected one and {count} more changed by themselves. Undo takes them all back at once.', undone: 'Undone. Only your own correction stays.', quiet: 'It is not sure enough to offer the fix by itself. In Obsidian there is a command to ask anyway:', none: 'It finds no other line of the same shape. Try another correction, or correct a second line like the first.', own: 'Your own list. Correct one of its lines by hand.' };
			const data = Object.entries(status).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
			const json = JSON.stringify(list.map(([, text, line, want]) => ({ text, line, want }))).replace(/</g, '\\u003c');
			return `<div class="demo fix"><div class="ctl" role="group" aria-label="${es ? 'Ejemplos' : 'Examples'}">${list.map(([name], i) => `<button type="button" class="chip" data-example="${i}" aria-pressed="${i === 0}">${esc(name)}</button>`).join('')}</div>`
				+ `<p id="status" class="fx-status" role="status"${data}></p>`
				+ `<p class="fx-actions"><button type="button" id="show" class="btn">${es ? 'Escríbelo por mí' : 'Type it for me'}</button> <button type="button" id="again" class="btn alt">${es ? 'Empezar de nuevo' : 'Start again'}</button> <button type="button" id="ask" class="btn alt" hidden>${es ? 'Pedírselo' : 'Ask anyway'}</button> <button type="button" id="undo" class="btn alt" hidden>${es ? 'Deshacer' : 'Undo'}</button></p>`
				+ `<span id="inl" class="sr">${es ? 'Nota de ejemplo, puedes escribir en ella' : 'Sample note, you can type in it'}</span><div id="in" class="fx-note"></div>`
				+ `<script type="application/json" id="examples">${json}</script></div>\n`
				+ `<p class="hint">${es ? 'También puedes borrar la nota y pegar una lista tuya: fechas, nombres al revés, etiquetas, enlaces, cambios de orden. Con una sola corrección no siempre acierta con todas las líneas: por eso enseña los cambios antes. Si se queda corto, corrige una segunda línea y afina.' : 'You can also clear the note and paste a list of your own: dates, names to turn round, labels, links, things to reorder. One correction is not always enough to get every line right, which is why you see the changes first. If it falls short, correct a second line and it narrows down.'}</p>\n`;
		},
	},
	'folder-counts': {
		en: { title: 'Folder Counts: live demo', desc: 'List a few file paths and see how Folder Counts adds up notes, files or size for every folder, with subfolders included or not, and excluded folders left out.', lead: 'Edit the file list (one path per line, optional size in bytes) and watch the number beside each folder change.' },
		es: { title: 'Folder Counts: demo en vivo', desc: 'Escribe unas rutas de archivos y mira cómo Folder Counts suma notas, archivos o tamaño de cada carpeta, con o sin subcarpetas y dejando fuera las carpetas excluidas.', lead: 'Edita la lista de archivos (una ruta por línea, tamaño en bytes opcional) y mira cambiar el número junto a cada carpeta.' },
		sample: { en: `Projects/Plan.md 2400\nProjects/Budget.md 1800\nProjects/Ideas/One.md 900\nProjects/Ideas/Two.md 700\nProjects/Ideas/sketch.png 90000\nDaily/2026-11-01.md 500\nDaily/2026-11-02.md 650\nArchive/Old/Notes.md 3000\nReadme.md 300`, es: `Proyectos/Plan.md 2400\nProyectos/Presupuesto.md 1800\nProyectos/Ideas/Una.md 900\nProyectos/Ideas/Otra.md 700\nProyectos/Ideas/boceto.png 90000\nDiario/2026-11-01.md 500\nDiario/2026-11-02.md 650\nArchivo/Viejo/Notas.md 3000\nLeeme.md 300` },
		controls: (lang) => [
			sel('mode', lang === 'es' ? 'Contar' : 'Count', [['notes', lang === 'es' ? 'Notas (.md)' : 'Notes (.md)', true], ['files', lang === 'es' ? 'Todos los archivos' : 'All files'], ['size', lang === 'es' ? 'Tamaño' : 'Size']]),
			chk('recursive', lang === 'es' ? 'Incluir subcarpetas' : 'Include subfolders'),
			`<label>${lang === 'es' ? 'Carpetas excluidas (separadas por comas)' : 'Excluded folders (comma-separated)'} <input id="skip" type="text" class="txt" value="" placeholder="${lang === 'es' ? 'Archivo' : 'Archive'}"></label>`,
		],
		custom: (l, lang, d) => `<div class="demo"><div class="ctl">${d.controls(lang).join('')}</div><div class="cols">${area('in', lang === 'es' ? 'Archivos (ruta y tamaño)' : 'Files (path and size)', d.sample[lang])}<div class="area"><span class="lbl">${lang === 'es' ? 'Resultado' : 'Result'}</span><div id="tree" class="tree" aria-live="polite"></div></div></div></div>`,
	},
	'dataview-to-bases': {
		en: { title: 'Convert Dataview to Bases: free online converter', desc: 'Paste a Dataview query (TABLE, LIST, WHERE, SORT, GROUP BY) and get the Obsidian Bases block to replace it, with what to check and, when Bases cannot do it, why and what to do.', lead: 'Paste a Dataview query and copy the Bases block that replaces it. When Bases cannot show the same thing, you see why and what to do instead.' },
		es: { title: 'Convertir Dataview a Bases: conversor gratis en línea', desc: 'Pega una consulta Dataview (TABLE, LIST, WHERE, SORT, GROUP BY) y obtén el bloque de Bases de Obsidian que la sustituye, con qué revisar y, si Bases no puede, por qué y qué hacer.', lead: 'Pega una consulta Dataview y copia el bloque de Bases que la sustituye. Si Bases no puede mostrar lo mismo, ves por qué y qué hacer.' },
		examples: [
			['Books by rating', 'Libros por nota', 'TABLE author, rating AS "Rating"\nFROM "Books"\nWHERE rating >= 4\nSORT rating DESC\nLIMIT 10'],
			['Projects due this week', 'Proyectos que vencen esta semana', 'TABLE due, status\nFROM #project\nWHERE due <= date(today) + dur(7 days) AND status != "done"\nSORT due ASC'],
			['Pages per author', 'Páginas por autor', 'TABLE length(rows) AS "Books", sum(rows.pages) AS "Pages"\nFROM "Books"\nGROUP BY author'],
			['Open tasks (not convertible)', 'Tareas abiertas (no convertible)', 'TASK FROM "Projects"\nWHERE !completed'],
		],
		custom: (l, lang, d) => {
			const es = lang === 'es';
			const opts = [`<option value="">${es ? 'Elige un ejemplo' : 'Pick an example'}</option>`, ...d.examples.map(([en, sp, q]) => `<option value="${esc(q)}">${esc(es ? sp : en)}</option>`)].join('');
			const status = es
				? { empty: 'Pega una consulta Dataview.', full: 'Convertida: Bases muestra lo mismo.', partly: 'Convertida, con algo que revisar (abajo).', none: 'No se puede convertir: Bases no lo expresa.' }
				: { empty: 'Paste a Dataview query.', full: 'Converted: Bases shows the same notes.', partly: 'Converted, with something to check (below).', none: 'Not converted: Bases cannot express it.' };
			const data = Object.entries(status).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
			return `<div class="demo"><div class="ctl"><label>${es ? 'Ejemplos' : 'Examples'} <select id="ex">${opts}</select></label></div>`
				+ `<div class="cols">${area('in', es ? 'Consulta Dataview' : 'Dataview query', d.examples[0][2])}`
				+ `<div class="area"><span class="lbl" id="outl">${es ? 'Bloque de Bases (pégalo en tu nota)' : 'Bases block (paste it into your note)'}</span><pre id="out" class="out" role="region" tabindex="0" aria-labelledby="outl"></pre>${copyBtn(l)}</div></div>`
				+ `<p id="status" class="status" role="status"${data}></p>`
				+ `<p id="notesl" class="lbl" data-check="${esc(es ? 'Qué revisar (en inglés, como en el plugin):' : 'What to check:')}" data-why="${esc(es ? 'Por qué (en inglés, como en el plugin):' : 'Why:')}" data-todo="${esc(es ? 'Qué hacer:' : 'What to do:')}" hidden></p><ul id="notes" class="notes"></ul>`
				+ `<p class="actions"><a class="btn" href="obsidian://show-plugin?id=dataview-to-bases">${es ? 'Convierte todo tu vault con el plugin' : 'Convert your whole vault with the plugin'}</a></p>`
				+ `<p class="hint">${es ? 'El plugin gratis convierte la consulta donde está el cursor o todas las de una nota, y hace un informe de todo el vault con lo que se puede convertir. El botón abre Obsidian en la ficha del plugin.' : 'The free plugin converts the query at the cursor or every query in a note, and writes a report of every query in your vault and whether it converts. The button opens Obsidian on the plugin’s page.'}</p></div>`;
		},
	},
};

export function hasDemo(slug) { // slug of a product
	return demosOf(slug).length > 0;
}

export function renderDemo(slug, prod, lang = 'en') {
	const d = DEMOS[slug];
	const l = L[lang];
	const t = T[lang];
	const url = demoUrl(slug, lang);
	const other = demoUrl(slug, lang === 'es' ? 'en' : 'es');
	const base = lang === 'es' ? `${SITE}/catalog/es/` : `${SITE}/catalog/`;
	const prodUrl = `${base}${productOf(slug)}/`;
	const text = d[lang];
	const image = `${SITE}/catalog/og-default.png`;
	const jsonld = [
		{ '@context': 'https://schema.org', '@type': 'WebApplication', name: text.title, description: text.desc, url, inLanguage: lang, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, isBasedOn: prod.repoUrl, author: { '@type': 'Organization', name: 'Hidden Problems Lab', url: SITE + '/' } },
		{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.catalog, item: base }, { '@type': 'ListItem', position: 2, name: prod.name, item: prodUrl }, { '@type': 'ListItem', position: 3, name: l.try, item: url }] },
	];
	let h = head({ title: text.title, description: text.desc, canonical: url, image, jsonld, lang, alts: [{ lang: lang === 'es' ? 'en' : 'es', url: other }] });
	h += `<nav class="crumbs" aria-label="${t.breadcrumb}"><a href="${base}">${t.catalog}</a> <span aria-hidden="true">/</span> <a href="${prodUrl}">${esc(prod.name)}</a></nav>\n<p class="eyebrow">${esc(l.try)}</p>\n<h1>${esc(text.title.replace(/: .*$/, ''))}</h1>\n<p class="lead">${esc(text.lead)}</p>\n<p class="actions">`;
	if (prod.install) h += `<a class="btn" href="${esc(prod.install.url)}" rel="noopener">${esc(l.install)}</a> `;
	h += `<a class="btn alt" href="${prodUrl}">${esc(l.about)}</a></p>\n`;
	if (d.custom) h += d.custom(l, lang, d);
	else {
		const inLabel = d.inLabel ? d.inLabel[lang] : l.input;
		h += `<div class="demo"><div class="ctl">${d.controls(lang).join('')}</div><div class="cols">${area('in', inLabel, d.sample[lang])}${out(l)}</div>${d.extra ? d.extra(l, lang) : ''}</div>\n`;
	}
	h += `<p class="note">${esc(l.local)} ${esc(l.note)}</p>\n<script src="/catalog/demos/${slug}.js" defer></script>\n`;
	return h + footFor(lang);
}
