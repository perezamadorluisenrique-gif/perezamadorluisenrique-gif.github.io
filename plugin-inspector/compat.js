// Logic of the "which plugins break in the new Obsidian" page: reads what the visitor pastes (the "Show debug
// info" text, community-plugins.json or a list of ids or names) and says what our test saw for each plugin.
// No DOM and no network here: broken.js draws it, test/broken.test.js runs it under Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Compat = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function nums(v) { return String(v || '').replace(/^v/i, '').split(/[.+-]/).map(function (x) { return parseInt(x, 10) || 0; }); }
  function cmp(a, b) {
    var x = nums(a), y = nums(b);
    for (var i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }

  // "Task Notes", "task-notes" and "TaskNotes" are the same name.
  function squash(s) { return String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); }
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], i, j; for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) { var cur = [i]; for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  }
  // Up to three names we have results for, when what was typed matches nothing: nearly the same name first, then the
  // most downloaded of those that share it ("pandoc", "kanban board").
  function suggest(name, idx) {
    var k = squash(name), max = k.length < 6 ? 1 : 2, found = new Map();
    if (k.length < 4) return [];
    idx.bySquash.forEach(function (v, n) {
      if (v.kind === 'untested') return;
      var d = dist(k, n, max); if (d > max) { if (n.indexOf(k) < 0 && (n.length < 5 || k.indexOf(n) < 0)) return; d = 9; }
      var had = found.get(v.plugin.id); if (!had || d < had.d) found.set(v.plugin.id, { d: d, p: v.plugin });
    });
    return Array.from(found.values()).sort(function (a, b) { return a.d - b.d || (b.p.downloads || 0) - (a.p.downloads || 0); }).slice(0, 3).map(function (x) { return x.p.name; });
  }
  // Typed by hand, a name can match one plugin while meaning another ("mindmap"): the listed plugin with nearly that name.
  function near(e, idx, id) {
    var k = squash(e.id || e.name), best = '';
    if (!e.typed || k.length < 5) return '';
    idx.listed.forEach(function (f) { if (!best && f.id !== id && dist(k, squash(f.name), k.length < 6 ? 1 : 2) <= (k.length < 6 ? 1 : 2)) best = f.name; });
    return best;
  }
  // The newest finished release in a list of versions: betas and release candidates are not one.
  function newest(versions) { return versions.filter(function (v) { return /^v?\d+(\.\d+)*$/.test(v); }).sort(cmp).pop() || ''; }
  function series(v) { return String(v).split('.').slice(0, 2).join('.'); }

  // What was pasted: {installer, app, entries: [{id?|name?, version?}]}. At most 2,000 entries.
  function parse(text) {
    var raw = String(text || '').trim(), out = { installer: '', app: '', entries: [] }, seen = new Set();
    function add(e) {
      var k = (e.id || e.name).toLowerCase();
      if (!k || seen.has(k) || out.entries.length >= 2000) return;
      seen.add(k); out.entries.push(e);
    }
    if (/Obsidian version:|Installer version:|Plugins enabled:/i.test(raw)) {
      var m = /Installer version:\s*v?([\d.]+)/i.exec(raw); if (m) out.installer = m[1];
      m = /Obsidian version:\s*v?([\d.]+)/i.exec(raw); if (m) out.app = m[1];
      raw.split(/\r?\n/).forEach(function (l) {
        var p = /^\s*\d+:\s+(.+?)\s+v([\w.+-]+)\s*$/.exec(l);
        if (p) add({ name: p[1], version: p[2] });
      });
      return out;
    }
    if (raw.charAt(0) === '[') {
      try {
        JSON.parse(raw).forEach(function (x) { if (typeof x === 'string' && x.trim()) add({ id: x.trim() }); });
        return out;
      } catch (e) { /* a cut or edited list: read it as plain text */ }
    }
    raw.split(/[\n,;]+/).forEach(function (x) {
      var s = x.replace(/^["'\[\]\s]+|["'\[\]\s]+$/g, '');
      if (s) add({ id: s, typed: true });
    });
    return out;
  }

  // Index of the data by id and by name. `directory` (optional) is community-plugins.json, for the rest of the names.
  function index(data, directory) {
    var byId = new Map(), byName = new Map(), bySquash = new Map(), reported = new Map();
    function put(p, v) { if (!byId.has(p.id)) { byId.set(p.id, v); var n = p.name.toLowerCase(); if (!byName.has(n)) byName.set(n, v); [squash(p.name), squash(p.id)].forEach(function (q) { if (q && !bySquash.has(q)) bySquash.set(q, v); }); } }
    data.findings.forEach(function (f) { put(f, { kind: f.kind, plugin: f, finding: f }); });
    data.tested.forEach(function (p) { put(p, { kind: p.partial ? 'partial' : 'ok', plugin: p }); });
    data.started.forEach(function (p) { put(p, { kind: 'started', plugin: p }); });
    (directory || []).forEach(function (p) { if (p && p.id && p.name) put(p, { kind: 'untested', plugin: p }); });
    (data.reported || []).forEach(function (r) { reported.set(r.id, (reported.get(r.id) || []).concat(r)); });
    return { byId: byId, byName: byName, bySquash: bySquash, reported: reported, listed: data.findings };
  }

  // One row per pasted plugin. kind: start | feature | depends | later | moved | ok | partial | started | untested | unknown.
  // `later`: it does not happen to the visitor yet; `why` says what would bring it: a newer 'app' or a newer 'installer'.
  // `moved`: it failed in the version we tested, and the visitor has a newer one that we did not test.
  // `depends`: it only comes with the new installer and the pasted text does not say which one the visitor has.
  // `newer`: the visitor has, or the directory offers, a version we did not test, so the result may be out of date.
  function check(parsed, idx, data, latestOf) {
    return parsed.entries.map(function (e) {
      var key = (e.id || e.name).toLowerCase();
      var hit = (e.id && idx.byId.get(e.id)) || idx.byId.get(key) || idx.byName.get(key) || idx.bySquash.get(squash(key));
      if (!hit) return { kind: 'unknown', id: '', name: e.id || e.name, version: e.version || '', typed: e.id || e.name, suggest: suggest(e.id || e.name, idx), near: near(e, idx, ''), reported: [] };
      var p = hit.plugin, kind = hit.kind, f = hit.finding;
      var why = '';
      if (f && f.scope === 'installer') {
        if (!parsed.installer) kind = 'depends';
        else if (cmp(parsed.installer, data.obsidian.installer) < 0) { kind = 'later'; why = 'installer'; }
      } else if (f && parsed.app && cmp(parsed.app, series(kind === 'start' ? data.obsidian.previous : data.obsidian.app)) < 0) { kind = 'later'; why = 'app'; }
      if (f && e.version && cmp(e.version, p.version) > 0) { kind = 'moved'; why = ''; }
      var latest = (latestOf && latestOf(p.id)) || '';
      var r = { kind: kind, id: p.id, name: p.name, version: e.version || '', typed: e.id || e.name, suggest: [], tested: p.version || '', finding: f || null, why: why, latest: latest, newer: '', older: '', near: hit.finding ? '' : near(e, idx, p.id), reported: idx.reported.get(p.id) || [] };
      if (p.version) {
        if (e.version && cmp(e.version, p.version) < 0) r.older = e.version;
        if (latest && cmp(latest, p.version) > 0) r.newer = latest;
        if (e.version && cmp(e.version, p.version) > 0 && cmp(e.version, r.newer || p.version) >= 0) r.newer = e.version;
      }
      return r;
    }).sort(function (a, b) { return ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.name.localeCompare(b.name); });
  }
  var ORDER = ['start', 'feature', 'depends', 'later', 'moved', 'partial', 'untested', 'unknown', 'started', 'ok'];

  function count(rows) {
    var c = { laterApp: 0, laterInstaller: 0, olderOk: 0 }; ORDER.forEach(function (k) { c[k] = 0; });
    rows.forEach(function (r) { c[r.kind]++; if (r.why === 'app') c.laterApp++; if (r.why === 'installer') c.laterInstaller++; if (r.kind === 'ok' && r.older) { c.ok--; c.olderOk++; } });
    return c;
  }

  return { parse: parse, index: index, check: check, count: count, cmp: cmp, newest: newest, ORDER: ORDER };
});
