// "Pick and copy" recipes for Obsidian Bases. Pure functions: the page runs this file in the browser,
// Node tests it, and verify.mjs pastes every block into the real Obsidian app and checks the rows.

// A text literal inside a Bases expression.
export const lit = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
// A note property in an expression: note.due, or note["due date"] for names that are not plain words.
export const prop = (name) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? `note.${name}` : `note[${lit(name)}]`);
// The same property in `order`, `sort` and `image`, where Bases wants note.<name> as written.
const col = (name) => `note.${name}`;
// Any string as a YAML single-quoted scalar.
export const y = (s) => `'${String(s).replace(/'/g, "''")}'`;

const folderOf = (v = '') => v.replace(/^\/+|\/+$/g, '');
const inFolder = (v) => (folderOf(v) ? [`file.inFolder(${lit(folderOf(v))})`] : []);
const hasTag = (v = '') => {
	const tag = v.replace(/^#+/, '');
	return tag ? [`file.hasTag(${lit(tag)})`] : [];
};
const NOTES = 'file.ext == "md"';
// An optional folder to leave out, such as the one with templates.
const notIn = (v = '') => (folderOf(v) ? [`!file.inFolder(${lit(folderOf(v))})`] : []);
const whole = (v, fallback, min = 1) => {
	const n = Math.floor(Number(v === '' ? NaN : v));
	return n >= min && n <= 3650 ? n : fallback;
};
// True for a text property with that value, and for a list that holds it.
const has = (name, value) => `list(${prop(name)}).contains(${lit(value)})`;
// Names the block shows inside Obsidian.
const NAMES = {
	en: { recent: 'Recently edited', forgotten: 'Forgotten notes', due: 'Due soon', reading: 'Reading list', gallery: 'Gallery', birthdays: 'Birthdays', next: 'Next birthday', turns: 'Turns', links: 'Links here', folder: 'In this folder', untagged: 'No tags' },
	es: { recent: 'Editadas hace poco', forgotten: 'Notas olvidadas', due: 'Vence pronto', reading: 'Por leer', gallery: 'Galería', birthdays: 'Cumpleaños', next: 'Próximo cumpleaños', turns: 'Cumple', links: 'Enlazan aquí', folder: 'En esta carpeta', untagged: 'Sin etiquetas' },
};
const names = (lang) => NAMES[lang] || NAMES.en;

/** Builds the block from plain data; every user value has already been turned into an expression. */
export function block({ filters, formulas, properties, view }) {
	const out = ['```base'];
	out.push('filters:', '  and:', ...filters.map((f) => `    - ${y(f)}`));
	if (formulas) out.push('formulas:', ...Object.entries(formulas).map(([k, v]) => `  ${k}: ${y(v)}`));
	if (properties) out.push('properties:', ...Object.entries(properties).flatMap(([k, v]) => [`  ${y(k)}:`, `    displayName: ${y(v)}`]));
	out.push('views:', `  - type: ${view.type}`, `    name: ${y(view.name)}`);
	if (view.limit) out.push(`    limit: ${view.limit}`);
	if (view.image) out.push(`    image: ${y(view.image)}`);
	if (view.imageAspectRatio) out.push(`    imageAspectRatio: ${view.imageAspectRatio}`);
	out.push('    order:', ...view.order.map((c) => `      - ${y(c)}`));
	if (view.sort) out.push('    sort:', ...view.sort.flatMap(([p, d]) => [`      - property: ${y(p)}`, `        direction: ${d}`]));
	out.push('```');
	return out.join('\n') + '\n';
}

// field: [key, kind, default]. kind is only the input type the page draws.
export const RECIPES = [
	{
		id: 'recently-edited',
		fields: [['days', 'number', '7'], ['folder', 'text', ''], ['skip', 'text', '']],
		build: (v, lang) => block({
			filters: [NOTES, `file.mtime > now() - "${whole(v.days, 7)} days"`, 'file.path != this.file.path', ...inFolder(v.folder), ...notIn(v.skip)],
			view: { type: 'table', name: names(lang).recent, limit: 25, order: ['file.name', 'file.mtime', 'file.folder'], sort: [['file.mtime', 'DESC']] },
		}),
	},
	{
		id: 'forgotten-notes',
		fields: [['days', 'number', '90'], ['folder', 'text', ''], ['skip', 'text', '']],
		build: (v, lang) => block({
			filters: [NOTES, `file.mtime < now() - "${whole(v.days, 90)} days"`, ...inFolder(v.folder), ...notIn(v.skip)],
			view: { type: 'table', name: names(lang).forgotten, limit: 25, order: ['file.name', 'file.mtime', 'file.folder'], sort: [['file.mtime', 'ASC']] },
		}),
	},
	{
		id: 'due-soon',
		fields: [['date', 'text', 'due'], ['days', 'number', '7'], ['status', 'text', 'status'], ['done', 'text', 'done'], ['skip', 'text', '']],
		build: (v, lang) => {
			const d = v.date || 'due';
			const s = v.status || 'status';
			return block({
				filters: [NOTES, `!${prop(d)}.isEmpty()`, `date(${prop(d)}) <= today() + "${whole(v.days, 7, 0)} days"`, `${prop(s)}.isEmpty() || !${has(s, v.done || 'done')}`, ...notIn(v.skip)],
				view: { type: 'table', name: names(lang).due, order: ['file.name', col(d), col(s)], sort: [[col(d), 'ASC']] },
			});
		},
	},
	{
		id: 'reading-list',
		fields: [['tag', 'text', 'book'], ['status', 'text', 'status'], ['value', 'text', 'to-read'], ['author', 'text', 'author'], ['skip', 'text', '']],
		build: (v, lang) => {
			const s = v.status || 'status';
			const a = v.author || 'author';
			return block({
				filters: [NOTES, ...hasTag(v.tag || 'book'), has(s, v.value || 'to-read'), ...notIn(v.skip)],
				view: { type: 'table', name: names(lang).reading, order: ['file.name', col(a), col(s)], sort: [['file.name', 'ASC']] },
			});
		},
	},
	{
		id: 'cover-gallery',
		fields: [['tag', 'text', 'book'], ['cover', 'text', 'cover'], ['author', 'text', 'author'], ['skip', 'text', '']],
		build: (v, lang) => block({
			filters: [NOTES, ...hasTag(v.tag || 'book'), ...notIn(v.skip)],
			view: { type: 'cards', name: names(lang).gallery, image: col(v.cover || 'cover'), imageAspectRatio: 1.5, order: ['file.name', col(v.author || 'author')], sort: [['file.name', 'ASC']] },
		}),
	},
	{
		id: 'birthdays',
		fields: [['date', 'text', 'birthday'], ['days', 'number', '60'], ['skip', 'text', '']],
		build: (v, lang) => {
			const d = v.date || 'birthday';
			const born = `date(${prop(d)})`;
			// Adding whole years to the birth date: 29 February becomes the 28th in other years.
			const thisYear = `(${born} + ((today().year - ${born}.year).toString() + "y"))`;
			const nextYear = `(${born} + ((today().year - ${born}.year + 1).toString() + "y"))`;
			return block({
				filters: [NOTES, `!${prop(d)}.isEmpty()`, `formula.next <= today() + "${whole(v.days, 60)} days"`, ...notIn(v.skip)],
				formulas: { next: `if(${thisYear} < today(), ${nextYear}, ${thisYear})`, turns: `formula.next.year - ${born}.year` },
				properties: { 'formula.next': names(lang).next, 'formula.turns': names(lang).turns },
				view: { type: 'table', name: names(lang).birthdays, order: ['file.name', 'formula.next', 'formula.turns'], sort: [['formula.next', 'ASC']] },
			});
		},
	},
	{
		id: 'links-here',
		fields: [],
		build: (v, lang) => block({
			filters: [NOTES, 'file.hasLink(this.file)', 'file.path != this.file.path'],
			view: { type: 'table', name: names(lang).links, order: ['file.name', 'file.mtime'], sort: [['file.mtime', 'DESC']] },
		}),
	},
	{
		id: 'folder-index',
		fields: [],
		build: (v, lang) => block({
			filters: [NOTES, 'file.folder == this.file.folder', 'file.path != this.file.path'],
			view: { type: 'table', name: names(lang).folder, order: ['file.name', 'file.mtime'], sort: [['file.name', 'ASC']] },
		}),
	},
	{
		id: 'untagged',
		fields: [['folder', 'text', ''], ['skip', 'text', '']],
		build: (v, lang) => block({
			filters: [NOTES, 'file.tags.isEmpty()', ...inFolder(v.folder), ...notIn(v.skip)],
			view: { type: 'table', name: names(lang).untagged, limit: 50, order: ['file.name', 'file.folder', 'file.mtime'], sort: [['file.mtime', 'DESC']] },
		}),
	},
];

export const recipe = (id) => RECIPES.find((r) => r.id === id);
export const defaults = (r) => Object.fromEntries(r.fields.map(([k, , d]) => [k, d]));
