// Tiny helpers shared by the demo entries. Text always goes in with textContent.
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
	const el = document.getElementById(id);
	if (!el) throw new Error(`demo: #${id} missing`);
	return el as T;
};

export function onChange(ids: string[], run: () => void): void {
	for (const id of ids) {
		const el = $(id);
		el.addEventListener('input', run);
		el.addEventListener('change', run);
	}
	run();
}

export function wireCopy(buttonId: string, source: () => string): void {
	const b = $(buttonId);
	const label = b.textContent || '';
	b.addEventListener('click', async () => {
		try {
			await navigator.clipboard.writeText(source());
			b.textContent = b.dataset.done || 'Copied';
		} catch {
			b.textContent = b.dataset.fail || 'Select the text and copy it';
		}
		setTimeout(() => (b.textContent = label), 1600);
	});
}
