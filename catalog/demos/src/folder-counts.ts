import { countTree, DEFAULT_OPTIONS, describe, formatAmount, shownCount } from '@plugin/src/count.ts';
import type { CountMode, FolderCount, TreeFolder, TreeItem } from '@plugin/src/count.ts';
import { $, onChange } from './dom.ts';

// One path per line, optionally followed by its size in bytes: `Projects/Plan.md 1200`.
function buildTree(text: string): TreeFolder {
	const root: TreeFolder = { path: '/', children: [] };
	const folders = new Map<string, TreeFolder>([['/', root]]);
	const folderAt = (path: string): TreeFolder => {
		let f = folders.get(path);
		if (f) return f;
		const cut = path.lastIndexOf('/');
		const parent = folderAt(cut < 0 ? '/' : path.slice(0, cut));
		f = { path, children: [] };
		parent.children.push(f);
		folders.set(path, f);
		return f;
	};
	for (const raw of text.split('\n')) {
		const m = /^\s*(\S.*?)(?:\s+(\d+))?\s*$/.exec(raw);
		if (!m) continue;
		const path = m[1].replace(/^\/+/, '');
		const name = path.slice(path.lastIndexOf('/') + 1);
		const dot = name.lastIndexOf('.');
		if (!name || dot <= 0) continue;
		const cut = path.lastIndexOf('/');
		const file: TreeItem = { path, extension: name.slice(dot + 1).toLowerCase(), stat: { size: Number(m[2] || 1000), mtime: 0 } };
		folderAt(cut < 0 ? '/' : path.slice(0, cut)).children.push(file);
	}
	return root;
}

function draw(folder: TreeFolder, counts: Map<string, FolderCount>, mode: CountMode, recursive: boolean, ul: HTMLElement): void {
	const count = counts.get(folder.path);
	if (!count) return;
	const li = document.createElement('li');
	const name = document.createElement('span');
	name.textContent = folder.path === '/' ? '/' : folder.path.slice(folder.path.lastIndexOf('/') + 1);
	const badge = document.createElement('span');
	badge.className = 'badge';
	badge.textContent = formatAmount(shownCount(count, recursive), { mode }, false);
	badge.title = describe(count, { ...DEFAULT_OPTIONS, mode, recursive });
	li.append(name, ' ', badge);
	const sub = folder.children.filter((c): c is TreeFolder => Array.isArray(c.children) && counts.has(c.path));
	if (sub.length) {
		const inner = document.createElement('ul');
		for (const c of sub) draw(c, counts, mode, recursive, inner);
		li.appendChild(inner);
	}
	ul.appendChild(li);
}

onChange(['in', 'mode', 'recursive', 'skip'], () => {
	const mode = ($('mode') as HTMLSelectElement).value as CountMode;
	const recursive = ($('recursive') as HTMLInputElement).checked;
	const excludedFolders = ($('skip') as HTMLInputElement).value.split(',').map((s) => s.trim()).filter(Boolean);
	const root = buildTree(($('in') as HTMLTextAreaElement).value);
	const counts = countTree(root, { ...DEFAULT_OPTIONS, mode, recursive, excludedFolders });
	const ul = document.createElement('ul');
	draw(root, counts, mode, recursive, ul);
	$('tree').replaceChildren(ul);
});
