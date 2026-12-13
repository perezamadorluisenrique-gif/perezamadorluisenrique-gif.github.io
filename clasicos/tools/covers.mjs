#!/usr/bin/env node
// Draws one cover per work (1000 x 1500 JPEG, text only: title, author, years) into clasicos/covers/.
// Uses Playwright's Chromium and the fonts of a Book Studio checkout (EB Garamond, Cormorant; OFL).
//   node clasicos/tools/covers.mjs <book-studio-checkout>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const bs = path.resolve(process.argv[2] || '../../book-studio');
const { chromium } = createRequire(import.meta.url)('playwright');
const works = JSON.parse(fs.readFileSync(path.join(ROOT, 'catalog.json'), 'utf8')).works;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// One palette per genre family: dark ground, light text, gold rule. Contrast of every pair is above 7:1.
const PAL = [
	{ re: /teatro|tragicomedia/i, bg: '#3b1f2b', fg: '#f6ead8', accent: '#e0b457' },
	{ re: /poes|poema|leyendas/i, bg: '#1d3557', fg: '#f4efe4', accent: '#e9c46a' },
	{ re: /ensayo|literatura infantil/i, bg: '#274c3f', fg: '#f5efe0', accent: '#e6c36a' },
	{ re: /cuento|relato/i, bg: '#4a2c1a', fg: '#f7ecd9', accent: '#e8b960' },
	{ re: /.*/, bg: '#2b2d42', fg: '#f3eee3', accent: '#e3b95b' },
];
const font = (n, f, style = 'normal', w = 400) => `@font-face{font-family:'${n}';src:url('${pathToFileURL(path.join(bs, 'fonts', f))}');font-style:${style};font-weight:${w}}`;
const html = (w) => {
	const p = PAL.find((x) => x.re.test(w.genre));
	const long = w.title.length > 34;
	return `<!doctype html><meta charset="utf-8"><style>
${font('Eb', 'EBGaramond-Regular.ttf')}${font('Eb', 'EBGaramond-Italic.ttf', 'italic')}${font('Eb', 'EBGaramond-Bold.ttf', 'normal', 700)}${font('Cg', 'CormorantGaramond-Medium.ttf', 'normal', 500)}
*{margin:0;box-sizing:border-box}body{width:1000px;height:1500px;background:${p.bg};color:${p.fg};font-family:Eb,serif}
.f{position:absolute;inset:44px;border:3px solid ${p.accent};}.f2{position:absolute;inset:62px;border:1px solid ${p.accent};}
.c{position:absolute;inset:62px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:150px 90px 130px;text-align:center}
.a{font-family:Cg,serif;font-size:50px;letter-spacing:.14em;text-transform:uppercase}
.t{font-size:${long ? 92 : 124}px;line-height:1.08;font-weight:700;text-wrap:balance}
.o{width:220px;height:3px;background:${p.accent};margin:44px auto 0;position:relative}.o:after{content:'';position:absolute;left:50%;top:-8px;width:18px;height:18px;background:${p.accent};transform:translateX(-50%) rotate(45deg)}
.y{font-style:italic;font-size:40px;color:${p.accent}}.s{font-family:Cg,serif;font-size:34px;letter-spacing:.12em;text-transform:uppercase;opacity:.9}
</style><div class="f"></div><div class="f2"></div><div class="c"><div class="a">${esc(w.author)}</div><div><div class="t">${esc(w.title)}</div><div class="o"></div></div><div><div class="y">${w.year}</div><div class="s" style="margin-top:34px">Clásicos en español</div></div></div>`;
};
fs.mkdirSync(path.join(ROOT, 'covers'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1500 }, deviceScaleFactor: 1 });
for (const w of works) {
	await page.setContent(html(w));
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: path.join(ROOT, 'covers', `${w.slug}.jpg`), type: 'jpeg', quality: 86 });
}
await browser.close();
console.log(`covers: ${works.length}`);
