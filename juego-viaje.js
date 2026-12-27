// ═══════════════════════════════════════════════════════════════════
// JUEGO «CONDUCIR» — EL VIAJE. Las 1440 preguntas dentro del juego.
// Por el camino pasan cosas (control, pinchazo, túnel, colegio…). Cada
// TIPO de pregunta (data-tipos.js) tiene su suceso: el coche se detiene,
// sale la pregunta real del banco y hay que acertarla para seguir.
// La primera respuesta cuenta en tu progreso, como en el resto de la app.
// ═══════════════════════════════════════════════════════════════════
// Cada ruta reúne tipos de pregunta. Entre todas están los 41.
var JUEGO_RUTAS = [
  {i:'👮', t:'Control de policía', tipos:['docs', 'permisos', 'multas', 'distint', 'defin']},
  {i:'🍺', t:'Alcoholemia y cansancio', tipos:['alcohol', 'cansancio']},
  {i:'🛞', t:'Pinchazo, taller y carga', tipos:['averia', 'coche', 'remolcar', 'carga']},
  {i:'🚑', t:'Accidentes y emergencias', tipos:['accid', 'especial']},
  {i:'🌫️', t:'Noche, niebla, lluvia y túnel', tipos:['luces', 'visib', 'tunel', 'distancia']},
  {i:'🛣️', t:'Autopista y carretera', tipos:['autopista', 'velocidad', 'carril', 'avisar', 'adelantar', 'estrecho', 'tren']},
  {i:'🚦', t:'Cruces, semáforos y agente', tipos:['cruce', 'jerarquia', 'semaforo', 'agente', 'tranvia', 'girar', 'vuelta']},
  {i:'🚸', t:'Peatones, colegio y bicis', tipos:['peatones', 'ninos', 'dosruedas', 'anticipar']},
  {i:'⚠️', t:'Señales y marcas del suelo', tipos:['peligro', 'prohib', 'informa', 'placas', 'marcas']},
  {i:'🅿️', t:'Parar y aparcar', tipos:['parar']}
];
// Qué pasa en la calle con cada tipo: [escenario, título, frase].
var JUEGO_SUCESO = {
  docs:['policia', '👮 Control de policía', 'Un agente te para y te pide los papeles.'], permisos:['policia', '👮 Control de policía', 'El agente revisa tu permiso de conducir.'],
  multas:['policia', '👮 Control de policía', 'El agente te pregunta por infracciones y sanciones.'], distint:['policia', '👮 Control de vehículos', 'El agente mira los distintivos y las medidas de los vehículos.'],
  defin:['policia', '👮 Control de policía', 'El agente quiere saber si conoces las palabras de la ley.'], alcohol:['policia', '🍺 Control de alcoholemia', 'El agente te hace soplar.'],
  cansancio:['descanso', '☕ Área de descanso', 'Llevas horas conduciendo y paras a descansar.'], averia:['averia', '🛞 ¡Pinchazo!', 'Se ha desinflado un neumático y te has quedado en la calzada.'],
  coche:['taller', '🔧 Taller', 'Se ha encendido algo en el cuadro. El mecánico revisa el coche y los neumáticos.'], remolcar:['grua', '🪝 Remolque', 'Hay un coche averiado y toca remolcarlo.'],
  carga:['carga', '📦 Control de carga', 'Te paran para mirar la carga, los pasajeros y el remolque.'], accid:['accidente', '💥 Accidente', 'Acaba de haber un choque delante de ti.'],
  especial:['emergencia', '🚒 Emergencia', 'Se acercan una ambulancia y los bomberos.'], luces:['noche', '🌙 Se hace de noche', 'Tienes que decidir qué luces llevas.'],
  visib:['niebla', '🌫️ Niebla', 'De repente casi no se ve la calzada.'], tunel:['tunel', '🚇 Túnel', 'Entras en un túnel.'], distancia:['lluvia', '🌧️ Lluvia', 'El suelo resbala y el de delante frena.'],
  autopista:['autopista', '🛣️ Autopista', 'Entras en la autopista.'], velocidad:['autopista', '🏎️ Radar', 'Pasas junto a un radar.'], carril:['autopista', '🛣️ ¿Qué carril?', 'La vía tiene varios carriles.'],
  avisar:['autopista', '↪️ Cambio de carril', 'Quieres incorporarte o cambiar de carril.'], adelantar:['carretera', '🚚 Vehículo lento', 'Tienes delante un camión lento.'],
  estrecho:['obras', '🚧 Paso estrecho', 'La calzada se estrecha y viene alguien de frente.'], tren:['tren', '🚂 Paso a nivel', 'Llegas a las vías del tren.'],
  cruce:['cruce', '✖️ Cruce', 'Llegas a un cruce con otros vehículos.'], jerarquia:['agente', '🚦 ¿Quién manda?', 'Hay agente, semáforo y señales a la vez.'], semaforo:['semaforo', '🚦 Semáforo', 'Llegas a un semáforo.'],
  agente:['agente', '👮 Agente en el cruce', 'Un agente regula el tráfico.'], tranvia:['tranvia', '🚋 Tranvía y autobús', 'Hay un tranvía cerca.'], girar:['cruce', '↩️ Vas a girar', 'Te preparas para girar.'],
  vuelta:['cruce', '↩️ Cambio de sentido', 'Tienes que dar la vuelta o ir marcha atrás.'], peatones:['cebra', '🚶 Peatones', 'Hay gente que quiere cruzar.'], ninos:['colegio', '🚸 Colegio', 'El autobús escolar ha parado y hay niños cerca.'],
  dosruedas:['bicis', '🚲 Bicis y motos', 'Compartes la calle con ciclistas y motos.'], anticipar:['ciudad', '👀 Atento a la calle', 'Mira bien y prevé qué va a pasar.'],
  peligro:['senales', '⚠️ Señales', 'Ves una señal al borde de la vía.'], prohib:['senales', '⛔ Señales', 'Ves una señal al borde de la vía.'], informa:['senales', 'ℹ️ Señales', 'Ves una señal al borde de la vía.'],
  placas:['senales', '🪧 Señal con placa', 'La señal lleva una placa debajo.'], marcas:['marcas', '🖌️ Marcas del suelo', 'Fíjate en lo que hay pintado en la calzada.'], parar:['aparcar', '🅿️ Buscas sitio', 'Quieres parar o aparcar.']
};

(function () {
  var U = JUEGO_UI, D = U.d, L = JUEGO.L, Q = null;
  function $(i) { return document.getElementById(i); }
  function azar(l) { return l[Math.floor(Math.random() * l.length)]; }
  function mezcla(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[k]; l[k] = t; } return l; }
  function quieto(t, c, x, y, mas) { return Object.assign({t:t, c:c, x:x, y:y, h:0, v:0}, mas || {}); }

  // ── Qué preguntas tocan ───────────────────────────────────────────
  // Primero lo fallado y lo que toca repasar; luego lo nuevo, empezando por
  // lo que más sale en el examen; al final, lo que ya sabes.
  function nota(q) {
    var r = BRAIN.get().seen[q.id], n = Math.random() * 6;
    if (!r) return 40 + Math.min(30, BRAIN.getProb(q.id) || 0) / 3 + n;
    if (new Date(r.due) <= new Date()) return (r.streak ? 45 : 60) + n;
    return n;
  }
  function elegirPreguntas(tipos, cuantas, fuera) {
    var ids = []; TIPOS.forEach(function (t) { if (tipos.indexOf(t.id) >= 0) ids = ids.concat(t.ids); });
    return ids.filter(function (i) { return ALL_MAP[i] && fuera.indexOf(i) < 0; }).map(function (i) { return {i:i, n:nota(ALL_MAP[i])}; })
      .sort(function (a, b) { return b.n - a.n; }).filter(function (x, k, l) { return k < cuantas && x.n > l[0].n - 25; }).map(function (x) { return x.i; });
  }
  function todosTipos() { return JUEGO_RUTAS.reduce(function (a, r) { return a.concat(r.tipos); }, []); }
  // Un viaje: 7 sucesos con 2 preguntas cada uno. En el completo, además,
  // 3 situaciones que se conducen.
  function viaje(ruta) {
    var tipos = ruta === 'todo' ? todosTipos() : JUEGO_RUTAS[ruta].tipos, fuera = [], paradas = [], ultimo = '', n = 0;
    while (paradas.length < 7 && n++ < 60) {
      // la mejor pregunta decide el suceso; se evita repetir el mismo seguido
      var libres = tipos.filter(function (t) { return tipos.length < 2 || t !== ultimo; });
      var top = elegirPreguntas(libres, ruta === 'todo' ? 40 : 6, fuera); if (!top.length) top = elegirPreguntas(tipos, 6, fuera); if (!top.length) break;
      var q1 = azar(top), tp = TIPO_DE[q1].id, q2 = elegirPreguntas([tp], 1, fuera.concat(q1));
      var qs = [q1].concat(q2); fuera = fuera.concat(qs); ultimo = tp;
      paradas.push({k:'suceso', tp:tp, qs:qs, ces:1});
    }
    if (ruta === 'todo') U.elegir('ciudad').slice(0, 3).forEach(function (e, i) { paradas.splice(2 + i * 3, 0, e); });
    if (ruta === 'todo' || ruta === 6) paradas.splice(4, 0, JUEGO_TRES.una());   // tres coches: bucle o casi
    return paradas;
  }

  // ── El suceso ─────────────────────────────────────────────────────
  JUEGO_K.suceso = {
    cargar:function (G) {
      var e = G.e, s = e.s || JUEGO_SUCESO[e.tp], f = s[0], cruz = /^(cruce|semaforo|agente)$/.test(f);
      G.f = f; G.brazos = cruz ? 'SENO' : 'SN'; G.campo = /^(averia|autopista|carretera|tren|niebla|lluvia|grua|accidente|descanso|tunel|obras)$/.test(f);
      G.alto = cruz ? L - 11 : L - 8; G.tope = G.alto; G.meta = L + 14; G.orden = s[1]; G.hecho = false; G.abierto = false; G.bien = true; G.vmax = 60 / 3.6;
      G.pasos = [].concat(e.tp === 'alcohol' ? 'soplar' : e.tp === 'averia' ? 'triangulo' : [], e.extra || [], e.qs);
      G.via = {pueblo:0, carretera:1, autopista:2}[azar(['pueblo', 'carretera', 'autopista'])];
      (MONTAR[f] || function () {})(G);
      if (!cruz && !/^(tunel|accidente|obras)$/.test(f)) G.act.push(G.vecino = quieto('coche', azar(['azul', 'gris', 'blanco', 'amarillo']), -1.75, 40 + Math.random() * 30, {h:Math.PI, v:10}));
    },
    mover:function (G, dt) {
      var y = G.yo.s, v = G.vecino; if (v) { v.y -= v.v * dt; v.nada = v.y < -100; }
      if (!G.abierto && !G.hecho && G.yo.v < 0.7 && G.alto - y < 2.5) { G.abierto = true; siguientePaso(G); }
      if (!G.abierto && !G.hecho && G.yo.v < 0.4 && y < G.alto - 3 && (G.lento += dt) > 1.5) { G.lento = 0; aviso('Avanza un poco más'); }
      if (G.f === 'emergencia' && G.hecho) G.act.forEach(function (o) { if (o.sir) { o.v = 14; o.y += o.v * dt; o.nada = o.y > 60; } });
    },
    suelo:function (G, t) { (SUELO[G.f] || function () {})(G, t); }, encima:function (G, t) { (CIELO[G.f] || function () {})(G, t); },
    bien:function (G) { return {t:G.bien ? 'Todo correcto: sigue el viaje.' : 'Ahora ya lo sabes. Sigue el viaje.', l:'', b:'', e:''}; },
    acierto:function (G) { return G.bien; }
  };
  function aviso(t) { var c = $('jg-ok'), G = U.estado(); c.textContent = '👉 ' + t; c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 1500); }
  function siguientePaso(G) {
    U.parar(); $('jg-ok').style.display = 'none';
    G.quedan = G.pasos.length; U.guardar();            // lo que falta en esta parada, contando este paso
    var p = G.pasos.shift(); if (typeof p === 'string' && JUEGO_VIDA.pasos[p]) p = JUEGO_VIDA.pasos[p];
    if (p === undefined && G.alFin) { G.alFin(); return; }
    if (typeof p === 'function') { p(G, function () { siguientePaso(G); }); return; }
    if (p === undefined) { $('jg-panel').style.display = 'none'; $('jg-panel').innerHTML = ''; G.hecho = true; G.tope = 0; U.seguir(); return; }
    if (p === 'soplar') soplar(G); else if (p === 'triangulo') triangulo(G, 0); else preguntar(G, p, G.otraId === p);
  }
  function panel(h) { var p = $('jg-panel'); p.innerHTML = '<div class="jg-caja jg-alta">' + h + '</div>'; p.style.display = 'flex'; p.firstChild.scrollTop = 0; }
  function cabeza(G) { var s = G.e.s || JUEGO_SUCESO[G.e.tp]; return '<div class="jg-t">' + s[1] + '</div><div class="jg-p" style="color:var(--fg2)">' + s[2] + '</div>'; }

  // ── La pregunta real ──────────────────────────────────────────────
  function preguntar(G, id, otra) {
    var q = ALL_MAP[id], niv = 0; try { niv = BRAIN.nivelIdioma(id); } catch (e) {}
    Q = {q:q, G:G, sel:[], otra:!!otra, t0:Date.now(), niv:niv, es:false, pista:false, orden:mezcla(q.a.map(function (a, i) { return i; }))};
    Q.nc = q.a.filter(function (a) { return a.ok; }).length; Q.dice = Q.otra || _diceCuantas(id, true);   // al repetirla, siempre se dice
    panel(cabeza(G) + '<div id="jq-img"></div>' +
      '<div class="jg-chips"><span>' + (q.p || 1) + ' pt</span>' + '<button onclick="JUEGO_VIAJE.oir()">🔊</button>' + '<button id="jq-tr" onclick="JUEGO_VIAJE.traducir()">👁️ Español</button>' + '</div>' +
      '<div class="jq-bg">' + PAL.tocable(q.bg) + '</div><div class="jq-es">' + esc(_sinPista(q.es || '', true)) + '</div>' +
      '<div id="jq-cu" class="cuantas' + (Q.dice ? '' : ' no') + '">' + _textoCuantas(Q.nc, 0, Q.dice) + '</div><div id="jq-ops">' + Q.orden.map(function (i, k) { var a = q.a[i]; return '<button class="ans" data-k="' + i + '" onclick="JUEGO_VIAJE.tocar(' + i + ')"><div class="ar"><span class="al">' + 'ABCDEF'[k] + '</span><div class="at"><div class="atxt">' + esc(a.t) + '</div>' + (a.es ? '<div class="aes jq-es">' + esc(a.es) + '</div>' : '') + (a.i ? '<img class="aimg" alt="">' : '') + '</div></div></button>'; }).join('') + '</div>' +
      '<div id="jq-fin"></div><button class="jg-b" id="jq-ok" disabled onclick="JUEGO_VIAJE.responder()">Responder</button>');
    var c = $('jq-img'), m;
    if (q.v || q.rta_v || q.rta_url) { m = document.createElement('video'); m.controls = true; m.playsInline = true; m.preload = 'metadata'; m.className = 'jq-foto'; c.appendChild(m); loadVid(m, q.v || q.rta_v, q.rta_url, q.id); }
    else if (q.i) { m = document.createElement('img'); m.alt = ''; m.className = 'jq-foto'; c.appendChild(m); loadImg(m, q.i); }
    document.querySelectorAll('#jq-ops .ans').forEach(function (b) { var a = q.a[+b.dataset.k], g = b.querySelector('img'); if (g) loadImg(g, a.i); });
    idioma();
  }
  function idioma() { document.querySelectorAll('#jg-panel .jq-es').forEach(function (x) { x.style.display = Q.es ? '' : 'none'; }); }
  function traducir() { Q.es = true; Q.pista = true; var b = $('jq-tr'); if (b) b.remove(); idioma(); }
  function oir() { try { speak(Q.q.bg); } catch (e) {} }
  function tocar(i) {
    if (Q.hecha) return; var k = Q.sel.indexOf(i);
    if (Q.dice && Q.nc < 2) Q.sel = [i]; else if (k >= 0) Q.sel.splice(k, 1); else Q.sel.push(i);
    document.querySelectorAll('#jq-ops .ans').forEach(function (b) { b.classList.toggle('sel', Q.sel.indexOf(+b.dataset.k) >= 0); }); $('jq-ok').disabled = !Q.sel.length; $('jq-cu').textContent = _textoCuantas(Q.nc, Q.sel.length, Q.dice);
  }
  function responder() {
    if (Q.hecha || !Q.sel.length) return; Q.hecha = true;
    var q = Q.q, ok = Q.sel.length === Q.nc && Q.sel.every(function (i) { return q.a[i].ok; }), G = Q.G, tx = function (l) { return l.map(function (a) { return a.es || a.t || ''; }).filter(Boolean); };
    document.querySelectorAll('#jq-ops .ans').forEach(function (b) { var i = +b.dataset.k, s = Q.sel.indexOf(i) >= 0; b.disabled = true; b.classList.add(q.a[i].ok ? (s ? 'ok' : 'miss') : s ? 'bad' : 'nada'); if (q.a[i].i) b.querySelector('.at').insertAdjacentHTML('beforeend', numExp(q.a[i])); });
    if (!Q.otra) {                                    // solo cuenta el primer intento
      BRAIN.recordAnswer(q.id, ok, null, Math.round((Date.now() - Q.t0) / 1000), !Q.pista ? 'bg' : Q.niv === 0 ? 'es' : 'pista');
      if (!ok) BRAIN.recordWrongChoice(q.id, tx(Q.sel.map(function (i) { return q.a[i]; })), tx(q.a.filter(function (a) { return a.ok; })));
      G.total = (G.total || 0) + 1; if (ok) G.buenas = (G.buenas || 0) + 1; else G.bien = false;
    }
    if (ok) { G.quedan = G.pasos.length; G.otraId = 0; } else G.otraId = q.id;
    U.guardar();
    U.pip(ok ? [[660, 0, 0.12], [880, 0.1, 0.18]] : [[220, 0, 0.18, 'square'], [165, 0.16, 0.3, 'square']]);
    Q.es = true; idioma(); var t = $('jq-tr'); if (t) t.remove();
    $('jq-fin').innerHTML = '<div class="jg-t" style="margin-top:8px;color:' + (ok ? '#22c55e' : '#f87171') + '">' + (ok ? '✅ Correcto' : '❌ No. Lee por qué y vuelve a responder para seguir') + '</div>' + _falloCuantas(Q.nc, Q.sel.length) + '<div class="jq-exp">' + esc(q.explain || '') + '</div>';
    var b = $('jq-ok'); b.disabled = false; b.textContent = ok ? (G.pasos.length ? 'Siguiente' : '🚗 Seguir el viaje') : '🔄 Responder otra vez';
    b.onclick = function () { if (ok) siguientePaso(G); else preguntar(G, q.id, true); };
    $('jq-fin').scrollIntoView({block:'start', behavior:'smooth'});
  }

  // ── El alcoholímetro (чл. 174, ал. 1 y 3) ─────────────────────────
  function soplar(G) {
    var v = azar([0, 0.2, 0.4, 0.6, 0.7, 0.9, 1.1]), ops = [['Hasta 0,5 por mil: puedes conducir', v <= 0.5], ['Más de 0,5 y hasta 0,8: 6 meses sin permiso, y multa', v > 0.5 && v <= 0.8], ['Más de 0,8 y hasta 1,2: 12 meses sin permiso, y multa', v > 0.8]];
    lista(G, '<div class="jq-apa">' + v.toFixed(2).replace('.', ',') + ' ‰</div><div class="jg-p">El aparato marca esto. ¿En qué caso está el conductor?</div>', ops, function (ok) {
      return (v <= 0.5 ? 'No pasa de 0,5 por mil: puede seguir conduciendo.' : 'Pasa de 0,5 por mil: no puede conducir. En el juego coge el volante tu acompañante y seguís.') + ' Negarse a soplar son 2 años sin permiso (чл. 174).';
    });
  }
  // ── El triángulo (чл. 97) ─────────────────────────────────────────
  var DON = [['una calle de población', 30], ['una carretera con límite de 90 km/h', 30], ['una autopista', 100]];
  function triangulo(G) {
    var d = DON[G.via], m = 10;
    function pinta() { $('jq-m').textContent = m + ' m'; $('jq-tri').style.left = Math.min(92, 8 + m * 0.56) + '%'; }
    panel(cabeza(G) + '<div class="jg-p">Estás en <b>' + d[0] + '</b>. Ya llevas el chaleco y las luces de emergencia. ¿A qué distancia por detrás pones el triángulo?</div>' +
      '<div class="jq-via"><span style="left:2%">🚗</span><span id="jq-tri">🔺</span></div><div class="jq-apa" id="jq-m"></div>' +
      '<div style="display:flex;gap:8px"><button class="jg-b jg-b2" id="jq-me">➖ 10 m</button><button class="jg-b jg-b2" id="jq-ma">➕ 10 m</button></div><div id="jq-fin"></div><button class="jg-b" id="jq-ok">🔺 Colocarlo aquí</button>');
    pinta();
    $('jq-me').onclick = function () { m = Math.max(10, m - 10); pinta(); }; $('jq-ma').onclick = function () { m = Math.min(150, m + 10); pinta(); };
    $('jq-ok').onclick = function () {
      var ok = m >= d[1]; if (!ok) G.bien = false;
      U.pip(ok ? [[660, 0, 0.12], [880, 0.1, 0.18]] : [[220, 0, 0.18, 'square']]);
      $('jq-fin').innerHTML = '<div class="jg-t" style="margin-top:8px;color:' + (ok ? '#22c55e' : '#f87171') + '">' + (ok ? '✅ Bien puesto' : '❌ Demasiado cerca: muévelo') + '</div><div class="jg-p">Como mínimo, 30 metros. En autopista y en vías de más de 90 km/h, 100 metros (чл. 97). Se pone en el carril ocupado, mirando a los que vienen.</div>';
      if (ok) { $('jq-ok').textContent = 'Siguiente'; $('jq-ok').onclick = function () { siguientePaso(G); }; $('jq-me').disabled = $('jq-ma').disabled = true; }
    };
  }
  function lista(G, h, ops, fin) {
    var ya = false; panel(cabeza(G) + h + '<div id="jq-ops">' + ops.map(function (o, i) { return '<button class="ans" data-k="' + i + '"><div class="atxt">' + esc(o[0]) + '</div></button>'; }).join('') + '</div><div id="jq-fin"></div>');
    document.querySelectorAll('#jq-ops .ans').forEach(function (b) {
      b.onclick = function () {
        if (ya) return; var ok = ops[+b.dataset.k][1]; b.classList.add(ok ? 'ok' : 'bad');
        U.pip(ok ? [[660, 0, 0.12], [880, 0.1, 0.18]] : [[220, 0, 0.18, 'square']]);
        if (!ok) { G.bien = false; $('jq-fin').innerHTML = '<div class="jg-p" style="color:#f87171">No es ese tramo: mira la cifra y prueba otra vez.</div>'; return; }
        ya = true; $('jq-fin').innerHTML = '<div class="jg-p" style="margin-top:8px">✅ ' + esc(fin(ok)) + '</div><button class="jg-b" id="jq-ok">Siguiente</button>'; $('jq-ok').onclick = function () { siguientePaso(G); }; $('jq-ok').scrollIntoView({block:'end'});
      };
    });
  }
  // ── Escenarios. Tú te paras en y = -8; x = 1,75 es tu carril ──────
  function gente(G, l) { l.forEach(function (p) { G.pea.push({eje:p[4] ? 'y' : 'x', c:p[4] ? p[1] : p[0], fijo:p[4] ? p[0] : p[1], dir:1, carril:99, v:0, est:p[5] || 0, color:p[2], nino:p[3]}); }); }
  function pon(G, l) { l.forEach(function (a) { G.act.push(quieto(a[0], a[1], a[2], a[3], a[4])); }); }
  var AGENTE = '#bef264', MONTAR = {
    policia:function (G) { pon(G, [['coche', 'blanco', 5.2, -3, {sir:true}]]); gente(G, [[3.6, -7, AGENTE, 0, 1], [5.6, -7.5, AGENTE, 0]]); },
    carga:function (G) { pon(G, [['camion', 'azul', 5.6, 2], ['coche', 'blanco', 5.2, -12, {sir:true}]]); gente(G, [[3.6, -7, AGENTE, 0, 1]]); },
    descanso:function (G) { pon(G, [['coche', 'azul', 9, -2, {h:1.57}], ['furgo', 'gris', 9, 2, {h:1.57}], ['camion', 'naranja', 9.5, 8, {h:1.57}]]); gente(G, [[13.5, -6, '#e11d48', 0], [14.5, -5, '#2563eb', 0]]); },
    averia:function (G) { gente(G, [[3.7, -8.6, '#facc15', 0, 1]]); G.act.push(quieto('coche', 'gris', -1.75, 12, {h:Math.PI})); },
    taller:function (G) { pon(G, [['coche', 'amarillo', 8.6, -4, {h:1.57}]]); gente(G, [[5.4, -7, '#1d4ed8', 0], [10.5, -1.6, '#1d4ed8', 0]]); },
    grua:function (G) { pon(G, [['camion', 'amarillo', 5.2, 6, {inter:'D'}], ['coche', 'rojo', 5.2, -2]]); gente(G, [[6.8, 1, '#facc15', 0]]); },
    accidente:function (G) { pon(G, [['coche', 'rojo', -1.2, 1, {h:0.7}], ['coche', 'azul', -3, 4.6, {h:2.2}], ['ambul', 'blanco', -1.75, 12, {h:Math.PI, sir:true}]]); gente(G, [[-4.4, 0.4, '#111827', 0], [-3.4, -1.6, '#ea580c', 0], [3.6, -4, AGENTE, 0]]); },
    emergencia:function (G) { pon(G, [['ambul', 'blanco', -1.75, -16, {sir:true}], ['bomb', 'rojo', -1.75, -27, {sir:true}]]); },
    autopista:function (G) { pon(G, [['camion', 'azul', 9, -1], ['coche', 'rojo', 5.4, 6], ['furgo', 'gris', 5.4, -16]]); },
    carretera:function (G) { pon(G, [['camion', 'blanco', 1.75, 4, {frena:true}]]); },
    obras:function (G) { pon(G, [['coche', 'rojo', -1.75, 9, {h:Math.PI}], ['tractor', 'amarillo', 6.6, 1]]); gente(G, [[4.6, -3, '#f97316', 0], [5.4, 4, '#f97316', 0]]); },
    cruce:function (G) { pon(G, [['coche', 'rojo', 11.5, 1.75, {h:Math.PI / 2}], ['furgo', 'azul', -11.5, -1.75, {h:-Math.PI / 2}], ['moto', 'gris', -1.75, 11, {h:Math.PI}]]); },
    semaforo:function (G) { G.hud = ['luz']; G.luz = 'r'; pon(G, [['coche', 'azul', 11.5, 1.75, {h:Math.PI / 2}], ['bus', 'amarillo', -1.75, 15, {h:Math.PI}]]); },
    agente:function (G) { G.hud = ['luz', 'agente']; G.luz = 'v'; G.ag = 'pecho'; pon(G, [['coche', 'rojo', 11.5, 1.75, {h:Math.PI / 2}], ['coche', 'amarillo', -11.5, -1.75, {h:-Math.PI / 2}]]); },
    tranvia:function (G) { pon(G, [['tranvia', 'naranja', -1.9, 1, {frena:true}], ['bus', 'azul', 5.2, 6]]); gente(G, [[4.6, -3, '#e11d48', 0], [4.8, -1.6, '#2563eb', 0]]); },
    cebra:function (G) { gente(G, [[-1.6, -0.7, '#e11d48', 0, 0, 0], [0.8, 0.6, '#2563eb', 0], [4.7, 0, '#111827', 0]]); },
    colegio:function (G) { pon(G, [['bus', 'amarillo', 5.2, 3, {inter:'D'}]]); gente(G, [[4.3, -4.4, '#e11d48', 1], [5.4, -5, '#2563eb', 1], [6.4, -4.2, '#16a34a', 1], [0.4, -1.4, '#f97316', 1], [-4.8, -2, '#a21caf', 1], [-0.8, -0.8, '#0891b2', 0]]); },
    bicis:function (G) { pon(G, [['bici', 'rojo', 3, -1], ['bici', 'azul', 2.8, 3], ['moto', 'gris', -0.8, 6], ['bici', 'amarillo', -3, 4, {h:Math.PI}]]); },
    ciudad:function (G) { pon(G, [['bus', 'morado', 5.2, 3], ['coche', 'rojo', 5, -9], ['coche', 'azul', 1.75, 8]]); gente(G, [[4, -3.6, '#e11d48', 0], [-4.6, 1, '#2563eb', 1], [-4.8, -5, '#111827', 0]]); },
    marcas:function (G) { gente(G, [[5, -2, '#f97316', 0], [4.8, 3, '#f97316', 0]]); },
    aparcar:function (G) { pon(G, [['coche', 'gris', 5, -14], ['furgo', 'azul', 5, -8.4], ['coche', 'rojo', 5, 5], ['coche', 'blanco', 5, 10.4]]); }
  };
  function cono(x, y) { D.bola(x, y, 0.42, '#f97316'); D.bola(x, y, 0.2, '#fff'); }
  function pinta(x, y, giro, f) { var c = D.cx(); c.save(); c.translate(x, y); if (giro) c.rotate(giro); f(c); c.restore(); }
  function tri(x, y, r, c1, c2) { var c = D.cx(); [[r, c1], [r * 0.62, c2]].forEach(function (k) { c.fillStyle = k[1]; c.beginPath(); c.moveTo(x, y + k[0]); c.lineTo(x + k[0] * 0.95, y - k[0] * 0.6); c.lineTo(x - k[0] * 0.95, y - k[0] * 0.6); c.closePath(); c.fill(); }); }
  function bahia(y, l) { D.rect(5.2, y, 3, l, '#4b5563'); }
  var SUELO = {
    policia:function () { bahia(-4, 13); [-12, -10.4, 2].forEach(function (y) { cono(3.9, y); }); }, carga:function () { bahia(-3, 24); D.redondo(8.4, -4, 1.2, 1.2, 0.1, '#b45309'); D.redondo(8.6, -2.4, 1, 1, 0.1, '#d97706'); },
    descanso:function () { D.rect(11, 0, 15, 26, '#4b5563'); for (var y = -4; y < 13; y += 4) D.rect(9, y, 6, 0.15, '#e5e7eb'); D.redondo(15.5, -8.5, 7, 6, 0.5, '#b45309'); D.redondo(15.5, -8.5, 5.5, 4.5, 0.4, '#f59e0b'); },
    averia:function (G) { if (G.hecho || G.pasos.length < 3) tri(1.75, -21, 0.9, '#dc2626', '#374151'); D.rect(2.75, -9.6, 0.3, 0.9, '#0f172a'); },
    taller:function () { D.rect(8, -4, 8, 11, '#4b5563'); D.redondo(14, -3, 8, 12, 0.5, '#1e3a5f'); D.rect(10.4, -4, 0.5, 5, '#94a3b8'); [[6, 1], [6.9, 1.2], [6.4, 2]].forEach(function (p) { D.bola(p[0], p[1], 0.55, '#111827'); D.bola(p[0], p[1], 0.25, '#9ca3af'); }); },
    grua:function () { bahia(2, 20); D.rect(5.2, 1.3, 0.14, 2.6, '#facc15'); }, tren:function (G, t) { JUEGO_K.tren.suelo(); },
    accidente:function () { [[-0.2, 2.6], [0.4, 1.4], [-2.2, 2.4], [-1, 3.4]].forEach(function (p) { D.rect(p[0], p[1], 0.3, 0.2, '#e5e7eb'); }); tri(-1.75, -5, 0.8, '#dc2626', '#374151'); },
    autopista:function (G) {
      var c = D.cx(); c.fillStyle = '#374151'; c.beginPath(); c.moveTo(3, -44); c.lineTo(11, -30); c.lineTo(11, 26); c.lineTo(3, 40); c.closePath(); c.fill();
      for (var y = -28; y < 25; y += 5) { D.rect(3.6, y, 0.15, 2.4, '#e5e7eb'); D.rect(7.2, y, 0.15, 2.4, '#e5e7eb'); } D.rect(0, -2, 0.5, 70, '#9ca3af'); if (G.e.tp === 'velocidad') { D.redondo(12.6, 0, 1, 1.4, 0.2, '#0f172a'); D.bola(12.4, -0.4, 0.3, '#ef4444'); }
    },
    obras:function () { D.rect(4.4, 0, 2.4, 14, '#a16207'); for (var y = -7; y <= 7; y += 2) cono(3.2, y); D.redondo(6.2, 5.5, 3, 2.4, 0.8, '#78716c'); },
    tranvia:function (G) { D.rect(-3.5, 0, 14.4, 66, '#374151'); [-1.9, -5.1].forEach(function (x) { D.rect(x - 0.7, 0, 0.14, 66, '#cbd5e1'); D.rect(x + 0.7, 0, 0.14, 66, '#cbd5e1'); }); bahia(6, 15); },
    cebra:function () { D.cebra(0, 0); }, colegio:function () { D.cebra(0, -1); bahia(3, 16); D.redondo(14, 0, 9, 13, 0.6, '#be123c'); D.redondo(14, 0, 7, 11, 0.5, '#fb7185'); }, ciudad:function () { bahia(-1, 26); D.cebra(0, -3.6); },
    bicis:function () { for (var y = -20; y < 20; y += 3) D.rect(3.95, y, 0.12, 1.6, '#fde047'); },
    agente:function (G) { JUEGO_K.cruce.suelo(G); }, aparcar:function () { bahia(-2, 32); for (var y = -17; y < 14; y += 5.4) D.rect(5.2, y, 3, 0.14, '#e5e7eb'); pinta(8, -3, 0, function () { D.redondo(0, 0, 2, 2, 0.2, '#0284c7'); D.rect(-0.35, 0, 0.35, 1.3, '#fff'); D.rect(0, 0.45, 0.7, 0.35, '#fff'); D.rect(0, -0.05, 0.7, 0.3, '#fff'); D.rect(0.4, 0.2, 0.3, 0.7, '#fff'); }); },
    senales:function () { [[5.4, -3], [5.4, 1.4], [5.4, 5.8]].forEach(function (p, i) { D.rect(p[0], p[1] - 1.4, 0.2, 2, '#e5e7eb'); if (!i) tri(p[0], p[1], 1.4, '#dc2626', '#fff'); else { D.bola(p[0], p[1], 1.2, i > 1 ? '#fff' : '#dc2626'); D.bola(p[0], p[1], i > 1 ? 1.1 : 0.9, i > 1 ? '#0284c7' : '#fff'); } }); },
    marcas:function () { for (var i = 0; i < 6; i++) pinta(-1.7, -2 + i * 1.3, 0.7, function () { D.rect(0, 0, 3.2, 0.35, '#f8fafc'); }); D.rect(0.16, 0, 0.16, 30, '#f8fafc'); D.rect(-0.16, 0, 0.16, 30, '#f8fafc'); D.rect(1.75, 0, 0.3, 2.6, '#f8fafc'); tri(1.75, 2, 0.8, '#f8fafc', '#f8fafc'); [-4, 6].forEach(function (y) { cono(3.6, y); }); }
  };
  // Oscuridad, niebla y lluvia: un velo alrededor de tu coche, con el haz de luz.
  function velo(G, color, haz) { var p = U.sitio(G.yo), c = D.cx(), k = Math.max(0, 1 - Math.abs(p.y + 8) / 34); if (!k) return; c.save(); c.globalAlpha = k; D.rect(p.x, p.y, 140, 140, color); if (haz) { c.fillStyle = 'rgba(254,249,195,.30)'; c.beginPath(); c.moveTo(p.x - 0.7, p.y + 2); c.lineTo(p.x - 5, p.y + 24); c.lineTo(p.x + 6, p.y + 24); c.lineTo(p.x + 0.7, p.y + 2); c.closePath(); c.fill(); } c.restore(); }
  var CIELO = {
    noche:function (G) { velo(G, 'rgba(2,6,23,.66)', true); }, niebla:function (G) { velo(G, 'rgba(226,232,240,.62)', true); },
    tunel:function (G) { D.rect(-9, 2, 9, 40, '#44403c'); D.rect(9, 2, 9, 40, '#44403c'); velo(G, 'rgba(12,10,9,.5)', true); for (var y = -14; y < 22; y += 6) { D.bola(-3.9, y, 0.3, '#fde68a'); D.bola(3.9, y, 0.3, '#fde68a'); } D.redondo(5.2, 3, 0.4, 1.8, 0.1, '#22c55e'); },
    lluvia:function (G, t) { velo(G, 'rgba(30,58,138,.28)', false); var p = U.sitio(G.yo); for (var i = 0; i < 60; i++) { var x = (i * 37 % 40) - 20, y = ((i * 53 - t / 25) % 60 + 60) % 60 - 18; D.rect(p.x + x, p.y + y, 0.07, 1.1, 'rgba(191,219,254,.7)'); } },
    tren:function (G, t) { var x = ((t / 40) % 160) - 40; if (!G.hecho) for (var i = 0; i < 4; i++) D.redondo(x - 14 * i, 0, 13.4, 2.8, 0.5, i ? '#1d4ed8' : '#b91c1c'); D.rect(5.4, -4.6, 0.2, 2, '#e5e7eb'); pinta(5.4, -3.4, 0.6, function () { D.rect(0, 0, 3, 0.5, '#dc2626'); }); pinta(5.4, -3.4, -0.6, function () { D.rect(0, 0, 3, 0.5, '#fff'); }); }
  };
  MONTAR.lluvia = function (G) { pon(G, [['coche', 'gris', 1.75, 2, {frena:true}]]); }; MONTAR.niebla = function (G) { pon(G, [['camion', 'gris', 1.75, 12]]); };
  // Al resolverse el suceso, lo que te cortaba el paso se quita.
  var mover0 = JUEGO_K.suceso.mover;
  JUEGO_K.suceso.mover = function (G, dt) {
    mover0(G, dt); if (!G.hecho) return;
    if (G.luz === 'r') G.luz = 'v'; if (G.ag === 'pecho') G.ag = 'costado';
    G.act.forEach(function (o) { if (!o.sir && !o.h && Math.abs(o.x - 1.75) < 1.4) { o.frena = false; o.v = Math.min(16, o.v + 6 * dt); o.y += o.v * dt; o.alfa = Math.max(0, Math.min(1, (40 - o.y) / 10)); o.nada = !o.alfa; } });
  };
  function avance(ruta) {                             // preguntas respondidas alguna vez y las que hay
    var v = BRAIN.get().seen, n = 0, t = 0, tp = ruta === 'todo' ? todosTipos() : JUEGO_RUTAS[ruta].tipos;
    TIPOS.forEach(function (x) { if (tp.indexOf(x.id) >= 0) x.ids.forEach(function (i) { if (ALL_MAP[i]) { t++; if (v[i]) n++; } }); });
    return {n:n, t:t};
  }
  var ultima = 'todo';
  function salir(ruta) { ultima = ruta; U.empezar(viaje(ruta), {viaje:ruta}); }
  window.JUEGO_VIAJE = {salir:salir, recordar:function (r) { ultima = r; }, otra:function () { salir(ultima); }, viaje:viaje, avance:avance, elegirPreguntas:elegirPreguntas, tocar:tocar, responder:responder, traducir:traducir, oir:oir, preguntar:preguntar, q:function () { return Q; }};
})();
