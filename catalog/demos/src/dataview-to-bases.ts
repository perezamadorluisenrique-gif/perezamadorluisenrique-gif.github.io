import { convertQuery } from '@plugin/src/convert.ts';
import { $, onChange, wireCopy } from './dom.ts';

const input = $('in') as HTMLTextAreaElement;
const examples = $('ex') as HTMLSelectElement;
const status = $('status');
const notes = $('notes');
const notesLabel = $('notesl');

/** The query inside a pasted ```dataview fence, or the text as it is. */
function queryOf(text: string): string {
	const m = /```dataview[^\n]*\n([\s\S]*?)(?:\n\s*```|$)/.exec(text);
	return (m ? m[1] : text).trim();
}

examples.addEventListener('change', () => {
	if (!examples.value) return;
	input.value = examples.value;
	input.dispatchEvent(new Event('input'));
});

onChange(['in'], () => {
	const q = queryOf(input.value);
	notes.replaceChildren();
	if (!q) {
		status.textContent = status.dataset.empty || '';
		$('out').textContent = '';
		notesLabel.hidden = true;
		return;
	}
	const c = convertQuery(q);
	status.textContent = status.dataset[c.status] || c.status;
	status.className = `status ${c.status}`;
	$('out').textContent = c.yaml ? '```base\n' + c.yaml + '\n```' : '';
	const lines = c.status === 'none' ? c.reasons.map((r, i) => [r, c.advice?.[i]] as const) : c.warnings.map((w) => [w, undefined] as const);
	notesLabel.textContent = (c.status === 'none' ? notesLabel.dataset.why : notesLabel.dataset.check) || '';
	notesLabel.hidden = lines.length === 0;
	for (const [text, todo] of lines) {
		const li = document.createElement('li');
		li.textContent = text;
		if (todo) {
			const p = document.createElement('p');
			p.className = 'todo';
			p.textContent = `${notesLabel.dataset.todo || ''} ${todo}.`;
			li.append(p);
		}
		notes.append(li);
	}
});
wireCopy('copy', () => $('out').textContent || '');
