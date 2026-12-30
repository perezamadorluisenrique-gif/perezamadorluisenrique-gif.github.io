// "Which plugins break in the new Obsidian": English at /plugin-inspector/broken-plugins/, Spanish at
// /plugin-inspector/es/plugins-rotos/. Generated in the deploy by pages.mjs from compat/data.json, which
// obsidian-dev/tools/compat-lab writes after running every plugin in two versions of the real app.
//
// Rules (test/broken.test.js checks them): every failure listed was reproduced by hand; a plugin without a failure
// is "no problem seen", never "works" or "safe"; figures come from the data; no text from outside goes in unescaped.
import fs from 'node:fs';
import path from 'node:path';
import { head, footFor, esc, SITE } from '../catalog/build.mjs';
import { fmtDate, fmtNum } from '../catalog/i18n.mjs';

export const URLS = { en: `${SITE}/plugin-inspector/broken-plugins/`, es: `${SITE}/plugin-inspector/es/plugins-rotos/` };
const DIRS = { en: ['broken-plugins'], es: ['es', 'plugins-rotos'] };
export const UPDATE_RADAR_URL = 'https://community.obsidian.md/plugins/update-radar';
export const UPDATE_RADAR_DEEP = 'obsidian://show-plugin?id=update-radar';
export const SHOP = 'https://plugins.bolsterfy.com/?ref=compat';
const ISSUES = 'https://github.com/perezamadorluisenrique-gif/perezamadorluisenrique-gif.github.io/issues/new';
export const loadData = () => JSON.parse(fs.readFileSync(new URL('./compat/data.json', import.meta.url), 'utf8'));

// c: the counts and versions, all from the data.
export const S = {
	en: {
		title: (c) => `Obsidian ${c.series}: which plugins break, and what to do`,
		desc: (c) => `Paste your plugin list and see which ones fail in Obsidian ${c.app}. ${c.deep} popular plugins tested in two versions, every failure repeated.`,
		h1: (c) => `Which plugins break in Obsidian ${c.series}?`,
		lead: (c) => `We ran the ${c.deep} most downloaded community plugins on a computer in Obsidian ${c.previous} and ${c.app}. ${c.featuresDeep} break in part in ${c.app}, ${c.startDeep} had already stopped starting in ${c.prevSeries}, ${c.partial} could only be tested in part, and in ${c.ok} we saw no difference. We also looked, less closely, at the next ${c.wide}: ${c.featuresWide} break in part and ${c.startWide} don’t start.`,
		checkH: 'Check your plugins',
		checkSteps: ['In Obsidian, open the command palette (Ctrl/Cmd+P) and run <strong>Show debug info</strong>.', 'Copy the text and paste it here. It has your plugin versions and your installer version, so the answer fits your setup.'],
		checkAlt: 'You can also paste your community-plugins.json file, or type plugin names separated by commas.',
		checkLabel: 'Your debug info, plugin list or plugin names',
		ph: 'SYSTEM INFO:\n\tObsidian version: …\n\tInstaller version: …\n\tPlugins enabled: …',
		btn: 'Check my plugins',
		sample: 'Try an example',
		privacy: 'Your list stays in this browser. The page only downloads its own results and two public files of the Obsidian directory.',
		noJs: 'The checker needs JavaScript. All the results are also written below.',
		instH: 'Did Obsidian update itself, or did you download it?',
		inst: (c) => `Some of these failures depend on it. Obsidian updates itself, but it keeps the old <em>installer</em> (the program around it) until you download the app again. The ${c.series} installer no longer lets plugins use the clipboard the old way, so ${c.byInstaller} of the plugins below stop copying or pasting only for people who downloaded it.`,
		instHow: (c) => `Look in Settings → General: under “Version” it says “Installer version”. If that number is below ${c.series}, those ${c.byInstaller} plugins still copy and paste for you. If you use one of them, wait for its update before you download the new installer.`,
		appH: (c) => `Break in part in ${c.app}`,
		appP: 'These come with the new version itself, however you updated.',
		instListH: (c) => `Break in part only with the ${c.series} installer`,
		instListP: (c) => `This happens if your installer version is ${c.series} or later. With the older installer, the same Obsidian ${c.app} did not have them.`,
		startH: (c) => `Don’t start since ${c.prevSeries}`,
		startP: (c) => `We started each one on its own in three versions: they load in ${c.older} and fail in ${c.previous} and ${c.app} with the same error (“Class constructor … cannot be invoked without ‘new’”): they were built for an older Obsidian and need a new release from their author. The error of each one, version by version, is in the <a href="/plugin-inspector/compat/data.json">results file</a>. Your notes and the plugin’s settings are not touched.`,
		cols: ['Plugin', 'Downloads', 'Version tested', 'Does a similar job', 'Already reported'],
		ours: 'made by us', insteadP: 'The ones under “Does a similar job” did start in our test. We have not compared them feature by feature.',
		reportedLink: 'Report',
		notReported: 'We found no report',
		steps: 'How to see it, and where it happened',
		ranApp: (c) => `The same steps, run again: it failed in ${c.app} with the old and with the new installer, and did not in ${c.previous} with either.`, ranInst: (c) => `The same steps, run again: it failed with the new installer in ${c.previous} and in ${c.app}, and did not with the older installer in either.`,
		logH: 'Changes to this page', log: [['2026-12-30', 'First results, for Obsidian 1.16.2.']], err: 'Error in the developer console:', phone: 'On a phone or tablet? We could not test those. <a href="#reported">See what other people report</a>. Something already broke? <a href="#broke">Start here</a>.',
		todo: 'What you can do',
		tested: (v) => `Version ${v}`,
		before: (c) => c.previous, after: (c) => c.app,
		dl: 'downloads',
		repH: 'Reported by other people, not confirmed by us',
		repP: 'These are about phones, which we can’t test. Each link goes to the report in the plugin’s own repository.',
		okH: 'No problem seen',
		okP: (c) => `Of the ${c.deep} most downloaded, ${c.ok} showed no difference between the two versions in what we tried. That is not a promise that everything in them is fine: read what we did not test.`,
		okSum: (n) => `See the ${n} plugins and the version we tested`,
		partialH: 'Tested only in part',
		startedP: (c) => `For the ${c.wide} plugins after the first ${c.deep} we checked that they start (${c.started} do) and searched their code for the clipboard problem, then repeated what we found. The checker above tells you which ones.`,
		howH: 'How we tested',
		how: (c) => [
			`Each plugin ran alone, in the real desktop app on Linux, in a small example vault, first in ${c.previous} and then in ${c.app}, with the same plugin version.`,
			'A script opened every kind of note and file, the panels, the plugin’s settings, views and menus, ran its commands and compared both runs.',
			'We repeated each difference that a person would notice, one plugin at a time, and looked at the screen and at Obsidian’s error messages. Only those are on this page; if a problem was already there in the previous version, the new one is not blamed for it.',
		],
		authH: 'If you make one of these plugins',
		auth: ['<strong>“Class constructor … cannot be invoked without ‘new’”</strong>: the plugin is compiled to ES5. Set <code>target</code> to ES6 or later in your build and release again.', '<strong>“Cannot read properties of undefined (reading ‘writeText’)”</strong>: <code>require("electron").clipboard</code> is gone from the window in the new installer. Use <code>navigator.clipboard</code>, which copied with both in our test.'],
		authP: 'We are glad to test your fix and correct this page:', bandP: 'Made by the authors of 36 free Obsidian plugins.', bandShop: 'Pro plugins shop', bandAll: 'All our free plugins',
		notH: 'What we did not test',
		not: ['Phones and tablets, Windows and macOS.', 'Anything that needs an account, a key or the internet: sync, AI, imports.', 'Several plugins at once, themes, and features that need a special setup.', 'Plugin versions released after our test. The checker tells you when there is one.'],
		when: (d) => `Tested on ${d}. Downloads: Obsidian directory, same date.`, dataLink: 'All the results in one file, with the error of each one', full: 'See the picture full size',
		change: 'What changed, in Obsidian’s own words: <a href="https://obsidian.md/changelog/" rel="noopener">changelog</a>. It also says that the new installer no longer supports 32-bit Windows or macOS 12.',
		brokeH: 'Did something already break?', brokeP: 'Turn on Restricted mode in Settings → Community plugins. If the problem goes away, a plugin causes it: turn them back on one at a time to find which. If it is not on this page, look in that plugin’s own reports. We have not tested going back to an earlier Obsidian.', pull: 'Proposed fix',
		fix: 'Did we get something wrong, or is it already fixed?',
		fixLink: 'Tell us and we will test it again',
		radarH: 'Know when the fix arrives',
		radarP: 'Update Radar is our free plugin: it checks the plugins you have for new versions and shows their release notes inside Obsidian, so you can read what the author says is fixed before you update.',
		radarLink: 'Get Update Radar (free)', radarOpen: 'Open it in Obsidian',
		shopH: 'More from the people who made this page',
		more: [['typography-as-you-type', 'Typography', 'Real quotes and dashes while you type.'], ['book-studio', 'Book Studio', 'Turns your notes into a print-ready book.'], ['dataview-to-bases', 'Dataview to Bases', 'Converts Dataview queries to Bases.'], ['section-numbering', 'Section Numbering', 'Numbers headings and keeps references right.']],
		moreAll: 'All our free plugins',
		shopP: 'Six of our plugins have a Pro edition, paid once. The free ones stay free.',
		shopBtn: 'See the Pro shop',
		crumbs: 'Plugin Inspector',
	},
	es: {
		title: (c) => `Obsidian ${c.series}: qué plugins se rompen y qué hacer`,
		desc: (c) => `Pega tu lista de plugins y mira cuáles fallan en Obsidian ${c.app}. ${c.deep} plugins populares probados en dos versiones, cada fallo repetido.`,
		h1: (c) => `¿Qué plugins se rompen con Obsidian ${c.series}?`,
		lead: (c) => `Pusimos los ${c.deep} plugins más descargados en un ordenador, en Obsidian ${c.previous} y en la ${c.app}. ${c.featuresDeep} fallan en una parte en la ${c.app}, ${c.startDeep} ya no arrancaban en la ${c.prevSeries}, ${c.partial} solo pudimos probarlos en parte y en ${c.ok} no vimos diferencias. También miramos, con menos detalle, los ${c.wide} siguientes: ${c.featuresWide} fallan en una parte y ${c.startWide} no arrancan.`,
		checkH: 'Comprueba tus plugins',
		checkSteps: ['En Obsidian, abre la paleta de comandos (Ctrl/Cmd+P) y ejecuta <strong>Mostrar información de depuración</strong> (<span lang="en">Show debug info</span>).', 'Copia el texto y pégalo aquí. Lleva las versiones de tus plugins y la de tu instalador, así la respuesta es para tu caso.'],
		checkAlt: 'También puedes pegar tu archivo community-plugins.json, o escribir nombres de plugins separados por comas.',
		checkLabel: 'Tu información de depuración, tu lista de plugins o sus nombres',
		ph: 'SYSTEM INFO:\n\tObsidian version: …\n\tInstaller version: …\n\tPlugins enabled: …',
		btn: 'Comprobar mis plugins',
		sample: 'Probar un ejemplo',
		privacy: 'Tu lista no sale de este navegador. La página solo descarga sus propios resultados y dos archivos públicos del directorio de Obsidian.',
		noJs: 'El comprobador necesita JavaScript. Todos los resultados están también escritos abajo.',
		instH: '¿Obsidian se actualizó solo o lo descargaste?',
		inst: (c) => `Algunos de estos fallos dependen de eso. Obsidian se actualiza solo, pero conserva el <em>instalador</em> antiguo (el programa que lo envuelve) hasta que vuelves a descargar la app. El instalador de la ${c.series} ya no deja que los plugins usen el portapapeles como antes, así que ${c.byInstaller} de los plugins de abajo dejan de copiar o pegar solo a quien lo descargó.`,
		instHow: (c) => `Mira en Ajustes → General: bajo «Versión» pone «Versión del instalador». Si ese número es menor que ${c.series}, esos ${c.byInstaller} plugins te siguen copiando y pegando. Si usas alguno, espera a que se actualice antes de descargar el instalador nuevo.`,
		appH: (c) => `Fallan en una parte en la ${c.app}`,
		appP: 'Vienen con la propia versión nueva, da igual cómo actualizaras.',
		instListH: (c) => `Fallan en una parte solo con el instalador de la ${c.series}`,
		instListP: (c) => `Pasa si la versión de tu instalador es la ${c.series} o posterior. Con el instalador anterior, el mismo Obsidian ${c.app} no los tenía.`,
		startH: (c) => `No arrancan desde la ${c.prevSeries}`,
		startP: (c) => `Arrancamos cada uno por separado en tres versiones: cargan en la ${c.older} y fallan en la ${c.previous} y en la ${c.app} con el mismo error («Class constructor … cannot be invoked without ‘new’»): se hicieron para un Obsidian más antiguo y necesitan una versión nueva de su autor. El error de cada uno, versión por versión, está en el <a href="/plugin-inspector/compat/data.json">archivo de resultados</a>. Tus notas y los ajustes del plugin no se tocan.`,
		cols: ['Plugin', 'Descargas', 'Versión probada', 'Hace algo parecido', 'Ya avisado'],
		ours: 'lo hicimos nosotros', insteadP: 'Los de «Hace algo parecido» sí arrancaron en nuestra prueba. No los hemos comparado función a función.',
		reportedLink: 'Aviso',
		notReported: 'No encontramos ningún aviso',
		steps: 'Cómo verlo y dónde pasó',
		ranApp: (c) => `Los mismos pasos, repetidos: falló en la ${c.app} con el instalador antiguo y con el nuevo, y no en la ${c.previous} con ninguno.`, ranInst: (c) => `Los mismos pasos, repetidos: falló con el instalador nuevo en la ${c.previous} y en la ${c.app}, y no con el anterior en ninguna de las dos.`,
		logH: 'Cambios en esta página', log: [['2026-12-30', 'Primeros resultados, para Obsidian 1.16.2.']], err: 'Error en la consola:', phone: '¿Usas móvil o tableta? No pudimos probarlos. <a href="#reported">Mira lo que cuentan otras personas</a>. ¿Ya se te ha roto algo? <a href="#broke">Empieza aquí</a>.',
		todo: 'Qué puedes hacer',
		tested: (v) => `Versión ${v}`,
		before: (c) => c.previous, after: (c) => c.app,
		dl: 'descargas',
		repH: 'Lo cuentan otras personas y no lo hemos confirmado',
		repP: 'Son fallos en móviles, que no podemos probar. Cada enlace lleva al aviso en el repositorio del propio plugin.',
		okH: 'No vimos problemas',
		okP: (c) => `De los ${c.deep} más descargados, ${c.ok} no mostraron diferencias entre las dos versiones en lo que probamos. No es una promesa de que todo en ellos esté bien: lee lo que no probamos.`,
		okSum: (n) => `Ver los ${n} plugins y la versión que probamos`,
		partialH: 'Probados solo en parte',
		startedP: (c) => `De los ${c.wide} plugins que siguen a los ${c.deep} primeros miramos si arrancan (${c.started} lo hacen) y buscamos en su código el problema del portapapeles; lo que salió, lo repetimos. El comprobador de arriba te dice cuáles.`,
		howH: 'Cómo lo probamos',
		how: (c) => [
			`Cada plugin se probó solo, en la app de escritorio real sobre Linux, con una bóveda pequeña de ejemplo, primero en la ${c.previous} y luego en la ${c.app}, con la misma versión del plugin.`,
			'Un programa abrió cada tipo de nota y de archivo, los paneles, los ajustes, vistas y menús del plugin, ejecutó sus comandos y comparó las dos pasadas.',
			'Repetimos cada diferencia que una persona notaría, plugin a plugin, mirando la pantalla y los mensajes de error de Obsidian. Solo esas están en esta página; si un problema ya estaba en la versión anterior, no se le echa la culpa a la nueva.',
		],
		authH: 'Si haces uno de estos plugins',
		auth: ['<strong>«Class constructor … cannot be invoked without ‘new’»</strong>: el plugin se compila a ES5. Pon <code>target</code> en ES6 o posterior y publica otra vez.', '<strong>«Cannot read properties of undefined (reading ‘writeText’)»</strong>: con el instalador nuevo, <code>require("electron").clipboard</code> ya no existe en la ventana. Usa <code>navigator.clipboard</code>, que copió con los dos en nuestra prueba.'],
		authP: 'Probamos tu arreglo con gusto y corregimos esta página:', bandP: 'Hecho por los autores de 36 plugins gratis de Obsidian.', bandShop: 'Tienda de plugins Pro', bandAll: 'Todos nuestros plugins gratis',
		notH: 'Lo que no probamos',
		not: ['Móviles y tabletas, Windows y macOS.', 'Nada que necesite cuenta, clave o internet: sincronización, IA, importaciones.', 'Varios plugins juntos, temas, y funciones que piden una preparación especial.', 'Versiones de plugins publicadas después de la prueba. El comprobador te avisa cuando hay una.'],
		when: (d) => `Probado el ${d}. Descargas: directorio de Obsidian, misma fecha.`, dataLink: 'Todos los resultados en un archivo, con el error de cada uno', full: 'Ver la imagen a tamaño completo',
		change: 'Qué cambió, contado por Obsidian: <a href="https://obsidian.md/changelog/" rel="noopener" lang="en">changelog</a>. También dice que el instalador nuevo ya no sirve para Windows de 32 bits ni macOS 12.',
		brokeH: '¿Ya se te ha roto algo?', brokeP: 'Activa el modo restringido en Ajustes → Complementos comunitarios. Si el problema desaparece, lo causa un plugin: vuelve a activarlos de uno en uno para encontrar cuál. Si no está en esta página, mira los avisos de ese plugin. No hemos probado a volver a un Obsidian anterior.', pull: 'Arreglo propuesto',
		fix: '¿Nos equivocamos en algo o ya está arreglado?',
		fixLink: 'Dínoslo y lo probamos otra vez',
		radarH: 'Entérate cuando llegue el arreglo',
		radarP: 'Update Radar es nuestro plugin gratis: mira si hay versiones nuevas de los plugins que tienes y te enseña sus novedades dentro de Obsidian, para que leas qué dice su autor que ha arreglado antes de actualizar.',
		radarLink: 'Instalar Update Radar (gratis)', radarOpen: 'Abrirlo en Obsidian',
		shopH: 'Más de quienes hicieron esta página',
		more: [['typography-as-you-type', 'Typography', 'Comillas y rayas de verdad mientras escribes.'], ['book-studio', 'Book Studio', 'Convierte tus notas en un libro listo para imprimir.'], ['dataview-to-bases', 'Dataview to Bases', 'Pasa consultas de Dataview a Bases.'], ['section-numbering', 'Section Numbering', 'Numera los títulos y mantiene bien las referencias.']],
		moreAll: 'Todos nuestros plugins gratis',
		shopP: 'Seis de nuestros plugins tienen una edición Pro, de un solo pago. Los gratis siguen siendo gratis.',
		shopBtn: 'Ver la tienda Pro',
		crumbs: 'Plugin Inspector',
	},
};

export function counts(d) {
	const f = d.findings;
	const deep = d.tested.length + f.filter((x) => x.deep).length;
	const series = (v) => v.split('.').slice(0, 2).join('.');
	return {
		...d.obsidian, series: series(d.obsidian.app), prevSeries: series(d.obsidian.previous), deep,
		features: f.filter((x) => x.kind === 'feature').length, byInstaller: f.filter((x) => x.scope === 'installer').length,
		start: f.filter((x) => x.kind === 'start').length,
		featuresDeep: f.filter((x) => x.kind === 'feature' && x.deep).length, featuresWide: f.filter((x) => x.kind === 'feature' && !x.deep).length,
		startDeep: f.filter((x) => x.kind === 'start' && x.deep).length, startWide: f.filter((x) => x.kind === 'start' && !x.deep).length, ok: d.tested.filter((x) => !x.partial).length, partial: d.tested.filter((x) => x.partial).length,
		started: d.started.length + f.filter((x) => x.kind === 'feature' && !x.deep).length, deepByInstaller: f.filter((x) => x.scope === 'installer' && x.deep).length, wide: d.started.length + f.filter((x) => !x.deep).length,
	};
}

const plugin = (id) => `https://community.obsidian.md/plugins/${encodeURIComponent(id)}`;
const report = (t, u) => `<a href="${esc(u)}" rel="noopener">${esc(/\/pull\//.test(u) ? t.pull : t.reportedLink)} #${esc(u.split('/').pop())}</a>`;

const instead = (f, lang, t) => !f.instead ? '' : f.instead.id ? `<a href="${plugin(f.instead.id)}" rel="noopener">${esc(f.instead.name)}</a>${f.instead.ours ? ` (${esc(t.ours)})` : ''}` : esc(f.instead[lang]);

function card(f, lang, t, c, n) {
	const x = f[lang];
	const fig = f.img ? `<figure class="ba"><div class="ba-t" aria-hidden="true"><span>${esc(t.before(c))}</span><span>${esc(t.after(c))}</span></div><a href="/plugin-inspector/compat/${f.img}.webp" title="${esc(t.full)}"><img src="/plugin-inspector/compat/${f.img}.webp" width="${f.size[0]}" height="${f.size[1]}" loading="lazy" alt="${esc(x.alt)}"></a></figure>` : '';
	return `<article class="fail" id="${esc(f.id)}">
<h3><a href="${plugin(f.id)}" rel="noopener">${esc(f.name)}</a></h3>
<p class="what">${esc(x.what)}</p>
<p class="hint">${esc(t.tested(f.version))} · ${esc(n(f.downloads))} ${esc(t.dl)}${f.reports.length ? ' · ' + f.reports.map((u) => report(t, u)).join(' · ') : ' · ' + esc(t.notReported)}</p>
${fig}
${x.note ? `<p>${esc(x.note)}</p>\n` : ''}<p><strong>${esc(t.todo)}:</strong> ${esc(x.todo)}</p>
<details><summary>${esc(t.steps)}</summary><ol>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>${f.error ? `<p class="hint">${esc(t.err)} <code>${esc(f.error)}</code></p>` : ''}<p class="hint">${esc(f.scope === 'app' ? t.ranApp(c) : t.ranInst(c))}</p></details>
</article>`;
}

export function render(lang, d) {
	const t = S[lang], c = counts(d), other = lang === 'en' ? 'es' : 'en', url = URLS[lang];
	const n = (x) => fmtNum(x, lang), date = fmtDate(Date.parse(d.date), lang);
	const app = d.findings.filter((f) => f.scope === 'app'), inst = d.findings.filter((f) => f.scope === 'installer'), start = d.findings.filter((f) => f.kind === 'start');
	const partial = d.tested.filter((p) => p.partial), ok = d.tested.filter((p) => !p.partial);
	const jsonld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: t.h1(c), inLanguage: lang, dateModified: d.date, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Hidden Problems Lab', url: `${SITE}/` } }];
	let h = head({ title: t.title(c), description: t.desc(c), canonical: url, image: `${SITE}/plugin-inspector/compat/og.png`, jsonld, lang, alts: [{ lang: other, url: URLS[other] }] }).replace('</head>', '<link rel="stylesheet" href="/plugin-inspector/broken.css">\n</head>');
	h += `<nav class="crumbs" aria-label="Breadcrumb"><a href="/plugin-inspector/">${esc(t.crumbs)}</a></nav>
<h1>${esc(t.h1(c))}</h1>
<p class="lead">${esc(t.lead(c))}</p>
<section id="check" class="checker" data-lang="${lang}">
<h2>${esc(t.checkH)}</h2>
<ol class="how">${t.checkSteps.map((s) => `<li>${s}</li>`).join('')}</ol>
<noscript><p class="note">${esc(t.noJs)}</p></noscript>
<label for="ids" class="sr">${esc(t.checkLabel)}</label>
<textarea id="ids" rows="5" spellcheck="false" autocomplete="off" placeholder="${esc(t.ph)}" aria-describedby="check-alt check-status"></textarea>
<p class="hint" id="check-alt">${esc(t.checkAlt)}</p>
<p class="actions"><button type="button" id="run" class="btn" disabled>${esc(t.btn)}</button> <button type="button" id="sample" class="btn alt" disabled>${esc(t.sample)}</button></p>
<p id="check-status" class="hint" role="status" aria-live="polite"></p>
<div id="check-out"></div>
<p>${t.phone}</p>
<p class="hint">${esc(t.privacy)}</p>
</section>
<p class="band">${esc(t.bandP)} <a href="${UPDATE_RADAR_URL}" rel="noopener">Update Radar</a> · <a href="/catalog/${lang === 'es' ? 'es/' : ''}">${esc(t.bandAll)}</a> · <a href="${SHOP}" rel="noopener">${esc(t.bandShop)}</a></p>
<section id="installer">
<h2>${esc(t.instH)}</h2>
<p>${t.inst(c)}</p>
<p>${esc(t.instHow(c))}</p>
<p>${t.change}</p>
</section>
<section id="broke">
<h2>${esc(t.brokeH)}</h2>
<p>${esc(t.brokeP)}</p>
</section>
<section id="app">
<h2>${esc(t.appH(c))}</h2>
<p>${esc(t.appP)}</p>
${app.map((f) => card(f, lang, t, c, n)).join('\n')}
</section>
<section id="clipboard">
<h2>${esc(t.instListH(c))}</h2>
<p>${esc(t.instListP(c))}</p>
${inst.map((f) => card(f, lang, t, c, n)).join('\n')}
</section>
<section id="start">
<h2>${esc(t.startH(c))}</h2>
<p>${t.startP(c)}</p>
<div class="tablewrap"><table class="compare tight">
<thead><tr>${t.cols.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
<tbody>
${start.map((f) => `<tr id="${esc(f.id)}"><th scope="row"><a href="${plugin(f.id)}" rel="noopener">${esc(f.name)}</a></th><td data-l="${esc(t.cols[1])}">${esc(n(f.downloads))}</td><td data-l="${esc(t.cols[2])}">${esc(f.version)}</td><td data-l="${esc(t.cols[3])}">${instead(f, lang, t)}</td><td data-l="${esc(t.cols[4])}">${f.reports.length ? f.reports.map((u) => report(t, u)).join(', ') : esc(t.notReported)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="hint">${esc(t.insteadP)}</p>
</section>
<section id="radar" class="offer">
<h2>${esc(t.radarH)}</h2>
<p>${esc(t.radarP)}</p>
<p class="actions"><a class="btn" href="${UPDATE_RADAR_URL}" rel="noopener">${esc(t.radarLink)}</a> <a class="btn alt" href="${UPDATE_RADAR_DEEP}">${esc(t.radarOpen)}</a></p>
</section>
<section id="reported">
<h2>${esc(t.repH)}</h2>
<p>${esc(t.repP)}</p>
<ul>
${d.reported.map((r) => `<li><strong>${esc(r.name)}</strong> (${esc(r.where)}): ${esc(r[lang])}. ${report(t, r.url)}</li>`).join('\n')}
</ul>
</section>
<section id="ok">
<h2>${esc(t.okH)}</h2>
<p>${esc(t.okP(c))}</p>
<details><summary>${esc(t.okSum(ok.length))}</summary>
<ul class="oklist">
${ok.map((p) => `<li><a href="${plugin(p.id)}" rel="noopener">${esc(p.name)}</a> <span>${esc(p.version)}</span></li>`).join('\n')}
</ul></details>
<h3>${esc(t.partialH)}</h3>
<ul>${partial.map((p) => `<li><strong>${esc(p.name)}</strong> ${esc(p.version)}: ${esc(p.partial[lang])}.</li>`).join('')}</ul>
<p>${esc(t.startedP(c))}</p>
</section>
<section id="method">
<h2>${esc(t.howH)}</h2>
<ol>${t.how(c).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
<h3>${esc(t.notH)}</h3>
<ul>${t.not.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<p>${esc(t.when(date))} ${esc(t.fix)} <a href="${ISSUES}" rel="noopener">${esc(t.fixLink)}</a>. <a href="/plugin-inspector/compat/data.json">${esc(t.dataLink)}</a>.</p>
<h3>${esc(t.logH)}</h3>
<ul>${t.log.map(([d, x]) => `<li>${esc(fmtDate(Date.parse(d), lang))}: ${esc(x)}</li>`).join('')}</ul>
</section>
<section id="authors">
<h2>${esc(t.authH)}</h2>
<ul>${t.auth.map((x) => `<li>${x}</li>`).join('')}</ul>
<p>${esc(t.authP)} <a href="${ISSUES}" rel="noopener">${esc(t.fixLink)}</a>.</p>
</section>
<section id="more" class="wide">
<h2>${esc(t.shopH)}</h2>
<ul class="mini">${t.more.map(([slug, name, text]) => `<li><a href="/catalog/${lang === 'es' ? 'es/' : ''}${slug}/"><strong>${esc(name)}</strong></a> ${esc(text)}</li>`).join('')}</ul>
<p>${esc(t.shopP)}</p>
<p class="actions"><a class="btn" href="${SHOP}" rel="noopener">${esc(t.shopBtn)}</a> <a class="btn alt" href="/catalog/${lang === 'es' ? 'es/' : ''}">${esc(t.moreAll)}</a></p>
</section>
`;
	return h + footFor(lang).replace('</body>', '<script src="/plugin-inspector/inspect.js"></script>\n<script src="/plugin-inspector/compat.js"></script>\n<script src="/plugin-inspector/broken.js" defer></script>\n</body>');
}

export function writePages({ out, data = loadData() }) {
	return ['en', 'es'].map((lang) => {
		const dir = path.join(out, 'plugin-inspector', ...DIRS[lang]);
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(path.join(dir, 'index.html'), render(lang, data));
		return URLS[lang];
	});
}

export function validate(out, sitemapText) {
	const errs = [];
	for (const lang of ['en', 'es']) {
		const rel = ['plugin-inspector', ...DIRS[lang], 'index.html'].join('/');
		const file = path.join(out, rel);
		if (!fs.existsSync(file)) { errs.push(`${rel}: missing`); continue; }
		const h = fs.readFileSync(file, 'utf8');
		const need = (ok, msg) => ok || errs.push(`${rel}: ${msg}`);
		const title = /<title>([^<]+)<\/title>/.exec(h), d = /<meta name="description" content="([^"]*)"/.exec(h);
		need(title && title[1].length <= 70, 'title missing or over 70 chars');
		need(d && d[1].length >= 50 && d[1].length <= 200, 'description missing or not 50-200 chars');
		need((h.match(/<h1[ >]/g) || []).length === 1, 'needs exactly one h1');
		need(h.includes(`rel="canonical" href="${URLS[lang]}"`), 'canonical wrong');
		if (sitemapText) need(sitemapText.includes(`<loc>${URLS[lang]}</loc>`), 'canonical not in sitemap');
		need([...h.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]).filter((s) => !/ld\+json/.test(s)).every((s) => /src="\/plugin-inspector\/(inspect|compat|broken)\.js"/.test(s)), 'unexpected script');
		for (const m of h.matchAll(/<img src="([^"]+)"[^>]*>/g)) { need(/alt="[^"]{20,}"/.test(m[0]), 'img without alt'); need(fs.existsSync(new URL(`.${m[1].replace('/plugin-inspector', '')}`, import.meta.url)), `missing ${m[1]}`); }
		need(h.includes(SHOP) && h.includes(UPDATE_RADAR_URL) && h.includes(UPDATE_RADAR_DEEP), 'shop or Update Radar links missing');
	}
	return errs;
}
