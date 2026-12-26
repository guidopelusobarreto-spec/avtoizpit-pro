// ═══════════════════════════════════════════════════════════════════
// JUEGO «CONDUCIR» — tres coches en un cruce sin señales, y el BUCLE
// (заклещване): cada uno cede al otro y nadie puede salir.
// Con tres coches en vías iguales hay 81 combinaciones y solo 6 son bucle,
// siempre el mismo dibujo (lo comprueba tools/prueba_juego.js). La ley no lo
// desempata: el orden (gira, después el de su izquierda, después el de frente)
// sale del BANCO: 6543, 6546, 6550 y 6576. Lo demás es чл. 37 y чл. 48.
// Las escenas inventadas no llevan id: no cuentan como pregunta del banco.
// ═══════════════════════════════════════════════════════════════════
var JUEGO_TRES = (function () {
  var B = ['S', 'E', 'N', 'O'], GIRO = ['R', 'D', 'I'];
  function azar(l) { return l[Math.floor(Math.random() * l.length)]; }
  function mezcla(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[k]; l[k] = t; } return l; }

  // ── Todas las escenas posibles con tres coches ────────────────────
  function mira(e) {                                  // quién cede a quién y en qué orden pasan
    var m = JUEGO.montar(e), q = [m.yo].concat(m.otros), bu = JUEGO.bucle(q, null), rel = [], orden = [], queda = q.slice();
    q.forEach(function (a) { q.forEach(function (b) { var r = a !== b && JUEGO.cede(a, b, null); if (r) rel.push({a:a, b:b, r:r}); }); });
    function cede(a, b) { return JUEGO.pasa(a, b, null, bu); }
    while (queda.length) { var s = queda.filter(function (a) { return !queda.some(function (b) { return a !== b && cede(a, b); }); }); if (!s.length) return null; orden.push(s); queda = queda.filter(function (x) { return s.indexOf(x) < 0; }); }
    return {yo:m.yo, otros:m.otros, bu:bu, rel:rel, orden:orden, cedo:m.otros.map(function (o) { return !!cede(m.yo, o); })};
  }
  function clase(m) { return m.cedo[0] ? (m.cedo[1] ? 'dos' : 'uno') : m.cedo[1] ? 'uno' : 'nadie'; }
  var TODAS = null;
  function todas() {
    if (TODAS) return TODAS; TODAS = [];
    ['E', 'N', 'O'].forEach(function (falta) {
      var br = B.filter(function (b) { return b !== falta && b !== 'S'; });
      GIRO.forEach(function (g) { GIRO.forEach(function (g1) { GIRO.forEach(function (g2) {
        var e = {k:'cruce', n:-1, pre:1, g:g, pp:null, v:[[br[0], g1, 'coche', 'rojo'], [br[1], g2, 'coche', 'azul']]}, m = mira(e);
        // si uno pasa antes que tú sin que le cedas directamente, la pregunta sería dudosa
        var mio = m.orden.findIndex(function (s) { return s.indexOf(m.yo) >= 0; }), clara = m.otros.every(function (o, i) { return m.cedo[i] || !m.otros[1 - i] || !m.cedo[1 - i] || !JUEGO.pasa(m.otros[1 - i], o, null, m.bu); });
        TODAS.push({e:e, bucle:!!m.bu, clase:clase(m), vale:!!m.bu || (clara && m.rel.length > 1), mio:mio});
      }); }); });
    });
    return TODAS;
  }
  function saca(bucle) {                              // las tres respuestas salen por igual
    var c = azar(['nadie', 'uno', 'dos']), l = todas().filter(function (x) { return x.vale && x.bucle === bucle && x.clase === c; }), e = JSON.parse(JSON.stringify(azar(l).e));
    if (Math.random() < 0.5) { e.v[0][3] = 'azul'; e.v[1][3] = 'rojo'; }
    e.v.forEach(function (v) { if (Math.random() < 0.35) v[2] = 'furgo'; });
    if (bucle && c !== 'uno') e.q = c === 'dos' ? 6576 : azar([6543, 6546, 6550]);
    return e;
  }
  function una() { return saca(Math.random() < 0.6); }
  function vuelta() {                                 // 10: la mitad bucle y la mitad no
    var real = function (l) { return JUEGO_ESC.filter(function (e) { return l.indexOf(e.id) >= 0; }); };
    return mezcla([azar(real([6543, 6546, 6550])), real([6576])[0], saca(true), saca(true), saca(true)].concat(mezcla(real([6555, 6565, 6567, 6571])).slice(0, 2), [saca(false), saca(false), saca(false)]));
  }

  // ── Marca: aciertos en la pregunta, para ver si mejoras ───────────
  function datos() { try { return JSON.parse(localStorage.getItem('juego_tres') || '{}') || {}; } catch (e) { return {}; } }
  function marca() { var d = datos(); return d.t ? d.ok + '/' + d.t : ''; }
  function anota(ok) { var d = datos(); d.t = (d.t || 0) + 1; d.ok = (d.ok || 0) + (ok ? 1 : 0); try { localStorage.setItem('juego_tres', JSON.stringify(d)); } catch (e) {} }

  // ── La pregunta, con el coche llegando al cruce ───────────────────
  var BOLA = {verde:'🟢', rojo:'🔴', azul:'🔵'}, BG = {rojo:'червения', azul:'синия'};
  function el(o) { return o.yo ? 'tú' : {coche:'el coche ', furgo:'la furgoneta ', camion:'el camión '}[o.t] + (o.t === 'furgo' && o.c === 'rojo' ? 'roja' : o.c); }
  function al(o) { return o.yo ? 'a ti' : el(o).replace(/^el /, 'al ').replace(/^la /, 'a la '); }
  function May(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function linea(x) {                                 // «el coche rojo cede a la furgoneta azul: …»
    var a = x.a, b = x.b, por;
    if (x.r === 'derecha') por = a.yo ? 'viene por tu derecha' : b.yo ? 'tú vienes por su derecha' : 'le viene por la derecha';
    else por = a.yo ? 'tú giras a la izquierda y viene de frente' : b.yo ? 'gira a la izquierda y tú vienes de frente' : 'gira a la izquierda y el otro viene de frente';
    return BOLA[a.c] + '→' + BOLA[b.c] + ' ' + May(el(a)) + (a.yo ? ' cedes ' + al(b) : b.yo ? ' te cede' : ' cede ' + al(b)) + ': ' + por + ' <span style="color:var(--fg2)">(' + (x.r === 'derecha' ? 'чл. 48' : 'чл. 37') + ')</span>';
  }
  function explica(m) {
    var bu = m.bu, rel = m.rel;
    if (bu) rel = [[bu.T, bu.O], [bu.O, bu.X], [bu.X, bu.T]].map(function (p) { return m.rel.filter(function (x) { return x.a === p[0] && x.b === p[1]; })[0]; });
    var h = '<b>' + (bu ? '🔁 Es el bucle: el círculo se cierra.' : '➡️ No es un bucle: el círculo no se cierra.') + '</b><br>' + rel.map(linea).join('<br>');
    h += '<br><b>Orden:</b> ' + m.orden.map(function (s, i) { return (i + 1) + '.º ' + s.map(el).join(' y '); }).join(', ') + '.';
    if (!bu) return h;
    h += '<br>👀 <b>Reconócelo:</b> uno gira a la izquierda, otro le viene de frente y el tercero le llega por su izquierda.<br>💡 <b>Truco:</b> sale primero el que no tiene a nadie por su derecha: ' + el(bu.T) + '. Así lo resuelve el examen; la ley no trae desempate.';
    if (bu.T.yo) h += '<br>⚠️ <b>En la calle no te confíes:</b> el чл. 37 manda ceder a quien gira a la izquierda, y ese eres tú. No salgas hasta ver que el de frente te espera.';
    if (bu.X.yo) h += '<br>ℹ️ Visto desde aquí no sale en el examen, pero la regla de la derecha ya te da la respuesta.';
    return h;
  }
  function preguntar(G) {
    var U = JUEGO_UI, m = mira(G.e), o = m.otros, buena = m.cedo[0] ? (m.cedo[1] ? 3 : 1) : m.cedo[1] ? 2 : 0, cam = o.some(function (x) { return x.t === 'camion'; }), ya = false;
    function bg(x) { return cam ? (x.t === 'camion' ? 'товарния' : 'лекия') : BG[x.c]; }
    var ops = [['A nadie: paso yo primero', 'да премина преди двата автомобила'], ['Solo ' + al(o[0]), 'да пропусна само ' + bg(o[0]) + ' автомобил'], ['Solo ' + al(o[1]), 'да пропусна само ' + bg(o[1]) + ' автомобил'], ['A los dos', 'да пропусна ' + 'двата автомобила']];
    G.pausa = true; G.sube = true; G.gas = G.freno = false; G.yo.v = Math.min(G.yo.v, 5); G.tres = m;
    document.querySelectorAll('#s-juego .on').forEach(function (b) { if (b.id === 'jg-gas' || b.id === 'jg-freno') b.classList.remove('on'); });
    U.panel('<div id="jt-cab"><div class="jg-t">Cruce sin señales · ' + {R:'sigues recto', D:'giras a la derecha', I:'giras a la izquierda'}[G.yo.g] + '</div><div class="jq-bg">При тази ситуация трябва:</div><div class="jq-es">En esta situación debo ceder el paso:</div></div>' +
      '<div id="jt-ops">' + ops.map(function (x, i) { return '<button class="ans" data-k="' + i + '" style="padding:9px 12px;margin-bottom:6px"><div class="atxt">' + x[0] + '<br><small style="color:var(--fg2)">' + x[1] + '</small></div></button>'; }).join('') + '</div><div id="jt-fin"></div>');
    U.pintar(); U.dibujar();
    document.querySelectorAll('#jt-ops .ans').forEach(function (b) {
      b.onclick = function () {
        if (ya) return; ya = true; var k = +b.dataset.k, ok = k === buena;
        anota(ok); if (!ok && G.res[G.i] === undefined) { G.res[G.i] = false; U.apuntar(G.e.id, false); }
        U.pip(ok ? [[660, 0, 0.12], [880, 0.1, 0.18]] : [[220, 0, 0.18, 'square']]);
        document.querySelectorAll('#jt-ops .ans').forEach(function (z) { var i = +z.dataset.k; z.disabled = true; if (i !== buena && i !== k) z.style.display = 'none'; else z.classList.add(i === buena ? 'ok' : 'bad'); });
        document.getElementById('jt-cab').style.display = 'none';
        document.getElementById('jt-fin').innerHTML = '<div class="jq-exp">' + (ok ? '✅ ' : '❌ ') + explica(m) + '</div><button class="jg-b" id="jt-ok">🚗 Ahora, condúcelo</button>';
        document.getElementById('jt-ok').onclick = function () { U.cerrar(); G.sube = false; U.pintar(); U.seguir(); };
      };
    });
  }
  // Por dónde va cada uno, como las flechas de las fotos del examen.
  function flechas(G) {
    var c = JUEGO_UI.d.cx(), L = JUEGO.L;
    [G.yo].concat(G.otros).forEach(function (o) {
      if (o.s > L - 3) return; var s, p, q;
      c.strokeStyle = c.fillStyle = {verde:'#86efac', rojo:'#fca5a5', azul:'#93c5fd'}[o.c] || '#e5e7eb'; c.globalAlpha = 0.9; c.lineWidth = 0.38; c.beginPath();
      for (s = L - 5.5; s <= L + 5.5; s += 0.5) { p = JUEGO.punto(o.b, o.g, s); c.lineTo(p.x, p.y); } c.stroke();
      c.save(); c.translate(p.x, p.y); c.rotate(p.h); c.beginPath(); c.moveTo(-0.9, 0); c.lineTo(0.9, 0); c.lineTo(0, 1.6); c.closePath(); c.fill(); c.restore(); c.globalAlpha = 1;
    });
  }
  return {todas:todas, mira:mira, saca:saca, una:una, vuelta:vuelta, marca:marca, preguntar:preguntar, flechas:flechas};
})();
if (typeof window !== 'undefined') window.JUEGO_TRES = JUEGO_TRES;
