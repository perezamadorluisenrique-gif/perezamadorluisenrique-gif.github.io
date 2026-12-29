import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RECIPES, defaults, recipe, lit, prop, y } from '../catalog/recipes/recipes.js';
import { renderRecipes, recipeInfo, recipesPath, pngSize } from '../catalog/recipes.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalog', 'recipes');

test('user text stays inside its quotes', () => {
	assert.equal(lit('a"b\\c'), '"a\\"b\\\\c"');
	assert.equal(y("it's"), "'it''s'");
	assert.equal(prop('due'), 'note.due');
	assert.equal(prop('due date'), 'note["due date"]');
	const out = recipe('reading-list').build({ tag: '#my"tag', value: 'x\ny: 1' });
	assert.ok(out.includes('file.hasTag("my\\"tag")'));
});

test('every recipe builds one base block, with or without its fields', () => {
	for (const r of RECIPES) {
		for (const v of [defaults(r), Object.fromEntries(r.fields.map(([k]) => [k, '']))]) {
			const out = r.build(v);
			assert.match(out, /^```base\nfilters:\n  and:\n/, r.id);
			assert.equal(out.split('```').length, 3, r.id);
			assert.doesNotMatch(out, /undefined|NaN|note\.\s|hasTag\(""\)|inFolder\(""\)/, r.id);
		}
	}
	assert.match(recipe('forgotten-notes').build({ days: 'abc' }), /"90 days"/);
});

test('the pages show every recipe, its real picture and its texts in both languages', () => {
	const sizes = Object.fromEntries(RECIPES.map((r) => [r.id, pngSize(fs.readFileSync(path.join(DIR, 'img', `${r.id}.png`)))]));
	for (const lang of ['en', 'es']) {
		const h = renderRecipes(lang, sizes);
		assert.equal((h.match(/<h1[ >]/g) || []).length, 1);
		assert.ok(h.includes(`rel="canonical" href="https://perezamadorluisenrique-gif.github.io${recipesPath(lang)}"`));
		assert.equal((h.match(/data-recipe="/g) || []).length, RECIPES.length);
		assert.equal((h.match(/<img /g) || []).length, RECIPES.length);
		for (const r of RECIPES) for (const [key] of r.fields) assert.ok(recipeInfo[r.id].labels[key], `${r.id}.${key}`);
		assert.doesNotMatch(h, /claude\.ai|undefined/);
	}
});
