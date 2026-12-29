// Pastes every recipe into the real Obsidian desktop app and checks which notes Bases lists.
//   cd <obsidian-dev>/tools/obsidian-e2e && bash start.sh <any plugin folder or owner/repo@tag>
//   node <this repo>/catalog/recipes/verify.mjs <obsidian-dev>/tools/obsidian-e2e [shots-folder]
// Exit 1 on any wrong list. Then: bash stop.sh
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { RECIPES, defaults, recipe } from './recipes.js';

const [harness, shots] = process.argv.slice(2);
if (!harness) throw new Error('usage: node verify.mjs <obsidian-e2e folder> [shots folder]');
const { connect } = await import(pathToFileURL(path.join(path.resolve(harness), 'lib.mjs')));
if (shots) fs.mkdirSync(shots, { recursive: true });

const iso = (days, year) => {
	const d = new Date(Date.now() + days * 864e5);
	const p = (n) => String(n).padStart(2, '0');
	return `${year ?? d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const fm = (o, body = '') => `---\n${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${body}\n`;

// Plain covers drawn here, so the gallery shows pictures without any download.
const cover = (bg, title, author) => `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450"><rect width="300" height="450" fill="${bg}"/><rect x="18" y="18" width="264" height="414" fill="none" stroke="#f3e9d2" stroke-width="3"/><text x="150" y="190" text-anchor="middle" font-family="Georgia,serif" font-size="44" fill="#f3e9d2">${title}</text><text x="150" y="380" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#f3e9d2">${author}</text></svg>`;

// Every file of the test vault: [path, text, days since last edit].
const FILES = [
	['Books/Dune.md', fm({ tags: '[book]', status: 'to-read', author: 'Frank Herbert', cover: '"[[dune.svg]]"' }), 2],
	['Books/Emma.md', fm({ tags: '[book]', status: 'read', author: 'Jane Austen', cover: '"[[emma.svg]]"' }), 200],
	['Books/Ulysses.md', fm({ tags: '[book]', status: 'to-read', author: 'James Joyce', cover: '"[[ulysses.svg]]"' }), 120],
	['Covers/dune.svg', cover('#8a5a2b', 'DUNE', 'Frank Herbert'), 1],
	['Covers/emma.svg', cover('#2f5d50', 'EMMA', 'Jane Austen'), 1],
	['Covers/ulysses.svg', cover('#2b3f73', 'ULYSSES', 'James Joyce'), 1],
	['Projects/Kitchen.md', fm({ due: iso(3), status: 'doing' }, 'Quote for [[Home]] #home'), 1],
	['Projects/Taxes.md', fm({ due: iso(-4), status: 'waiting' }), 10],
	['Projects/Garden.md', fm({ due: iso(2), status: 'done' }), 2],
	['Projects/Trip.md', fm({ due: iso(40), status: 'doing' }), 3],
	['Projects/No status.md', fm({ due: iso(1) }), 4],
	['People/Ana.md', fm({ birthday: iso(10, 1990) }, '#person'), 300],
	['People/Ben.md', fm({ birthday: iso(-10, 1985) }, '#person'), 290],
	['People/Cleo.md', fm({ birthday: iso(0, 2000) }, '#person'), 280],
	['House/Home.md', 'Index of the house\n', 1],
	['House/Boiler.md', 'See [[Home]]\n', 400],
	['House/Paint.md', 'Colours, see [[Home]] #home\n', 5],
	['People/Leap.md', fm({ birthday: '1992-02-29' }, '#person'), 270],
	['Templates/Book template.md', fm({ tags: '[book]', status: 'to-read', birthday: iso(1, 1990), due: iso(1) }), 500],
	['Projects/Listed done.md', fm({ due: iso(1), status: '[done]' }), 600],
	['Books/Listed.md', fm({ tags: '[book]', status: '[to-read]' }), 590],
	['Odd folder/It\'s "here".md', fm({ 'due date': iso(1), 'state of it': 'open' }), 1],
];

// What each recipe must list, by note name. `only` changes some fields; `from` is the note that holds the block.
const skip = 'Templates';
const EXPECT = [
	{ id: 'recently-edited', only: { skip }, rows: ['Dune', 'Kitchen', 'Garden', 'Trip', 'No status', 'Paint', 'It\'s "here"', 'Home'], anyOrder: true },
	{ id: 'recently-edited', label: 'one folder, newest first', only: { folder: 'Projects' }, rows: ['Kitchen', 'Garden', 'Trip', 'No status'] },
	{ id: 'forgotten-notes', only: { skip }, rows: ['Listed done', 'Listed', 'Boiler', 'Ana', 'Ben', 'Cleo', 'Leap', 'Emma', 'Ulysses'] },
	{ id: 'due-soon', label: 'a list that holds done is finished', only: { skip }, rows: ['Taxes', 'No status', 'Kitchen'] },
	{ id: 'due-soon', label: 'spaces and quotes', only: { date: 'due date', status: 'state of it', done: 'it\'s "done"', skip }, rows: ['It\'s "here"'] },
	{ id: 'reading-list', label: 'status as text or list', only: { skip }, rows: ['Dune', 'Listed', 'Ulysses'] },
	{ id: 'cover-gallery', only: { skip }, rows: ['Dune', 'Emma', 'Listed', 'Ulysses'] },
	{ id: 'birthdays', only: { skip }, rows: ['Cleo', 'Ana'] },
	{ id: 'birthdays', label: 'whole year, with 29 February', only: { days: '367', skip }, rows: ['Cleo', 'Ana', 'Leap', 'Ben'] },
	{ id: 'links-here', from: 'House/Home.md', rows: ['Paint', 'Kitchen', 'Boiler'], anyOrder: true },
	{ id: 'folder-index', from: 'House/Home.md', rows: ['Boiler', 'Paint'] },
	{ id: 'untagged', only: { folder: 'House' }, rows: ['Home', 'Boiler'] },
];
// Files that only exist to break things; they are removed before the pictures are taken.
const EDGE = ['Odd folder/It\'s "here".md', 'Projects/No status.md', 'Projects/Listed done.md', 'Books/Listed.md', 'Templates/Book template.md', 'People/Leap.md', 'Welcome.md'];

const o = await connect(Number(process.env.E2E_PORT || 9222));
let failed = 0;
try {
	await o.eval(async (files) => {
		for (const [p, text, age] of files) {
			const dir = p.split('/').slice(0, -1).join('/');
			if (dir && !app.vault.getAbstractFileByPath(dir)) await app.vault.createFolder(dir);
			const when = Date.now() - age * 864e5;
			const old = app.vault.getAbstractFileByPath(p);
			if (old) await app.vault.delete(old);
			await app.vault.create(p, text, { mtime: when, ctime: when });
		}
	}, FILES);
	await o.wait(2500);
	const names = FILES.map(([p]) => p.split('/').pop().replace(/\.md$/, ''));
	// Pastes a block into its note and returns the text of the rendered base, never the note's own.
	const draw = async (host, text, rows) => {
		const prefix = FILES.find(([p]) => p === host)?.[1] ?? '';
		await o.write(host, `${prefix}${text}`);
		await o.wait(400);
		await o.view(host, 'preview');
		let got = [];
		let seen = '';
		for (let i = 0; i < 30; i++) {
			await o.wait(500);
			seen = await o.eval(() => app.workspace.getLeavesOfType('markdown')[0].view.containerEl.querySelector('.markdown-reading-view .bases-view')?.innerText ?? '');
			const lines = seen.split(/[\n\t]/).map((x) => x.trim());
			got = names.filter((n) => lines.includes(n)).sort((a, b) => lines.indexOf(a) - lines.indexOf(b));
			if (got.length >= rows && i > 3) break;
		}
		return { got, seen };
	};
	for (const e of EXPECT) {
		const r = recipe(e.id);
		const { got, seen } = await draw(e.from || 'Recipe.md', r.build({ ...defaults(r), ...e.only }), e.rows.length);
		const want = e.anyOrder ? [...e.rows].sort() : e.rows;
		const have = e.anyOrder ? [...got].sort() : got;
		// The order is part of the promise: every recipe says how it sorts.
		const ok = JSON.stringify(want) === JSON.stringify(have);
		if (!ok) failed++;
		console.log(`${ok ? 'ok ' : 'BAD'} ${e.id}${e.label ? ` (${e.label})` : ''}: ${have.join(', ') || '(nothing)'}${ok ? '' : `  — expected ${want.join(', ')}\n${seen.slice(0, 600)}`}`);
	}
	// The pictures on the page: the default block of each recipe, on the tidy vault, in a narrow window.
	if (shots) {
		await o.eval(async (edge) => {
			for (const p of edge) {
				const f = app.vault.getAbstractFileByPath(p);
				if (f) await app.vault.delete(f);
			}
			const odd = app.vault.getAbstractFileByPath('Odd folder');
			if (odd) await app.vault.delete(odd, true);
			app.workspace.leftSplit.collapse();
			document.head.appendChild(document.createElement('style')).append('.status-bar{display:none!important}');
		}, EDGE);
		await o.cdp.send('Emulation.setDeviceMetricsOverride', { width: 640, height: 1800, deviceScaleFactor: 1, mobile: false });
		for (const r of RECIPES) {
			const e = EXPECT.find((x) => x.id === r.id);
			await draw(e.from || 'Recipe.md', r.build(defaults(r)), 1);
			await o.wait(800);
			const box = await o.page.locator('.markdown-reading-view .bases-view').first().boundingBox();
			const { data } = await o.cdp.send('Page.captureScreenshot', { clip: { ...box, scale: 2 }, captureBeyondViewport: true });
			fs.writeFileSync(path.join(shots, `${r.id}.png`), Buffer.from(data, 'base64'));
		}
	}
	const covered = new Set(EXPECT.map((e) => e.id));
	for (const r of RECIPES) if (!covered.has(r.id)) { failed++; console.log(`BAD ${r.id}: no expectation`); }
} finally {
	await o.browser?.close?.();
}
console.log(failed ? `${failed} wrong` : 'all recipes list the right notes');
process.exit(failed ? 1 : 0);
