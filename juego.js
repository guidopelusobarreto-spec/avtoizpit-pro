// ═══════════════════════════════════════════════════════════════════
// JUEGO «CONDUCIR» — motor y nivel 1 (prioridad en cruces).
// Los demás niveles están en juego-niveles.js.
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
  {id:6552, g:'D', pp:'SO', sen:'rombo', panel:1, v:[['O','R','furgo','rojo'],['E','I','furgo','azul'],['N','R','coche','amarillo']], c:[]},
  // el bucle de tres (pre: pregunta antes de cruzar)
  {id:6546, g:'I', pp:null, pre:1, v:[['N','R','coche','rojo'],['O','R','furgo','azul']], c:[]},
  {id:6550, g:'I', pp:null, pre:1, v:[['N','R','coche','rojo'],['O','R','furgo','azul']], c:[]},
  {id:6543, g:'I', pp:null, pre:1, v:[['N','R','coche','rojo'],['O','R','coche','azul']], c:[]},
  {id:6576, g:'R', pp:null, pre:1, v:[['N','I','coche','rojo'],['E','R','camion','azul']], c:[0,1]},
  // se le parecen, pero NO son bucle
  {id:6555, g:'I', pp:null, pre:1, v:[['O','I','furgo','azul'],['E','R','furgo','rojo']], c:[1]},
  {id:6565, g:'I', pp:null, pre:1, v:[['N','R','coche','azul'],['E','R','furgo','rojo']], c:[0,1]},
  {id:6567, g:'R', pp:null, pre:1, v:[['O','R','furgo','azul'],['N','I','coche','rojo']], c:[]},
  {id:6571, g:'R', pp:null, pre:1, v:[['O','I','coche','rojo'],['E','D','furgo','azul']], c:[1]}
];

var JUEGO = (function () {
  var L = 80;                       // metros de cada brazo hasta el centro
  var LINEA = 8;                    // línea de detención, desde el centro
  var ORDEN = ['S', 'E', 'N', 'O']; // cada brazo, 90° más en antihorario
  var LARGO = {coche:4.4, furgo:5, tranvia:14, bus:11, camion:8, moto:2.2, sidecar:2.2, bici:1.8, tractor:3.6, ambul:5.2, bomb:7.5};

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
    if (!!A.sir !== !!B.sir) return B.sir ? 'especial' : '';    // чл. 91
    var ma = !pp || pp.indexOf(A.b) >= 0, mb = !pp || pp.indexOf(B.b) >= 0;
    if (ma !== mb) return ma ? '' : 'prio';                    // чл. 50, ал. 1
    var ta = A.t === 'tranvia', tb = B.t === 'tranvia';
    if (ta !== tb) return tb ? 'tranvia' : '';                 // чл. 48
    var dif = (ORDEN.indexOf(B.b) - ORDEN.indexOf(A.b) + 4) % 4;
    if (dif === 1) return 'derecha';                           // чл. 48
    if (dif === 2 && A.g === 'I' && B.g !== 'I') return 'giro';// чл. 37, ал. 1
    return '';
  }

  // EL BUCLE (заклещване): vías iguales y tres vehículos. T gira a la izquierda,
  // O le viene de frente y X llega por la izquierda de T: cada uno cede al otro.
  // La ley no lo desempata. El BANCO (6543, 6546, 6550, 6576) hace pasar primero a T.
  function bucle(q, pp) {
    if (pp || q.length !== 3) return null;
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      if (i === j) continue; var T = q[i], O = q[j], X = q[3 - i - j];
      if (cede(T, O, pp) === 'giro' && cede(O, X, pp) === 'derecha' && cede(X, T, pp) === 'derecha') return {T:T, O:O, X:X};
    }
    return null;
  }
  // Como cede(), pero con el bucle resuelto: T, después X, después O.
  function pasa(A, B, pp, bu) {
    if (bu && A === bu.T) return '';
    if (bu && A === bu.O && B === bu.T) return 'bucle';
    return cede(A, B, pp);
  }
  function montar(e) {
    var yo = {b:'S', g:e.g, t:'coche', c:'verde', yo:true};
    var otros = e.v.map(function (v) { return {b:v[0], g:v[1], t:v[2], c:v[3], sir:v[4] === 'sirena'}; });
    return {yo:yo, otros:otros};
  }

  return {L:L, LINEA:LINEA, LARGO:LARGO, punto:punto, libre:libre, cede:cede, bucle:bucle, pasa:pasa, montar:montar};
})();

// ── PARTE 2: conducir ─────────────────────────────────────────────
// Cada tipo de escena se registra en JUEGO_K con estas piezas:
//   cargar(G)     prepara la escena; deja en G.lin las líneas que se cruzan:
//                 {s, para (hay que detenerse), bloq() → null o el motivo}
//   mover(G, dt)  mueve a los demás         vigila(G, dt) → fallo o null
//   suelo(G) / encima(G)  dibujo            bien(G) → explicación al acertar
// Un motivo es {t:título, r:{t:texto, l:artículo, b:búlgaro, e:español}, malo}.
var JUEGO_K = {};
var JUEGO_NIVELES = [{t:'Cruces', i:'✖️', d:'Quién pasa primero'}];
JUEGO_ESC.forEach(function (e) { e.k = 'cruce'; e.n = 0; });

var JUEGO_UI = (function () {
  var VMAX = 50 / 3.6, AVISTA = 40, L = JUEGO.L;
  var COL = {verde:'#22c55e', rojo:'#ef4444', azul:'#3b82f6', amarillo:'#facc15', naranja:'#f97316', gris:'#94a3b8', blanco:'#f1f5f9', morado:'#a78bfa'};
  var G = null, raf = 0, cv, cx, W, H, Z;
  function $(i) { return document.getElementById(i); }

  // ── Progreso propio: aciertos y fallos de cada escena ──
  function datos() { try { return JSON.parse(localStorage.getItem('juego') || '{}') || {}; } catch (e) { return {}; } }
  function apuntar(id, ok) {
    if (!id) return;                                  // los sucesos del viaje van con las preguntas
    var d = datos(), r = d[id] || {ok:0, ko:0};
    r[ok ? 'ok' : 'ko']++; r.ult = ok ? 1 : 0; d[id] = r;
    try { localStorage.setItem('juego', JSON.stringify(d)); } catch (e) {}
  }
  function deNivel(n) { return JUEGO_ESC.filter(function (e) { return n === 'ciudad' || e.n === n; }); }
  function falladas() { var d = datos(); return JUEGO_ESC.filter(function (e) { return d[e.id] && !d[e.id].ult; }); }
  // Primero lo que fallaste la última vez, después lo nuevo, después el resto.
  function elegir(n) {
    if (n === 'bucle') return JUEGO_TRES.vuelta();
    var d = datos(), cuantas = n === 'ciudad' ? 12 : 8, base = n === 'fallos' ? falladas() : deNivel(n), sale;
    sale = base.map(function (e) { var r = d[e.id]; return {e:e, n:(r ? (r.ult ? 2 : 0) : 1) + Math.random() * 0.9}; })
      .sort(function (a, b) { return a.n - b.n; });
    if (n === 'ciudad') {                            // mezcla: que no se repita el mismo nivel
      var cu = {}; sale.forEach(function (x) { cu[x.e.n] = (cu[x.e.n] || 0) + 1; x.n = cu[x.e.n]; });
      sale.sort(function (a, b) { return a.n - b.n; });
    }
    sale = sale.slice(0, cuantas).map(function (x) { return x.e; });
    for (var i = sale.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = sale[i]; sale[i] = sale[k]; sale[k] = t; }
    return sale;
  }

  // ── Sonido (se puede quitar) ──
  var au = null;
  function mudo() { return localStorage.getItem('juego_mudo') === '1'; }
  function pip(notas) {
    if (mudo()) return;
    try {
      au = au || new (window.AudioContext || window.webkitAudioContext)();
      if (au.state === 'suspended') au.resume();
      notas.forEach(function (n) {
        var o = au.createOscillator(), g = au.createGain(), t = au.currentTime + n[1];
        o.frequency.value = n[0]; o.type = n[3] || 'sine'; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + n[2]);
        o.connect(g); g.connect(au.destination); o.start(t); o.stop(t + n[2]);
      });
    } catch (e) {}
  }
  function sonido() { try { localStorage.setItem('juego_mudo', mudo() ? '0' : '1'); } catch (e) {} $('jg-son').textContent = mudo() ? '🔇' : '🔊'; }

  function May(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  // ── Una escena ──
  function cargar(i) {
    var e = G.lista[i], m = JUEGO.montar(Object.assign({v:[], g:'R'}, e));
    G.i = i; G.e = e; G.K = JUEGO_K[e.k]; G.yo = m.yo; G.otros = m.otros; G.act = []; G.pea = [];
    G.yo.s = 5; G.yo.dx = 0; G.lin = []; G.meta = L + 7; G.sale = 45; G.vmax = VMAX; G.brazos = 'SENO'; G.orden = null;
    G.fin = false; G.lento = 0; G.cedio = false; G.t = 0; G.hud = []; G.poste = null; G.verhasta = 0; G.campo = false; G.larga = false; G.flash = 0; G.tope = 0; G.luz = G.ag = null; G.zonas = null; G.botones = []; G.sube = false; G.quedan = null; G.otraId = 0;
    G.K.cargar(G); pintarCab(); pintarBotones(); guardar();
  }
  function lejos() { var p = JUEGO.punto('S', G.yo.g, G.yo.s); return G.yo.s < L ? -1 : Math.max(Math.abs(p.x), Math.abs(p.y)); }
  // dónde está un vehículo: por su recorrido (otros) o suelto (act)
  function sitio(o, z) {
    if (o.b) { var p = JUEGO.punto(o.b, o.g, o.s + (z || 0)); if (o.dx) { p.x += o.dx * Math.cos(p.h); p.y += o.dx * Math.sin(p.h); } return p; }
    return {x:o.x - (z || 0) * Math.sin(o.h || 0), y:o.y + (z || 0) * Math.cos(o.h || 0), h:o.h || 0};
  }

  function paso(dt) {
    var y = G.yo, K = G.K, ln = G.lin.filter(function (l) { return !l.hecho; })[0], falta = ln ? ln.s - y.s : 99;
    G.t += dt;
    var a = G.freno ? -8 : G.gas ? 4 : -0.7, v0 = y.v;
    y.v = Math.max(0, y.v + a * dt);
    if (y.v > G.vmax) y.v = Math.max(G.vmax, v0 - 10 * dt);
    if (y.g !== 'R' && y.s > L - 13 && y.s < L + 14) y.v = Math.max(Math.min(y.v, 7), y.v - 14 * dt);   // en la curva, despacio
    if (G.tope) y.v = Math.min(y.v, Math.max(0, Math.sqrt(2 * 7 * Math.max(0, G.tope - y.s))));
    var p = sitio(y);
    G.otros.concat(G.act).forEach(function (o) {      // no te metas en el de delante
      if (o.nada || (o.b && y.s < L)) return;
      var q = sitio(o), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), lib = d - 2.2 - JUEGO.LARGO[o.t] / 2;
      if (lib < 12 && -dx * Math.sin(p.h) + dy * Math.cos(p.h) > 2 && Math.abs(dx * Math.cos(p.h) + dy * Math.sin(p.h)) < 1.7)
        y.v = Math.min(y.v, (o.v || 0) + Math.max(0, lib - 2) * 1.2);
    });
    y.s += y.v * dt;
    G.pea.forEach(function (q) { andar(q, dt); });
    K.mover && K.mover(G, dt, falta);
    if (G.fin) { if (lejos() >= G.sale) siguiente(); return; }
    var mal = K.vigila && K.vigila(G, dt); if (mal) { fallo(mal); return; }
    if (ln) {
      if (y.v < 0.4 && falta < 12) ln.espera = (ln.espera || 0) + dt;
      if (ln.para && !ln.parado && y.v < 0.1 && falta < 6 && falta > -0.5) ln.parado = true;
      var b = ln.para && !ln.parado ? ln.para : ln.bloq ? ln.bloq() : null;
      if (b && y.v < 0.4 && falta < 12) G.cedio = true;
      if (!b && y.v < 0.4 && falta < 12 && !G.tope) {  // pararse cuando te toca pasar
        G.lento += dt;
        if (G.lento > 1.2) pista('Ya puedes pasar');
        if (G.lento > 4.5 && !G.cedio && !ln.para && !ln.paciencia) { fallo({t:'Te tocaba pasar a ti', r:K.bien(G)}); return; }
      }
      if (falta <= -0.6) { ln.hecho = true; G.lento = 0; if (b) { fallo(b); return; } }
    } else if (y.s > G.meta && !(K.falta && K.falta(G))) acierto();
  }
  // Peatón que cruza: eje 'x' o 'y', c = dónde va, dir, carril = por dónde pasas tú.
  function andar(q, dt) {
    if (q.est === 1) { q.c += q.dir * q.v * dt; if (q.dir * q.c > (q.hasta || 5.6)) q.est = 2; }
  }
  function estorba(q) { return q.est === 1 && q.dir * (q.c - q.carril) < 2; }

  function acierto() {
    G.fin = true; pip([[660, 0, 0.12], [880, 0.1, 0.18]]);
    if (G.res[G.i] === undefined) { G.res[G.i] = G.K.acierto ? G.K.acierto(G) : true; apuntar(G.e.id, true); } guardar();
    var r = G.K.bien(G), c = $('jg-ok');
    c.innerHTML = '<b>' + (G.res[G.i] || !G.K.acierto ? '✅ Bien.' : '➡️') + '</b> ' + esc(r.t) + (r.b ? '<div class="jg-bg">' + esc(r.b) + ' = ' + esc(r.e) + '</div>' : '');
    c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 5000);
    pintarCab(); pintarBotones();
  }
  function fallo(m) {
    if (G.res[G.i] === undefined) { G.res[G.i] = false; apuntar(G.e.id, false); } guardar();
    if (G.vida && G.e.k === 'aparca' && m.t.indexOf('Aquí no') === 0) JUEGO_VIDA.multar('Mal aparcado', /[cxb]/.test(m.z || '') ? 51.13 : 25.56, 'agente', 'чл. 183');
    G.pausa = true; G.malo = m.malo || null; G.caido = true; G.gas = G.freno = false; G.yo.v = 0;
    pip([[220, 0, 0.18, 'square'], [165, 0.16, 0.3, 'square']]);
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
    var r = m.r;
    pintarCab(); $('jg-ok').style.display = 'none'; dibujar();
    panel('<div class="jg-t" style="color:#f87171">❌ ' + esc(m.t) + '</div><div class="jg-p">' + esc(r.t) + (r.l ? ' <span style="color:var(--fg2)">(' + esc(r.l) + ')</span>' : '') + '</div>' +
      (r.b ? '<div class="jg-bg">' + esc(r.b) + ' = ' + esc(r.e) + '</div>' : '') +
      '<button class="jg-b" onclick="JUEGO_UI.repetir()">🔄 Repetir</button>' +
      '<button class="jg-b jg-b2" onclick="JUEGO_UI.saltar()">Seguir</button>');
  }
  function repetir() { cerrar(); cargar(G.i); G.yo.s = 25; G.yo.v = 8; sigue(); }
  function saltar() { cerrar(); siguiente(); if (G && !G.acabado) { G.yo.v = 8; sigue(); } }
  function siguiente() {
    if (G.i + 1 >= G.lista.length) { final(); return; }
    var v = G.yo.v; G.casa += 1 + (30 + G.sale) / 15; cargar(G.i + 1); G.yo.v = v;
  }
  function final() {
    olvidar(hueco()); G.acabado = true; G.pausa = true; $('jg-ok').style.display = 'none'; pintarBotones(true);
    var n = G.res.filter(Boolean).length, N = G.lista.length, q = _ids().length;
    if (G.recupera) { JUEGO_VIDA.recuperado(); return; }
    if (G.vida) { JUEGO_VIDA.fin(G); return; }
    if (G.viaje !== undefined) { finViaje(n, N); return; }
    if (n === N) pip([[523, 0, 0.15], [659, 0.13, 0.15], [784, 0.26, 0.15], [1047, 0.39, 0.35]]);
    panel('<div class="jg-t">' + (n === N ? '🏆' : '🏁') + ' ' + n + ' de ' + N + ' a la primera</div>' +
      '<div class="jg-p">' + G.res.map(function (r) { return r ? '✅' : '❌'; }).join(' ') + '</div>' +
      '<div class="jg-p">Ahora, lo mismo como sale en el examen: ' + (q === 1 ? '1 pregunta real' : q + ' preguntas reales') + ', primero lo que fallaste.</div>' +
      '<button class="jg-b" onclick="JUEGO_UI.examen()">📋 Ver las preguntas reales</button>' +
      '<button class="jg-b jg-b2" onclick="JUEGO_UI.otra()">🚗 Otra vuelta</button>' +
      '<button class="jg-b jg-b2" onclick="JUEGO_UI.menu()">🗺️ Niveles</button>');
  }
  function finViaje(n, N) {
    var a = JUEGO_VIAJE.avance('todo'), b = G.buenas || 0, t = G.total || 0;
    panel('<div class="jg-t">' + (b === t ? '🏆' : '🏁') + ' Fin del viaje: ' + b + ' de ' + t + ' preguntas a la primera</div>' +
      '<div class="jg-p">' + G.res.map(function (r) { return r ? '✅' : '❌'; }).join(' ') + '</div>' +
      '<div class="jg-p">Llevas <b>' + a.n + ' de ' + a.t + '</b> preguntas del banco vistas. Lo que falles vuelve a salir en los próximos viajes.</div>' +
      '<button class="jg-b" onclick="JUEGO_VIAJE.otra()">🌍 Seguir viajando</button><button class="jg-b jg-b2" onclick="JUEGO_UI.menu()">🗺️ Menú</button>');
    try { BRAIN.fotoDelDia(ALL); } catch (e) {}
  }
  function _ids() {
    var m = [], b = [];
    G.lista.forEach(function (e, i) { (G.res[i] ? b : m).push(e.q || e.id); });
    return m.concat(b).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).slice(0, 5);
  }
  // Única vía al banco desde aquí:
  // son cinco preguntas, con la traducción a un toque.
  function examen() {
    var qs = _ids().map(function (i) { return ALL_MAP[i]; }).filter(Boolean);
    parar(); begin({mode:'juego', diez:true, title:'Del juego al examen', sub:'', qs:qs, explain:true, sinFiltro:true});
  }

  // ── Pantalla ──
  function panel(h) { var p = $('jg-panel'); p.innerHTML = '<div class="jg-caja">' + h + '</div>'; p.style.display = 'flex'; }
  function cerrar() { $('jg-panel').style.display = 'none'; G.pausa = false; G.malo = null; G.caido = false; }
  function pista(t) { var c = $('jg-ok'); if (c.style.display === 'block') return; c.textContent = '👉 ' + t; c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 1500); }
  function pintarCab() {
    $('jg-orden').style.visibility = G.sube ? 'hidden' : '';
    $('jg-orden').textContent = G.orden || {R:'⬆️ Sigue recto', D:'➡️ Gira a la derecha', I:'⬅️ Gira a la izquierda'}[G.yo.g];
    $('jg-num').textContent = (G.i + 1) + ' de ' + G.lista.length + '  ' + (G.vida ? '· 💶 ' + JUEGO_VIDA.estado().dinero.toFixed(2).replace('.', ',') + ' €' : G.res.map(function (r) { return r ? '✅' : '❌'; }).join(''));
  }
  function pintarBotones(nada) {
    var c = $('jg-acc'), l = nada || G.fin ? [] : G.botones;
    c.innerHTML = l.map(function (b, i) { return '<button onclick="JUEGO_UI.accion(' + i + ')"' + (b.on ? ' class="on"' : '') + '>' + b.t + '</button>'; }).join('');
    c.style.display = l.length ? 'flex' : 'none';
  }
  function accion(i) { if (!G || G.pausa || G.fin) return; var m = G.botones[i] && G.botones[i].f(); if (m) fallo(m); else { pintarBotones(); pintarCab(); } }
  // ── Dibujo. Mundo en metros; la cámara sigue a tu coche y mira hacia donde vas.
  // Casas, árboles y rayas se repiten cada 15 m para que no se note el paso de
  // una escena a la siguiente (de +sale a -75 m).
  function rect(x, y, w, h, c) { cx.fillStyle = c; cx.fillRect(x - w / 2, y - h / 2, w, h); }
  function redondo(x, y, w, h, r, c) {
    cx.fillStyle = c; cx.beginPath(); x -= w / 2; y -= h / 2;
    cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); cx.fill();
  }
  function bola(x, y, r, c) { cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); }
  var CASAS = ['#475569', '#7c5c4a', '#5b6b52', '#64748b'];
  function brazo(k, b) {
    cx.save(); cx.rotate(k * Math.PI / 2);          // dibuja el brazo que va hacia abajo (-y)
    var i, d, hay = G.brazos.indexOf(b) >= 0, campo = G.campo, cruce = G.brazos.length > 2;
    if (hay) {
      for (d = cruce ? 10 : 0; d < 140; d += 5) rect(0, -d - 1.5, 0.15, 2, '#e5e7eb');
      if (cruce) rect(1.75, -JUEGO.LINEA + 0.4, 3.3, 0.4, '#e5e7eb');
    }
    if (hay || cruce) for (i = cruce ? 0 : -1; i < 9; i++) {
      d = 22.5 + 15 * i;
      var n = (G.casa || 0) + (b === 'S' ? -i : 1 + i), c = CASAS[((n % 4) + 4) % 4];
      [-1, 1].forEach(function (l) {
        if (campo) { bola(l * 9.5, -d, 2.1, '#3f6b3c'); bola(l * 15, -d - 5, 2.6, '#3b6438'); }
        else { redondo(l * 13.5, -d, 10, 11, 0.8, c); redondo(l * 13.5, -d, 7.6, 8.6, 0.5, 'rgba(255,255,255,.10)'); if (i > 0) bola(l * 6.6, -15 * (i + 1), 1.25, '#15803d'); }
      });
    }
    cx.restore();
  }
  function coche(o, t) {
    if (o.nada) return;
    var p0 = sitio(o), alfa = o.alfa === undefined ? 1 : o.alfa;
    if (o.b && !o.yo && o.s > L) alfa = Math.max(0, Math.min(1, (42 - Math.max(Math.abs(p0.x), Math.abs(p0.y))) / 12));
    if (alfa <= 0) return; cx.globalAlpha = alfa;
    var T = o.t, l = JUEGO.LARGO[T], w = {coche:1.9, furgo:2.1, tranvia:2.4, bus:2.4, camion:2.4, moto:0.8, sidecar:1.9, bici:0.6, tractor:1.9, ambul:2.1, bomb:2.4}[T];
    var trozos = T === 'tranvia' ? [3.6, -3.6] : [0]; if (T === 'tranvia') l = 6.8;
    var giro = o.inter || (o.g === 'I' ? 'I' : o.g === 'D' ? 'D' : ''), luz = (t % 800) < 450;
    trozos.forEach(function (z, n) {
      var p = sitio(o, z), vid = '#0f172a', cla = 'rgba(255,255,255,.25)';
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.h);
      if (G.malo === o) { cx.strokeStyle = '#fff'; cx.lineWidth = 0.35; cx.strokeRect(-w / 2 - 0.5, -l / 2 - 0.5, w + 1, l + 1); }
      if (T === 'moto' || T === 'bici' || T === 'sidecar') {
        cx.scale(1.45, 1.35);
        rect(0, 0, 0.32, l, '#111827'); if (T === 'sidecar') redondo(0.95, -0.1, 0.8, 1.5, 0.3, COL[o.c]);
        redondo(0, -0.1, 0.75, 0.7, 0.3, COL[o.c]); bola(0, 0.05, 0.3, T === 'bici' ? '#fde68a' : '#1f2937'); rect(0, l / 2 - 0.45, 0.9, 0.12, '#9ca3af');
      } else {
        redondo(0.15, -0.15, w + 0.2, l + 0.2, 0.6, 'rgba(0,0,0,.35)');
        redondo(0, 0, w, l, T === 'tranvia' ? 0.3 : 0.55, COL[o.c]);
        if (T === 'tranvia') { redondo(0, 0, w - 0.7, l - 0.8, 0.2, '#fed7aa'); rect(0, 0, 0.2, l - 1.6, '#7c2d12'); if (!n) rect(0, l / 2 - 0.45, w - 0.5, 0.5, vid); }
        else if (T === 'bus') { rect(0, l / 2 - 0.5, w - 0.4, 0.6, vid); redondo(0, -0.4, w - 0.6, l - 2.2, 0.2, cla); rect(0, 1.5, 1.1, 1.4, 'rgba(0,0,0,.25)'); rect(0, -2.5, 1.1, 1.4, 'rgba(0,0,0,.25)'); }
        else if (T === 'camion' || T === 'bomb') { rect(0, l / 2 - 0.6, w - 0.4, 0.6, vid); redondo(0, -0.9, w - 0.2, l - 2.3, 0.15, T === 'bomb' ? '#fca5a5' : '#e5e7eb'); if (T === 'bomb') { rect(-0.4, -0.9, 0.12, l - 3, '#6b7280'); rect(0.4, -0.9, 0.12, l - 3, '#6b7280'); } }
        else if (T === 'tractor') { rect(-0.85, -0.8, 0.5, 1.6, '#111827'); rect(0.85, -0.8, 0.5, 1.6, '#111827'); redondo(0, -0.7, 1.1, 1.2, 0.2, vid); }
        else if (T === 'furgo' || T === 'ambul') { rect(0, l / 2 - 1, w - 0.4, 0.7, vid); redondo(0, -0.7, w - 0.4, l - 2.2, 0.2, cla); if (T === 'ambul') { rect(0, -0.8, 1.2, 0.36, '#dc2626'); rect(0, -0.8, 0.36, 1.2, '#dc2626'); } }
        else { rect(0, 0.75, w - 0.45, 0.75, vid); rect(0, -1.35, w - 0.45, 0.5, vid); redondo(0, -0.3, w - 0.5, 1.4, 0.25, cla); }
      }
      if (o.sir) { var q = (t % 400) < 200; bola(-0.5, 0.9, 0.35, q ? '#3b82f6' : '#1e3a8a'); bola(0.5, 0.9, 0.35, q ? '#1e3a8a' : '#60a5fa'); if (q) { cx.globalAlpha = alfa * 0.25; bola(0, 0.9, 3.4, '#3b82f6'); cx.globalAlpha = alfa; } }
      if ((o.yo && G.freno) || o.frena) { rect(-0.65, -l / 2 + 0.1, 0.5, 0.25, '#ff2020'); rect(0.65, -l / 2 + 0.1, 0.5, 0.25, '#ff2020'); }
      if (giro && luz) [-1, 1].forEach(function (k) { bola((giro === 'I' ? -1 : 1) * w / 2, k * (l / 2 - 0.45), 0.42, '#fbbf24'); });
      cx.restore();
    });
    cx.globalAlpha = 1;
  }
  function persona(q, t) {
    var x = q.eje === 'y' ? q.fijo : q.c, y = q.eje === 'y' ? q.c : q.fijo; if (q.x) x = q.x; var k = q.nino ? 1.3 : 1.65, m = q.est === 1 ? Math.sin(t / 90) * 0.18 : 0;
    cx.save(); cx.translate(x, y); if (q.eje === 'y') cx.rotate(Math.PI / 2); cx.scale(k, k);
    if (G.malo === q) { cx.strokeStyle = '#fff'; cx.lineWidth = 0.25; cx.beginPath(); cx.arc(0, 0, 1.3, 0, 7); cx.stroke(); }
    rect(0.15 + m, 0.3, 0.45, 0.22, '#111827'); rect(0.15 - m, -0.3, 0.45, 0.22, '#111827');
    redondo(0, 0, 0.62, 1.25, 0.3, q.color || '#e11d48'); bola(0, 0, 0.34, q.nino ? '#92400e' : '#fcd9b6'); cx.restore();
  }
  function vias() {
    G.otros.forEach(function (o) {
      if (o.t !== 'tranvia') return;
      [-0.7, 0.7].forEach(function (k) {
        cx.beginPath(); cx.strokeStyle = '#cbd5e1'; cx.lineWidth = 0.14;
        for (var s = L - 33; s < L + 33; s += 0.7) { var p = JUEGO.punto(o.b, o.g, s); cx.lineTo(p.x + k * Math.cos(p.h), p.y + k * Math.sin(p.h)); }
        cx.stroke();
      });
    });
  }
  function cebra(x, y, giro) {                        // giro: la calle va de lado
    cx.save(); cx.translate(x, y); if (giro) cx.rotate(Math.PI / 2);
    for (var i = -3; i <= 3; i++) rect(i * 1.02, 0, 0.55, 3.2, '#f1f5f9'); cx.restore();
  }

  // ── Señales, dibujadas por la app. c: contexto; (x,y) centro; a: lado, en píxeles ──
  function poli(c, pts, x, y, a) { c.beginPath(); pts.forEach(function (p) { c.lineTo(x + p[0] * a, y + p[1] * a); }); c.closePath(); }
  function disco(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
  function raya(c, x1, y1, x2, y2, g, col) { c.beginPath(); c.strokeStyle = col; c.lineWidth = g; c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function txt(c, s, x, y, p, col) { c.fillStyle = col; c.font = '800 ' + p + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function flecha(c, x, y, a, dir, col) {             // dir: R, D, I
    c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col; c.lineWidth = a * 0.13; c.lineJoin = 'round'; c.beginPath();
    if (dir === 'R') { c.moveTo(0, a * 0.32); c.lineTo(0, -a * 0.1); c.stroke(); poli(c, [[-0.18, -0.08], [0.18, -0.08], [0, -0.34]], 0, 0, a); }
    else { if (dir === 'I') c.scale(-1, 1); c.moveTo(-a * 0.14, a * 0.3); c.lineTo(-a * 0.14, -a * 0.08); c.lineTo(a * 0.1, -a * 0.08); c.stroke(); poli(c, [[0.08, -0.26], [0.08, 0.1], [0.34, -0.08]], 0, 0, a); }
    c.fill(); c.restore();
  }
  function cochecito(c, x, y, a, col) { c.fillStyle = col; c.fillRect(x - a / 2, y - a * 0.12, a, a * 0.32); c.fillRect(x - a * 0.32, y - a * 0.38, a * 0.64, a * 0.3); }
  function muneco(c, x, y, a, col) { disco(c, x, y - a * 0.34, a * 0.09, col); raya(c, x, y - a * 0.24, x, y + a * 0.05, a * 0.12, col); raya(c, x, y, x - a * 0.14, y + a * 0.34, a * 0.08, col); raya(c, x, y, x + a * 0.16, y + a * 0.32, a * 0.08, col); raya(c, x, y - a * 0.18, x + a * 0.2, y - a * 0.02, a * 0.06, col); }
  function senal(c, tipo, x, y, a) {
    var T = [[-0.5, -0.43], [0.5, -0.43], [0, 0.45]], TA = [[-0.5, 0.42], [0.5, 0.42], [0, -0.46]], R = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]], O = [], i, r = a / 2, m = String(tipo).split(':'), q = m[0], v = m[1];
    c.save(); c.lineJoin = 'round';
    var rojo = '#dc2626', az = '#0284c7';
    function orla(f) { disco(c, x, y, r, rojo); disco(c, x, y, r * 0.78, f || '#fff'); }
    function azul() { disco(c, x, y, r, '#fff'); disco(c, x, y, r * 0.94, az); }
    function cuad() { c.fillStyle = '#fff'; c.fillRect(x - r, y - r, a, a); c.fillStyle = az; c.fillRect(x - r * 0.93, y - r * 0.93, a * 0.93, a * 0.93); }
    if (q === 'ceda') { poli(c, T, x, y, a); c.fillStyle = rojo; c.fill(); poli(c, T, x, y - a * 0.04, a * 0.62); c.fillStyle = '#fff'; c.fill(); }
    if (q === 'rombo') { poli(c, R, x, y, a); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = Math.max(1, a * 0.03); c.stroke(); poli(c, R, x, y, a * 0.68); c.fillStyle = '#facc15'; c.fill(); c.stroke(); }
    if (q === 'stop') {
      for (i = 0; i < 8; i++) O.push([0.5 * Math.cos(Math.PI / 8 + i * Math.PI / 4), 0.5 * Math.sin(Math.PI / 8 + i * Math.PI / 4)]);
      poli(c, O, x, y, a); c.fillStyle = '#fff'; c.fill(); poli(c, O, x, y, a * 0.92); c.fillStyle = rojo; c.fill(); txt(c, 'STOP', x, y, a * 0.28, '#fff');
    }
    if (q === 'max') { orla(); txt(c, v, x, y + a * 0.02, a * 0.42, '#111'); }
    if (q === 'zona') { c.fillStyle = '#fff'; c.fillRect(x - a * 0.4, y - r, a * 0.8, a); c.strokeStyle = '#111'; c.lineWidth = 1.5; c.strokeRect(x - a * 0.4, y - r, a * 0.8, a); txt(c, 'ЗОНА', x, y - a * 0.34, a * 0.19, '#111'); disco(c, x, y + a * 0.13, a * 0.31, rojo); disco(c, x, y + a * 0.13, a * 0.24, '#fff'); txt(c, v, x, y + a * 0.14, a * 0.25, '#111'); }
    if (q === 'fin') { disco(c, x, y, r, '#111'); disco(c, x, y, r * 0.92, '#fff'); txt(c, v, x, y + a * 0.02, a * 0.44, '#444'); for (i = -1; i <= 1; i++) raya(c, x - r * 0.62 + i * 4, y + r * 0.62 + i * 4, x + r * 0.62 + i * 4, y - r * 0.62 + i * 4, 1.6, '#111'); }
    if (q === 'min') { azul(); txt(c, v, x, y + a * 0.02, a * 0.46, '#fff'); }
    if (q === 'finmin') { azul(); txt(c, v, x, y + a * 0.02, a * 0.46, '#fff'); raya(c, x - r * 0.64, y + r * 0.64, x + r * 0.64, y - r * 0.64, a * 0.09, rojo); }
    if (q === 'rec') { cuad(); txt(c, v, x, y + a * 0.02, a * 0.5, '#fff'); }
    if (q === 'solo') { azul(); if (v === 'RD') { flecha(c, x - a * 0.13, y, a * 0.72, 'R', '#fff'); flecha(c, x + a * 0.12, y + a * 0.08, a * 0.6, 'D', '#fff'); } else flecha(c, x, y, a * 0.95, v, '#fff'); }
    if (q === 'no') { orla(); flecha(c, x, y, a * 0.8, v, '#111'); raya(c, x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6, a * 0.08, rojo); }
    if (q === 'entrada') { disco(c, x, y, r, rojo); c.fillStyle = '#fff'; c.fillRect(x - r * 0.72, y - r * 0.18, r * 1.44, r * 0.36); }
    if (q === 'noadel') { orla(); cochecito(c, x - a * 0.17, y + a * 0.03, a * 0.27, rojo); cochecito(c, x + a * 0.17, y + a * 0.03, a * 0.27, '#111'); }
    if (q === 'aspa' || q === 'barra') { orla(az); raya(c, x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6, a * 0.1, rojo); if (q === 'aspa') raya(c, x + r * 0.6, y - r * 0.6, x - r * 0.6, y + r * 0.6, a * 0.1, rojo); }
    if (q === 'cedefrente') { orla(); c.save(); c.translate(x - a * 0.13, y); c.rotate(Math.PI); flecha(c, 0, 0, a * 0.7, 'R', '#111'); c.restore(); flecha(c, x + a * 0.13, y, a * 0.7, 'R', rojo); }
    if (q === 'prioest') { cuad(); c.save(); c.translate(x - a * 0.18, y); c.rotate(Math.PI); flecha(c, 0, 0, a * 0.8, 'R', rojo); c.restore(); flecha(c, x + a * 0.18, y, a * 0.95, 'R', '#fff'); }
    if (q === 'peatones') { cuad(); poli(c, TA, x, y, a * 0.8); c.fillStyle = '#fff'; c.fill(); muneco(c, x, y + a * 0.1, a * 0.5, '#111'); }
    if (q === 'parada') { cuad(); c.fillStyle = '#fff'; c.fillRect(x - r * 0.7, y - r * 0.7, a * 0.7, a * 0.7); c.fillStyle = '#111'; c.fillRect(x - a * 0.27, y - a * 0.14, a * 0.54, a * 0.22); disco(c, x - a * 0.15, y + a * 0.1, a * 0.05, '#111'); disco(c, x + a * 0.15, y + a * 0.1, a * 0.05, '#111'); }
    if (q === 'policia') { cuad(); txt(c, 'ПОЛИЦИЯ', x, y - a * 0.12, a * 0.17, '#fff'); txt(c, 'POLICE', x, y + a * 0.14, a * 0.17, '#fff'); }
    if (q === 'p') {                                  // triángulo de peligro
      poli(c, TA, x, y, a); c.fillStyle = rojo; c.fill(); poli(c, TA, x, y + a * 0.05, a * 0.68); c.fillStyle = '#fff'; c.fill(); y += a * 0.12;
      if (v === 'igual') { raya(c, x - a * 0.12, y - a * 0.12, x + a * 0.12, y + a * 0.12, a * 0.07, '#111'); raya(c, x + a * 0.12, y - a * 0.12, x - a * 0.12, y + a * 0.12, a * 0.07, '#111'); }
      if (v === 'obras') { muneco(c, x, y, a * 0.42, '#111'); poli(c, [[-0.02, 0.18], [0.22, 0.18], [0.12, 0.04]], x, y, a); c.fillStyle = '#111'; c.fill(); }
      if (v === 'vaca') { c.fillStyle = '#111'; c.fillRect(x - a * 0.17, y - a * 0.06, a * 0.3, a * 0.13); c.fillRect(x + a * 0.1, y - a * 0.1, a * 0.1, a * 0.09); [-0.15, -0.09, 0.04, 0.1].forEach(function (k) { c.fillRect(x + k * a, y + a * 0.05, a * 0.03, a * 0.12); }); }
      if (v === 'estrecho') { [-1, 1].forEach(function (l) { c.beginPath(); c.strokeStyle = '#111'; c.lineWidth = a * 0.05; c.moveTo(x + l * a * 0.15, y + a * 0.17); c.lineTo(x + l * a * 0.15, y + a * 0.05); c.lineTo(x + l * a * 0.06, y - a * 0.03); c.lineTo(x + l * a * 0.06, y - a * 0.17); c.stroke(); }); }
      if (v === 'sube') { poli(c, [[-0.2, 0.17], [0.22, 0.17], [0.22, -0.06]], x, y, a); c.fillStyle = '#111'; c.fill(); txt(c, '18%', x - a * 0.06, y - a * 0.02, a * 0.13, '#111'); }
      if (v === 'tren') { c.fillStyle = '#111'; [-0.14, 0, 0.14].forEach(function (k) { c.fillRect(x + (k - 0.03) * a, y - a * 0.12, a * 0.06, a * 0.28); }); c.fillRect(x - a * 0.2, y - a * 0.02, a * 0.4, a * 0.04); c.fillRect(x - a * 0.2, y + a * 0.08, a * 0.4, a * 0.04); }
    }
    if (q === 'pob' || q === 'finpob') { c.fillStyle = '#fff'; c.fillRect(x - r * 1.15, y - r * 0.5, a * 1.15, a * 0.5); c.strokeStyle = '#111'; c.lineWidth = 2; c.strokeRect(x - r * 1.15, y - r * 0.5, a * 1.15, a * 0.5); txt(c, v, x, y, a * 0.21, '#111'); if (q === 'finpob') raya(c, x - r * 1.1, y + r * 0.45, x + r * 1.1, y - r * 0.45, a * 0.06, rojo); }
    if (q === 'autop' || q === 'finautop') { c.fillStyle = '#fff'; c.fillRect(x - r, y - r, a, a); c.fillStyle = '#15803d'; c.fillRect(x - r * 0.93, y - r * 0.93, a * 0.93, a * 0.93); raya(c, x - a * 0.1, y - a * 0.3, x - a * 0.2, y + a * 0.34, a * 0.09, '#fff'); raya(c, x + a * 0.1, y - a * 0.3, x + a * 0.2, y + a * 0.34, a * 0.09, '#fff'); raya(c, x - a * 0.3, y - a * 0.12, x + a * 0.3, y - a * 0.12, a * 0.07, '#fff'); if (q === 'finautop') raya(c, x - r * 0.85, y + r * 0.85, x + r * 0.85, y - r * 0.85, a * 0.09, rojo); }
    if (q === 'panel') placa(c, v, x, y, a * 0.86);
    c.restore();
  }
  function placa(c, pp, x, y, a) {                  // trazo grueso = vía con prioridad
    var P = {S:[0, 1], E:[1, 0], N:[0, -1], O:[-1, 0]}, k;
    c.fillStyle = '#fff'; c.fillRect(x - a / 2, y - a / 2, a, a); c.strokeStyle = '#111'; c.lineWidth = 1; c.strokeRect(x - a / 2, y - a / 2, a, a);
    ['S', 'E', 'N', 'O'].forEach(function (b) { if (pp.indexOf(b) < 0) raya(c, x + P[b][0] * a * 0.12, y + P[b][1] * a * 0.12, x + P[b][0] * a * 0.4, y + P[b][1] * a * 0.4, a * 0.07, '#111'); });
    c.beginPath(); c.lineWidth = a * 0.18; c.lineJoin = 'round'; k = P[pp[0]]; c.moveTo(x + k[0] * a * 0.4, y + k[1] * a * 0.4); c.lineTo(x, y); k = P[pp[1]]; c.lineTo(x + k[0] * a * 0.4, y + k[1] * a * 0.4); c.stroke();
  }
  function semaforo(c, x, y, h, est, t) {             // est: r, ra, a, v, i
    var w = h * 0.42, p = (t % 1000) < 500; c.fillStyle = '#111827'; c.fillRect(x - w / 2, y - h / 2, w, h); c.strokeStyle = '#e5e7eb'; c.lineWidth = 1.5; c.strokeRect(x - w / 2, y - h / 2, w, h);
    [['r', 'ra'], ['ra', 'a', 'i'], ['v']].forEach(function (l, k) { var on = l.indexOf(est) >= 0 && (est !== 'i' || p); disco(c, x, y + (k - 1) * h * 0.31, h * 0.13, on ? ['#ef4444', '#fbbf24', '#22c55e'][k] : ['#450a0a', '#422006', '#052e16'][k]); });
  }
  // El agente tal como lo ves tú desde el coche.
  function agente(c, x, y, h, pos) {
    var u = h / 100, piel = '#e8b68c', az = '#1e293b', ch = '#d9f99d', lado = pos === 'costado' || pos === 'izq' || pos === 'der', s = pos === 'der' ? 1 : -1, b = lado ? 16 : 28;
    c.save(); c.translate(x, y); c.scale(u, u); c.fillStyle = 'rgba(13,17,23,.75)'; c.fillRect(-42, -52, 84, 104);
    c.fillStyle = az; if (lado) c.fillRect(-7, 12, 14, 36); else { c.fillRect(-11, 12, 9, 36); c.fillRect(2, 12, 9, 36); }
    c.fillStyle = ch; c.fillRect(-b / 2, -20, b, 34); c.fillStyle = '#94a3b8'; c.fillRect(-b / 2, -2, b, 4);
    if (pos === 'espalda') { raya(c, -12, -18, 12, 12, 3, '#94a3b8'); raya(c, 12, -18, -12, 12, 3, '#94a3b8'); }
    if (!lado && pos !== 'espalda') raya(c, 0, -20, 0, 14, 1.5, '#4d7c0f');
    disco(c, 0, -31, 9, pos === 'espalda' ? '#3f2a1d' : piel);
    if (lado) { poli(c, [[8 * s, -33], [13 * s, -29], [8 * s, -28]], 0, 0, 1); c.fillStyle = piel; c.fill(); disco(c, 4 * s, -33, 1.3, '#111'); }
    else if (pos !== 'espalda') { disco(c, -3.5, -32, 1.3, '#111'); disco(c, 3.5, -32, 1.3, '#111'); }
    c.fillStyle = az; c.fillRect(-10, -42, 20, 7); c.fillRect(lado ? (s > 0 ? 0 : -14) : -11, -37, lado ? 14 : 22, 3);
    if (pos === 'izq' || pos === 'der') { raya(c, 0, -14, 24 * s, -15, 7, az); raya(c, 24 * s, -15, 40 * s, -16, 3.5, '#f8fafc'); }
    else if (pos === 'arriba') { raya(c, -12, -15, -17, -34, 6, az); raya(c, -17, -34, -18, -50, 3.5, '#f8fafc'); raya(c, 14, -15, 16, 10, 6, az); }
    else if (pos === 'frente') { raya(c, -12, -15, -18, -10, 7, az); disco(c, -19, -10, 5, '#f8fafc'); raya(c, 14, -15, 16, 10, 6, az); }
    else if (lado) raya(c, 0, -14, 1, 10, 6, az); else { raya(c, -15, -15, -17, 10, 6, az); raya(c, 15, -15, 17, 10, 6, az); }
    c.restore();
  }

  function dibujar() {
    var t = Date.now(), p = sitio(G.yo), e = G.e, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W !== cv.clientWidth || H !== cv.clientHeight) { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
    Z = Math.max(W / AVISTA, H / 62) * (G.larga ? 1 - Math.max(0, Math.min(0.42, (G.yo.v - 14) / 45)) : 1);   // a más velocidad, se ve más lejos
    if (G.sube) Z *= 0.76;                            // la pregunta de los tres coches: que se vea el cruce entero
    var py = G.sube ? H * 0.21 - p.y * Z : H * (G.caido ? 0.5 : 0.76);              // al fallar, sube para que el panel no tape
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#4d7c4a'; cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(W / 2, py); cx.scale(Z, -Z); cx.rotate(-p.h); cx.translate(-p.x, -p.y);
    [[10, G.campo ? '#a8a29e' : '#9ca3af'], [7.4, '#374151']].forEach(function (q) {   // aceras y calzada
      'SENO'.split('').forEach(function (b, k) { if (G.brazos.indexOf(b) < 0) return; cx.save(); cx.rotate(k * Math.PI / 2); rect(0, G.larga ? (k ? -p.y : p.y) : -70, q[0], G.larga ? 260 : 146, q[1]); cx.restore(); });
    });
    if (!G.larga) ['S', 'E', 'N', 'O'].forEach(function (b, k) { brazo(k, b); });
    if (G.brazos.length > 2) {
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
        cx.fillStyle = '#9ca3af'; cx.beginPath(); cx.moveTo(q[0] * 3.7, q[1] * 3.7); cx.lineTo(q[0] * 8.4, q[1] * 3.7); cx.lineTo(q[0] * 8.4, q[1] * 5);
        cx.arcTo(q[0] * 5, q[1] * 5, q[0] * 5, q[1] * 8.4, 3.2); cx.lineTo(q[0] * 5, q[1] * 8.4); cx.lineTo(q[0] * 3.7, q[1] * 8.4); cx.closePath(); cx.fill();
      });
      rect(0, 0, 7.4, 14.2, '#374151'); rect(0, 0, 14.2, 7.4, '#374151'); cx.fillStyle = '#374151';
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
        cx.beginPath(); cx.moveTo(q[0] * 3.6, q[1] * 3.6); cx.lineTo(q[0] * 7.1, q[1] * 3.6); cx.arcTo(q[0] * 3.7, q[1] * 3.7, q[0] * 3.6, q[1] * 7.1, 3.3); cx.closePath(); cx.fill();
      });
      if (G.brazos.indexOf('N') < 0) { rect(0, 5.4, 14, 3.4, '#9ca3af'); rect(0, 14, 14, 14, '#4d7c4a'); redondo(0, 15, 12, 11, 0.8, CASAS[1]); }
    }
    vias(); G.K.suelo && G.K.suelo(G, t);
    if (G.caido && G.zonas) G.zonas.forEach(function (z) { cx.globalAlpha = 0.55; rect(1.85, (z[0] + z[1]) / 2, 3.7, z[1] - z[0], '#ef4444'); cx.globalAlpha = 1; });
    G.act.forEach(function (o) { if (o.bajo) coche(o, t); });
    G.pea.forEach(function (q) { persona(q, t); });
    G.otros.forEach(function (o) { coche(o, t); }); G.act.forEach(function (o) { if (!o.bajo) coche(o, t); }); coche(G.yo, t);
    G.K.encima && G.K.encima(G, t);
    cx.restore();
    // señales de pie en el mundo, y grandes arriba a la derecha
    var hud = G.hud, y0 = G.poste || [6.6, -9.2], a = -p.h, X = y0[0] - p.x, Y = y0[1] - p.y;
    var sx = W / 2 + (X * Math.cos(a) - Y * Math.sin(a)) * Z, sy = py - (X * Math.sin(a) + Y * Math.cos(a)) * Z;
    hud.filter(function (h) { return h !== 'agente' && h.indexOf('panel') < 0; }).slice(0, 2).forEach(function (h, i) {
      if (!i) { cx.fillStyle = '#e5e7eb'; cx.fillRect(sx - 1, sy, 2, Z * 2.4); }
      if (h === 'luz') semaforo(cx, sx, sy - i * Z * 3, Z * 3, G.luz, t); else senal(cx, h, sx, sy - i * Z * 3, Z * 2.8);
    });
    var m = $('jg-sen'), c = m.getContext('2d'); c.clearRect(0, 0, 84, 300);
    if ((G.larga || G.yo.s > 26) && (G.yo.s < (G.verhasta || L))) {
      var yy = 4;
      hud.forEach(function (h) {
        var alto = h === 'luz' ? 84 : h === 'agente' ? 104 : 70;
        if (h === 'luz') semaforo(c, 42, yy + 41, 80, G.luz, t); else if (h === 'agente') agente(c, 42, yy + 50, 98, G.ag); else senal(c, h, 42, yy + 34, 66);
        yy += alto + 3;
      });
    }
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
    $('jg-son').textContent = mudo() ? '🔇' : '🔊';
    if (listo) return; listo = true;
    cv = $('jg-cv'); cx = cv.getContext('2d'); pedal('jg-gas', 'gas'); pedal('jg-freno', 'freno');
    [['keydown', true], ['keyup', false]].forEach(function (k) {
      document.addEventListener(k[0], function (ev) {
        if (!G || !$('s-juego').classList.contains('active')) return;
        if (ev.key === 'ArrowUp') { G.gas = k[1]; ev.preventDefault(); } if (ev.key === 'ArrowDown') { G.freno = k[1]; ev.preventDefault(); }
      });
    });
  }
  var ultimo = 0;
  function empezar(lista, mas) {
    G = Object.assign({lista:lista, res:[], gas:false, freno:false, casa:0}, mas || {});
    clearTimeout(G.tOk); $('jg-ok').style.display = 'none';
    cargar(0); G.yo.v = 6; cerrar(); pintarBotones(); sigue();
  }
  function nivel(n) { ultimo = n; var l = elegir(n); if (n === 'ciudad') l[5] = JUEGO_TRES.una(); if (l.length) empezar(l, {niv:n}); else menu(); }

  // ── Dejarlo a medias y seguir otro día ────────────────────────────
  // Android cierra la app al rato de no usarla. Se guarda en cada parada, en
  // cada respuesta y al salir. Tres huecos: viaje, vida real y solo conducir.
  var CLAVE = 'juego_medias';
  function medias() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } }
  function hueco() { return !G || G.acabado ? '' : G.viaje === 'vida' ? 'vida' : G.viaje !== undefined ? 'viaje' : G.niv !== undefined ? 'nivel' : ''; }
  function olvidar(h) { if (!h) return; var m = medias(); delete m[h]; try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch (e) {} }
  function guardar() {
    var h = hueco(); if (!h) return;
    var m = medias(), pasada = G.fin && G.i + 1 < G.lista.length;      // parada ya resuelta: se sigue en la próxima
    m[h] = {f:Date.now(), lista:G.lista, i:G.i + (pasada ? 1 : 0), res:G.res, casa:G.casa, viaje:G.viaje, niv:G.niv, vida:G.vida, recupera:G.recupera, nMultas:G.nMultas, buenas:G.buenas, total:G.total};
    if (!pasada) Object.assign(m[h], {quedan:G.quedan, otraId:G.otraId, bien:G.bien, limpio:G.limpio, s:G.yo.s});
    try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch (e) {}
  }
  // Lo guardado que se puede seguir (si el banco cambió y falta algo, no).
  function pendientes() {
    var m = medias();
    return Object.keys(m).filter(function (h) {
      var d = m[h]; return d && Array.isArray(d.lista) && d.lista[d.i] && d.lista.every(function (e) { return e && JUEGO_K[e.k] && (e.qs || []).every(function (q) { return ALL_MAP[q]; }); });
    }).sort(function (a, b) { return m[b].f - m[a].f; }).map(function (h) {
      var d = m[h], n = d.niv;
      return {h:h, i:d.i + 1, n:d.lista.length, t:h === 'viaje' ? (d.viaje === 'todo' ? 'Viaje completo' : JUEGO_RUTAS[d.viaje].t) : h === 'vida' ? (d.recupera ? 'Recuperar el permiso' : 'Vida real') : n === 'ciudad' ? 'Ciudad' : n === 'bucle' ? 'El bucle de tres' : n === 'fallos' ? 'Mis fallos' : JUEGO_NIVELES[n].t};
    });
  }
  function continuar(h) {
    var d = medias()[h]; if (!d) { menu(); return; }
    d.lista = d.lista.map(function (e) { return (e.id && JUEGO_ESC.filter(function (x) { return x.id === e.id && x.k === e.k; })[0]) || e; });
    if (d.vida && d.vida.ext) d.vida.ext = new Date(d.vida.ext);
    G = {lista:d.lista, res:d.res.map(function (r) { return r === null ? undefined : r; }), gas:false, freno:false, casa:d.casa || 0};
    ['viaje', 'niv', 'vida', 'recupera', 'nMultas', 'buenas', 'total'].forEach(function (k) { if (d[k] !== undefined && d[k] !== null) G[k] = d[k]; });
    if (h === 'nivel') ultimo = d.niv; if (h === 'viaje') JUEGO_VIAJE.recordar(d.viaje);
    clearTimeout(G.tOk); $('jg-ok').style.display = 'none';
    cargar(d.i); G.yo.s = 25; G.yo.v = 8;
    if (G.pasos && d.quedan != null) { G.pasos = d.quedan ? G.pasos.slice(-d.quedan) : []; G.quedan = d.quedan; G.otraId = d.otraId || 0; if (d.bien === false) G.bien = false; }
    if (G.K.retomar && d.s > 25) { G.limpio = d.limpio !== false; G.K.retomar(G, d.s); }
    guardar(); cerrar(); pintarBotones(); sigue();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') guardar(); });
    window.addEventListener('pagehide', guardar);
  }
  function soltar() { parar(); G = null; }           // al borrar o restaurar: que no vuelva a guardarse al recargar
  // El aviso en la tarjeta «Conducir» de la portada.
  function portada() {
    var c = $('jg-portada'), p = pendientes()[0]; if (!c) return;
    c.textContent = p ? '▶️ Lo dejaste a medias: ' + p.t + ', parada ' + p.i + ' de ' + p.n : 'El juego: viaja y responde las 1440 preguntas del banco';
  }
  function otra() { nivel(ultimo === 'fallos' && !falladas().length ? 0 : ultimo); }
  function menu() {
    guardar(); parar(); var pe = pendientes(), d = datos(), mal = falladas().length, tot = JUEGO_ESC.filter(function (e) { return d[e.id] && d[e.id].ult; }).length;
    G = {lista:[JUEGO_ESC[0]], res:[], pausa:true, casa:0}; cargar(0); G.yo.s = 48; pintarBotones(true); $('jg-ok').style.display = 'none'; dibujar();
    $('jg-num').textContent = tot + ' de ' + JUEGO_ESC.length + ' situaciones resueltas'; $('jg-orden').textContent = '🗺️ Elige nivel';
    function fila(n, i, t, s, v) { return '<button class="jg-n" onclick="JUEGO_UI.nivel(' + n + ')"><span class="jg-i">' + i + '</span><span style="flex:1"><b>' + t + '</b>' + (s ? '<br><small>' + s + '</small>' : '') + '</span><span>' + v + '</span></button>'; }
    var to = JUEGO_VIAJE.avance('todo');
    panel(pe.map(function (p, i) { return '<button class="jg-b"' + (i ? ' style="background:#15803d"' : '') + ' onclick="JUEGO_UI.continuar(\'' + p.h + '\')">▶️ Continuar: ' + esc(p.t) + ' · parada ' + p.i + ' de ' + p.n + '</button>'; }).join('') +
      '<div class="jg-t"' + (pe.length ? ' style="margin-top:14px"' : '') + '>🌍 Conduce por todo el examen</div>' +
      '<div class="jg-p">Mantén pulsado <b>GAS</b> o <b>FRENO</b>; el volante gira solo. En el viaje pasa de todo: controles, pinchazos, niebla, colegios… y tienes que acertar la pregunta real para seguir.</div>' +
      '<div class="jg-p" style="color:var(--fg2)"><small>💾 Todo se guarda solo: puedes salir cuando quieras y seguir otro día.</small></div>' +
      '<button class="jg-b' + (pe.some(function (p) { return p.h === 'viaje'; }) ? ' jg-b2' : '') + '" onclick="JUEGO_VIAJE.salir(\'todo\')">' + (pe.some(function (p) { return p.h === 'viaje'; }) ? '🔄 Empezar otro viaje' : '▶️ Empezar viaje') + ' &nbsp;·&nbsp; ' + to.n + ' de ' + to.t + ' vistas</button>' +
      '<button class="jg-b" style="background:#1d4ed8" onclick="JUEGO_VIDA.salida()">🧳 Vida real: autopista, pueblo, radares y multas</button>' +
      fila("'bucle'", '🔁', 'Entrenar el bucle de tres coches', 'Cada uno cede al otro… ¿quién sale?', JUEGO_TRES.marca()) +
      (mal ? fila("'fallos'", '🎯', 'Repasar mis fallos al volante', 'Lo último que hiciste mal', mal) : '') +
      '<details class="jg-d"><summary>🧭 Viajes por tema (preguntas)</summary>' + JUEGO_RUTAS.map(function (v, i) { var a = JUEGO_VIAJE.avance(i); return fila(i, v.i, v.t, '', a.n + '/' + a.t).replace('JUEGO_UI.nivel(', 'JUEGO_VIAJE.salir('); }).join('') + '</details>' +
      '<details class="jg-d"><summary>🚗 Solo conducir (situaciones)</summary>' + JUEGO_NIVELES.map(function (v, i) {
        var l = deNivel(i), ok = l.filter(function (e) { return d[e.id] && d[e.id].ult; }).length;
        return fila(i, v.i, (i + 1) + '. ' + v.t, v.d, (ok === l.length ? '🏆 ' : '') + ok + '/' + l.length);
      }).join('') + fila("'ciudad'", '🏙️', 'Ciudad', '12 situaciones mezcladas', '') + '</details>');
  }
  function seguir() { G.pausa = false; sigue(); }
  function abrir() { show('s-juego'); preparar(); menu(); }

  // Lo que usan los demás niveles (juego-niveles.js)
  return {panel:panel, cerrar:cerrar, apuntar:apuntar, abrir:abrir, menu:menu, soltar:soltar, guardar:guardar, pendientes:pendientes, continuar:continuar, portada:portada, nivel:nivel, otra:otra, empezar:empezar, repetir:repetir, saltar:saltar, examen:examen, accion:accion, sonido:sonido,
          elegir:elegir, falladas:falladas, estado:function () { return G; }, paso:paso, dibujar:dibujar, parar:parar, sitio:sitio, seguir:seguir, estorba:estorba, pip:pip, May:May,
          pintar:function () { pintarBotones(); pintarCab(); }, d:{rect:rect, redondo:redondo, bola:bola, cebra:cebra, cx:function () { return cx; }}};
})();
if (typeof window !== 'undefined') { window.JUEGO_UI = JUEGO_UI; window.openJuego = JUEGO_UI.abrir; }
if (typeof module !== 'undefined') module.exports = {JUEGO:JUEGO, ESC:JUEGO_ESC};
