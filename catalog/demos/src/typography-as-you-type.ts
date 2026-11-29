import { typographize } from '@plugin/src/apply.ts';
import { DEFAULT_SETTINGS } from '@plugin/src/settings.ts';
import type { QuoteStyleId } from '@plugin/src/settings.ts';
import { $, onChange, wireCopy } from './dom.ts';

const flag = (id: string) => ($(id) as HTMLInputElement).checked;

onChange(['in', 'quotes', 'dashes', 'ellipsis', 'arrows', 'math', 'apos', 'caps'], () => {
	const settings = {
		...DEFAULT_SETTINGS,
		quoteStyle: ($('quotes') as HTMLSelectElement).value as QuoteStyleId,
		dashes: flag('dashes'),
		ellipsis: flag('ellipsis'),
		arrows: flag('arrows'),
		mathSymbols: flag('math'),
		smartApostrophes: flag('apos'),
		capitalizeSentences: flag('caps'),
	};
	$('out').textContent = typographize(($('in') as HTMLTextAreaElement).value, settings);
});
wireCopy('copy', () => $('out').textContent || '');
