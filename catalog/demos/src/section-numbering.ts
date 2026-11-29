import { DEFAULT_NUMBERING, planNumbering } from '@plugin/src/numbering.ts';
import type { NumberStyle, NumberingSettings, Separator } from '@plugin/src/numbering.ts';
import { applyEdits } from '@plugin/src/markdown.ts';
import { $, onChange, wireCopy } from './dom.ts';

const val = (id: string) => ($(id) as HTMLInputElement | HTMLSelectElement).value;

onChange(['in', 'top', 'other', 'sep', 'max', 'start', 'tpl'], () => {
	const tpl = val('tpl').trim();
	const settings: NumberingSettings = {
		...DEFAULT_NUMBERING,
		topStyle: val('top') as NumberStyle,
		otherStyle: val('other') as NumberStyle,
		separator: val('sep') as Separator,
		maxLevel: Number(val('max')) as NumberingSettings['maxLevel'],
		startAt: Math.max(1, Math.floor(Number(val('start'))) || 1),
		topTemplate: tpl.includes('{n}') ? tpl : '{n}',
	};
	const text = val('in');
	const plan = planNumbering(text, settings);
	$('out').textContent = applyEdits(text, plan.edits);
	$('count').textContent = String(plan.changed);
});
wireCopy('copy', () => $('out').textContent || '');
