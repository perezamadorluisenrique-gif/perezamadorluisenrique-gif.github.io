// Rebuilds a block as you type and copies it. Everything goes in with textContent; nothing is sent anywhere.
import { recipe } from './recipes.js';

for (const section of document.querySelectorAll('[data-recipe]')) {
	const r = recipe(section.dataset.recipe);
	const out = section.querySelector('.block');
	const lang = document.documentElement.lang.slice(0, 2);
	const inputs = [...section.querySelectorAll('[data-field]')];
	const update = () => {
		out.textContent = r.build(Object.fromEntries(inputs.map((el) => [el.dataset.field, el.value.trim()])), lang);
	};
	inputs.forEach((el) => el.addEventListener('input', update));
	update(); // a browser may restore what was typed before
	const button = section.querySelector('[data-copy]');
	const label = button.textContent;
	const status = section.querySelector('[role=status]');
	let timer;
	button.addEventListener('click', async () => {
		let done = true;
		try {
			await navigator.clipboard.writeText(out.textContent);
		} catch {
			done = false;
			getSelection().selectAllChildren(out);
		}
		button.textContent = done ? button.dataset.done : button.dataset.fail;
		status.textContent = button.textContent;
		clearTimeout(timer);
		timer = setTimeout(() => {
			button.textContent = label;
			status.textContent = '';
		}, 2000);
	});
}
