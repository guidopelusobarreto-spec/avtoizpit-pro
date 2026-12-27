// ═══════════════════════════════════════════════════════════════════
// ESTUDIAR · un solo botón para todo el día (desde la 9.1)
//   1. palabras de hoy   2. repasos que tocan   3. preguntas nuevas
//   4. los fallos vuelven en la misma tanda hasta acertarlos
//   5. una vez por semana, un simulacro como el oficial
// Las preguntas del día se eligen una vez y se reparten en tandas de 10.
// ═══════════════════════════════════════════════════════════════════
var EST = (function () {
  // MIN: minutos al día y VUELTA: cuánto se alarga el curso por los repasos.
  // Las dos salen de simular el curso (tools/prueba_estudio.py), no de medir a Guido.
  var RITMOS = [10, 20, 30], TANDA = 10, MIN = { 10: 30, 20: 50, 30: 70 }, VUELTA = 1.5;

  function ritmo() { var r = +localStorage.getItem('ritmo'); return RITMOS.indexOf(r) >= 0 ? r : 20; }
  function quedan() { var v = BRAIN.get().seen; return ALL.filter(function (q) { return !v[q.id]; }).length; }

  function repasos() {
    var v = BRAIN.get().seen, ya = new Date();
    return ALL.filter(function (q) { return v[q.id] && new Date(v[q.id].due) <= ya; })
      .sort(function (a, b) { return BRAIN.srsScore(b) - BRAIN.srsScore(a); }).map(function (q) { return q.id; });
  }
  // nuevas: las que más puntos dan (AGENTS.valorar), alternando con imagen y
  // sin ella; antes, hasta 2 situaciones falladas en el juego «Conducir»
  function nuevas(n) {
    var ids = [], v = BRAIN.get().seen, usa = function (q) { if (q && !v[q.id] && ids.length < n && ids.indexOf(q.id) < 0) ids.push(q.id); };
    try {
      var j = JSON.parse(localStorage.getItem('juego') || '{}');
      Object.keys(j).filter(function (i) { return j[i] && !j[i].ult && ALL_MAP[i] && !v[i]; }).slice(0, 2).forEach(function (i) { usa(ALL_MAP[i]); });
    } catch (e) {}
    var l = ALL.filter(function (q) { return !v[q.id]; }).sort(function (a, b) { return (b.val || 0) - (a.val || 0); });
    var con = l.filter(function (q) { return q.i || q.v; }), sin = l.filter(function (q) { return !q.i && !q.v; });
    for (var k = 0; ids.length < n && k < l.length; k++) { usa(sin[k]); usa(con[k]); }
    return ids;
  }

  // El día se decide una vez. Si los repasos se han acumulado, entran menos
  // nuevas: aprender más encima de lo que se está olvidando no sirve.
  function estado() {
    var hoy = new Date().toDateString(), e = null, r = ritmo();
    try { e = JSON.parse(localStorage.getItem('estudio') || 'null'); } catch (err) {}
    if (e && e.d === hoy && e.r === r && e.rep && e.nue) return e;
    var antes = e && e.d === hoy ? e : null;           // ha cambiado de ritmo a mitad del día
    var rep = repasos(), tope = r * 3, n = rep.length > tope * 2 ? 0 : rep.length > tope ? r / 2 : r;
    e = { d: hoy, r: r, rep: rep.slice(0, tope), nue: [], h: [] };
    if (antes) {
      e.h = antes.h; e.mal = antes.mal || []; e.rep = antes.rep.concat(e.rep.filter(function (i) { return antes.rep.concat(antes.nue).indexOf(i) < 0; })).slice(0, Math.max(tope, antes.rep.length));
      e.nue = antes.nue.filter(function (i) { return antes.h.indexOf(i) >= 0; });
    }
    e.nue = e.nue.concat(nuevas(Math.max(0, n - e.nue.length)));
    guarda(e); return e;
  }
  function guarda(e) { try { localStorage.setItem('estudio', JSON.stringify(e)); } catch (err) {} }
  // e.mal: falladas hoy que aún no has vuelto a acertar (por si se cierra la app)
  function hecha(id, ok, basta) {
    var e = estado(); if (e.rep.concat(e.nue).indexOf(id) < 0) return;
    if (e.h.indexOf(id) < 0) e.h.push(id);
    e.mal = (e.mal || []).filter(function (i) { return i !== id; });
    if (ok === false && !basta) e.mal.push(id);
    guarda(e);
  }

  // qué falta hoy
  function falta() {
    var e = estado(), no = function (i) { return e.h.indexOf(i) < 0 && ALL_MAP[i]; }, p = PAL.pendientes();
    return { pal: p.nuevas.length + p.repaso.length + p.malas.length, mal: (e.mal || []).filter(function (i) { return ALL_MAP[i]; }), rep: e.rep.filter(no), nue: e.nue.filter(no), hechas: e.h.length,
             total: e.rep.length + e.nue.length, examen: BRAIN.tocaCheckpoint() };
  }
  function minutos(f) { return Math.max(1, Math.round(f.pal * 0.3 + f.rep.length * 0.45 + f.nue.length * 1.2 + f.mal.length * 0.45)); }

  function seguir() {
    var f = falta(), l, t;
    if (f.pal) { PAL.abrir(); return; }
    if (f.rep.length) { l = f.rep; t = 'Repaso'; } else if (f.nue.length) { l = f.nue; t = 'Preguntas nuevas'; }
    if (!l && f.mal.length) { l = f.mal; t = 'Fallos de hoy'; }
    if (l) {
      // las falladas que quedaron sin repetir van al final de la tanda
      var k = l === f.mal ? 0 : Math.min(5, f.mal.length);
      var qs = l.slice(0, TANDA - k).concat(k ? f.mal.slice(0, k) : []).map(function (i) { return ALL_MAP[i]; });
      begin({ mode: 'estudio', title: t, sub: 'Quedan ' + l.length + ' hoy', qs: qs, explain: true, sinFiltro: true }); return;
    }
    if (f.examen) { mod('realexam'); return; }
    toast('✅ Ya has terminado lo de hoy. Vuelve mañana.');
  }

  function que(f) {           // lo siguiente, en palabras
    return f.pal ? '🔤 Palabras de hoy (' + f.pal + ')' : f.rep.length ? '🔁 Repaso (' + f.rep.length + ')'
      : f.nue.length ? '🆕 Preguntas nuevas (' + f.nue.length + ')' : f.mal.length ? '🎯 Fallos de hoy (' + f.mal.length + ')' : f.examen ? '📋 Simulacro de la semana' : '';
  }
  function boton() {
    var f = falta(), q = que(f), nada = !f.hechas && f.pal;
    return q ? '<button class="est-b" onclick="EST.seguir()">▶ ' + (nada ? 'Estudiar' : 'Seguir') + '<small>Ahora: ' + q + '</small></button>'
      : '<div class="est-b est-fin">✅ Lo de hoy, hecho<small>Vuelve mañana: dormir también fija lo aprendido.</small></div>';
  }

  // El punto flojo, y la ley que lo resuelve si aún no se ha leído
  function flojo() {
    var x = AGENTS.cadena().focos[0]; if (!x) return '';
    return '<div class="est-c"><b>🔎 Tu punto flojo</b><div class="est-p">' + esc(AGENTS.fraseFoco(x)) + '</div>' +
      (x.fam.leida ? '' : '<button class="est-s" onclick="abrirLey(\'' + x.fam.ley + '\')">📖 Leer la regla</button>') +
      '<button class="est-s" onclick="mod(\'foco\')">🧩 Practicarlo</button></div>';
  }

  function portada() {
    var c = document.getElementById('diario'); if (!c) return;
    var f = falta(), d = BRAIN.getDiario(), r = ritmo(), q = quedan(), ex = daysToExam(), t = f.total + PAL.pendientes().total, h = f.hechas + PAL.estado().h.length;
    var dias = Math.ceil(q / r * VUELTA);
    c.innerHTML = simulacro() + '<div class="est-c">' +
      '<div class="est-l"><b>Hoy</b><span>' + (que(f) ? 'unos ' + minutos(f) + ' min' : '') + ' &nbsp;🔥 ' + d.racha + '</span></div>' +
      '<div class="est-m"><i style="width:' + Math.min(100, Math.round(100 * h / Math.max(1, t))) + '%"></i></div>' + boton() +
      '<div class="est-l" style="margin-top:12px">' + d.dias.map(function (x) {
        return '<span class="est-d' + (x.n ? ' si' : '') + (x.hoy ? ' hoy' : '') + '">' + x.letra + '</span>'; }).join('') + '</div>' +
      '<div class="est-p" style="margin-top:12px">Preguntas nuevas al día:</div><div class="est-l">' + RITMOS.map(function (n) {
        return '<button class="est-r' + (n === r ? ' on' : '') + '" onclick="EST.poner(' + n + ')">' + n + '<small>~' + MIN[n] + ' min</small></button>'; }).join('') + '</div>' +
      '<div class="est-p">' + (q ? 'Te quedan ' + q + ' por ver: unas ' + Math.max(1, Math.round(dias / 7)) + ' semanas si estudias todos los días. Es un cálculo aproximado.' : '✅ Ya has visto todas las preguntas.') +
      (ex > 0 ? ' Examen en ' + ex + (ex === 1 ? ' día' : ' días') + (q && dias > ex ? ': <b style="color:#ef4444">no llegas a verlas todas; sube el ritmo.</b>' : '.') : '') + '</div></div>' + copia() + semaforo();
  }
  function simulacro() {
    var d = simulacroPendiente(); if (!d) return '';
    return '<div class="est-c" id="est-simu" style="border-color:var(--acc)"><b>📋 Tienes un simulacro a medias</b><div class="est-p">Vas por la pregunta ' + Math.min(d.i + 1, d.qs.length) + ' de ' + d.qs.length +
      ' y te quedan ' + Math.floor(d.left / 60) + ' min. El reloj está parado, pero en el examen real no hay pausas.</div>' +
      '<button class="est-s" onclick="continuarSimulacro()">▶️ Continuar el simulacro</button><button class="est-s" onclick="descartarSimulacro()">🗑️ Descartarlo</button></div>';
  }
  // Una vez por semana, cuando ya hay algo que perder
  function copia() {
    var d = diasSinCopia(), n = Object.keys(BRAIN.get().seen).length;
    if (n < 20 || (d !== null && d < 7)) return '';
    return '<div class="est-c" id="est-copia" style="border-color:var(--yellow)"><b>💾 Guarda una copia de tu progreso</b>' +
      '<div class="est-p">' + (d === null ? 'Todavía no tienes ninguna.' : 'La última es de hace ' + d + ' días.') + ' Lo estudiado solo está en este móvil.</div>' +
      (_archivoCopia() ? '<button class="est-s" onclick="compartirProgreso()">📤 Enviarla a Drive o al correo (mejor)</button>' : '') +
      '<button class="est-s" onclick="exportarProgreso()">💾 Guardarla en el móvil</button></div>';
  }
  function poner(n) { localStorage.setItem('ritmo', n); portada(); }

  function semaforo() {
    var l = BRAIN.listo(ALL, PAL.lectura().pct);
    return '<div class="est-c"><div class="est-l"><b>¿Listo para el examen?</b><b style="color:' + (l.si ? '#22c55e' : '#eab308') + '">' + (l.si ? '✅ Sí' : 'Todavía no') + '</b></div>' +
      l.c.map(function (x) {
        return '<div class="est-l est-p" style="margin-top:8px"><span>' + (x.ok ? '✅ ' : '') + x.t + '</span><b>' + x.v + x.u + ' de ' + x.m + x.u + '</b></div>' +
          '<div class="est-m"><i style="width:' + Math.min(100, Math.round(100 * x.v / x.m)) + '%;background:' + (x.ok ? '#22c55e' : 'var(--acc)') + '"></i></div>'; }).join('') +
      '<div class="est-p">' + (l.si ? 'Cumples las cuatro condiciones sin mirar el español. Es el momento de presentarte.' : 'No te presentes hasta que las cuatro estén en verde. Solo cuenta lo que respondes sin mirar el español.') + '</div></div>';
  }

  // al terminar una tanda
  function trasTanda() {
    var f = falta();
    return '<div class="est-c" style="text-align:left">' + (f.total ? '<div class="est-p">Hoy llevas ' + f.hechas + ' de ' + f.total + ' preguntas.</div>' : '') + boton() + '</div>' + (que(f) && !f.examen && f.nue.length ? '' : flojo());
  }

  return { seguir: seguir, falta: falta, estado: estado, hecha: hecha, portada: portada, poner: poner, trasTanda: trasTanda,
           semaforo: semaforo, flojo: flojo, ritmo: ritmo, minutos: minutos, RITMOS: RITMOS };
})();
window.EST = EST;
