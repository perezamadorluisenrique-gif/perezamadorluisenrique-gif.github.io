#!/usr/bin/env node
// IndexNow: tells Bing, Yandex, Seznam and Naver which URLs of the site are new or changed. Google does not use
// IndexNow (it needs Search Console). The key is the name of the 32-hex .txt file in the repository root, which the
// deploy publishes at the site root; the file holds the same key.
//
//   node plugin-inspector/indexnow.mjs --site _site [--prev prev-urls.txt] [--dry-run]
//
// On a push to main it sends every URL in the site's sitemaps; with --prev (the URLs the live sitemaps listed before
// this deploy) it sends only the new ones. A failure is logged and the exit code stays 0: it never stops a deploy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOST = 'perezamadorluisenrique-gif.github.io';
export const ENDPOINT = 'https://api.indexnow.org/indexnow';
export const MAX_PER_REQUEST = 10000;
export const SITEMAPS = ['sitemap.xml', 'plugin-inspector/p/sitemap.xml', 'clasicos/sitemap.xml'];

export const urlsFromSitemap = (xml) => [...String(xml).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

// All URLs, or with `previous` only the ones not listed before. Only this host, no repeats.
export function pickUrls(all, previous) {
	const before = previous ? new Set(previous) : null;
	const seen = new Set();
	const out = [];
	for (const u of all) {
		let host;
		try {
			host = new URL(u).host;
		} catch {
			continue;
		}
		if (host !== HOST || seen.has(u) || (before && before.has(u))) continue;
		seen.add(u);
		out.push(u);
	}
	return out;
}

export const chunk = (list, n = MAX_PER_REQUEST) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

// The key is the name of the one 32-hex .txt file in `dir`, whose content must be the same key.
export function findKey(dir) {
	const files = fs.readdirSync(dir).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
	if (files.length !== 1) throw new Error(`expected one IndexNow key file in ${dir}, found ${files.length}`);
	const key = files[0].slice(0, -4);
	if (fs.readFileSync(path.join(dir, files[0]), 'utf8').trim() !== key) throw new Error('the key file does not contain its own name');
	return key;
}

export async function submit({ key, urls, fetchFn = fetch }) {
	const results = [];
	for (const part of chunk(urls)) {
		const res = await fetchFn(ENDPOINT, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json; charset=utf-8' },
			body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: part }),
		});
		results.push({ urls: part.length, status: res.status });
	}
	return results;
}

async function main(argv) {
	const arg = (n) => {
		const i = argv.indexOf(n);
		return i >= 0 ? argv[i + 1] : undefined;
	};
	const site = arg('--site');
	if (!site) {
		console.error('Usage: indexnow.mjs --site <dir> [--prev file] [--dry-run]');
		return 0;
	}
	try {
		const key = findKey(path.resolve(site));
		const all = SITEMAPS.flatMap((s) => (fs.existsSync(path.join(site, s)) ? urlsFromSitemap(fs.readFileSync(path.join(site, s), 'utf8')) : []));
		const prevFile = arg('--prev');
		const previous = prevFile && fs.existsSync(prevFile) ? fs.readFileSync(prevFile, 'utf8').split(/\s+/).filter(Boolean) : null;
		const urls = pickUrls(all, previous && previous.length ? previous : null);
		console.log(`IndexNow: ${urls.length} URLs of ${all.length}${previous && previous.length ? ' (new since the last deploy)' : ''}`);
		if (argv.includes('--dry-run') || !urls.length) return 0;
		for (const r of await submit({ key, urls })) console.log(`IndexNow: ${r.urls} URLs sent, HTTP ${r.status}${r.status === 200 || r.status === 202 ? '' : ' (not accepted)'}`);
	} catch (e) {
		console.log(`IndexNow: skipped (${e.message})`);
	}
	return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).then((c) => process.exit(c));
