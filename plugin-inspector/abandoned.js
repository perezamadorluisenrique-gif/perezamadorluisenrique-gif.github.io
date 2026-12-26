// Browser side of the "abandoned plugin" guide: checks a pasted plugin list against the public directory
// files. Everything runs here; nothing is sent. All text from the directory goes in with textContent.
// The logic (parsing, release age, alternatives) lives in inspect.js and is tested under Node.
(function () {
  'use strict';
  var I = self.Inspect;
  var root = document.getElementById('check');
  if (!I || !root) return;
  var es = root.getAttribute('data-lang') === 'es';
  var T = es ? {
    loading: 'Cargando el directorio de plugins…',
    ready: function (n) { return n.replace(/,/g, '.') + ' plugins en el directorio. Pega tu lista y pulsa el botón.'; },
    failed: 'No se pudo cargar el directorio desde GitHub. Revisa tu conexión y vuelve a cargar la página.',
    empty: 'No hay ids que comprobar.',
    summary: function (a) { return a.total + ' comprobados: ' + a.listed + ' en el directorio, ' + a.removed + ' retirados, ' + a.notListed + ' que no están en el directorio, ' + a.stale + ' con la última versión de hace dos años o más.'; },
    cols: ['Plugin', 'Estado', 'Última versión', 'Plugins mantenidos que hacen lo mismo'],
    listed: 'En el directorio', removed: 'Retirado del directorio', notListed: 'No está en el directorio',
    notListedHelp: 'Puede ser un plugin privado, beta o local, o un id mal escrito.',
    reason: 'Motivo: ', never: 'Sin fecha de versión', ago: function (d) { return 'hace ' + I.formatNumber(d).replace(/,/g, '.') + ' días'; },
    none: 'Ninguno encontrado', caption: 'Resultado de la comprobación'
  } : {
    loading: 'Loading the plugin directory…',
    ready: function (n) { return n + ' plugins in the directory. Paste your list and press the button.'; },
    failed: 'Could not load the plugin directory from GitHub. Check your connection and reload the page.',
    empty: 'There are no ids to check.',
    summary: function (a) { return a.total + ' checked: ' + a.listed + ' in the directory, ' + a.removed + ' removed, ' + a.notListed + ' not in the directory, ' + a.stale + ' with a last release two years old or more.'; },
    cols: ['Plugin', 'Status', 'Last release', 'Maintained plugins that do the same'],
    listed: 'In the directory', removed: 'Removed from the directory', notListed: 'Not in the directory',
    notListedHelp: 'It may be a private, beta or local plugin, or a mistyped id.',
    reason: 'Reason: ', never: 'No release date', ago: function (d) { return I.formatNumber(d) + ' days ago'; },
    none: 'None found', caption: 'Check result'
  };

  var box = document.getElementById('ids');
  var btn = document.getElementById('run');
  var status = document.getElementById('check-status');
  var out = document.getElementById('check-out');
  var data = null;

  function getJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function inspectorLink(id, name) {
    var a = el('a', name);
    a.href = '/plugin-inspector/?q=' + encodeURIComponent(id);
    return a;
  }

  function render(rows) {
    out.textContent = '';
    var table = el('table', undefined, 'compare');
    table.appendChild(el('caption', T.caption, 'sr'));
    var hr = el('tr');
    T.cols.forEach(function (c) { var th = el('th', c); th.scope = 'col'; hr.appendChild(th); });
    var thead = el('thead'); thead.appendChild(hr); table.appendChild(thead);
    var tbody = el('tbody');
    rows.forEach(function (r) {
      var tr = el('tr');
      var th = el('th'); th.scope = 'row'; th.appendChild(inspectorLink(r.id, r.name));
      if (r.name !== r.id) th.appendChild(el('small', ' ' + r.id, 'hint'));
      tr.appendChild(th);
      var st = el('td', r.status === 'listed' ? T.listed : r.status === 'removed' ? T.removed : T.notListed);
      if (r.status === 'removed' && r.reason) st.appendChild(el('div', T.reason + r.reason, 'hint'));
      if (r.status === 'not-listed') st.appendChild(el('div', T.notListedHelp, 'hint'));
      tr.appendChild(st);
      tr.appendChild(el('td', r.status === 'listed' ? (r.lastRelease ? r.lastRelease + ' (' + T.ago(r.days) + ')' : T.never) : '–'));
      var alt = el('td');
      if (r.stale) {
        if (r.alternatives.length) {
          var ul = el('ul', undefined, 'alts');
          r.alternatives.forEach(function (a) { var li = el('li'); li.appendChild(inspectorLink(a.plugin.id, a.plugin.name)); ul.appendChild(li); });
          alt.appendChild(ul);
        } else alt.textContent = T.none;
      } else alt.textContent = '–';
      tr.appendChild(alt);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    out.appendChild(table);
  }

  function run() {
    var known = new Set(data.plugins.map(function (p) { return p.id; }));
    var parsed = I.parsePluginList(box.value, known);
    if (!parsed.ids.length) { status.textContent = T.empty; out.textContent = ''; return; }
    var rows = I.checkList(parsed.ids, data.plugins, data.stats, data.removed, Date.now());
    var a = { total: rows.length, listed: 0, removed: 0, notListed: 0, stale: 0 };
    rows.forEach(function (r) {
      if (r.status === 'listed') a.listed++; else if (r.status === 'removed') a.removed++; else a.notListed++;
      if (r.stale) a.stale++;
    });
    status.textContent = T.summary(a);
    render(rows);
  }

  status.textContent = T.loading;
  Promise.all([
    getJson(I.DIRECTORY + 'community-plugins.json'),
    getJson(I.DIRECTORY + 'community-plugin-stats.json'),
    getJson(I.DIRECTORY + 'community-plugins-removed.json').catch(function () { return []; })
  ]).then(function (r) {
    data = { plugins: r[0] || [], stats: r[1] || {}, removed: r[2] || [] };
    status.textContent = T.ready(I.formatNumber(data.plugins.length));
    btn.disabled = false;
    btn.addEventListener('click', run);
  }).catch(function () {
    status.textContent = T.failed;
  });
})();
