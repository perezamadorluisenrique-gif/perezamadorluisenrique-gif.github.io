import { capitalizeSentences, toLowerCase, toSentenceCase, toTitleCase, toUpperCase, capitalizeWords } from '@plugin/src/case.ts';
import { tidy, TIDY_STEPS } from '@plugin/src/tidy.ts';
import type { TidyStep } from '@plugin/src/tidy.ts';
import { $, onChange, wireCopy } from './dom.ts';

const CASES: Record<string, (t: string) => string> = {
	none: (t) => t,
	upper: (t) => toUpperCase(t),
	lower: (t) => toLowerCase(t),
	title: (t) => toTitleCase(t),
	sentence: (t) => toSentenceCase(t),
	sentences: (t) => capitalizeSentences(t),
	words: (t) => capitalizeWords(t),
};

onChange(['in', 'case', ...TIDY_STEPS.map((s) => 's-' + s)], () => {
	const steps = TIDY_STEPS.filter((s: TidyStep) => ($('s-' + s) as HTMLInputElement).checked);
	const cleaned = tidy(($('in') as HTMLTextAreaElement).value, { steps, keepHardBreaks: false, removeHyphen: true });
	const run = CASES[($('case') as HTMLSelectElement).value] || CASES.none;
	$('out').textContent = run(cleaned.text);
});
wireCopy('copy', () => $('out').textContent || '');
