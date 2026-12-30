// Browser side of the "which plugins break" page. Everything runs here: the pasted text is never sent.
// The logic is in compat.js (tested under Node); all text goes in with textContent.
(function () {
  'use strict';
  var C = self.Compat, I = self.Inspect, root = document.getElementById('check');
  if (!C || !I || !root) return;
  var es = root.getAttribute('data-lang') === 'es', lang = es ? 'es' : 'en';
  var T = es ? {
    failed: 'No se pudieron cargar los resultados. Recarga la página, o lee las listas de abajo.',
    empty: 'Pega tu información de depuración o tu lista de plugins.',
    start: 'No arranca', feature: 'Falla una parte', later: 'Aún no te pasa', depends: 'Depende de tu instalador', moved: 'Tienes una versión más nueva', ok: 'No vimos problemas en ordenador', partial: 'Probado en parte', started: 'Arranca; no probamos más', untested: 'No lo hemos probado', unknown: 'No lo encontramos en el directorio',
    startWhat: function (o) { return 'No arranca desde Obsidian 1.15. Cargaba en la ' + o.older + '. Necesita una versión nueva de su autor.'; },
    laterApp: function (what) { return 'Tu Obsidian es anterior, así que esto no te pasa. Te pasaría al actualizar: ' + what; }, laterStart: 'el plugin dejaría de arrancar.', noStart: 'el plugin no arranca.',
    laterWhat: 'Tu instalador es anterior al nuevo, así que esto no te pasa. Te pasaría si descargas otra vez Obsidian: ',
    movedWhat: function (v, t, w) { return 'Nos falló la ' + t + ', pero tienes la ' + v + ', que no probamos: puede que ya esté arreglado. Lo que vimos: ' + w; },
    newer: function (v, t) { return 'Hay una versión más nueva (' + v + ') que la que probamos (' + t + '): puede que ya esté arreglado.'; },
    newerOk: function (v, t) { return 'Probamos la ' + t + '. El directorio tiene también la ' + v + ', que no probamos.'; },
    unsure: 'Depende de tu instalador: mira abajo «¿Obsidian se actualizó solo o lo descargaste?».',
    noWay: 'Con el instalador nuevo no conocemos otra forma: hay que esperar a que el plugin se actualice.', now: function (l) { return 'Con problemas en tu Obsidian de ahora: ' + l + '.'; }, format: 'No reconocemos ningún plugin en ese texto. Pega lo que copia «Mostrar información de depuración», tu archivo community-plugins.json, o nombres separados por comas.',
    instead: 'Hace algo parecido y sí arrancó: ', ours: 'lo hicimos nosotros',
    phone: function (r) { return 'En ' + r.where + ' alguien cuenta esto (no lo hemos confirmado): ' + r.es + '. '; },
    older: function (v, t) { return 'Tienes la ' + v + '; probamos la ' + t + '.'; }, mean: '¿Querías decir alguno de estos? ',
    wait: function (l) { return 'Espera para actualizar si dependes de ' + l + '.'; }, others: 'En los demás que probamos a fondo no vimos fallos en ordenador.', dep: function (l) { return 'No descargues todavía el instalador nuevo si dependes de ' + l + '.'; }, onlyMoved: 'No hemos probado las versiones más nuevas que tienes; alguno nos falló en una anterior.', noneTested: 'No hemos probado estos plugins.', seenIn: function (v) { return 'visto en la ' + v; }, waitI: function (l) { return 'Actualizar desde la propia app no afecta a ' + l + ', pero no descargues todavía el instalador nuevo.'; }, and: function (n) { return /^h?i(?![aeou])/i.test(n) ? ' e ' : ' y '; },
    old: function (o) { return 'Tu Obsidian es anterior a la ' + o.previous + '. Comparamos la ' + o.previous + ' con la ' + o.app + ', así que puede haber cambios de versiones intermedias que no miramos.'; },
    todo: 'Qué puedes hacer: ', more: 'Ver los pasos', row: 'Verlo en la lista', report: 'Aviso',
    head: function (n) { return n === 1 ? 'De tu plugin:' : 'De tus ' + n + ' plugins:'; },
    c: { start: function (n) { return n + (n === 1 ? ' no arranca' : ' no arrancan'); }, feature: function (n) { return n + (n === 1 ? ' falla en una parte' : ' fallan en una parte'); }, laterApp: function (n) { return n + (n === 1 ? ' va bien ahora, pero fallaría' : ' van bien ahora, pero fallarían') + ' al actualizar a la ' + data.obsidian.app; }, laterInstaller: function (n) { return n + (n === 1 ? ' fallaría' : ' fallarían') + ' solo si descargas el instalador nuevo'; }, depends: function (n) { return n + (n === 1 ? ' depende' : ' dependen') + ' de tu instalador'; }, moved: function (n) { return n + ' que nos falló en una versión anterior a la tuya'; }, ok: function (n) { return n + ' sin problemas vistos en ordenador'; }, olderOk: function (n) { return n + ' que tienes en una versión anterior a la que probamos (ahí no vimos problemas)'; }, partial: function (n) { return n + (n === 1 ? ' probado' : ' probados') + ' en parte'; }, started: function (n) { return n + (n === 1 ? ' arranca' : ' arrancan') + ' (no probamos más)'; }, untested: function (n) { return n + ' sin probar'; }, unknown: function (n) { return n + ' que no encontramos'; } },
    against: function (v, d) { return 'Comparado con las pruebas en Obsidian ' + v + ' del ' + d + '.'; }, rest: 'Los demás', copy: 'Copiar el resultado', copied: 'Copiado', none: 'No vimos ningún fallo en los que probamos: nada de lo que vimos te pide esperar.', loading: 'Cargando los resultados…', noDir: 'No se pudo leer el directorio de Obsidian: no sabemos si hay versiones más nuevas.'
  } : {
    failed: 'The results could not be loaded. Reload the page, or read the lists below.',
    empty: 'Paste your debug info or your plugin list.',
    start: 'Doesn’t start', feature: 'Breaks in part', later: 'Not yet for you', depends: 'Depends on your installer', moved: 'You have a newer version', ok: 'No problem seen on desktop', partial: 'Tested in part', started: 'Starts; we tested nothing else', untested: 'We have not tested it', unknown: 'Not found in the directory',
    startWhat: function (o) { return 'It has not started since Obsidian 1.15. It loaded in ' + o.older + '. It needs a new release from its author.'; },
    laterApp: function (what) { return 'Your Obsidian is older, so you don’t have this. You would after updating: ' + what; }, laterStart: 'the plugin would stop starting.', noStart: 'the plugin does not start.',
    laterWhat: 'Your installer is older than the new one, so you don’t have this. You would if you download Obsidian again: ',
    movedWhat: function (v, t, w) { return 'Version ' + t + ' failed for us, but you have ' + v + ', which we did not test, so it may already be fixed. What we saw: ' + w; },
    newer: function (v, t) { return 'There is a newer version (' + v + ') than the one we tested (' + t + '), so this may already be fixed.'; },
    newerOk: function (v, t) { return 'We tested ' + t + '. The directory also has ' + v + ', which we did not test.'; },
    unsure: 'This depends on your installer: see “Did Obsidian update itself, or did you download it?” below.',
    noWay: 'With the new installer we know no way around it: it needs an update of the plugin.', now: function (l) { return 'With a problem in your Obsidian right now: ' + l + '.'; }, format: 'We don’t recognize any plugin in that text. Paste what “Show debug info” copies, your community-plugins.json file, or names separated by commas.',
    instead: 'Does a similar job and did start: ', ours: 'made by us',
    phone: function (r) { return 'On ' + r.where + ', someone reports this (not confirmed by us): ' + r.en + '. '; },
    older: function (v, t) { return 'You have ' + v + '; we tested ' + t + '.'; }, mean: 'Did you mean one of these? ',
    wait: function (l) { return 'Wait before you update if you rely on ' + l + '.'; }, others: 'In the others we tested in full, we saw no failure on desktop.', dep: function (l) { return 'Do not download the new installer yet if you rely on ' + l + '.'; }, onlyMoved: 'We have not tested the newer versions you have; some failed for us in an older one.', noneTested: 'We have not tested these plugins.', seenIn: function (v) { return 'seen in ' + v; }, waitI: function (l) { return 'Updating from inside the app does not cause this in ' + l + ', but do not download the new installer yet.'; }, and: function () { return ' and '; },
    old: function (o) { return 'Your Obsidian is older than ' + o.previous + '. We compared ' + o.previous + ' with ' + o.app + ', so there may be changes from the versions in between that we did not look at.'; },
    todo: 'What you can do: ', more: 'See the steps', row: 'See it in the list', report: 'Report',
    head: function (n) { return n === 1 ? 'Your plugin:' : 'Of your ' + n + ' plugins:'; },
    c: { start: function (n) { return n + (n === 1 ? ' doesn’t start' : ' don’t start'); }, feature: function (n) { return n + (n === 1 ? ' breaks in part' : ' break in part'); }, laterApp: function (n) { return n + ' would fail after updating to ' + data.obsidian.app; }, laterInstaller: function (n) { return n + ' would fail only if you download the new installer'; }, depends: function (n) { return n + (n === 1 ? ' depends' : ' depend') + ' on your installer'; }, moved: function (n) { return n + ' that failed for us in an older version than yours'; }, ok: function (n) { return n + ' with no problem seen on desktop'; }, olderOk: function (n) { return n + ' you have in an older version than the one we tested (where we saw no problem)'; }, partial: function (n) { return n + ' tested in part'; }, started: function (n) { return n + (n === 1 ? ' starts' : ' start') + ' (nothing else tested)'; }, untested: function (n) { return n + ' not tested'; }, unknown: function (n) { return n + ' we could not find'; } },
    against: function (v, d) { return 'Checked against tests in Obsidian ' + v + ' from ' + d + '.'; }, rest: 'The rest', copy: 'Copy the result', copied: 'Copied', none: 'We saw no failure in the ones we tested: nothing we saw asks you to wait.', loading: 'Loading the results…', noDir: 'The Obsidian directory could not be read, so we can’t tell if there are newer versions.'
  };
  var CLS = { start: 'bad', feature: 'bad', depends: 'mid', later: 'mid', moved: 'q', partial: 'q', untested: 'q', unknown: 'q', started: 'q', ok: 'good' };
  var box = document.getElementById('ids'), btn = document.getElementById('run'), sample = document.getElementById('sample');
  var status = document.getElementById('check-status'), out = document.getElementById('check-out');
  var data, idx, stats = {}, noDir = false;

  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function getJson(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function latestOf(id) { return stats[id] ? C.newest(I.versionsOf(stats[id]).map(function (v) { return v.version; })) : ''; }

  function detail(r, li) {
    var f = r.finding;
    if (r.kind === 'start') li.appendChild(el('p', T.startWhat(data.obsidian)));
    if (r.kind === 'feature' || r.kind === 'depends') li.appendChild(el('p', f[lang].what));
    if (r.kind === 'later') li.appendChild(el('p', r.why === 'app' ? T.laterApp(f[lang] ? f[lang].what : T.laterStart) : T.laterWhat + f[lang].what));
    if (r.kind === 'moved') li.appendChild(el('p', T.movedWhat(r.version, r.tested, f[lang] ? f[lang].what : T.noStart)));
    if (r.kind === 'depends') li.appendChild(el('p', T.unsure, 'hint'));
    if (r.kind === 'partial') li.appendChild(el('p', data.tested.find(function (p) { return p.id === r.id; }).partial[lang] + '.', 'hint'));
    if (f && r.newer && r.kind !== 'moved') li.appendChild(el('p', T.newer(r.newer, r.tested), 'note'));
    if (f && f[lang] && f[lang].todo) li.appendChild(el('p', f.keep && r.kind === 'feature' ? T.noWay : T.todo + f[lang].todo));
    if (f && f.instead && r.kind !== 'moved') { var alt = el('p', T.instead); if (f.instead.id) { var ia = el('a', f.instead.name); ia.href = 'https://community.obsidian.md/plugins/' + encodeURIComponent(f.instead.id); ia.rel = 'noopener'; alt.appendChild(ia); if (f.instead.ours) alt.appendChild(document.createTextNode(' (' + T.ours + ')')); } else alt.appendChild(document.createTextNode(f.instead[lang])); li.appendChild(alt); }
    if (f) {
      var p = el('p', undefined, 'hint'), a = el('a', f[lang] ? T.more : T.row); a.href = '#' + f.id; p.appendChild(a);
      f.reports.forEach(function (u) { p.appendChild(document.createTextNode(' · ')); var b = el('a', T.report + ' #' + u.split('/').pop()); b.href = u; b.rel = 'noopener'; p.appendChild(b); });
      li.appendChild(p);
    }
  }

  function plain(rows, head) {
    var bad = rows.filter(function (r) { return r.finding; }).map(function (r) { return '- ' + r.name + ': ' + T[r.kind].toLowerCase() + (r.finding[lang] ? ' (' + r.finding[lang].what + ')' : ''); });
    return [T.against(data.obsidian.app, data.date) + ' ' + head].concat(bad, [location.href.split('#')[0]]).join('\n');
  }

  function run() {
    var parsed = C.parse(box.value);
    out.textContent = '';
    if (!parsed.entries.length) { status.textContent = T.empty; return; }
    var rows = C.check(parsed, idx, data, latestOf), c = C.count(rows);
    if (!c.start && c.unknown === rows.length && !rows.some(function (r) { return r.suggest.length; })) { status.textContent = T.format; return; }
    var head = T.head(rows.length) + ' ' + ['start', 'feature', 'depends', 'laterApp', 'laterInstaller', 'moved', 'ok', 'olderOk', 'partial', 'started', 'untested', 'unknown'].filter(function (k) { return c[k]; }).map(function (k) { return T.c[k](c[k]); }).join(', ') + '.';
    status.textContent = noDir ? T.noDir : '';
    var bad = rows.filter(function (r) { return r.finding || r.reported.length || r.suggest.length || r.near; }), rest = rows.filter(function (r) { return bad.indexOf(r) < 0; });
    var L = function (why) { var n = rows.filter(function (r) { return why ? r.why === why : r.kind === 'start' || r.kind === 'feature'; }).map(function (r) { return r.name + (r.older ? ' (' + T.seenIn(r.tested) + ')' : ''); }); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + T.and(n[n.length - 1]) + n[n.length - 1]; };
    var says = []; // the answer first, the counts after
    if (L('') && parsed.app) says.push(T.now(L('')));
    var waitFor = [parsed.app ? '' : L(''), L('app')].filter(Boolean).join(', ');
    if (waitFor) says.push(T.wait(waitFor));
    if (L('installer')) says.push(T.waitI(L('installer')));
    if (c.depends) says.push(T.dep(rows.filter(function (r) { return r.kind === 'depends'; }).map(function (r) { return r.name; }).join(', ')));
    if (!says.length) says.push(c.moved ? T.onlyMoved : c.ok || c.olderOk || c.started ? T.none : T.noneTested);
    else if (c.ok && !c.moved) says.push(T.others);
    says.forEach(function (x, i) { out.appendChild(el('p', x, i ? '' : 'sum')); });
    out.appendChild(el('p', head, 'hint'));
    if (parsed.app && C.cmp(parsed.app, data.obsidian.previous) < 0) out.appendChild(el('p', T.old(data.obsidian), 'hint'));
    function list(rs) {
      var ul = el('ul', undefined, 'res');
      rs.forEach(function (r) {
        var li = el('li'); li.appendChild(el('b', r.name)); li.appendChild(el('span', T[r.kind], 'k ' + CLS[r.kind]));
        if (r.finding || r.kind === 'partial') detail(r, li);
        if (r.near || r.suggest.length) {
          var m = el('p', T.mean, 'mean');
          (r.near ? [r.near] : r.suggest).forEach(function (n) { var b = el('button', n, 'pick'); b.type = 'button'; b.addEventListener('click', function () { box.value = box.value.replace(r.typed, n); run(); out.scrollIntoView({ block: 'nearest' }); }); m.appendChild(b); });
          li.appendChild(m);
        }
        r.reported.forEach(function (x) { var p = el('p', T.phone(x)), a = el('a', T.report + ' #' + x.url.split('/').pop()); a.href = x.url; a.rel = 'noopener'; p.appendChild(a); li.appendChild(p); });
        if (r.older) li.appendChild(el('p', T.older(r.older, r.tested), 'hint'));
        if (r.kind === 'ok' && r.newer) li.appendChild(el('p', T.newerOk(r.newer, r.tested), 'hint'));
        ul.appendChild(li);
      });
      return ul;
    }
    if (bad.length) out.appendChild(list(bad));
    var copy = el('button', T.copy, 'btn alt'); copy.type = 'button';
    copy.addEventListener('click', function () { navigator.clipboard.writeText(plain(rows, head)).then(function () { copy.textContent = T.copied; }); });
    out.appendChild(copy);
    if (rest.length) { var d = el('details'); if (!bad.length) d.open = true; d.appendChild(el('summary', T.rest + ' (' + rest.length + ')')); d.appendChild(list(rest)); out.appendChild(d); }
  }

  status.textContent = T.loading;
  var dir = Promise.all([getJson(I.DIRECTORY + 'community-plugins.json'), getJson(I.DIRECTORY + 'community-plugin-stats.json')]).catch(function () { noDir = true; return [[], {}]; });
  Promise.all([getJson('/plugin-inspector/compat/data.json'), dir]).then(function (r) {
    data = r[0]; stats = r[1][1] || {}; idx = C.index(data, r[1][0]);
    status.textContent = ''; btn.disabled = false; sample.disabled = false;
    btn.addEventListener('click', run);
    sample.addEventListener('click', function () {
      box.value = 'SYSTEM INFO:\n\tObsidian version: ' + data.obsidian.app + '\n\tInstaller version: ' + data.obsidian.previous + '\n\tPlugins enabled: 6\n\t\t1: ' +
        ['iconic', 'text-extractor', 'obsidian-mind-map', 'dataview', 'templater-obsidian', 'obsidian-kanban'].map(function (id) { var h = idx.byId.get(id); return h.plugin.name + ' v' + h.plugin.version; }).map(function (x, i) { return (i ? (i + 1) + ': ' : '') + x; }).join('\n\t\t');
      run();
    });
  }).catch(function () { status.textContent = T.failed; });
})();
