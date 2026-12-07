// IndexNow submission (plugin-inspector/indexnow.mjs): offline.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const H = 'https://perezamadorluisenrique-gif.github.io';

test('urlsFromSitemap reads every loc; pickUrls keeps this host once and drops what was listed before', async () => {
  const { urlsFromSitemap, pickUrls } = await import('../plugin-inspector/indexnow.mjs');
  const xml = `<urlset><url><loc>${H}/a/</loc></url><url><loc>${H}/b/</loc></url><url><loc>https://other.example/x</loc></url><url><loc>${H}/a/</loc></url></urlset>`;
  const all = urlsFromSitemap(xml);
  assert.strictEqual(all.length, 4);
  assert.deepStrictEqual(pickUrls(all), [`${H}/a/`, `${H}/b/`]);
  assert.deepStrictEqual(pickUrls(all, [`${H}/a/`]), [`${H}/b/`]);
});

test('chunk splits at ten thousand URLs', async () => {
  const { chunk } = await import('../plugin-inspector/indexnow.mjs');
  assert.deepStrictEqual(chunk(Array.from({ length: 10001 }, (_, i) => i)).map((c) => c.length), [10000, 1]);
  assert.deepStrictEqual(chunk([]), []);
});

test('findKey needs exactly one 32-hex file whose content is its own name', async () => {
  const { findKey } = await import('../plugin-inspector/indexnow.mjs');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'inow-'));
  assert.throws(() => findKey(d), /found 0/);
  const key = 'a'.repeat(32);
  fs.writeFileSync(path.join(d, `${key}.txt`), 'wrong');
  assert.throws(() => findKey(d), /own name/);
  fs.writeFileSync(path.join(d, `${key}.txt`), key);
  assert.strictEqual(findKey(d), key);
});

test('the key file in the repository root is valid and the deploy publishes it', async () => {
  const { findKey } = await import('../plugin-inspector/indexnow.mjs');
  const root = path.join(__dirname, '..');
  const key = findKey(root);
  const yml = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  assert.ok(yml.includes(`${key}.txt`) || yml.includes('[0-9a-f]'), 'pages.yml copies the key file');
});

test('submit posts host, key, keyLocation and the URLs, and reports each status', async () => {
  const { submit } = await import('../plugin-inspector/indexnow.mjs');
  const sent = [];
  const fetchFn = async (url, init) => (sent.push({ url, body: JSON.parse(init.body) }), { status: 202 });
  const urls = Array.from({ length: 10001 }, (_, i) => `${H}/p${i}/`);
  const r = await submit({ key: 'k'.repeat(32), urls, fetchFn });
  assert.deepStrictEqual(r, [{ urls: 10000, status: 202 }, { urls: 1, status: 202 }]);
  assert.strictEqual(sent[0].url, 'https://api.indexnow.org/indexnow');
  assert.deepStrictEqual([sent[0].body.host, sent[0].body.keyLocation], ['perezamadorluisenrique-gif.github.io', `${H}/${'k'.repeat(32)}.txt`]);
});
