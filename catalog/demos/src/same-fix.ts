// "Correct one line and get the same fix on the others": the plugin's own editor extension, the one it
// installs in Obsidian, inside a plain CodeMirror editor (the editor Obsidian is made of).
import { defaultKeymap, history, historyKeymap, undo } from '@codemirror/commands';
import { EditorSelection, EditorState, RangeSetBuilder, Transaction } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate, keymap } from '@codemirror/view';
import { exampleExtension } from '@plugin/src/example/editor.ts';
import { offerField } from '@plugin/src/example/offer.ts';
import { setLocale } from '@plugin/src/i18n.ts';
import pluginStyles from '@plugin/styles.css';
import { $ } from './dom.ts';
import { addObsidianDom } from './obsidian-dom.ts';

interface Example { text: string; line: number; want: string }

addObsidianDom();
setLocale(document.documentElement.lang.startsWith('es') ? 'es' : 'en');
const sheet = document.createElement('style');
sheet.textContent = pluginStyles;
document.head.appendChild(sheet);

const examples = JSON.parse($('examples').textContent || '[]') as Example[];
const status = $('status');
const picks = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-example]'));
const showMe = $<HTMLButtonElement>('show');
const undoButton = $<HTMLButtonElement>('undo');
let current = examples[0];
let typing = 0;
let quiet = 0;

const say = (key: string, vars: Record<string, string | number> = {}): void => {
	let text = status.dataset[key] || '';
	for (const [name, value] of Object.entries(vars)) text = text.replace(`{${name}}`, String(value));
	if (status.textContent !== text) status.textContent = text;
};

/** Bold, italics, links and headings drawn a little like Obsidian does. Only looks: the text stays as it is. */
const LOOKS: [RegExp, string][] = [[/\*\*[^*\n]+\*\*/g, 'fx-bold'], [/(?<!\*)\*[^*\s][^*\n]*\*(?!\*)/g, 'fx-italic'], [/\[[^\]\n]*\]\([^)\n]*\)/g, 'fx-link'], [/^#{1,6} .*$/gm, 'fx-heading']];
function looks(view: EditorView): DecorationSet {
	const found: { from: number; to: number; cls: string }[] = [];
	const text = view.state.doc.toString();
	for (const [pattern, cls] of LOOKS) for (const m of text.matchAll(pattern)) found.push({ from: m.index, to: m.index + m[0].length, cls });
	const builder = new RangeSetBuilder<Decoration>();
	for (const f of found.sort((a, b) => a.from - b.from || a.to - b.to)) builder.add(f.from, f.to, Decoration.mark({ class: f.cls }));
	return builder.finish();
}
const looksPlugin = ViewPlugin.fromClass(class {
	decorations: DecorationSet;
	constructor(view: EditorView) { this.decorations = looks(view); }
	update(u: ViewUpdate): void { if (u.docChanged) this.decorations = looks(u.view); }
}, { decorations: (p) => p.decorations });

/** The line to correct first, marked until someone changes the text. */
const startHere = ViewPlugin.fromClass(class {
	decorations: DecorationSet;
	constructor(view: EditorView) {
		this.decorations = Decoration.set(Decoration.line({ class: 'fx-start' }).range(view.state.doc.line(current.line).from));
	}
	update(u: ViewUpdate): void { if (u.docChanged) this.decorations = Decoration.none; }
}, { decorations: (p) => p.decorations });

const guide = EditorView.updateListener.of((u) => {
	const before = u.startState.field(offerField);
	const now = u.state.field(offerField);
	if (now && now !== before) {
		window.clearTimeout(quiet);
		say(now.stage === 'label' ? 'label' : 'preview');
	}
	if (u.docChanged) undoButton.hidden = true;
	if (u.docChanged && u.transactions.some((tr) => tr.annotation(Transaction.userEvent)?.startsWith('input') || tr.annotation(Transaction.userEvent)?.startsWith('delete'))) {
		window.clearTimeout(quiet);
		quiet = window.setTimeout(() => { if (!typing && !view.state.field(offerField)) say('quiet'); }, 2000);
	}
	if (u.transactions.some((tr) => tr.isUserEvent('undo'))) say('undone');
});

const start = (example: Example): EditorState => EditorState.create({
	doc: example.text,
	extensions: [
		history(),
		// The plugin's keys (Enter, Esc) go first, as they do in Obsidian.
		exampleExtension({
			hints: () => true,
			drawnAsTable: () => false,
			onApplied: (count) => {
				window.clearTimeout(quiet);
				window.setTimeout(() => {
					say('done', { count: count + 1 });
					undoButton.hidden = false;
				}, 0);
			},
		}),
		keymap.of([...defaultKeymap, ...historyKeymap]),
		EditorView.lineWrapping,
		EditorView.contentAttributes.of({ 'aria-labelledby': 'inl', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
		looksPlugin, startHere, guide,
	],
});

const view = new EditorView({ state: start(current), parent: $('in') });

function open(index: number): void {
	window.clearTimeout(typing);
	window.clearTimeout(quiet);
	typing = 0;
	showMe.disabled = false;
	undoButton.hidden = true;
	current = examples[index];
	view.setState(start(current));
	picks.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
	say('start', { want: current.want.replace(/^- /, '') });
}

/** Types the correction a key at a time, through the same door as a person's keys. */
function demonstrate(): void {
	open(examples.indexOf(current));
	const line = view.state.doc.line(current.line);
	const was = line.text;
	const want = current.want;
	let head = 0;
	while (head < was.length && was[head] === want[head]) head++;
	let tail = 0;
	while (tail < was.length - head && tail < want.length - head && was[was.length - 1 - tail] === want[want.length - 1 - tail]) tail++;
	let gone = was.length - head - tail;
	const letters = Array.from(want.slice(head, want.length - tail));
	let at = line.from + head + gone;
	showMe.disabled = true;
	view.focus();
	view.dispatch({ selection: EditorSelection.cursor(at) });
	const step = (): void => {
		if (gone > 0) {
			view.dispatch({ changes: { from: at - 1, to: at }, selection: EditorSelection.cursor(at - 1), userEvent: 'delete.backward' });
			at--;
			gone--;
		} else {
			const letter = letters.shift();
			if (letter === undefined) {
				typing = 0;
				showMe.disabled = false;
				return;
			}
			view.dispatch({ changes: { from: at, insert: letter }, selection: EditorSelection.cursor(at + letter.length), userEvent: 'input.type' });
			at += letter.length;
		}
		typing = window.setTimeout(step, gone > 0 ? 45 : 75);
	};
	typing = window.setTimeout(step, 500);
}

picks.forEach((b, i) => b.addEventListener('click', () => open(i)));
showMe.addEventListener('click', demonstrate);
$('again').addEventListener('click', () => open(examples.indexOf(current)));
undoButton.addEventListener('click', () => {
	undo(view);
	view.focus();
});
open(0);
