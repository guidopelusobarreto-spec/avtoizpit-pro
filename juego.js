// ═══════════════════════════════════════════════════════════════════
// JUEGO «CONDUCIR» — nivel 1: prioridad en cruces
// Cada cruce copia una escena real del banco (id de la pregunta).
// Parte 1: escenas y reglas (sin pantalla: se comprueba con node,
//          tools/prueba_juego.js, contra las respuestas del banco).
// Parte 2: dibujo y conducción.
// ═══════════════════════════════════════════════════════════════════
// Brazos: S = tú, E = tu derecha, N = de frente, O = tu izquierda.
// Giro: R recto, D derecha, I izquierda.
// pp = brazos de la vía con prioridad (null: vías iguales, sin señales).
// sen = tu señal. panel = lleva la placa con el trazado.
// v = los demás: [brazo, giro, tipo, color].  c = a quién cedes según el BANCO
// (posiciones de v). Solo sirve para comprobar que las reglas aciertan.
var JUEGO_ESC = [
  {id:6553, g:'R', pp:null, v:[['E','R','furgo','azul']], c:[0]},
  {id:6554, g:'I', pp:null, v:[['E','R','coche','rojo']], c:[0]},
  {id:6572, g:'I', pp:null, sin:'N', v:[['E','I','furgo','rojo']], c:[0]},
  {id:6267, g:'I', pp:null, v:[['N','D','coche','rojo']], c:[0]},
  {id:6269, g:'R', pp:null, v:[['N','I','coche','rojo']], c:[]},
  {id:6335, g:'R', pp:null, v:[['N','I','tranvia','naranja']], c:[0]},
  {id:6529, g:'R', pp:null, v:[['N','I','tranvia','naranja'],['O','R','coche','rojo']], c:[0]},
  {id:6524, g:'R', pp:'SN', sen:'rombo', v:[['O','R','coche','azul'],['E','R','coche','rojo']], c:[]},
  {id:6596, g:'R', pp:'SN', sen:'rombo', v:[['E','R','furgo','azul']], c:[]},
  {id:6526, g:'I', pp:'SN', sen:'rombo', v:[['N','R','coche','rojo'],['E','R','furgo','azul']], c:[0]},
  {id:6283, g:'I', pp:'SN', sen:'rombo', v:[['N','D','coche','rojo']], c:[0]},
  {id:6336, g:'R', pp:'SN', sen:'rombo', v:[['N','I','tranvia','naranja']], c:[0]},
  {id:6592, g:'R', pp:'EO', sen:'ceda', v:[['E','I','furgo','azul']], c:[0]},
  {id:6273, g:'I', pp:'EO', sen:'ceda', v:[['N','R','coche','rojo']], c:[0]},
  {id:6334, g:'R', pp:'EO', sen:'ceda', v:[['N','I','tranvia','naranja']], c:[0]},
  {id:6589, g:'R', pp:'EO', sen:'stop', v:[], c:[]},
  {id:6277, g:'I', pp:'EO', sen:'stop', v:[['N','D','coche','azul']], c:[0]},
  {id:6279, g:'R', pp:'EO', sen:'stop', v:[['N','I','coche','azul']], c:[]},
  {id:6514, g:'I', pp:'NO', sen:'ceda', panel:1, v:[['N','R','coche','rojo']], c:[0]},
  {id:6516, g:'R', pp:'NO', sen:'ceda', panel:1, v:[['N','I','coche','rojo']], c:[0]},
  {id:6518, g:'R', pp:'NO', sen:'ceda', panel:1, v:[['O','R','furgo','azul']], c:[0]},
  {id:6519, g:'R', pp:'NE', sen:'ceda', panel:1, v:[['E','I','furgo','azul']], c:[0]},
  {id:6522, g:'D', pp:'NE', sen:'ceda', panel:1, v:[['O','R','coche','rojo']], c:[]},
  {id:6552, g:'D', pp:'SO', sen:'rombo', panel:1, v:[['O','R','furgo','rojo'],['E','I','furgo','azul'],['N','R','coche','amarillo']], c:[]}
];

var JUEGO = (function () {
  var L = 80;                       // metros de cada brazo hasta el centro
  var LINEA = 8;                    // línea de detención, desde el centro
  var ORDEN = ['S', 'E', 'N', 'O']; // cada brazo, 90° más en antihorario
  var LARGO = {coche:4.4, furgo:5, tranvia:14};

  // Posición sobre el recorrido. s = metros recorridos; en s = L-LINEA
  // está la línea. Mundo: x a la derecha, y hacia delante (brazo S).
  function punto(brazo, giro, s) {
    var x, y, h, r, a, d;           // h: rumbo, 0 = hacia arriba, + a la izquierda
    if (giro === 'R') { x = 1.75; y = s - L; h = 0; }
    else {
      var izq = giro === 'I';
      r = izq ? 7.25 : 4.25;
      var ini = L - (izq ? 5.5 : 6), arco = r * Math.PI / 2;
      if (s <= ini) { x = 1.75; y = s - L; h = 0; }
      else if (s <= ini + arco) {
        a = (s - ini) / r;
        x = izq ? 1.75 - r + r * Math.cos(a) : 1.75 + r - r * Math.cos(a);
        y = ini - L + r * Math.sin(a);
        h = izq ? a : -a;
      } else {
        d = s - ini - arco;
        x = izq ? -5.5 - d : 6 + d; y = izq ? 1.75 : -1.75;
        h = izq ? Math.PI / 2 : -Math.PI / 2;
      }
    }
    var k = ORDEN.indexOf(brazo), t;
    for (var i = 0; i < k; i++) { t = x; x = -y; y = t; }
    return {x:x, y:y, h:h + k * Math.PI / 2};
  }

  // Metros de B en los que deja de estorbar el recorrido de A (0: no se cruzan).
  function libre(A, B) {
    var pa = [], s, p, i, ult = 0;
    for (s = L - 9; s < L + 16; s += 0.5) {
      p = punto(A.b, A.g, s);
      if (Math.max(Math.abs(p.x), Math.abs(p.y)) <= 11) pa.push(p);
    }
    for (s = L - 9; s < L + 16; s += 0.5) {
      p = punto(B.b, B.g, s);
      if (Math.max(Math.abs(p.x), Math.abs(p.y)) > 11) continue;
      for (i = 0; i < pa.length; i++) {
        if (Math.hypot(pa[i].x - p.x, pa[i].y - p.y) < 2.7) { ult = s; break; }
      }
    }
    return ult ? ult + LARGO[B.t] / 2 + 0.5 : 0;
  }

  // ¿Cede A ante B? Devuelve la razón o ''.
  function cede(A, B, pp) {
    if (!libre(A, B)) return '';
    var ma = !pp || pp.indexOf(A.b) >= 0, mb = !pp || pp.indexOf(B.b) >= 0;
    if (ma !== mb) return ma ? '' : 'prio';                    // чл. 50, ал. 1
    var ta = A.t === 'tranvia', tb = B.t === 'tranvia';
    if (ta !== tb) return tb ? 'tranvia' : '';                 // чл. 48
    var dif = (ORDEN.indexOf(B.b) - ORDEN.indexOf(A.b) + 4) % 4;
    if (dif === 1) return 'derecha';                           // чл. 48
    if (dif === 2 && A.g === 'I' && B.g !== 'I') return 'giro';// чл. 37, ал. 1
    return '';
  }

  function montar(e) {
    var yo = {b:'S', g:e.g, t:'coche', c:'verde', yo:true};
    var otros = e.v.map(function (v) { return {b:v[0], g:v[1], t:v[2], c:v[3]}; });
    return {yo:yo, otros:otros};
  }

  return {L:L, LINEA:LINEA, LARGO:LARGO, punto:punto, libre:libre, cede:cede, montar:montar};
})();

// ── PARTE 2: conducir ─────────────────────────────────────────────
var JUEGO_UI = (function () {
  var VMAX = 50 / 3.6, POR_VUELTA = 8, AVISTA = 40;
  var COL = {verde:'#22c55e', rojo:'#ef4444', azul:'#3b82f6', amarillo:'#facc15', naranja:'#f97316'};
  var G = null, raf = 0, cv, cx, W, H, Z;
  function $(i) { return document.getElementById(i); }

  // Progreso propio: cuántas veces acertaste o fallaste cada cruce.
  function datos() { try { return JSON.parse(localStorage.getItem('juego') || '{}') || {}; } catch (e) { return {}; } }
  function apuntar(id, ok) {
    var d = datos(), r = d[id] || {ok:0, ko:0};
    r[ok ? 'ok' : 'ko']++; r.ult = ok ? 1 : 0; d[id] = r;
    try { localStorage.setItem('juego', JSON.stringify(d)); } catch (e) {}
  }
  // Primero los que fallaste la última vez, después los nuevos, después el resto.
  function elegir() {
    var d = datos();
    return JUEGO_ESC.map(function (e) {
      var r = d[e.id]; return {e:e, n:(r ? (r.ult ? 2 : 0) : 1) + Math.random() * 0.9};
    }).sort(function (a, b) { return a.n - b.n; }).slice(0, POR_VUELTA)
      .map(function (x) { return x.e; }).sort(function () { return Math.random() - 0.5; });
  }

  function nombre(o) {
    return o.t === 'tranvia' ? 'el tranvía' : (o.t === 'furgo' ? 'la furgoneta ' : 'el coche ') +
      (o.t === 'furgo' ? {rojo:'roja', amarillo:'amarilla'}[o.c] || o.c : o.c);
  }
  function May(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  // Por qué cedes tú (o por qué te ceden). Búlgaro del banco con su traducción.
  function razonCedo(o, r) {
    var n = May(nombre(o));
    if (r === 'derecha') return {t:n + ' viene por tu derecha y el cruce no tiene señales: pasa antes que tú.', l:'чл. 48', b:'от дясната ми страна', e:'a mi derecha'};
    if (r === 'giro') return {t:n + ' viene de frente y tú giras a la izquierda: el que gira a la izquierda cede.', l:'чл. 37, ал. 1', b:'завивам наляво', e:'giro a la izquierda'};
    if (r === 'tranvia') return {t:'El tranvía pasa antes que tú, aunque sea él quien gira y aunque lleves el rombo.', l:'чл. 48', b:'да пропусна трамвая', e:'dejar pasar al tranvía'};
    return {t:n + ' va por la vía con prioridad y tú no.' + (G.e.panel ? ' Míralo en el panel: el trazo grueso es la vía con prioridad.' : ''), l:'чл. 50, ал. 1', b:'пътя с предимство', e:'la vía con prioridad'};
  }
  function razonPaso() {
    var o, r, i;
    for (i = 0; i < G.otros.length; i++) {
      o = G.otros[i]; r = JUEGO.cede(o, G.yo, G.e.pp);
      if (r === 'prio') return {t:'Vas por la vía con prioridad: ' + nombre(o) + ' te cede.', l:'чл. 50, ал. 1', b:'път с предимство', e:'vía con prioridad'};
      if (r === 'derecha') return {t:'Tú vienes por la derecha de ' + nombre(o).replace(/^el /, '~') + ': te cede.', l:'чл. 48', b:'от дясната страна', e:'por la derecha'};
      if (r === 'giro') return {t:May(nombre(o)) + ' gira a su izquierda: es él quien cede.', l:'чл. 37, ал. 1', b:'завива наляво', e:'gira a la izquierda'};
    }
    return {t:'No venía nadie a quien ceder.', l:'', b:'', e:''};
  }
  function limpiar(t) { return t.replace('de ~', 'del ').replace(/(La furgoneta [a-z]+ gira a su izquierda: es) él/, '$1 ella'); }

  // ── Un cruce ──
  function cargar(i) {
    var e = G.lista[i], m = JUEGO.montar(e), F = JUEGO.L - JUEGO.LINEA;
    G.i = i; G.e = e; G.yo = m.yo; G.otros = m.otros;
    G.yo.s = 5; G.para = false; G.lento = 0; G.fin = false; G.suelta = false; G.quieto = 0; G.entro = false;
    G.otros.forEach(function (o) {
      o.lin = F - JUEGO.LARGO[o.t] / 2; o.s = o.lin - 14; o.v = 0;
      o.razon = JUEGO.cede(G.yo, o, e.pp);
      o.libre = JUEGO.libre(G.yo, o);                // cuándo deja de estorbarme
      o.espera = G.otros.filter(function (u) { return u !== o && JUEGO.cede(o, u, e.pp); })
        .map(function (u) { return {u:u, s:JUEGO.libre(o, u)}; });
      if (JUEGO.cede(o, G.yo, e.pp)) o.espera.push({u:G.yo, s:JUEGO.libre(o, G.yo)});
    });
    pintarCab();
  }
  function lejos(o) { var p = JUEGO.punto(o.b, o.g, o.s); return o.s < JUEGO.L ? -1 : Math.max(Math.abs(p.x), Math.abs(p.y)); }
  function debo() { return G.otros.filter(function (o) { return o.razon && o.s < o.libre; }); }

  function paso(dt) {
    var y = G.yo, e = G.e, F = JUEGO.L - JUEGO.LINEA, lin = F - JUEGO.LARGO.coche / 2, falta = lin - y.s;
    // tu coche: gas, freno o rodar
    var a = G.freno ? -8 : G.gas ? 4 : -0.7;
    y.v = Math.max(0, Math.min(VMAX, y.v + a * dt));
    if (y.s > lin - 2 && e.g !== 'R' && y.s < JUEGO.L + 14) y.v = Math.max(Math.min(y.v, 7), y.v - 14 * dt);  // en la curva, despacio
    G.otros.forEach(function (o) {                    // no te metas en el de delante
      if (y.s < JUEGO.L) return;
      var p = JUEGO.punto('S', y.g, y.s), q = JUEGO.punto(o.b, o.g, o.s), dx = q.x - p.x, dy = q.y - p.y;
      if (Math.hypot(dx, dy) < 5 + JUEGO.LARGO[o.t] / 2 && -dx * Math.sin(p.h) + dy * Math.cos(p.h) > 3 &&
          Math.abs(dx * Math.cos(p.h) + dy * Math.sin(p.h)) < 1.7) y.v = Math.min(y.v, o.v);
    });
    y.s += y.v * dt;
    // los demás
    if (falta < 10 || (falta < 34 && y.v < 0.5 && (G.quieto += dt) > 1)) G.suelta = true;
    G.otros.forEach(function (o) {
      var tope = o.lin - 14 * Math.max(0, Math.min(1, (falta - 16) / 26)), v = 9;
      if (G.suelta) tope = o.lin;
      if (G.suelta && o.espera.every(function (w) { return w.u.s > w.s; })) tope = 1e9;
      if (o.s > JUEGO.L + 8) v = 17;
      var obj = Math.min(v, Math.max(0, (tope - o.s) * 2.2));
      o.v += Math.max(-9 * dt, Math.min(9 * dt, obj - o.v));
      if (o.s < tope || tope > 1e8) o.s = Math.min(tope, o.s + Math.max(0, o.v) * dt);
    });
    if (G.fin) { if (lejos(y) >= 45) siguiente(); return; }
    // STOP: parado del todo cerca de la línea
    if (e.sen === 'stop' && y.v < 0.1 && falta < 6 && falta > -0.5 && !G.para) { G.para = true; }
    var d = debo();
    // pararse cuando te toca pasar
    if (!G.entro && y.v < 0.4 && falta < 12 && !d.length && (e.sen !== 'stop' || G.para)) {
      G.lento += dt;
      if (G.lento > 1.2) pista('Ya puedes pasar');
      if (G.lento > 4.5 && !G.cedio && e.sen !== 'stop') { fallo('duda'); return; }
    }
    if (d.length && falta < 12 && y.v < 0.4) G.cedio = true;
    if (!G.entro && falta <= -0.6) {
      G.entro = true;
      if (e.sen === 'stop' && !G.para) { fallo('stop'); return; }
      if (d.length) { fallo('ceder', d[0]); return; }
    }
    if (y.s > JUEGO.L + 7) acierto();
  }

  function acierto() {
    G.fin = true;
    if (G.res[G.i] === undefined) { G.res[G.i] = true; apuntar(G.e.id, true); }
    var ced = G.otros.filter(function (o) { return o.razon; })[0], r = ced ? razonCedo(ced, ced.razon) : razonPaso();
    if (G.e.sen === 'stop') r = {t:'Paraste en el STOP. ' + (G.otros.length ? r.t : 'Hay que parar siempre, aunque no venga nadie.'), b:'трябва да спра', e:'debo parar'};
    var c = $('jg-ok'); c.innerHTML = '<b>✅ Bien.</b> ' + esc(limpiar(r.t)) + (r.b ? '<div class="jg-bg">' + esc(r.b) + ' = ' + esc(r.e) + '</div>' : '');
    c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 5000);
    pintarCab();
  }

  function fallo(tipo, o) {
    if (G.res[G.i] === undefined) { G.res[G.i] = false; apuntar(G.e.id, false); }
    G.pausa = true; G.malo = o || null; G.gas = G.freno = false; G.yo.v = 0;
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
    var t, r;
    if (tipo === 'stop') { t = 'No paraste en el STOP'; r = {t:'Con STOP te detienes siempre antes de la línea, con el coche quieto, aunque no venga nadie. Después cedes a quien le toque.', l:'', b:'трябва да спра', e:'debo parar'}; }
    else if (tipo === 'duda') { t = 'Te tocaba pasar a ti'; r = razonPaso(); }
    else { t = 'Tenías que dejar pasar ' + nombre(o).replace(/^el /, 'al ').replace(/^la /, 'a la '); r = razonCedo(o, o.razon); }
    pintarCab(); $('jg-ok').style.display = 'none'; dibujar();
    panel('<div class="jg-t" style="color:#f87171">❌ ' + esc(t) + '</div><div class="jg-p">' + esc(limpiar(r.t)) + (r.l ? ' <span style="color:var(--fg2)">(' + esc(r.l) + ')</span>' : '') + '</div>' +
      (r.b ? '<div class="jg-bg">' + esc(r.b) + ' = ' + esc(r.e) + '</div>' : '') +
      '<button class="jg-b" onclick="JUEGO_UI.repetir()">🔄 Repetir este cruce</button>' +
      '<button class="jg-b jg-b2" onclick="JUEGO_UI.saltar()">Seguir al siguiente</button>');
  }
  function repetir() { G.yo.v = 0; var v = 8; cerrar(); cargar(G.i); G.yo.s = 25; G.yo.v = v; G.cedio = false; sigue(); }
  function saltar() { cerrar(); siguiente(); if (G && !G.acabado) { G.yo.v = 8; sigue(); } }
  function siguiente() {
    if (G.i + 1 >= G.lista.length) { final(); return; }
    var v = G.yo.v; G.cedio = false; cargar(G.i + 1); G.yo.v = v;
  }

  function final() {
    G.acabado = true; G.pausa = true; $('jg-ok').style.display = 'none';
    var n = G.res.filter(Boolean).length, N = G.lista.length;
    panel('<div class="jg-t">🏁 ' + n + ' de ' + N + ' a la primera</div>' +
      '<div class="jg-p">' + G.res.map(function (r) { return r ? '✅' : '❌'; }).join(' ') + '</div>' +
      '<div class="jg-p">Ahora, los mismos cruces como salen en el examen: ' + _ids().length + ' preguntas reales, primero las que fallaste.</div>' +
      '<button class="jg-b" onclick="JUEGO_UI.examen()">📋 Ver las preguntas reales</button>' +
      '<button class="jg-b jg-b2" onclick="JUEGO_UI.empezar()">🚗 Otra vuelta</button>');
  }
  function _ids() {
    var m = [], b = [];
    G.lista.forEach(function (e, i) { (G.res[i] ? b : m).push(e.id); });
    return m.concat(b).slice(0, 5);
  }
  // Única vía al banco desde aquí. Igual que «Las 10 de hoy», se salta el
  // candado de lectura: son cinco preguntas, con la traducción a la vista.
  function examen() {
    var qs = _ids().map(function (i) { return ALL_MAP[i]; }).filter(Boolean);
    parar(); begin({mode:'juego', diez:_DIEZ_LLAVE, title:'Cruces: preguntas reales', sub:'', qs:qs, explain:true, sinFiltro:true});
  }

  // ── Pantalla ──
  function panel(h) { var p = $('jg-panel'); p.innerHTML = '<div class="jg-caja">' + h + '</div>'; p.style.display = 'flex'; }
  function cerrar() { $('jg-panel').style.display = 'none'; G.pausa = false; G.malo = null; }
  function pista(t) { var c = $('jg-ok'); if (c.style.display === 'block') return; c.textContent = '👉 ' + t; c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 1500); }
  function pintarCab() {
    var t = {R:'⬆️ Sigue recto', D:'➡️ Gira a la derecha', I:'⬅️ Gira a la izquierda'}[G.e.g];
    $('jg-orden').textContent = t;
    $('jg-num').textContent = 'Cruce ' + (G.i + 1) + ' de ' + G.lista.length + '  ' + G.res.map(function (r) { return r ? '✅' : '❌'; }).join('');
  }
  // ── Dibujo. Mundo en metros; la cámara sigue a tu coche y mira hacia donde vas.
  // Casas, árboles y rayas se repiten cada 15 m para que el paso de un cruce
  // al siguiente (de +45 m a -75 m) no se note.
  function rect(x, y, w, h, c) { cx.fillStyle = c; cx.fillRect(x - w / 2, y - h / 2, w, h); }
  function redondo(x, y, w, h, r, c) {
    cx.fillStyle = c; cx.beginPath(); x -= w / 2; y -= h / 2;
    cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); cx.fill();
  }
  var CASAS = ['#475569', '#7c5c4a', '#5b6b52', '#64748b'];
  function brazo(k, hay) {
    cx.save(); cx.rotate(k * Math.PI / 2);          // dibuja el brazo que va hacia abajo (-y)
    var i, d;
    if (hay) {
      rect(0, -65, 10, 118, '#9ca3af');             // acera
      rect(0, -65, 7.4, 130, '#374151');            // calzada
      for (d = 10; d < 125; d += 5) rect(0, -d - 2.5 + 1, 0.15, 2, '#e5e7eb');
      rect(1.75, -JUEGO.LINEA + 0.4, 3.3, 0.4, '#e5e7eb');
    }
    for (i = 0; i < 7; i++) {
      d = 22.5 + 15 * i; var c = CASAS[(Math.abs(2 * i - 5) >> 1) % 4];
      [-1, 1].forEach(function (l) {
        redondo(l * 13.5, -d, 10, 11, 0.8, c); redondo(l * 13.5, -d, 7.6, 8.6, 0.5, 'rgba(255,255,255,.10)');
        if (i) { cx.fillStyle = '#15803d'; cx.beginPath(); cx.arc(l * 6.6, -15 * (i + 1), 1.25, 0, 7); cx.fill(); }
      });
    }
    cx.restore();
  }
  function flechaGiro(o, w, l, t) {                 // intermitentes
    if (o.g === 'R' || (t % 800) > 450) return;
    var x = (o.g === 'I' ? -1 : 1) * w / 2;
    cx.fillStyle = '#fbbf24';
    [-1, 1].forEach(function (k) { cx.beginPath(); cx.arc(x, k * (l / 2 - 0.45), 0.42, 0, 7); cx.fill(); });
  }
  function coche(o, t) {
    var d = Math.max(Math.abs(JUEGO.punto(o.b, o.g, o.s).x), Math.abs(JUEGO.punto(o.b, o.g, o.s).y));
    if (!o.yo && o.s > JUEGO.L) cx.globalAlpha = Math.max(0, Math.min(1, (42 - d) / 12));
    var trozos = o.t === 'tranvia' ? [3.6, -3.6] : [0], w = {coche:1.9, furgo:2.1, tranvia:2.4}[o.t], l = o.t === 'tranvia' ? 6.8 : JUEGO.LARGO[o.t];
    trozos.forEach(function (z, n) {
      var p = JUEGO.punto(o.b, o.g, o.s + z);
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.h);
      redondo(0.15, -0.15, w + 0.2, l + 0.2, 0.6, 'rgba(0,0,0,.35)');
      if (G.malo === o) { cx.strokeStyle = '#fff'; cx.lineWidth = 0.35; cx.strokeRect(-w / 2 - 0.5, -l / 2 - 0.5, w + 1, l + 1); }
      redondo(0, 0, w, l, o.t === 'tranvia' ? 0.3 : 0.55, COL[o.c]);
      if (o.t === 'tranvia') { redondo(0, 0, w - 0.7, l - 0.8, 0.2, '#fed7aa'); rect(0, 0, 0.2, l - 1.6, '#7c2d12'); if (!n) rect(0, l / 2 - 0.45, w - 0.5, 0.5, '#0f172a'); }
      else if (o.t === 'furgo') { rect(0, l / 2 - 1, w - 0.4, 0.7, '#0f172a'); redondo(0, -0.7, w - 0.4, l - 2.2, 0.2, 'rgba(255,255,255,.25)'); }
      else { rect(0, 0.75, w - 0.45, 0.75, '#0f172a'); rect(0, -1.35, w - 0.45, 0.5, '#0f172a'); redondo(0, -0.3, w - 0.5, 1.4, 0.25, 'rgba(255,255,255,.25)'); }
      if (o.yo && G.freno) { rect(-0.65, -l / 2 + 0.1, 0.5, 0.25, '#ff2020'); rect(0.65, -l / 2 + 0.1, 0.5, 0.25, '#ff2020'); }
      flechaGiro(o, w, l, t); cx.restore();
    });
    cx.globalAlpha = 1;
  }
  function vias() {
    G.otros.forEach(function (o) {
      if (o.t !== 'tranvia') return;
      [-0.7, 0.7].forEach(function (k) {
        cx.beginPath(); cx.strokeStyle = '#cbd5e1'; cx.lineWidth = 0.14;
        for (var s = JUEGO.L - 33; s < JUEGO.L + 33; s += 0.7) { var p = JUEGO.punto(o.b, o.g, s); cx.lineTo(p.x + k * Math.cos(p.h), p.y + k * Math.sin(p.h)); }
        cx.stroke();
      });
    });
  }
  // Señales. c: contexto, en píxeles, centrada en (x,y), de lado a.
  function poli(c, pts, x, y, a) { c.beginPath(); pts.forEach(function (p) { c.lineTo(x + p[0] * a, y + p[1] * a); }); c.closePath(); }
  function senal(c, tipo, x, y, a) {
    var T = [[-0.5, -0.43], [0.5, -0.43], [0, 0.45]], R = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]], O = [], i;
    c.lineJoin = 'round';
    if (tipo === 'ceda') { poli(c, T, x, y, a); c.fillStyle = '#dc2626'; c.fill(); poli(c, T, x, y - a * 0.04, a * 0.62); c.fillStyle = '#fff'; c.fill(); }
    if (tipo === 'rombo') { poli(c, R, x, y, a); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = Math.max(1, a * 0.03); c.stroke(); poli(c, R, x, y, a * 0.68); c.fillStyle = '#facc15'; c.fill(); c.stroke(); }
    if (tipo === 'stop') {
      for (i = 0; i < 8; i++) O.push([0.5 * Math.cos(Math.PI / 8 + i * Math.PI / 4), 0.5 * Math.sin(Math.PI / 8 + i * Math.PI / 4)]);
      poli(c, O, x, y, a); c.fillStyle = '#fff'; c.fill(); poli(c, O, x, y, a * 0.92); c.fillStyle = '#dc2626'; c.fill();
      c.fillStyle = '#fff'; c.font = '800 ' + a * 0.28 + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', x, y);
    }
  }
  function placa(c, pp, x, y, a) {                  // trazo grueso = vía con prioridad
    var P = {S:[0, 1], E:[1, 0], N:[0, -1], O:[-1, 0]}, k;
    c.fillStyle = '#fff'; c.fillRect(x - a / 2, y - a / 2, a, a); c.strokeStyle = '#111'; c.lineWidth = 1; c.strokeRect(x - a / 2, y - a / 2, a, a);
    ['S', 'E', 'N', 'O'].forEach(function (b) {
      if (pp.indexOf(b) >= 0) return;
      c.beginPath(); c.lineWidth = a * 0.07; c.moveTo(x + P[b][0] * a * 0.12, y + P[b][1] * a * 0.12); c.lineTo(x + P[b][0] * a * 0.4, y + P[b][1] * a * 0.4); c.stroke();
    });
    c.beginPath(); c.lineWidth = a * 0.18; c.lineJoin = 'round'; k = P[pp[0]]; c.moveTo(x + k[0] * a * 0.4, y + k[1] * a * 0.4); c.lineTo(x, y); k = P[pp[1]]; c.lineTo(x + k[0] * a * 0.4, y + k[1] * a * 0.4); c.stroke();
  }
  function dibujar() {
    var t = Date.now(), p = JUEGO.punto('S', G.yo.g, G.yo.s), e = G.e;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W !== cv.clientWidth || H !== cv.clientHeight) { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
    Z = Math.max(W / AVISTA, H / 62);
    var py = H * (G.malo ? 0.52 : G.pausa && G.res.length ? 0.45 : 0.76);   // al fallar, sube para que el panel no tape
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#4d7c4a'; cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(W / 2, py); cx.scale(Z, -Z); cx.rotate(-p.h); cx.translate(-p.x, -p.y);
    ['S', 'E', 'N', 'O'].forEach(function (b, k) { brazo(k, e.sin !== b); });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
      cx.fillStyle = '#9ca3af'; cx.beginPath(); cx.moveTo(q[0] * 3.7, q[1] * 3.7); cx.lineTo(q[0] * 8.4, q[1] * 3.7); cx.lineTo(q[0] * 8.4, q[1] * 5);
      cx.arcTo(q[0] * 5, q[1] * 5, q[0] * 5, q[1] * 8.4, 3.2); cx.lineTo(q[0] * 5, q[1] * 8.4); cx.lineTo(q[0] * 3.7, q[1] * 8.4); cx.closePath(); cx.fill();
    });
    // calzada del cruce con las esquinas redondeadas
    rect(0, 0, 7.4, 14.2, '#374151'); rect(0, 0, 14.2, 7.4, '#374151');
    cx.fillStyle = '#374151';
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
      cx.beginPath(); cx.moveTo(q[0] * 3.6, q[1] * 3.6); cx.lineTo(q[0] * 7.1, q[1] * 3.6); cx.arcTo(q[0] * 3.7, q[1] * 3.7, q[0] * 3.6, q[1] * 7.1, 3.3); cx.closePath(); cx.fill();
    });
    if (e.sin === 'N') { rect(0, 5.4, 14, 3.4, '#9ca3af'); rect(0, 14, 14, 14, '#4d7c4a'); redondo(0, 15, 12, 11, 0.8, CASAS[1]); }
    vias();
    G.otros.forEach(function (o) { coche(o, t); }); coche(G.yo, t);
    cx.restore();
    // tu señal, de pie en su esquina, y grande arriba a la derecha
    if (e.sen) {
      var a = -p.h, X = 6.6 - p.x, Y = -9.2 - p.y, sx = W / 2 + (X * Math.cos(a) - Y * Math.sin(a)) * Z, sy = py - (X * Math.sin(a) + Y * Math.cos(a)) * Z;
      cx.fillStyle = '#e5e7eb'; cx.fillRect(sx - 1, sy, 2, Z * 2.4); senal(cx, e.sen, sx, sy, Z * 3);
      var m = $('jg-sen'), c = m.getContext('2d'); c.clearRect(0, 0, 84, 150);
      if (G.yo.s > 28 && G.yo.s < JUEGO.L) { senal(c, e.sen, 42, 40, 72); if (e.panel) placa(c, e.pp, 42, 112, 58); }
    } else $('jg-sen').getContext('2d').clearRect(0, 0, 84, 150);
    $('jg-vel').textContent = Math.round(G.yo.v * 3.6);
  }

  var ant = 0;
  function bucle(t) {
    raf = 0;
    if (!G || G.pausa) return;
    if (!$('s-juego').classList.contains('active')) { G.gas = G.freno = false; return; }
    var dt = Math.min(0.05, (t - ant) / 1000 || 0.016); ant = t;
    paso(dt); if (G.acabado || G.pausa) return;
    dibujar(); raf = requestAnimationFrame(bucle);
  }
  function sigue() { if (!raf) { ant = performance.now(); raf = requestAnimationFrame(bucle); } }
  function parar() { if (raf) cancelAnimationFrame(raf); raf = 0; if (G) G.pausa = true; }

  function pedal(id, q) {
    var b = $(id);
    b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch (x) {} if (G) G[q] = true; b.classList.add('on'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { if (G) G[q] = false; b.classList.remove('on'); }); });
    b.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  }
  var listo = false;
  function preparar() {
    if (listo) return; listo = true;
    cv = $('jg-cv'); cx = cv.getContext('2d'); pedal('jg-gas', 'gas'); pedal('jg-freno', 'freno');
    [['keydown', true], ['keyup', false]].forEach(function (k) {
      document.addEventListener(k[0], function (ev) {
        if (!G || !$('s-juego').classList.contains('active')) return;
        if (ev.key === 'ArrowUp') { G.gas = k[1]; ev.preventDefault(); } if (ev.key === 'ArrowDown') { G.freno = k[1]; ev.preventDefault(); }
      });
    });
  }
  function empezar(lista) {
    G = {lista: lista && lista.length ? lista : elegir(), res:[], gas:false, freno:false};
    clearTimeout(G.tOk); $('jg-ok').style.display = 'none';
    cargar(0); G.yo.v = 6; cerrar(); sigue();
  }
  function abrir() {
    show('s-juego'); preparar(); parar();
    G = {lista:[JUEGO_ESC[0]], res:[], pausa:true}; cargar(0); G.yo.s = 48; dibujar();
    var d = datos(), n = JUEGO_ESC.filter(function (e) { return d[e.id] && d[e.id].ult; }).length;
    panel('<div class="jg-t">🚗 Cruces: ¿quién pasa primero?</div>' +
      '<div class="jg-p"><b>GAS</b> y <b>FRENO</b> se mantienen pulsados. El volante gira solo; arriba pone hacia dónde vas.</div>' +
      '<div class="jg-p">En cada cruce decide: si le toca a otro, frena antes de la línea y espera. Si te toca a ti, pasa sin pararte. En STOP, para siempre.</div>' +
      '<div class="jg-p" style="color:var(--fg2)">8 cruces por vuelta, copiados de preguntas del banco. Resueltos: ' + n + ' de ' + JUEGO_ESC.length + '.</div>' +
      '<button class="jg-b" onclick="JUEGO_UI.empezar()">▶️ Conducir</button>');
  }
  return {abrir:abrir, empezar:empezar, repetir:repetir, saltar:saltar, examen:examen, elegir:elegir,
          estado:function () { return G; }, paso:paso, dibujar:dibujar, parar:parar};
})();
if (typeof window !== 'undefined') { window.JUEGO_UI = JUEGO_UI; window.openJuego = JUEGO_UI.abrir; }
if (typeof module !== 'undefined') module.exports = {JUEGO:JUEGO, ESC:JUEGO_ESC};
