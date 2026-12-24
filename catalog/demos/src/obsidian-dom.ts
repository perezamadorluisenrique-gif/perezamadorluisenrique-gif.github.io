// The few helpers Obsidian adds to the page's elements (createDiv, setText…) and that the plugin's editor
// code calls. Outside Obsidian they don't exist, so the demo provides the same ones.
interface Options {
	cls?: string;
	text?: string;
	attr?: Record<string, string | number | boolean | null>;
	type?: string;
}

function make(tag: string, options?: Options | string, parent?: Node): HTMLElement {
	const el = document.createElement(tag);
	const o: Options = typeof options === 'string' ? { cls: options } : options || {};
	if (o.cls) el.className = o.cls;
	if (o.text !== undefined) el.textContent = o.text;
	if (o.type) el.setAttribute('type', o.type);
	for (const [name, value] of Object.entries(o.attr || {})) if (value !== null) el.setAttribute(name, String(value));
	parent?.appendChild(el);
	return el;
}

export function addObsidianDom(): void {
	Object.assign(window, {
		createEl: (tag: string, o?: Options) => make(tag, o),
		createDiv: (o?: Options) => make('div', o),
		createSpan: (o?: Options) => make('span', o),
	});
	const add = (target: object, methods: Record<string, unknown>): void => {
		for (const [name, value] of Object.entries(methods)) Object.defineProperty(target, name, { value, configurable: true, writable: true });
	};
	Object.defineProperty(Node.prototype, 'doc', { configurable: true, get(this: Node) { return this.ownerDocument; } });
	add(Node.prototype, {
		createEl(this: Node, tag: string, o?: Options) { return make(tag, o, this); },
		createDiv(this: Node, o?: Options) { return make('div', o, this); },
		createSpan(this: Node, o?: Options) { return make('span', o, this); },
		appendText(this: Node, text: string) { this.appendChild(document.createTextNode(text)); },
		empty(this: Node) { this.textContent = ''; },
	});
	add(Element.prototype, {
		setText(this: Element, text: string) { this.textContent = text; },
		setAttr(this: Element, name: string, value: string) { this.setAttribute(name, String(value)); },
		toggleClass(this: Element, name: string, on: boolean) { this.classList.toggle(name, on); },
	});
}
