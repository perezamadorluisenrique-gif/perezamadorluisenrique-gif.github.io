#!/usr/bin/env node
// Bundles each demo entry in src/ with the pure logic of its plugin (the same files the plugin ships) into
// catalog/demos/<slug>.js. The bundles are committed, so the site build needs no dependencies; run this
// when a plugin's logic changes:
//
//   node catalog/demos/build.mjs --from ~/code       # folder holding the plugin clones
//   node catalog/demos/build.mjs --from ~/code --only dataview-to-bases   # one demo, the others stay as built
//
// needs esbuild (`npx esbuild`, never added to package.json).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// slug -> plugin repo folder
export const SOURCES = {
	'typography-as-you-type': 'smart-typography-plugin',
	'section-numbering': 'section-numbering',
	'spreadsheet-to-table': 'spreadsheet-to-table',
	'text-format': 'text-format',
	'same-fix': 'text-format',
	'folder-counts': 'folder-counts',
	'dataview-to-bases': 'dataview-to-bases',
};
// Libraries a demo needs besides the plugin, as Obsidian gives them to the plugin. Installed in a temporary
// folder and used for the plugin's imports too, so there is a single copy of each.
export const LIBS = {
	'same-fix': ['@codemirror/state@6.5.0', '@codemirror/view@6.38.6', '@codemirror/commands@6.8.1', '@codemirror/language@6.11.3'],
};

/**
 * A copy of the plugin with only what the page uses: its two languages and the styles of this feature.
 * The code itself is copied untouched.
 */
function slim(dir) {
	const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-plugin-'));
	fs.cpSync(path.join(dir, 'src'), path.join(copy, 'src'), { recursive: true });
	for (const file of fs.readdirSync(path.join(copy, 'src', 'locales'))) {
		if (!/^(en|es)\.ts$/.test(file)) fs.writeFileSync(path.join(copy, 'src', 'locales', file), "export { default } from './en.ts';\n");
	}
	const css = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
	const from = css.indexOf('/* Repeat an edit');
	if (from < 0) throw new Error('styles.css: the "Repeat an edit" part is gone');
	fs.writeFileSync(path.join(copy, 'styles.css'), css.slice(from));
	return copy;
}

function withLibs(slug) {
	if (!LIBS[slug]) return [];
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-libs-'));
	fs.writeFileSync(path.join(dir, 'package.json'), '{"private":true}');
	const r = spawnSync('npm', ['install', '--prefix', dir, '--no-audit', '--no-fund', '--silent', ...LIBS[slug]], { stdio: 'inherit' });
	if (r.status) process.exit(r.status);
	return ['--loader:.css=text', ...LIBS[slug].map((l) => l.slice(0, l.lastIndexOf('@'))).map((name) => `--alias:${name}=${path.join(dir, 'node_modules', name)}`)];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const i = process.argv.indexOf('--from');
	if (i < 0) throw new Error('usage: build.mjs --from <folder with the plugin clones>');
	const from = path.resolve(process.argv[i + 1]);
	const o = process.argv.indexOf('--only');
	const only = o < 0 ? undefined : process.argv[o + 1];
	if (only && !SOURCES[only]) throw new Error(`unknown demo ${only}`);
	const manifest = only ? JSON.parse(fs.readFileSync(path.join(HERE, 'sources.json'), 'utf8')) : {};
	for (const [slug, repo] of Object.entries(SOURCES)) {
		if (only && slug !== only) continue;
		const dir = path.join(from, repo);
		const sha = spawnSync('git', ['-C', dir, 'rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
		const out = path.join(HERE, `${slug}.js`);
		const r = spawnSync('npx', ['--yes', 'esbuild', path.join(HERE, 'src', `${slug}.ts`), '--bundle', '--minify', '--format=iife', '--target=es2020', `--alias:@plugin=${LIBS[slug] ? slim(dir) : dir}`, ...withLibs(slug), `--outfile=${out}`, '--log-level=warning'], { stdio: 'inherit' });
		if (r.status) process.exit(r.status);
		fs.writeFileSync(out, `/* ${repo} @ ${sha} (public repo, MIT) */\n` + fs.readFileSync(out, 'utf8'));
		manifest[slug] = { repo, commit: sha, bytes: fs.statSync(out).size };
	}
	fs.writeFileSync(path.join(HERE, 'sources.json'), JSON.stringify(manifest, null, 2) + '\n');
	console.log(manifest);
}
