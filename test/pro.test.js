// Checks for the Pro sales pages under pro/: config, language twins, button logic, wording rules.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const proDir = path.join(root, 'pro');
const read = (f) => fs.readFileSync(path.join(proDir, f), 'utf8');
const core = require('../pro/pro-core.js');
const config = JSON.parse(read('config.json'));

const PRODUCTS = {
  'book-studio': 'book-studio-pro',
  'section-numbering': 'section-numbering-pro',
  'update-radar': 'update-radar-pro',
  typography: 'typography-pro',
  'text-case': 'text-case-pro',
  'dataview-to-bases': 'dataview-to-bases-pro',
  linkvane: 'linkvane-pro',
  'kdp-book-vault': 'kdp-book-vault',
  'thesis-vault': 'thesis-report-vault',
};
const BUNDLES = {
  writer: 'bundle-writer',
  author: 'bundle-author',
  academic: 'bundle-academic',
  'all-obsidian': 'bundle-all-obsidian',
};
const PACKS = ['kdp-book-vault', 'thesis-vault'];
// Template vaults and the bundles that contain one are hidden (owner, 2026-12-12: not ready yet). Their pages stay
// at their URLs with "Coming soon", but nothing links to them and config.json has no checkoutUrl for them.
// The Writer bundle joined them on 2026-12-22: all bundles are off in the shop, so its Buy button led to a 404.
const HIDDEN = ['kdp-book-vault', 'thesis-report-vault', 'bundle-writer', 'bundle-author', 'bundle-academic', 'bundle-all-obsidian'];
const HIDDEN_DIRS = ['kdp-book-vault', 'thesis-vault', 'bundles/writer', 'bundles/author', 'bundles/academic', 'bundles/all-obsidian'];
const PRICES = {
  'book-studio-pro': '29 USD', 'section-numbering-pro': '29 USD', 'update-radar-pro': '24 USD',
  'typography-pro': '15 USD', 'text-case-pro': '12 USD', 'dataview-to-bases-pro': '19 USD',
  'linkvane-pro': '', 'kdp-book-vault': '19 USD', 'thesis-report-vault': '12 USD',
  'bundle-writer': '22 USD', 'bundle-author': '45 USD', 'bundle-academic': '42 USD', 'bundle-all-obsidian': '99 USD',
};
const TEAM = {
  'book-studio-pro': '79 USD', 'section-numbering-pro': '79 USD', 'update-radar-pro': '69 USD',
  'typography-pro': '39 USD', 'text-case-pro': '29 USD', 'dataview-to-bases-pro': '49 USD', 'bundle-all-obsidian': '249 USD',
};
const SHOP = 'https://plugins.bolsterfy.com';

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

test('config.json points every product at the Bolsterfy shop, now switched on', () => {
  assert.deepStrictEqual(Object.keys(config).sort(), ['provider', 'providers', 'products'].sort());
  assert.strictEqual(config.provider, 'bolsterfy');
  assert.deepStrictEqual(Object.keys(config.providers), ['bolsterfy']);
  assert.strictEqual(config.providers.bolsterfy.baseUrl, SHOP);
  assert.strictEqual(config.providers.bolsterfy.open, true, 'the shop is open (owner turned sales on, 2026-12-12)');
  assert.deepStrictEqual(Object.keys(config.products), [...Object.values(PRODUCTS), ...Object.values(BUNDLES)]);
  for (const [id, p] of Object.entries(config.products)) {
    assert.deepStrictEqual(Object.keys(p).filter((k) => k !== 'teamPrice').sort(), ['checkoutUrl', 'name', 'price', 'productId']);
    assert.strictEqual(p.price, PRICES[id], id);
    assert.strictEqual(p.teamPrice, TEAM[id], id + ' team price');
    assert.ok(p.name.length > 0);
    if (id === 'linkvane-pro') {
      assert.strictEqual(p.checkoutUrl, '', 'Linkvane Pro has no shop page yet (WordPress products are still hidden in the shop)');
      continue;
    }
    if (HIDDEN.includes(id)) {
      assert.strictEqual(p.checkoutUrl, '', id + ' is hidden: no Buy button until the template vaults are ready');
      continue;
    }
    assert.ok(core.safeHttpsUrl(p.checkoutUrl), id + ' checkoutUrl must be https://');
    assert.ok(p.checkoutUrl.startsWith(SHOP + '/plugins/') || p.checkoutUrl.startsWith(SHOP + '/bundles/'), id + ' goes to the shop');
  }
});

test('index and every product page have an es twin that links both ways', () => {
  const pairs = [['index.html', 'es/index.html', '/pro/', '/pro/es/']];
  for (const dir of Object.keys(PRODUCTS)) {
    pairs.push([dir + '/index.html', dir + '/es/index.html', `/pro/${dir}/`, `/pro/${dir}/es/`]);
  }
  for (const dir of Object.keys(BUNDLES)) {
    pairs.push([`bundles/${dir}/index.html`, `bundles/${dir}/es/index.html`, `/pro/bundles/${dir}/`, `/pro/bundles/${dir}/es/`]);
  }
  for (const [en, es, enUrl, esUrl] of pairs) {
    assert.ok(fs.existsSync(path.join(proDir, en)), en);
    assert.ok(fs.existsSync(path.join(proDir, es)), es);
    const a = read(en), b = read(es);
    assert.match(a, /<html lang="en">/);
    assert.match(b, /<html lang="es">/);
    assert.ok(a.includes(`href="${esUrl}" hreflang="es"`), en + ' links to its Spanish twin');
    assert.ok(b.includes(`href="${enUrl}" hreflang="en"`), es + ' links to its English twin');
  }
});

test('product pages carry the sections, the buy hook and the signature', () => {
  for (const [dir, id] of Object.entries(PRODUCTS)) {
    for (const f of [dir + '/index.html', dir + '/es/index.html']) {
      const h = read(f);
      assert.ok(h.includes(`data-buy="${id}"`), f + ' has its Buy button');
      assert.ok(h.includes(`data-price="${id}"`), f + ' has its price');
      assert.ok(h.includes(config.products[id].price), f + ' static price matches config.json');
      if (config.products[id].teamPrice) assert.ok(h.includes(`data-team="${id}">${config.products[id].teamPrice}<`), f + ' static team price matches config.json');
      assert.ok(config.products[id].price || /Price announced at launch|Precio al abrir las ventas/.test(h), f + ' says when the price comes');
      assert.match(h, /<details>/, f + ' has a FAQ');
      assert.match(h, /Siulved54/);
      assert.match(h, /<img [^>]*onerror=/, f + ' screenshot slot hides itself on error');
    }
  }
});

test('bundle pages carry the price, the buy hook, the included products and the refund link', () => {
  const contents = {
    writer: ['typography', 'text-case'],
    author: ['book-studio', 'typography', 'kdp-book-vault'],
    academic: ['section-numbering', 'typography', 'thesis-vault'],
    'all-obsidian': ['book-studio', 'section-numbering', 'update-radar', 'typography', 'text-case', 'dataview-to-bases', 'kdp-book-vault', 'thesis-vault'],
  };
  for (const [dir, id] of Object.entries(BUNDLES)) {
    for (const lang of ['en', 'es']) {
      const f = `bundles/${dir}/${lang === 'es' ? 'es/' : ''}index.html`;
      const h = read(f);
      assert.ok(h.includes(`data-buy="${id}"`) && h.includes(`data-price="${id}"`), f);
      assert.ok(h.includes(`data-price="${id}">${config.products[id].price}<`), f + ' static price');
      assert.ok(h.includes(SHOP + '/refunds'), f + ' links the shop refund page');
      assert.match(h, /<details>/);
      for (const inc of contents[dir]) assert.ok(h.includes(`href="/pro/${inc}/${lang === 'es' ? 'es/' : ''}"`), f + ' links ' + inc);
    }
  }
});

test('the Pro pages never say sales are open or closed, so they stay true when the shop switch flips', () => {
  for (const f of htmlFiles(proDir)) {
    if (f.includes('linkvane')) continue;
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(!/not open yet|aún no están abiertas|payment service|servicio de pago/i.test(h.replace(/<p><span class="price" data-price="linkvane-pro">.*?<\/p>/g, '')), path.relative(proDir, f));
  }
});

test('every pro page links in its footer to every product that is not hidden', () => {
  for (const f of htmlFiles(proDir)) {
    const h = fs.readFileSync(f, 'utf8');
    const rel = path.relative(proDir, f);
    const es = h.includes('<html lang="es">');
    const foot = h.slice(h.indexOf('<footer>'));
    for (const dir of Object.keys(PRODUCTS).filter((d) => !HIDDEN_DIRS.includes(d))) {
      assert.ok(foot.includes(`href="/pro/${dir}/${es ? 'es/' : ''}"`), rel + ' footer links ' + dir);
    }
    for (const dir of Object.keys(BUNDLES).filter((d) => !HIDDEN_DIRS.includes('bundles/' + d))) {
      assert.ok(foot.includes(`href="/pro/bundles/${dir}/${es ? 'es/' : ''}"`), rel + ' footer links bundle ' + dir);
    }
  }
});

test('hidden template vaults and their bundles are linked from no other pro page', () => {
  for (const f of htmlFiles(proDir)) {
    const rel = path.relative(proDir, f).split(path.sep).join('/');
    if (HIDDEN_DIRS.some((d) => rel.startsWith(d + '/'))) continue;
    const h = fs.readFileSync(f, 'utf8');
    for (const d of HIDDEN_DIRS) assert.ok(!h.includes(`href="/pro/${d}/`), rel + ' links hidden ' + d);
  }
});

test('the six Pro plugin pages embed their demo video, silent, with a poster that exists', () => {
  for (const dir of ['update-radar', 'section-numbering', 'book-studio', 'typography', 'text-case', 'dataview-to-bases']) {
    assert.ok(fs.statSync(path.join(proDir, dir, 'demo.mp4')).size > 50000, dir + ' video');
    assert.ok(fs.existsSync(path.join(proDir, dir, 'poster.png')), dir + ' poster');
    for (const [f, pre] of [[dir + '/index.html', ''], [dir + '/es/index.html', '../']]) {
      const h = read(f);
      assert.ok(h.includes(`<video controls muted playsinline preload="metadata" poster="${pre}poster.png"`), f);
      assert.ok(!/<video[^>]*autoplay/.test(h), f + ' does not autoplay');
      assert.ok(h.includes(`src="${pre}demo.mp4"`), f);
    }
  }
});

test('pack pages say the free plugin is enough and promise no licence key or trial', () => {
  const plugin = { 'kdp-book-vault': 'book-studio', 'thesis-vault': 'section-numbering' };
  for (const dir of PACKS) {
    for (const f of [dir + '/index.html', dir + '/es/index.html']) {
      const h = read(f);
      assert.ok(h.includes(`href="https://obsidian.md/plugins?id=${plugin[dir]}"`), f + ' links the free plugin in the directory');
      assert.ok(!/licen[cs]e key|clave de licencia|free trial|prueba gratuita|14.day|14 días/i.test(h), f + ' promises a key or a trial');
    }
  }
  assert.match(read('kdp-book-vault/index.html'), /Not affiliated with Amazon; KDP is a trademark of Amazon/);
  assert.match(read('kdp-book-vault/es/index.html'), /No afiliado a Amazon; KDP es una marca de Amazon/);
});

test('refFrom keeps a clean ref and falls back to gh-pro', () => {
  assert.strictEqual(core.refFrom('?ref=ur-update-all'), 'ur-update-all');
  assert.strictEqual(core.refFrom('?x=1&ref=BSWEB-kdp'), 'bsweb-kdp');
  for (const bad of ['', '?ref=', '?ref=a b', '?ref=<script>', '?ref=-x', '?ref=' + 'a'.repeat(41), undefined, null, 42]) {
    assert.strictEqual(core.refFrom(bad), 'gh-pro', String(bad));
  }
});

test('Bolsterfy buttons say Coming soon while the shop switch is off and carry the ref once it is on', () => {
  const mk = (open) => ({ provider: 'bolsterfy', providers: { bolsterfy: { baseUrl: SHOP, open } }, products: { x: { name: 'X', price: '9 USD', checkoutUrl: SHOP + '/plugins/x' } } });
  assert.deepStrictEqual(core.buyState(mk(false), 'x', 'en', 'ty-pro'), { enabled: false, href: '', label: 'Coming soon' });
  assert.strictEqual(core.buyState(mk('yes'), 'x', 'en').enabled, false, 'only a real true opens the shop');
  assert.deepStrictEqual(core.buyState(mk(true), 'x', 'en', 'ty-pro'), { enabled: true, href: SHOP + '/plugins/x?ref=ty-pro', label: 'Buy for 9 USD' });
  assert.strictEqual(core.buyState(mk(true), 'x', 'es').href, SHOP + '/plugins/x?ref=gh-pro');
  assert.strictEqual(core.buyState(mk(true), 'x', 'en', '<bad>').href, SHOP + '/plugins/x?ref=gh-pro');
  assert.strictEqual(core.buyState(mk(true), 'nope', 'en').enabled, false);
  // the real config is switched on: every product with a shop page sells; Linkvane Pro and the hidden ones say Coming soon
  for (const id of Object.keys(config.products)) assert.strictEqual(core.buyState(config, id, 'en', 'gh-pro').enabled, id !== 'linkvane-pro' && !HIDDEN.includes(id), id);
});

test('buyState: empty, bad and good checkout URLs', () => {
  const mk = (checkoutUrl) => ({ products: { x: { name: 'X', price: '9 USD', checkoutUrl } } });
  assert.deepStrictEqual(core.buyState(mk(''), 'x', 'en'), { enabled: false, href: '', label: 'Coming soon' });
  assert.deepStrictEqual(core.buyState(mk(''), 'x', 'es'), { enabled: false, href: '', label: 'Próximamente' });
  for (const bad of ['http://pay.example/x', 'javascript:alert(1)', '//pay.example', 'pay.example/x', 'https://', ' ', null, 42]) {
    assert.strictEqual(core.buyState(mk(bad), 'x', 'en').enabled, false, String(bad));
  }
  const good = core.buyState(mk('https://pay.example/checkout/abc?x=1'), 'x', 'en');
  assert.deepStrictEqual(good, { enabled: true, href: 'https://pay.example/checkout/abc?x=1', label: 'Buy for 9 USD' });
  assert.strictEqual(core.buyState(mk('https://pay.example/c'), 'x', 'es').label, 'Comprar por 9 USD');
  assert.strictEqual(core.buyState(mk('https://pay.example/c'), 'nope', 'en').enabled, false);
  assert.strictEqual(core.buyState(null, 'x', 'en').enabled, false);
  assert.strictEqual(core.buyState({ products: {} }, '__proto__', 'en').enabled, false);
});

test('priceText reads the price and tolerates bad config', () => {
  assert.strictEqual(core.priceText(config, 'book-studio-pro'), '29 USD');
  assert.strictEqual(core.priceText(config, 'missing'), '');
  assert.strictEqual(core.priceText(undefined, 'x'), '');
});

test('pro.js only writes external text with textContent', () => {
  const js = read('pro.js');
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(js));
  assert.ok(js.includes('textContent'));
});

test('no real-name text, no claude.ai, no analytics or third-party resources in pro/', () => {
  const files = htmlFiles(proDir);
  assert.ok(files.length >= 28);
  for (const f of files) {
    const h = fs.readFileSync(f, 'utf8');
    const rel = path.relative(proDir, f);
    assert.ok(!/perezamador/i.test(h), rel + ' names the owner account');
    assert.ok(!/claude\.ai/i.test(h), rel + ' links claude.ai');
    assert.ok(!/goatcounter|stats\.js|gtag|googletagmanager|plausible/i.test(h), rel + ' has analytics');
    const srcs = [...h.matchAll(/<(?:script|link|img)\b[^>]*?(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const s of srcs) {
      if (/^(https?:)?\/\//i.test(s)) assert.fail(rel + ' loads ' + s);
    }
  }
});

test('pages.yml publishes pro/', () => {
  const y = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  assert.match(y, /^\s*cp -r .*\bpro\b.*_site\/$/m);
});

test('versions.json: flat map by product id, valid versions, short notes, Linkvane Pro present', () => {
  const v = JSON.parse(read('versions.json'));
  assert.ok(v['linkvane-pro'], 'linkvane-pro entry');
  for (const [id, p] of Object.entries(v)) {
    assert.ok(Object.values(PRODUCTS).includes(id), id + ' is a known product');
    assert.match(p.version, /^\d{1,4}\.\d{1,4}\.\d{1,4}$/, id);
    if (p.released !== undefined) assert.match(p.released, /^\d{4}-\d{2}-\d{2}$/, id);
    const notes = typeof p.notes === 'string' ? { en: p.notes } : p.notes;
    assert.ok(notes.en && notes.en.length <= 300, id + ' notes in English, short');
    if (notes.es) assert.ok(notes.es.length <= 300, id + ' Spanish notes short');
    assert.ok(Object.keys(p).every((k) => ['version', 'released', 'notes'].includes(k)), id + ' only version, released, notes');
  }
});

test('versions.json and the pages carry no code, no download links and no key material', () => {
  const v = read('versions.json');
  assert.ok(!/https?:\/\//.test(v), 'versions.json has no URLs');
  for (const f of htmlFiles(proDir)) {
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(!/\.zip\b|PUBLIC_KEYS|BEGIN (PUBLIC|PRIVATE)/.test(h), path.relative(proDir, f) + ' links a zip or key');
  }
});
