import { readAnyDelimited } from '@plugin/src/delimited.ts';
import { jsonToRows } from '@plugin/src/json.ts';
import { toMarkdownTable, splitRow } from '@plugin/src/markdown.ts';
import type { Align } from '@plugin/src/transform.ts';
import { $, onChange, wireCopy } from './dom.ts';

const flag = (id: string) => ($(id) as HTMLInputElement).checked;

function preview(markdown: string, header: boolean): void {
	const lines = markdown.split('\n');
	const rows = lines.filter((_, i) => !(header && i === 1)).map((l) => splitRow(l));
	const table = document.createElement('table');
	rows.forEach((cells, r) => {
		const tr = table.insertRow();
		for (const c of cells) {
			const cell = document.createElement(header && r === 0 ? 'th' : 'td');
			cell.textContent = c.replace(/\\\|/g, '|');
			tr.appendChild(cell);
		}
	});
	$('preview').replaceChildren(table);
}

onChange(['in', 'header', 'numbers', 'pad'], () => {
	const text = ($('in') as HTMLTextAreaElement).value;
	const trimmed = text.trim();
	const asJson = trimmed.startsWith('[') || trimmed.startsWith('{') ? jsonToRows(text) : null;
	const read = asJson ? { rows: asJson } : readAnyDelimited(text);
	if (!read || !read.rows.length) {
		$('out').textContent = '';
		$('preview').replaceChildren();
		return;
	}
	const header = flag('header');
	const md = toMarkdownTable(read.rows, { firstRowIsHeader: header, alignNumbers: flag('numbers'), padColumns: flag('pad'), defaultAlign: 'none' as Align });
	$('out').textContent = md;
	preview(md, header);
});
wireCopy('copy', () => $('out').textContent || '');
