// The "which plugins break in the new Obsidian" page: the checker's logic, and the rules about what the page may say.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const C = require('../plugin-inspector/compat.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../plugin-inspector/compat/data.json'), 'utf8'));
const idx = C.index(data, [{ id: 'some-other-plugin', name: 'Some Other Plugin' }]);
const kinds = (text, latest) => Object.fromEntries(C.check(C.parse(text), idx, data, latest).map((r) => [r.id || r.name, r]));
const info = (app, inst, ...p) => `SYSTEM INFO:\n\tObsidian version: ${app}\n\tInstaller version: ${inst}\n\tPlugins enabled: ${p.length}\n${p.map((x, i) => `\t\t${i + 1}: ${x}`).join('\n')}\n\nRECOMMENDATIONS:\n\tnone`;

test('reads the debug info, community-plugins.json and plain names', () => {
	const p = C.parse(info('1.16.2', '1.12.7', 'Iconic v1.1.11', 'Text Extractor v0.7.0'));
	assert.deepEqual([p.app, p.installer, p.entries.map((e) => e.name + e.version)], ['1.16.2', '1.12.7', ['Iconic1.1.11', 'Text Extractor0.7.0']]);
	assert.deepEqual(C.parse('["dataview","iconic"]').entries.map((e) => e.id), ['dataview', 'iconic']);
	assert.deepEqual(C.parse('"dataview",\n iconic ;Mind Map').entries.map((e) => e.id), ['dataview', 'iconic', 'Mind Map']);
	assert.equal(C.parse('  ').entries.length, 0);
});

test('a clipboard failure depends on the installer, an app failure does not', () => {
	assert.equal(kinds(info('1.16.2', '1.15.1', 'Text Extractor v0.7.0'))['text-extractor'].why, 'installer');
	assert.equal(kinds(info('1.16.2', '1.16.2', 'Text Extractor v0.7.0'))['text-extractor'].kind, 'feature');
	assert.equal(kinds('text-extractor')['text-extractor'].kind, 'depends');
	assert.equal(kinds(info('1.16.2', '1.15.1', 'Iconic v1.1.11')).iconic.kind, 'feature');
	assert.equal(kinds(info('1.15.1', '1.15.1', 'Iconic v1.1.11')).iconic.why, 'app');
	assert.equal(kinds(info('1.15.1', '1.15.1', 'Mind Map v1.1.0'))['obsidian-mind-map'].kind, 'start');
	assert.equal(kinds(info('1.14.5', '1.14.5', 'Mind Map v1.1.0'))['obsidian-mind-map'].why, 'app');
});

test('names match without spaces or case, and a typo gets a suggestion', () => {
	assert.equal(kinds('Task Notes').tasknotes.kind, 'feature');
	assert.equal(kinds('Datavew').Datavew.suggest[0], 'Dataview');
	assert.ok(kinds('kanban board')['kanban board'].suggest.includes('Kanban'));
	assert.ok(kinds('pandoc').pandoc.suggest.includes('Pandoc Reference List'));
	assert.deepEqual(kinds('zzzz qqqq')['zzzz qqqq'].suggest, []);
	assert.equal(C.check(C.parse('mindmap'), idx, data)[0].near, 'Mind Map');
	assert.equal(C.check(C.parse('["mindmap"]'), idx, data)[0].near, '');
	assert.equal(C.check(C.parse('Mindmapp'), idx, data)[0].near, 'Mind Map');
	assert.equal(kinds('Some Other Plugin')['some-other-plugin'].kind, 'untested');
});

test('says when the visitor’s or the newest version is not the tested one', () => {
	const r = kinds(info('1.16.2', '1.16.2', 'Dataview v0.0.1'), () => '99.0.0').dataview;
	assert.equal(r.older, '0.0.1');
	assert.equal(r.newer, '99.0.0');
});

test('a failure we saw in an older version than the visitor’s is not a problem they have now', () => {
	const r = kinds(info('1.16.2', '1.16.2', 'Iconic v99.0.0', 'Mind Map v99.0.0'));
	assert.deepEqual([r.iconic.kind, r['obsidian-mind-map'].kind], ['moved', 'moved']);
});

test('every failure in part carries its evidence, and it matches its cause', () => {
	for (const f of data.findings.filter((x) => x.kind === 'feature')) {
		const e = f.evidence, a = f.scope === 'app';
		assert.match(e['1.16.2'], /^failed/, f.id); assert.equal(e['1.15.1'], 'ok', f.id);
		assert.match(e['1.16.2, older installer'], a ? /^failed/ : /^ok$/, f.id); assert.match(e['1.15.1, new installer'], a ? /^ok$/ : /^failed/, f.id);
	}
});

test('every plugin that does not start carries its evidence', () => {
	for (const f of data.findings.filter((x) => x.kind === 'start')) {
		assert.equal(f.evidence[data.obsidian.older], 'started', f.id);
		for (const v of [data.obsidian.previous, data.obsidian.app]) assert.match(f.evidence[v], /Class constructor/, f.id);
	}
});

test('a beta is not the newest version', () => assert.equal(C.newest(['1.5.10', '1.5.9', '2.0.0-beta.2']), '1.5.10'));

test('phone reports show up in the answer', () => assert.ok(kinds('obsidian-tasks-plugin')['obsidian-tasks-plugin'].reported.length));

test('the page: valid, figures from the data, no verdicts, nothing private', async () => {
	const B = await import('../plugin-inspector/broken.mjs');
	const out = fs.mkdtempSync(path.join(os.tmpdir(), 'broken-'));
	B.writePages({ out });
	assert.deepEqual(B.validate(out), []);
	const c = B.counts(data);
	assert.equal(c.deep, 200);
	assert.equal(c.ok + data.tested.filter((p) => p.partial).length + c.featuresDeep + c.startDeep, c.deep);
	assert.equal(c.started + c.startWide, c.wide);
	for (const lang of ['en', 'es']) {
		const h = B.render(lang, data).replace(/<script[\s\S]*?<\/script>/g, '');
		const text = h.replace(/<[^>]+>/g, ' ');
		assert.doesNotMatch(text, /\b(works|working|safe|unsafe|funciona|funcionan|seguro|insegura?)\b/i);
		assert.doesNotMatch(text, /claude\.ai/i);
		for (const f of data.findings) assert.ok(h.includes(`id="${f.id}"`), f.id);
	}
});

test('every failure says what, how to see it and what to do, in both languages', () => {
	for (const f of data.findings.filter((x) => x.kind === 'feature')) for (const l of ['en', 'es']) {
		assert.ok(f[l].what && f[l].todo && f[l].steps.length >= 2, f.id);
		assert.ok(['app', 'installer'].includes(f.scope), f.id);
	}
	const seen = new Set([...data.tested, ...data.started].map((p) => p.id));
	for (const f of data.findings) if (f.instead && f.instead.id) assert.ok(seen.has(f.instead.id), `${f.id}: ${f.instead.id} did not start in the lab`);
});
