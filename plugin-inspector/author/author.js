// Author panel: every community plugin of one GitHub account. The logic is in ../inspect.js; this file
// only fetches the directory files and renders. Directory text goes in with textContent only.
(function () {
  'use strict';
  var I = window.Inspect;
  var $ = function (id) { return document.getElementById(id); };
  var input = $('a'), out = $('out'), status = $('status');
  var stats = {}, rank = new Map(), all = new Map(), total = 0, asOf = '';

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function tile(value, label) { return el('div', { class: 'tile' }, [el('b', { text: value }), el('span', { text: label })]); }
  function copyButton(label, get, cls) {
    var b = el('button', cls ? { type: 'button', class: cls, text: label } : { type: 'button', text: label });
    b.addEventListener('click', function () {
      var done = function (ok) { b.textContent = ok ? 'Copied' : 'Copy failed'; $('said').textContent = b.textContent; setTimeout(function () { b.textContent = label; $('said').textContent = ''; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(get()).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
    return b;
  }
  // The badge checks manifest.json only, and can say "issues": the preview shows what will land in the README.
  function badge(r) {
    var b = copyButton('Copy manifest badge', function () { return I.healthBadgeMarkdown(r.id); }, 'badge');
    b.setAttribute('aria-label', 'Copy manifest badge for ' + r.name);
    return el('span', { class: 'badgebox' }, [
      el('img', { src: 'https://img.shields.io/endpoint?url=' + encodeURIComponent(I.healthBadgeUrl(r.id)), alt: 'Badge preview', loading: 'lazy', height: '20' }),
      b,
    ]);
  }
  function address(login) {
    var url = new URL(location.href);
    url.searchParams.set('a', login);
    return url;
  }

  function show(q) {
    out.textContent = '';
    var matches = I.findAccounts(q, all), found = matches.slice(0, 20);
    if (!found.length) {
      status.textContent = 'No plugin in the directory comes from "' + q + '". Try the GitHub user name in the plugin\'s repository address.';
      return;
    }
    if (found.length > 1) {
      status.textContent = matches.length > found.length
        ? 'Showing ' + found.length + ' of ' + I.formatNumber(matches.length) + ' accounts that match "' + q + '". Type more of your GitHub user name.'
        : 'Several accounts match "' + q + '". Pick yours:';
      out.appendChild(el('section', { class: 'card' }, [el('ul', { class: 'more' }, found.map(function (a) {
        return el('li', {}, [el('a', { href: '?a=' + encodeURIComponent(a.login), text: a.login }),
          ' · ' + I.formatNumber(a.plugins.length) + (a.plugins.length === 1 ? ' plugin' : ' plugins') + ', ' + I.formatNumber(a.downloads) + ' downloads']);
      }))]));
      return;
    }
    var f = I.accountFacts(found[0], stats, rank);
    status.textContent = f.rows.length + (f.rows.length === 1 ? ' plugin' : ' plugins') + ' from ' + f.login + '.';
    render(f, I.relatedAccounts(found[0], all));
  }

  function render(f, related) {
    input.value = f.login;
    history.replaceState(null, '', address(f.login));
    document.title = f.login + ': Obsidian plugins';
    var n = f.rows.length, max = f.rows[0].downloads || 1;
    out.appendChild(el('section', { class: 'card' }, [
      el('h2', { text: f.login }),
      el('p', { class: 'by' }, ['Community plugins published from ', el('a', { href: 'https://github.com/' + f.login, text: 'github.com/' + f.login })]),
      related.length ? el('p', { class: 'by' }, ['Same author name under another account: '].concat(related.slice(0, 5).reduce(function (kids, a) {
        return kids.concat(kids.length ? [', '] : [], [el('a', { href: '?a=' + encodeURIComponent(a.login), text: a.login }), ' (' + a.plugins.length + ')']);
      }, []))) : null,
      el('div', { class: 'tiles' }, [
        tile(I.formatNumber(n), n === 1 ? 'plugin' : 'plugins'),
        tile(I.formatNumber(f.downloads), 'downloads, updates included'),
        tile('#' + I.formatNumber(f.rank), 'of ' + I.formatNumber(total) + ' accounts, by downloads'),
        tile(I.formatNumber(f.recent), 'plugins updated in the last year'),
        f.stale ? tile(I.formatNumber(f.stale), 'with no release in 2 years') : null,
      ]),
      el('p', { class: 'by', text: 'Download counts as published by Obsidian, data as of ' + asOf + '. They count downloads (each update downloads again), not active users.' }),
      el('div', { class: 'actions' }, [
        copyButton('Copy share link', function () { return address(f.login).href; }),
        copyButton('Copy table for your README', function () { return I.accountMarkdown(f, asOf, address(f.login).href); }),
      ]),
    ]));
    out.appendChild(el('section', { class: 'card' }, [
      el('h3', { text: 'Plugins, most downloaded first' }),
      el('p', { class: 'by', text: 'Open a plugin for its release health check, version history and similar plugins.' }),
      el('ul', { class: 'plugins' }, f.rows.map(function (r) {
        return el('li', {}, [
          el('a', { class: 'name', href: '../?q=' + encodeURIComponent(r.id), text: r.name }),
          el('span', { class: 'num' }, [I.formatNumber(r.downloads), el('span', { class: 'sr', text: ' downloads' }), el('span', { 'aria-hidden': 'true', text: ' ↓' })]),
          el('small', { text: [r.rank ? '#' + I.formatNumber(r.rank) + ' in the directory' : 'no download count yet', r.latest ? 'version ' + r.latest : '', r.lastRelease ? 'last\u00a0release\u00a0' + r.lastRelease : ''].filter(Boolean).join(' · ') }),
          badge(r),
          el('div', { class: 'share', 'aria-hidden': 'true', style: 'width:' + Math.max(1, Math.round((r.downloads / max) * 100)) + '%' }),
        ]);
      })),
    ]));
  }

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q) return;
    history.pushState(null, '', address(q));
    show(q);
  });
  function fromAddress() {
    var q = new URLSearchParams(location.search).get('a');
    if (q) { input.value = q; show(q); } else { out.textContent = ''; status.textContent = I.formatNumber(total) + ' accounts have plugins in the directory.'; input.focus(); }
  }
  window.addEventListener('popstate', fromAddress);

  function getJson(name) {
    return fetch(I.DIRECTORY + name).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  Promise.all([getJson('community-plugins.json'), getJson('community-plugin-stats.json')]).then(function (r) {
    stats = r[1];
    rank = I.ranks(stats);
    all = I.accounts(r[0], stats);
    total = all.size;
    asOf = I.dataDate(stats);
    input.disabled = false;
    fromAddress();
  }).catch(function (e) {
    status.textContent = 'Could not load the plugin directory from GitHub (' + e.message + '). Check your connection and reload.';
    status.className = 'status error';
  });
})();
