// Obsidian Plugin Inspector: pure logic shared by the page and the Node tests.
// No DOM and no network here; the page fetches, this file reasons.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Inspect = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RAW = 'https://raw.githubusercontent.com/';
  var DIRECTORY = RAW + 'obsidianmd/obsidian-releases/HEAD/';
  var FORBIDDEN = ['obsidian', 'plugin'];
  var STOP = new Set(('a an and are as at be by can for from in into is it its of on or that the this to with your you ' +
    'obsidian plugin plugins note notes vault file files add adds allow allows using use simple easily easy').split(' '));

  // "owner/repo", a GitHub URL, or a plugin id. Returns {repo} or {id}.
  function parseQuery(input) {
    var q = String(input || '').trim();
    var url = /github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#]|$)/i.exec(q);
    if (url) return { repo: url[1] + '/' + url[2] };
    if (/^[\w.-]+\/[\w.-]+$/.test(q)) return { repo: q.replace(/\.git$/, '') };
    return q ? { id: q.toLowerCase() } : {};
  }

  // Versions in a stats entry, sorted ascending by semver-ish comparison.
  function versionsOf(stat) {
    if (!stat) return [];
    return Object.keys(stat)
      .filter(function (k) { return /^v?\d+(\.\d+)*([-+][\w.]+)?$/.test(k); })
      .sort(compareVersions)
      .map(function (v) { return { version: v, downloads: stat[v] }; });
  }

  function compareVersions(a, b) {
    var pa = String(a).replace(/^v/, '').split(/[.-]/);
    var pb = String(b).replace(/^v/, '').split(/[.-]/);
    for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
      var x = pa[i] === undefined ? -1 : pa[i];
      var y = pb[i] === undefined ? -1 : pb[i];
      var nx = Number(x), ny = Number(y);
      if (!isNaN(nx) && !isNaN(ny)) { if (nx !== ny) return nx - ny; }
      else if (String(x) !== String(y)) return String(x) < String(y) ? -1 : 1;
    }
    return 0;
  }

  // Rank of every plugin by total downloads: Map id -> 1-based rank.
  function ranks(stats) {
    var ids = Object.keys(stats).sort(function (a, b) { return (stats[b].downloads || 0) - (stats[a].downloads || 0); });
    var m = new Map();
    ids.forEach(function (id, i) { m.set(id, i + 1); });
    return m;
  }

  function tokens(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/[\s-]+/)
      .filter(function (w) { return w.length > 2 && !STOP.has(w); })
      .map(function (w) { return w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1'); });
  }

  // Plugins most like `target` by weighted word overlap of name and description
  // (rarer shared words weigh more), nudged towards plugins people actually use
  // when `stats` is given. Returns [{plugin, score}] best first.
  var indexCache = null;
  function wordIndex(plugins) {
    if (indexCache && indexCache.plugins === plugins) return indexCache;
    var df = new Map();
    var docs = plugins.map(function (p) {
      var set = new Set(tokens(p.name + ' ' + p.name + ' ' + p.description));
      set.forEach(function (w) { df.set(w, (df.get(w) || 0) + 1); });
      return set;
    });
    indexCache = { plugins: plugins, df: df, docs: docs };
    return indexCache;
  }

  function similar(target, plugins, limit, stats) {
    limit = limit || 6;
    var idx = wordIndex(plugins);
    var mine = new Set(tokens(target.name + ' ' + target.name + ' ' + target.description));
    var n = plugins.length;
    var out = [];
    plugins.forEach(function (p, i) {
      if (p.id === target.id) return;
      var s = 0;
      mine.forEach(function (w) { if (idx.docs[i].has(w)) s += Math.log(n / (idx.df.get(w) || 1)); });
      if (s <= 0) return;
      var d = stats && stats[p.id] ? stats[p.id].downloads || 0 : 0;
      out.push({ plugin: p, score: (s / Math.sqrt(idx.docs[i].size + 1)) * (1 + 0.12 * Math.log10(1 + d)) });
    });
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, limit);
  }

  // Search the directory by id or name: exact first, then prefix, then substring.
  function search(query, plugins, stats, limit) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    var hits = [];
    plugins.forEach(function (p) {
      var id = p.id.toLowerCase(), name = p.name.toLowerCase();
      var tier = id === q || name === q ? 0 : id.indexOf(q) === 0 || name.indexOf(q) === 0 ? 1 :
        id.indexOf(q) >= 0 || name.indexOf(q) >= 0 ? 2 : (p.author || '').toLowerCase() === q ? 3 : -1;
      if (tier >= 0) hits.push({ p: p, tier: tier, d: (stats && stats[p.id] && stats[p.id].downloads) || 0 });
    });
    hits.sort(function (a, b) { return a.tier - b.tier || b.d - a.d; });
    return hits.slice(0, limit || 8).map(function (h) { return h.p; });
  }

  // Checks the directory and its review apply to manifest.json.
  // Each result: {level: 'pass'|'warn'|'fail', label, detail}.
  function checkManifest(m, ctx) {
    ctx = ctx || {};
    var r = [];
    if (!m || typeof m !== 'object') return [fail('manifest.json', 'Not found at the repository root on the default branch. The directory reads it from there.')];
    ['id', 'name', 'version', 'minAppVersion', 'description', 'author'].forEach(function (k) {
      if (!m[k]) r.push(fail('manifest.json has "' + k + '"', 'Required by the directory.'));
    });
    ['id', 'name', 'description'].forEach(function (k) {
      var v = String(m[k] || '').toLowerCase();
      var bad = FORBIDDEN.filter(function (w) { return v.indexOf(w) >= 0; });
      r.push(bad.length ? fail('No "' + bad.join('" or "') + '" in ' + k, 'The review rejects these words in id, name and description: "' + m[k] + '".') :
        pass('No "obsidian" or "plugin" in ' + k));
    });
    if (m.id) r.push(/^[a-z0-9-]+$/.test(m.id) ? pass('id uses lowercase letters, digits and dashes') : fail('id format', '"' + m.id + '" must use only lowercase letters, digits and dashes.'));
    var d = String(m.description || '').trim();
    if (d) {
      r.push(/[.!?)]$/.test(d) ? pass('Description ends with punctuation') : warn('Description ends with punctuation', 'The guidelines ask for a sentence ending in a period.'));
      r.push(d.length <= 250 ? pass('Description is ' + d.length + ' characters (≤ 250)') : warn('Description length', d.length + ' characters; keep it under 250.'));
      if (/^(this|a|an)\s+(plugin|tool)\b/i.test(d)) r.push(warn('Description starts with an action', 'Start with a verb ("Number headings...") rather than "This plugin...".'));
    }
    if (m.version && !/^\d+\.\d+\.\d+$/.test(m.version)) r.push(fail('version is x.y.z', '"' + m.version + '" is not plain semver.'));
    if (typeof m.isDesktopOnly !== 'boolean') r.push(warn('isDesktopOnly is set', 'Say explicitly whether the plugin works on mobile.'));
    if (ctx.listed && ctx.listed.id !== m.id) r.push(fail('id matches the directory entry', 'manifest says "' + m.id + '", the directory lists "' + ctx.listed.id + '".'));
    if (!ctx.listed && ctx.ids && m.id) {
      r.push(ctx.ids.has(m.id) ? fail('id is free', '"' + m.id + '" is already taken by another plugin in the directory.') : pass('id "' + m.id + '" is free in the directory'));
    }
    if (!ctx.listed && ctx.removed && ctx.removed.has(m.id)) r.push(fail('id was never removed', '"' + m.id + '" belongs to a plugin removed from the directory; pick another.'));
    if (!ctx.listed && ctx.names && m.name && ctx.names.has(m.name.toLowerCase())) r.push(warn('Name is unique', 'Another plugin is already called "' + m.name + '".'));
    return r;
  }

  // Checks on versions.json, the latest release and the repo files.
  function checkRepo(info) {
    var m = info.manifest || {};
    var r = [];
    if (info.versions === undefined) {}
    else if (!info.versions) r.push(warn('versions.json', 'Missing. Obsidian uses it to offer older users a version their app supports.'));
    else if (m.version && info.versions[m.version] === undefined) r.push(warn('versions.json lists ' + m.version, 'The current version is not in versions.json.'));
    else if (m.version) r.push(info.versions[m.version] === m.minAppVersion ? pass('versions.json matches manifest.json') :
      warn('versions.json matches manifest.json', 'versions.json says ' + info.versions[m.version] + ', manifest says minAppVersion ' + m.minAppVersion + '.'));
    var rel = info.release;
    if (rel === undefined) {}
    else if (rel === null) r.push(fail('A GitHub release exists', 'No published release. Obsidian installs from release assets, not from the repository files.'));
    else if (rel.error) r.push(warn('Latest release', rel.error));
    else {
      var tag = String(rel.tag_name || '');
      r.push(tag === m.version ? pass('Latest release tag is ' + tag) :
        fail('Release tag equals manifest version', 'Latest release is "' + tag + '" but manifest.json says "' + m.version + '"' + (tag === 'v' + m.version ? ' (drop the "v").' : '.')));
      var names = (rel.assets || []).map(function (a) { return a.name; });
      ['main.js', 'manifest.json'].forEach(function (f) {
        r.push(names.indexOf(f) >= 0 ? pass('Release has ' + f) : fail('Release has ' + f, 'Attach ' + f + ' as a release asset; Obsidian downloads it from there.'));
      });
      if (rel.draft || rel.prerelease) r.push(warn('Release is published', 'The latest release is a ' + (rel.draft ? 'draft' : 'pre-release') + '.'));
    }
    if (info.license !== undefined) r.push(info.license ? pass('LICENSE file') : warn('LICENSE file', 'No LICENSE at the root. The guidelines ask for one.'));
    if (info.readme !== undefined) {
      if (!info.readme) r.push(fail('README.md', 'The directory shows the README as the plugin page.'));
      else {
        r.push(/!\[[^\]]*\]\(|<img\s/i.test(info.readme) ? pass('README shows an image') : warn('README shows an image', 'A screenshot or GIF is what people look at first.'));
        r.push(info.readme.length >= 600 ? pass('README explains the plugin') : warn('README explains the plugin', 'Only ' + info.readme.length + ' characters. Say what it does, how to use it and its settings.'));
      }
    }
    return r;
  }

  function pass(label) { return { level: 'pass', label: label, detail: '' }; }
  function warn(label, detail) { return { level: 'warn', label: label, detail: detail }; }
  function fail(label, detail) { return { level: 'fail', label: label, detail: detail }; }

  function summary(checks) {
    var s = { pass: 0, warn: 0, fail: 0 };
    checks.forEach(function (c) { s[c.level]++; });
    return s;
  }

  // shields.io badge reading the directory's own stats file.
  function badgeMarkdown(id) {
    var url = DIRECTORY + 'community-plugin-stats.json';
    var src = 'https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads' +
      '&query=' + encodeURIComponent("$['" + id + "'].downloads") + '&url=' + encodeURIComponent(url);
    return '[![Obsidian downloads](' + src + ')](https://obsidian.md/plugins?id=' + encodeURIComponent(id) + ')';
  }

  // "Plugin Inspector: manifest OK" badge for a README: shields.io reads our daily JSON for the id,
  // and the badge links to that plugin's page in the Inspector.
  var SITE = 'https://perezamadorluisenrique-gif.github.io';
  function healthBadgeUrl(id) {
    return SITE + '/plugin-inspector/badge/' + encodeURIComponent(id) + '.json';
  }
  function healthBadgeMarkdown(id) {
    return '[![Plugin Inspector](https://img.shields.io/endpoint?url=' + encodeURIComponent(healthBadgeUrl(id)) + ')](' +
      SITE + '/plugin-inspector/?q=' + encodeURIComponent(id) + ')';
  }
  function healthBadgeHtml(id) {
    return '<a href="' + SITE + '/plugin-inspector/?q=' + encodeURIComponent(id) + '"><img alt="Plugin Inspector" src="https://img.shields.io/endpoint?url=' +
      encodeURIComponent(healthBadgeUrl(id)) + '"></a>';
  }

  // ---- Static pages (pages.mjs): facts only, taken from the directory files, never a verdict. ----

  function isoDay(ms) {
    return ms ? new Date(ms).toISOString().slice(0, 10) : '';
  }

  // The `limit` most downloaded plugins that have a usable id: [{plugin, rank, downloads}].
  function topPlugins(plugins, stats, limit, safeId) {
    var rk = ranks(stats);
    var out = [];
    plugins.forEach(function (p) {
      if (!p || !stats[p.id] || !(safeId || /^[a-z0-9][a-z0-9._-]{0,99}$/).test(String(p.id))) return;
      out.push({ plugin: p, rank: rk.get(p.id), downloads: stats[p.id].downloads || 0 });
    });
    out.sort(function (a, b) { return a.rank - b.rank; });
    return out.slice(0, limit || 500);
  }

  function clipText(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    var cut = s.slice(0, n - 1);
    return cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[,;:.\s]+$/, '') + '…';
  }

  // Everything a page states about one plugin, with the date of the data it comes from.
  function pageFacts(p, plugins, stats, rk, asOf) {
    var st = stats[p.id] || {};
    var vs = versionsOf(st);
    return {
      id: p.id, name: p.name, author: p.author || '', description: p.description || '', repo: p.repo || '',
      downloads: st.downloads || 0, rank: rk.get(p.id) || 0, total: rk.size,
      updated: isoDay(st.updated), latest: vs.length ? vs[vs.length - 1].version : '',
      versions: vs.slice(-10).reverse(),
      similar: similar(p, plugins, 6, stats).map(function (x) { return x.plugin; }),
      asOf: asOf,
    };
  }

  // <title> (<= 70 characters) and meta description (50-200) of a plugin page.
  function pageMeta(f) {
    var title = f.name + ' Obsidian plugin: downloads, versions and alternatives';
    if (title.length > 70) title = f.name + ' Obsidian plugin: stats';
    if (title.length > 70) title = clipText(f.name, 50) + ' (Obsidian plugin)';
    var d = f.name + (f.author ? ' by ' + f.author : '') + ': ' + formatNumber(f.downloads) + ' downloads, #' + f.rank + ' of ' + formatNumber(f.total) +
      ' Obsidian community plugins' + (f.updated ? ', last release ' + f.updated : '') + '. ' + f.description;
    d = clipText(d, 190);
    if (d.length < 50) d = d + ' Downloads, version history and similar plugins from the Obsidian directory.';
    return { title: title, description: d };
  }

  function pageJsonLd(f, url) {
    var app = {
      '@context': 'https://schema.org', '@type': 'WebPage', name: pageMeta(f).title, url: url, inLanguage: 'en',
      about: { '@type': 'SoftwareApplication', name: f.name, description: f.description, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Obsidian' },
    };
    if (f.author) app.about.author = { '@type': 'Person', name: f.author };
    if (f.latest) app.about.softwareVersion = f.latest;
    if (f.repo) app.about.codeRepository = 'https://github.com/' + f.repo;
    return app;
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  // ---- Release age and plugin lists (the "is it abandoned?" guide): facts from the stats file, never a verdict. ----

  var STALE_DAYS = 730;
  var FRESH_DAYS = 365;
  var DAY_MS = 86400000;

  // Date of a plugin's last release (stats `updated`) and how many days ago that was at `now` (ms).
  function releaseAge(id, stats, now) {
    var st = stats && stats[id];
    if (!st || !st.updated) return { lastRelease: '', days: null };
    return { lastRelease: isoDay(st.updated), days: Math.max(0, Math.floor(((now === undefined ? Date.now() : now) - st.updated) / DAY_MS)) };
  }

  // The most downloaded plugins whose last release is `minDays` or more days old: [{plugin, downloads, lastRelease, days}].
  // `exclude` is a Set of ids to leave out (authors who asked to come off the list).
  function staleList(plugins, stats, now, opts) {
    opts = opts || {};
    var minDays = opts.minDays === undefined ? STALE_DAYS : opts.minDays;
    var minDownloads = opts.minDownloads === undefined ? 1000 : opts.minDownloads;
    var limit = opts.limit === undefined ? 100 : opts.limit;
    var out = [];
    plugins.forEach(function (p) {
      if (!p || !stats[p.id] || (opts.exclude && opts.exclude.has(p.id))) return;
      if (opts.safeId && !opts.safeId.test(String(p.id))) return;
      var downloads = stats[p.id].downloads || 0;
      var age = releaseAge(p.id, stats, now);
      if (age.days === null || age.days < minDays || downloads < minDownloads) return;
      out.push({ plugin: p, downloads: downloads, lastRelease: age.lastRelease, days: age.days });
    });
    out.sort(function (a, b) { return b.downloads - a.downloads; });
    return out.slice(0, limit);
  }

  // Plugins that do the same job as `target` and have had a release in the last year: the 40 closest by
  // description, then the most downloaded first. [{plugin, downloads, lastRelease, days}]
  function maintainedAlternatives(target, plugins, stats, now, opts) {
    opts = opts || {};
    var limit = opts.limit === undefined ? 5 : opts.limit;
    var maxDays = opts.maxDays === undefined ? FRESH_DAYS : opts.maxDays;
    var out = [];
    similar(target, plugins, 40, stats).forEach(function (x) {
      var p = x.plugin;
      if (p.id === target.id || !stats[p.id]) return;
      if (opts.safeId && !opts.safeId.test(String(p.id))) return;
      var age = releaseAge(p.id, stats, now);
      if (age.days === null || age.days > maxDays) return;
      out.push({ plugin: p, downloads: stats[p.id].downloads || 0, lastRelease: age.lastRelease, days: age.days });
    });
    out.sort(function (a, b) { return b.downloads - a.downloads; });
    return out.slice(0, limit);
  }

  // The contents of .obsidian/community-plugins.json (a JSON array), or ids separated by commas, spaces or
  // lines. Empty entries and repeats are dropped. With `known` (a Set of directory ids) also returns the
  // ids it does not recognise. At most 2,000 ids are read.
  function parsePluginList(text, known) {
    var raw = String(text || '').trim();
    var items = null;
    if (raw.charAt(0) === '[') {
      try {
        var j = JSON.parse(raw);
        if (Array.isArray(j)) items = j.filter(function (x) { return typeof x === 'string'; });
      } catch (e) { items = null; }
    }
    if (!items) items = raw.split(/[\s,;]+/);
    var seen = new Set(), ids = [];
    items.forEach(function (x) {
      var id = String(x).replace(/^["'\[\]\s]+|["'\[\]\s,]+$/g, '');
      if (!id || seen.has(id) || ids.length >= 2000) return;
      seen.add(id);
      ids.push(id);
    });
    return { ids: ids, unknown: known ? ids.filter(function (id) { return !known.has(id); }) : [] };
  }

  // One row per id: what the directory says about it today. `removed` is the parsed
  // community-plugins-removed.json (array of {id, name, reason}) or a Map id -> entry.
  // status: 'listed' | 'removed' | 'not-listed'. Plugins with a last release of 730 days or more
  // also get `alternatives` (maintained plugins that do the same). A row is a fact, not a verdict.
  function checkList(ids, plugins, stats, removed, now, opts) {
    opts = opts || {};
    var byId = new Map();
    plugins.forEach(function (p) { byId.set(p.id, p); });
    var gone = new Map();
    if (removed instanceof Map) gone = removed;
    else (removed || []).forEach(function (r) { if (r && r.id) gone.set(r.id, r); });
    return ids.map(function (id) {
      var p = byId.get(id);
      if (!p) {
        var r = gone.get(id);
        if (r) return { id: id, name: r.name || id, status: 'removed', reason: r.reason || '', downloads: 0, lastRelease: '', days: null, stale: false, alternatives: [] };
        return { id: id, name: id, status: 'not-listed', reason: '', downloads: 0, lastRelease: '', days: null, stale: false, alternatives: [] };
      }
      var age = releaseAge(id, stats, now);
      var stale = age.days !== null && age.days >= STALE_DAYS;
      return {
        id: id, name: p.name, status: 'listed', reason: '', downloads: (stats[id] && stats[id].downloads) || 0,
        lastRelease: age.lastRelease, days: age.days, stale: stale,
        alternatives: stale ? maintainedAlternatives(p, plugins, stats, now, { limit: opts.altLimit === undefined ? 3 : opts.altLimit }) : [],
      };
    });
  }

  // ---- Author panel (author/): every plugin published from one GitHub account, facts only. ----

  function ownerOf(p) {
    return String((p && p.repo) || '').split('/')[0];
  }

  // Map lower-case GitHub account -> {login, plugins, downloads, rank} (rank by total downloads of the account).
  function accounts(plugins, stats) {
    var m = new Map();
    plugins.forEach(function (p) {
      var login = ownerOf(p);
      if (!login) return;
      var key = login.toLowerCase();
      var a = m.get(key);
      if (!a) m.set(key, a = { login: login, plugins: [], downloads: 0, rank: 0 });
      a.plugins.push(p);
      a.downloads += (stats[p.id] && stats[p.id].downloads) || 0;
    });
    Array.from(m.values()).sort(function (a, b) { return b.downloads - a.downloads; }).forEach(function (a, i) { a.rank = i + 1; });
    return m;
  }

  // Accounts a query can mean: the GitHub user name (or github.com/user), else the author name shown in the
  // directory, exact matches before partial ones. Most downloaded first.
  function findAccounts(query, all, limit) {
    var q = String(query || '').trim().toLowerCase().replace(/^@/, '').replace(/^(https?:\/\/)?(www\.)?github\.com\//, '').split(/[/?#]/)[0];
    if (!q) return [];
    if (all.has(q)) return [all.get(q)];
    var exact = [], partial = [];
    all.forEach(function (a, key) {
      var authors = a.plugins.map(function (p) { return String(p.author || '').toLowerCase(); });
      if (authors.indexOf(q) >= 0) exact.push(a);
      else if (q.length > 2 && (key.indexOf(q) >= 0 || authors.some(function (n) { return n.indexOf(q) >= 0; }))) partial.push(a);
    });
    return (exact.length ? exact : partial).sort(function (a, b) { return b.downloads - a.downloads; }).slice(0, limit || undefined);
  }

  // Other accounts whose plugins carry one of this account's author names (personal account plus organisation).
  function relatedAccounts(account, all) {
    var names = new Set(account.plugins.map(function (p) { return String(p.author || '').trim().toLowerCase(); }).filter(Boolean));
    var out = [];
    all.forEach(function (a) {
      if (a !== account && a.plugins.some(function (p) { return names.has(String(p.author || '').trim().toLowerCase()); })) out.push(a);
    });
    return out.sort(function (a, b) { return b.downloads - a.downloads; });
  }

  // Date of the newest release in the stats file: the data is at least that recent.
  function dataDate(stats) {
    var max = 0;
    Object.keys(stats).forEach(function (id) { if (stats[id].updated > max) max = stats[id].updated; });
    return isoDay(max);
  }

  // What the panel states about an account: totals and one row per plugin, most downloaded first.
  function accountFacts(account, stats, rk, now) {
    var rows = account.plugins.map(function (p) {
      var st = stats[p.id] || {};
      var vs = versionsOf(st);
      var age = releaseAge(p.id, stats, now);
      return {
        id: p.id, name: p.name, repo: p.repo, downloads: st.downloads || 0, rank: rk.get(p.id) || 0,
        latest: vs.length ? vs[vs.length - 1].version : '', lastRelease: age.lastRelease, days: age.days,
      };
    });
    rows.sort(function (a, b) { return b.downloads - a.downloads || a.name.localeCompare(b.name); });
    return {
      login: account.login, rows: rows, downloads: account.downloads, rank: account.rank,
      recent: rows.filter(function (r) { return r.days !== null && r.days <= FRESH_DAYS; }).length,
      stale: rows.filter(function (r) { return r.days !== null && r.days >= STALE_DAYS; }).length,
    };
  }

  // A Markdown table of the account's plugins, for a profile README. Plugin names are other people's text.
  function accountMarkdown(f, asOf, link) {
    var cell = function (t) { return String(t).replace(/\s+/g, ' ').replace(/[\\`*_\[\]<>|]/g, '\\$&'); };
    return ['| Plugin | Downloads | Latest version |', '| --- | ---: | --- |'].concat(f.rows.map(function (r) {
      return '| [' + cell(r.name) + '](https://obsidian.md/plugins?id=' + encodeURIComponent(r.id) + ') | ' + formatNumber(r.downloads) + ' | ' + cell(r.latest) + ' |';
    })).concat(asOf ? ['', 'Downloads (updates included) as of ' + asOf + (link ? ' · [current figures](' + link + ')' : '')] : []).join('\n') + '\n';
  }

  // "3 days ago", "5 months ago" from a ms timestamp.
  function ago(ms, now) {
    var s = Math.max(0, ((now || Date.now()) - ms) / 1000);
    var units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600]];
    for (var i = 0; i < units.length; i++) {
      var v = Math.floor(s / units[i][1]);
      if (v >= 1) return v + ' ' + units[i][0] + (v > 1 ? 's' : '') + ' ago';
    }
    return 'just now';
  }

  return {
    DIRECTORY: DIRECTORY, RAW: RAW,
    parseQuery: parseQuery, versionsOf: versionsOf, compareVersions: compareVersions, ranks: ranks,
    tokens: tokens, similar: similar, search: search, checkManifest: checkManifest, checkRepo: checkRepo,
    isoDay: isoDay, topPlugins: topPlugins, clipText: clipText, pageFacts: pageFacts, pageMeta: pageMeta, pageJsonLd: pageJsonLd,
    STALE_DAYS: STALE_DAYS, FRESH_DAYS: FRESH_DAYS, releaseAge: releaseAge, staleList: staleList, maintainedAlternatives: maintainedAlternatives, parsePluginList: parsePluginList, checkList: checkList,
    ownerOf: ownerOf, accounts: accounts, findAccounts: findAccounts, accountFacts: accountFacts, relatedAccounts: relatedAccounts, dataDate: dataDate, accountMarkdown: accountMarkdown,
    summary: summary, badgeMarkdown: badgeMarkdown, healthBadgeUrl: healthBadgeUrl, healthBadgeMarkdown: healthBadgeMarkdown, healthBadgeHtml: healthBadgeHtml, formatNumber: formatNumber, ago: ago,
  };
});
