// ═══════════════════════════════════════════════════════════════════
// JUEGO «CONDUCIR» — VIDA REAL. Un día de viaje con dinero, papeles,
// viñeta, radares, controles, multas y aparcamiento de pago.
// Importes en euros, comprobados el 26.12.2026:
//  · Velocidad: ЗДвП чл. 182, ал. 1 y 2. Extintor sin revisar: чл. 183, ал. 2, т. 5.
//    Documentos: ал. 1. Cinturón y móvil: ал. 4. Mal aparcado: ал. 2 y 4.
//    (la ley los da en levas; aquí, al cambio oficial de 1,95583)
//  · Viñeta y tasa compensatoria: bgtoll.bg, tarifa desde el 01.08.2026.
//  · Seguro obligatorio: Кодекс за застраховането чл. 638, y ЗДвП чл. 171 (т. 1 «е», т. 2 «в»).
//    ГТП (revisión anual): ЗДвП чл. 147 y 181. Sin permiso: чл. 171, т. 2а, чл. 177 y НК чл. 343в.
//  · Zona azul de Sofía y cepo: prensa y guías de 2026 (1,02 €/h y 15,34 €).
// Lo inventado para el juego lo dice la pantalla (sueldo, extintor, precio del seguro y de la revisión).
// ═══════════════════════════════════════════════════════════════════
(function () {
  var U = JUEGO_UI, D = U.d, L = JUEGO.L, CLAVE = 'juego_vida';
  function $(i) { return document.getElementById(i); }
  function azar(l) { return l[Math.floor(Math.random() * l.length)]; }
  function eu(n) { return n.toFixed(2).replace('.', ',') + ' €'; }
  function nuevo() { return {dinero:150, dia:1, vin:0, multas:[], retirado:false, parado:false}; }
  function V() {
    var v; try { v = Object.assign(nuevo(), JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch (e) { v = nuevo(); }
    if (!v.go) v.go = v.dia + 1; if (!v.gtp) v.gtp = v.dia + 2;      // seguro y revisión: último día en que valen
    return v;
  }
  function guarda(v) { v.dinero = Math.round(v.dinero * 100) / 100; try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) {} }
  function cobra(n) { var v = V(); v.dinero += n; guarda(v); U.pintar(); }

  // ── Multas ────────────────────────────────────────────────────────
  // [exceso hasta, en población, fuera, meses sin permiso en población, fuera]
  var TRAMOS = [[10, 10.23, 10.23, 0, 0], [20, 25.56, 25.56, 0, 0], [30, 51.13, 51.13, 0, 0], [40, 204.52, 153.39, 0, 0], [50, 306.78, 204.52, 2, 0], [1e9, 357.90, 306.78, 3, 2]];
  function porVelocidad(exceso, pueblo) {
    var t = TRAMOS.filter(function (x) { return exceso <= x[0]; })[0], n = exceso > 50 ? Math.floor((exceso - 50) / 5) * 25.56 : 0;
    return {e:(pueblo ? t[1] : t[2]) + n, meses:pueblo ? t[3] : t[4]};
  }
  // tipo: camara (70 % en 14 días), agente (80 % en 7 días), fija (sin descuento)
  function multar(d, e, tipo, ley) {
    var v = V(), G = U.estado(); v.multas.push({d:d, e:Math.round(e * 100) / 100, tipo:tipo, ley:ley, dia:v.dia}); guarda(v);
    if (G) { G.nMultas = (G.nMultas || 0) + 1; G.limpio = false; U.guardar(); }
  }
  function retirar(G, por) { var w = V(); w.retirado = true; w.motivo = por; guarda(w); acabar(G); }
  function acabar(G) { G.lista = G.lista.slice(0, G.i + 1); }      // el viaje termina aquí
  function cartel(t) { var c = $('jg-ok'), G = U.estado(); c.innerHTML = t; c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 3500); }

  // ── LA RUTA: autopista, carretera y pueblo ────────────────────────
  // hitos: {y, s:señal, lim}. El límite vale desde la señal, como en la calle.
  JUEGO_K.ruta = {
    cargar:function (G) {
      var e = G.e; G.larga = true; G.brazos = 'SN'; G.campo = true; G.auto = e.via === 'autopista'; G.vmax = (G.auto ? 200 : 150) / 3.6; G.meta = L + e.largo; G.sale = e.largo + 45; G.verhasta = 1e9;
      G.orden = e.nombre; G.limpio = true; G.radar = e.radares.map(function (y) { return {y:y}; }); G.toll = (e.toll || []).map(function (y) { return {y:y}; }); G.izq = 0; G.carril = 0; G.movil = e.movil ? 'espera' : '';
      if (G.auto) for (var i = 0; i < 5; i++) G.act.push({t:i % 2 ? 'furgo' : 'camion', c:azar(['azul', 'gris', 'blanco', 'naranja']), x:1.75, y:60 + i * 150 + Math.random() * 40, h:0, v:i % 2 ? 27 : 23, ruta:1});
      else for (i = 0; i < 7; i++) G.act.push({t:azar(['coche', 'furgo', 'camion']), c:azar(['azul', 'gris', 'rojo', 'amarillo']), x:-1.75, y:120 + i * 190, h:Math.PI, v:18, contra:1});
      botones(G);
    },
    retomar:function (G, s) {                         // volver a mitad del tramo: lo ya pasado, pasado está
      var y = s - L; G.yo.s = s; G.yo.v = 14; if (y <= 0) return;
      G.toll.concat(G.radar).forEach(function (r) { if (r.y <= y) r.ya = 1; }); G.act.forEach(function (o) { o.y += y; });
      if (G.movil && G.e.movil <= y) G.movil = '';
    },
    mover:function (G, dt) {
      var y = G.yo.s - L, u = G.yo, e = G.e;
      G.act.forEach(function (o) { o.y += (o.contra ? -1 : 1) * o.v * dt; o.nada = Math.abs(o.y - y) > 95; });
      u.dx += Math.max(-3.4 * dt, Math.min(3.4 * dt, G.carril - u.dx)); u.inter = Math.abs(G.carril - u.dx) > 0.2 ? (G.carril < u.dx ? 'I' : 'D') : '';
      if (G.auto && G.carril < 0 && !G.act.some(function (o) { return o.y > y - 14 && o.y < y + 75; })) { if ((G.izq += dt) > 5) { G.izq = 0; cartel('👉 Ya has adelantado: vuelve al carril derecho'); } } else G.izq = 0;
      // la señal más cercana, desde 60 m antes hasta 70 m después
      var s = e.hitos.filter(function (h) { return y > h.y - 60 && y < h.y + 70; }).pop(); G.hud = s ? [].concat(s.s) : []; G.poste = s ? [G.auto ? 7.4 : 6.2, s.y] : [0, -9999];
      var p = e.hitos.filter(function (h) { return h.orden && y > h.y; }).pop(); if (p && G.orden !== p.orden) { G.orden = p.orden; U.pintar(); }
      if (G.movil === 'espera' && y > e.movil) { G.movil = 'suena'; G.tm = 0; U.pip([[880, 0, 0.12], [1100, 0.15, 0.12], [880, 0.5, 0.12], [1100, 0.65, 0.12]]); cartel('📱 Te están llamando'); botones(G); U.pintar(); }
      if (G.movil === 'suena' && (G.tm += dt) > 7) { G.movil = ''; botones(G); U.pintar(); }
      if (G.flash) G.flash = Math.max(0, G.flash - dt * 2.5);
    },
    vigila:function (G) {
      var y = G.yo.s - L, v = G.yo.v * 3.6, e = G.e;
      G.toll.forEach(function (t) { if (t.ya || y < t.y) return; t.ya = 1; var w = V(); if (w.vin < w.dia) { multar('Autopista sin viñeta', 46.5, 'fija', 'tasa compensatoria, bgtoll'); G.flash = 1; cartel('📷 La cámara no encuentra tu viñeta: 46,50 € de tasa compensatoria'); } });
      G.radar.forEach(function (r) {
        if (r.ya || y < r.y) return; r.ya = 1; var h = limite(e, r.y), ex = Math.round(v - h.lim); if (ex <= 3) return;      // margen del juego
        var m = porVelocidad(ex, h.pueblo); multar('Radar: ' + Math.round(v) + ' km/h con límite ' + h.lim, m.e, m.meses ? 'fija' : 'camara', 'чл. 182, ал. ' + (h.pueblo ? 1 : 2)); G.flash = 1; U.pip([[1400, 0, 0.08, 'square']]);
        cartel('📸 <b>Radar:</b> ibas a ' + Math.round(v) + ' con límite ' + h.lim + '. ' + eu(m.e) + (m.meses ? ' y ' + m.meses + ' meses sin permiso' : ''));
        if (m.meses) retirar(G, 'Un radar te pilló a ' + Math.round(v) + ' con límite ' + h.lim + ': ' + m.meses + ' meses sin permiso.');
      });
      return null;
    },
    suelo:function (G, t) {
      var y = U.sitio(G.yo).y, a = Math.floor((y - 50) / 5) * 5, i, k, pb = G.e.pueblo, au = G.auto;
      if (au) { D.rect(3, y, 14.6, 240, '#374151'); D.rect(5.35, y, 0.2, 240, '#f8fafc'); D.rect(-3.65, y, 0.2, 240, '#f8fafc'); D.rect(-6, y, 3, 240, '#65a30d'); D.rect(-6, y, 0.4, 240, '#d6d3d1'); D.rect(-12, y, 9, 240, '#374151'); }
      for (i = a; i < y + 90; i += 5) { D.rect(0, i - 1.5, 0.15, 2, '#e5e7eb'); if (au) D.rect(-12, i - 1.5, 0.15, 2, '#e5e7eb'); }
      if (au) for (i = 0; i < 3; i++) { var yo = y + 90 - ((t / 26 + i * 70 + y) % 190); D.redondo(i % 2 ? -10 : -13.8, yo, 2, 4.6, 0.5, ['#ef4444', '#94a3b8', '#3b82f6'][i]); }
      for (k = Math.floor((y - 60) / 15); k < (y + 100) / 15; k++) {
        var q = 7.5 + 15 * k, en = pb && q > pb[0] && q < pb[1];
        [-1, 1].forEach(function (l) {
          var x = au ? (l > 0 ? 14 : -21) : l * 13.5;
          if (en) { var c = ['#b45309', '#a16207', '#9a3412', '#78716c'][((k % 4) + 4) % 4]; D.redondo(l * 12, q, 7.5, 8.5, 0.6, c); D.rect(l * 12, q, 0.3, 8, 'rgba(255,255,255,.25)'); D.bola(l * 6.8, q + 7, 1.1, '#15803d'); }
          else { D.bola(x, q, 2.1, '#3f6b3c'); D.bola(x + l * 5, q + 6, 2.6, '#3b6438'); }
        });
      }
      G.radar.forEach(function (r) { var x = au ? 8.6 : 5.7; D.rect(x, r.y, 0.25, 1.6, '#94a3b8'); D.redondo(x, r.y + 0.6, 1.3, 1.7, 0.2, '#1f2937'); D.bola(x, r.y + 0.3, 0.4, '#ef4444'); });
      if (pb) D.cebra(0, (pb[0] + pb[1]) / 2);
    },
    encima:function (G) {
      G.toll.forEach(function (r) { D.rect(1.5, r.y, 18, 0.7, '#cbd5e1'); D.rect(10.2, r.y, 0.7, 1.4, '#64748b'); [1.75, -1.75].forEach(function (x) { D.redondo(x, r.y, 1, 1.3, 0.2, '#1e293b'); D.bola(x, r.y - 0.3, 0.3, '#38bdf8'); }); });
      if (G.flash) { var p = U.sitio(G.yo); D.rect(p.x, p.y, 200, 200, 'rgba(255,255,255,' + (G.flash * 0.8) + ')'); }
    },
    acierto:function (G) { return G.limpio; },
    bien:function (G) { return {t:G.limpio ? 'Tramo sin multas.' : 'Llevas multa de este tramo. La verás al llegar.', b:'', e:'', l:''}; }
  };
  function limite(e, y) { var l = e.lim0; e.hitos.forEach(function (h) { if (h.lim && h.y <= y) l = h.lim; }); return {lim:l, pueblo:!!(e.pueblo && y > e.pueblo[0] && y < e.pueblo[1])}; }
  function botones(G) {
    var b = []; if (G.auto) b.push({t:'↔️ Cambiar de carril', f:function () { G.carril = G.carril ? 0 : -3.5; return null; }});
    if (G.movil === 'suena') b.push({t:'📱 Contestar', f:function () { G.movil = ''; multar('Móvil en la mano al volante', 51.13, 'agente', 'чл. 183, ал. 4'); cartel('👮 Un agente te ha visto con el móvil en la mano: 51,13 €. Solo se permite con manos libres.'); botones(G); return null; }}, {t:'🔕 No contestar', f:function () { G.movil = ''; cartel('✅ Bien: con el móvil en la mano no se conduce.'); botones(G); return null; }});
    G.botones = b;
  }

  // ── El control de policía ─────────────────────────────────────────
  function fecha(d) { return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); }
  function caja(h) { var p = $('jg-panel'); p.innerHTML = '<div class="jg-caja jg-alta">' + h + '</div>'; p.style.display = 'flex'; }
  function elegir(h, ops, f) {                        // ops: textos; f(i) devuelve el texto que sale después
    caja(h + '<div id="jq-ops">' + ops.map(function (o, i) { return '<button class="ans" data-k="' + i + '"><div class="atxt">' + esc(o) + '</div></button>'; }).join('') + '</div><div id="jq-fin"></div>');
    var ya = false, sig = null;
    document.querySelectorAll('#jq-ops .ans').forEach(function (b) { b.onclick = function () {
      if (ya) return; ya = true; b.classList.add('sel'); var r = f(+b.dataset.k), g = U.estado(); if (g.pasos) g.quedan = g.pasos.length; U.guardar();   // hecho: al volver no se multa dos veces
      $('jq-fin').innerHTML = '<div class="jq-exp" style="margin-top:8px">' + r + '</div><button class="jg-b" id="jq-ok">Seguir</button>'; $('jq-ok').onclick = function () { sig && sig(); }; $('jq-ok').scrollIntoView({block:'end'});
    }; });
    return function (s) { sig = s; };
  }
  function control(G, sig) {
    var x = G.vida, hoy = new Date(), n = V().multas.length;
    elegir('<div class="jg-t">👮 Control de policía</div><div class="jq-bg">Добър ден! Документите и пожарогасителя, моля.</div><div class="jq-es">¡Buenos días! Los documentos y el extintor, por favor.</div>' +
      '<div class="jq-apa" style="font-size:1rem">🧯 Годен до: ' + fecha(x.ext) + '<br><span style="font-size:.77rem">Válido hasta · hoy es ' + fecha(hoy) + '</span></div><div class="jg-p">El agente te enseña la etiqueta. ¿Tu extintor está en vigor?</div>', ['Sí, está en vigor', 'No, está caducado'], function (i) {
        var cad = x.ext < hoy, l = [];
        l.push((i === (cad ? 1 : 0) ? '✅ Leíste bien la fecha.' : '❌ Mira otra vez la fecha.') + (cad ? ' Está caducado.' : ' Está en vigor.'));
        if (cad) { multar('Extintor sin revisar', 25.56, 'agente', 'чл. 183, ал. 2, т. 5'); l.push('🧯 Extintor sin revisar: 25,56 €'); } else l.push('🧯 Extintor: bien');
        if (x.papeles) l.push('📄 Documentos: bien'); else { multar('No llevas los documentos', 15.34, 'agente', 'чл. 183, ал. 1'); l.push('📄 Sin documentos: 15,34 €'); }
        if (x.cinturon) l.push('🪢 Cinturón: bien'); else { multar('Sin cinturón', 51.13, 'agente', 'чл. 183, ал. 4'); l.push('🪢 Sin cinturón: 51,13 €'); }
        if (V().gtp >= V().dia) l.push('🔍 Revisión anual (ГТП): bien'); else { multar('Sin la revisión anual (ГТП)', 51.13, 'agente', 'чл. 181, т. 1'); l.push('🔍 Revisión anual (ГТП) caducada: 51,13 €. Solo por eso no te retienen el coche; sí lo hacen si tiene una avería peligrosa.'); }
        l.push(V().go >= V().dia ? '🛡️ Seguro: bien' : '🛡️ Seguro caducado. Esto es más serio…');
        return l.map(esc).join('<br>');
      })(function () { var fin = function () { if (V().go < V().dia) sinSeguro(G, sig); else sig(); }; if (V().multas.length > n) boletin(n, fin); else fin(); });
  }
  function sinSeguro(G, sig) {
    multar('Coche sin seguro obligatorio', 127.82, 'fija', 'Кодекс за застраховането, чл. 638');
    elegir('<div class="jg-t">🛡️ Coche sin seguro</div><div class="jq-bg">Нямате «Гражданска отговорност».</div><div class="jq-es">No tiene el seguro de responsabilidad civil.</div><div class="jg-p">Multa de 127,82 € por ser el dueño. Además te <b>retiran el permiso</b> y el <b>coche queda parado</b> hasta que haya seguro. ¿Qué haces?</div>',
      ['Contrato el seguro ahora: 25 € (precio inventado)', 'Dejo el coche ahí y vuelvo en autobús'], function (i) {
        var v = V();
        if (!i) { v.go = v.dia + 29; v.dinero -= 25; guarda(v); return 'Ya hay seguro: te devuelven el permiso y el coche puede seguir. La multa no se borra.'; }
        v.parado = true; guarda(v); acabar(G); return 'El coche no se mueve hasta que tenga seguro. El permiso te lo guardan hasta que lo presentes, como mucho 6 meses (чл. 171).';
      })(sig);
  }
  // ── Situaciones con decisión: qué dice la ley ─────────────────────
  // [dónde, título, frase, [[opción, sanción o null, qué pasa]], búlgaro, español]
  // sanción: {e:€, m:meses sin permiso, l:artículo, f:acaba el viaje}
  var CARTAS = [
    ['pueblo', '🔑 Tu primo te pide el coche', 'No tiene permiso, pero «es solo hasta la tienda».', [['Se lo dejo', {f:1}, 'Lo para la policía. A él, 153,39 € de multa (чл. 177). Si repite en menos de un año ya es DELITO, con pena de cárcel (Código Penal, чл. 343в). Y a TU coche le dan de baja la matrícula de 6 meses a 1 año (чл. 171, т. 2а). Hoy ya no conduces.'], ['No se lo dejo', null, 'Bien. Quien deja el coche a alguien sin permiso se queda sin matrícula de 6 meses a 1 año.']], 'свидетелство за управление', 'permiso de conducir'],
    ['ciudad', '🍺 Has cenado con dos cervezas', 'Tu casa está a diez minutos.', [['Conduzco despacio', {e:255.65, m:6, l:'чл. 174, ал. 1'}, 'Control: 0,6 por mil. Son 255,65 € y 6 meses sin permiso. Con más de 0,8 son el doble.'], ['Duermo una hora y conduzco', {e:255.65, m:6, l:'чл. 174, ал. 1'}, 'Una hora no basta: 0,5 por mil tarda al menos 4 horas en irse. Das positivo.'], ['Vuelvo en taxi', null, 'Perfecto. Es la única respuesta buena, también en el examen.']], 'алкохол', 'alcohol'],
    ['pueblo', '🎈 El agente te pide soplar', 'Has bebido un poco y te pones nervioso.', [['Me niego a soplar', {e:1022.58, m:24, l:'чл. 174, ал. 3'}, 'Negarse es peor que dar positivo bajo: 1.022,58 € y 2 años sin permiso.'], ['Soplo', null, 'Marca 0,3: puedes seguir. Negarse son 2 años sin permiso.']], 'откаже', 'se niega'],
    ['autopista', '🚗🚗 Atasco en la autopista', 'El carril de emergencia está libre.', [['Me meto por el carril de emergencia', {e:511.29, m:3, l:'чл. 178ж'}, '511,29 € y 3 meses sin permiso. Por ahí tienen que pasar las ambulancias.'], ['Espero en mi carril', null, 'Bien. El carril de emergencia es solo para averías o problemas de salud.']], 'лента за принудително спиране', 'carril de parada de emergencia'],
    ['autopista', '🚑 Una ambulancia detrás, con luces y sirena', 'Vas por la izquierda adelantando.', [['Termino tranquilo de adelantar', {e:102.26, l:'чл. 179, ал. 1, т. 6'}, 'No le dejaste paso: 102,26 €.'], ['Me aparto a la derecha en cuanto puedo', null, 'Bien: con luces y sirena se le deja pasar siempre.']], 'специален режим на движение', 'régimen especial de circulación'],
    ['ciudad', '💥 Rozas un coche aparcado', 'No hay nadie mirando.', [['Me voy', {e:102.26, m:3, l:'чл. 175, ал. 1, т. 5'}, 'Un vecino apuntó tu matrícula: 102,26 € y 3 meses sin permiso, por no cumplir tus obligaciones tras un accidente.'], ['Busco al dueño o aviso a la policía', null, 'Bien. Aunque sea un roce, es un accidente y tienes obligaciones.']], 'пътнотранспортно произшествие', 'accidente de tráfico'],
    ['ciudad', '🚦 Rojo, de madrugada', 'No viene nadie.', [['Paso', {e:76.69, l:'чл. 183, ал. 5'}, 'Había cámara: 76,69 €. Si repites, 153,39 € y un mes sin permiso.'], ['Espero al verde', null, 'Bien. El rojo no depende de que venga alguien.']], 'червена светлина', 'luz roja'],
    ['pueblo', '🚶 Peatón en el paso', 'Tienes prisa y él acaba de pisar.', [['Paso antes que él', {e:76.69, l:'чл. 183, ал. 5'}, '76,69 €. Dos sanciones así en un año: multa y pérdida del permiso.'], ['Paro y le dejo cruzar', null, 'Bien.']], 'пешеходна пътека', 'paso de peatones'],
    ['pueblo', '👶 Llevas a un niño pequeño', 'La sillita está en casa.', [['Va en brazos detrás, es cerca', {e:51.13, l:'чл. 183, ал. 4'}, '51,13 €, y un niño en brazos no se puede sujetar en un golpe.'], ['Vuelvo a por la sillita', null, 'Bien.']], 'обезопасителен колан', 'cinturón de seguridad'],
    ['autopista', '👥 Un amigo más', 'Sois seis y el coche tiene cinco plazas.', [['Nos apretamos', {e:51.13, l:'чл. 181, т. 7'}, '51,13 € por llevar más pasajeros que plazas.'], ['Uno va en autobús', null, 'Bien: tantos pasajeros como plazas.']], 'пътници', 'pasajeros'],
    ['autopista', '🔧 Avería: el coche se queda en el carril', 'Empieza a anochecer.', [['Llamo a la grúa y espero dentro', {e:102.26, l:'чл. 179, ал. 1, т. 1'}, 'No señalizaste el coche: 102,26 €, y te pueden embestir.'], ['Chaleco, luces de emergencia y triángulo', null, 'Bien. En autopista, el triángulo a 100 metros como mínimo.']], 'предупредителен светлоотразителен триъгълник', 'triángulo reflectante de advertencia'],
    ['ciudad', '🚌 El carril BUS va vacío', 'Tu carril está parado.', [['Voy por el carril BUS', {e:51.13, l:'чл. 183, ал. 4'}, '51,13 €: es solo para el transporte público.'], ['Sigo en mi carril', null, 'Bien.']], 'BUS-лентата', 'el carril BUS'],
    ['ciudad', '🏁 Te retan en el semáforo', 'Un coche acelera a tu lado.', [['Acepto la carrera', {e:1533.88, m:12, l:'чл. 175а'}, 'Carrera ilegal: 1.533,88 € y 12 meses sin permiso. Al coche, 3 meses parado.'], ['Lo ignoro', null, 'Bien.']], 'нерегламентирани състезания', 'carreras no autorizadas']
  ];
  var usadas = [];
  function carta(donde) {
    return function (G, sig) {
      var l = CARTAS.filter(function (c) { return c[0] === donde && usadas.indexOf(c[1]) < 0; }); if (!l.length) { usadas = usadas.filter(function (t) { return !CARTAS.some(function (c) { return c[0] === donde && c[1] === t; }); }); l = CARTAS.filter(function (c) { return c[0] === donde; }); }
      var c = azar(l), o = c[3].slice().sort(function () { return Math.random() - 0.5; }); usadas.push(c[1]);
      elegir('<div class="jg-t">' + c[1] + '</div><div class="jg-p">' + c[2] + ' ¿Qué haces?</div>', o.map(function (x) { return x[0]; }), function (i) {
        var s = o[i][1]; U.pip(s ? [[220, 0, 0.18, 'square']] : [[660, 0, 0.12], [880, 0.1, 0.18]]);
        if (s) { G.bien = false; if (s.e) multar(c[1].replace(/^[^ ]+ /, ''), s.e, s.m ? 'fija' : 'agente', s.l); if (s.m) retirar(G, o[i][2]); else if (s.f) { G.nMultas = (G.nMultas || 0) + 1; acabar(G); } }
        return (s ? '❌ ' : '✅ ') + esc(o[i][2]) + '<div class="jg-bg">' + esc(c[4]) + ' = ' + esc(c[5]) + '</div>';
      })(sig);
    };
  }
  function boletin(n, sig) {
    var v = V(), t = v.multas.slice(n).reduce(function (a, m) { return a + m.e; }, 0);
    elegir('<div class="jg-t">🧾 Boletín (фиш): ' + eu(t) + '</div><div class="jg-p">El agente rellena el boletín y te lo da para firmar. ¿Qué haces?</div>', ['Lo firmo', 'No estoy de acuerdo y no lo firmo'], function (i) {
      if (!i) return 'Firmado. Tienes 7 días para pagarlo con descuento: el 80 %. Si no lo pagas, se convierte en una sanción que se cobra por la fuerza (чл. 186).';
      var w = V(); w.multas.slice(n).forEach(function (m) { m.tipo = 'fija'; }); guarda(w);
      return 'Puedes negarte. Entonces el agente levanta un ACTA (акт) y se abre un expediente: no hay descuento y puedes presentar objeciones. En el examen: si no firmas o no estás de acuerdo, acta en lugar de boletín.';
    })(sig);
  }
  // ── Aparcar en la zona azul ───────────────────────────────────────
  function zona(G, sig) {
    var c = azar([['martes a las 11:00', true], ['jueves a las 16:00', true], ['sábado a las 12:00', true], ['domingo a las 12:00', false], ['miércoles a las 21:00', false]]);
    elegir('<div class="jg-t">🅿️ Синя зона = zona azul</div><div class="jg-p">Aparcas en el centro de Sofía un <b>' + c[0] + '</b> y te vas 2 horas. La zona se paga de lunes a sábado, de 8:30 a 20:00: 1,02 € la hora, máximo 2 horas.</div>', ['Pago 2 horas: 2,04 €', 'Pago 1 hora: 1,02 €', 'No pago'], function (i) {
      if (i < 2) cobra(i ? -1.02 : -2.04);
      if (!c[1]) return i === 2 ? '✅ A esa hora no se paga: te has ahorrado el dinero.' : 'A esa hora no había que pagar. Lee siempre el horario de la placa.';
      if (i === 0) return '✅ Pagado. Al volver, el coche está como lo dejaste.';
      cobra(-(15.34 + (i === 1 ? 1.02 : 2.04))); G.nMultas = (G.nMultas || 0) + 1; G.bien = false;
      return (i === 1 ? '⛓️ Se te acabó la hora pagada. ' : '⛓️ ') + 'Te han puesto el CEPO (скоба). Quitarlo cuesta 15,34 € más las horas sin pagar. Ya te lo hemos descontado.';
    })(sig);
  }

  // ── El día de viaje ───────────────────────────────────────────────
  var RUTAS = [{de:'Plovdiv', pueblo:'Ihtiman', bg:'Ихтиман', a:'Sofía', au:'Trakia (Тракия)'}, {de:'Blagoevgrad', pueblo:'Dúpnitsa', bg:'Дупница', a:'Sofía', au:'Struma (Струма)'}];
  function r15(n) { return Math.round(n / 15) * 15; }
  function autopista(R) {
    var ob = 330 + r15(Math.random() * 90), obras = Math.random() < 0.6, h = [{y:-45, s:'autop', lim:140, orden:'🛣️ Autopista ' + R.au}], ra = [200 + Math.random() * 60, 1000 + Math.random() * 200];
    if (obras) { h.push({y:ob, s:['max:100', 'p:obras'], lim:100}, {y:ob + 330, s:'fin:100', lim:140}); ra.push(ob + 150 + Math.random() * 120); }
    return {k:'ruta', via:'autopista', largo:1275, nombre:'🛣️ Autopista ' + R.au, lim0:90, hitos:h, radares:ra, toll:[90], movil:Math.random() < 0.5 ? 560 : 0};
  }
  function carretera(R) {
    var ra = [390 + Math.random() * 100]; if (Math.random() < 0.6) ra.push(770 + Math.random() * 60); if (Math.random() < 0.4) ra.push(150);
    return {k:'ruta', via:'carretera', largo:900, nombre:'🌳 Carretera a ' + R.pueblo, lim0:90, pueblo:[300, 630], hitos:[{y:-45, s:'finautop', lim:90}, {y:300, s:'pob:' + R.bg, lim:50, orden:'🏘️ ' + R.pueblo}, {y:630, s:'finpob:' + R.bg, lim:90, orden:'🌳 Carretera a ' + R.a}], radares:ra, movil:Math.random() < 0.3 ? 200 : 0};
  }
  function suceso(tp, mas) { return Object.assign({k:'suceso', tp:tp, qs:JUEGO_VIAJE.elegirPreguntas([tp], 1, []), ces:1}, mas || {}); }
  function situacion(ids) { return JUEGO_ESC.filter(function (e) { return ids.indexOf(e.id) >= 0; }); }
  function dia(R) {
    var ci = situacion([6553, 6524, 6592, 5900, 5884, 5848, 5615, 6277, 6335]), ap = situacion([7809, 5657, 5544, 5549, 5562]);
    return [azar(ci), autopista(R), suceso(azar(['autopista', 'avisar', 'distancia', 'averia', 'cansancio', 'tunel']), {extra:['carta:autopista']}), carretera(R),
      suceso(azar(['docs', 'multas', 'permisos']), {s:['policia', '👮 Control de policía', 'Te mandan parar a la salida del pueblo.'], extra:['control']}),
      suceso(azar(['ninos', 'peatones', 'dosruedas', 'tren', 'visib', 'luces']), {extra:['carta:pueblo']}), JUEGO_TRES.una(), azar(ci), azar(ap),
      suceso('parar', {s:['aparcar', '🅿️ Aparcar en Sofía', 'Has llegado. Toca dejar el coche.'], extra:['carta:ciudad', 'zona']})];
  }

  // ── Antes de salir ────────────────────────────────────────────────
  var X = null;
  function preparar() { var d = new Date(), c = Math.random() < 0.5; d.setDate(1); d.setMonth(d.getMonth() + (c ? -1 - Math.floor(Math.random() * 5) : 2 + Math.floor(Math.random() * 9))); X = {ext:d, papeles:false, cinturon:false, ruta:azar([0, 1])}; }
  function salida() {
    U.menu(); if (!X) preparar(); var v = V(), R = RUTAS[X.ruta];
    if (v.retirado) {
      caja('<div class="jg-t">🚫 Te han retirado el permiso</div><div class="jg-p">' + esc(v.motivo || '') + '</div><div class="jg-p">En el juego lo recuperas con un examen: 6 preguntas de multas y velocidad.</div><button class="jg-b" onclick="JUEGO_VIDA.recuperar()">📋 Hacer el examen</button><button class="jg-b jg-b2" onclick="JUEGO_UI.menu()">Volver</button>'); return;
    }
    function b(f, t, on) { return '<button class="jg-n" onclick="JUEGO_VIDA.' + f + '"' + (on ? ' style="outline:2px solid #22c55e"' : '') + '><span style="flex:1">' + t + '</span><span>' + (on ? '✅' : '') + '</span></button>'; }
    caja('<div class="jg-t">🧳 Día ' + v.dia + ' · 💶 ' + eu(v.dinero) + '</div><div class="jg-p"><b>' + R.de + ' → ' + R.pueblo + ' → ' + R.a + '</b>, por la autopista ' + R.au + '. Prepara el coche como en la vida real. Hoy es ' + fecha(new Date()) + '.</div>' +
      b("pon('cinturon')", '🪢 Abrocharte el cinturón', X.cinturon) + b("pon('papeles')", '📄 Coger el permiso y los papeles', X.papeles) +
      '<div class="jg-p" style="margin-top:10px">🧯 Etiqueta del extintor: <b>Годен до ' + fecha(X.ext) + '</b> (válido hasta)</div>' + b('extintor()', '🔧 Llevarlo a revisar · 10 € (precio inventado)', X.rev) +
      '<div class="jg-p" style="margin-top:10px">🛣️ Viñeta: <b>' + (v.vin >= v.dia ? 'válida hasta el día ' + v.vin : 'no tienes') + '</b></div><div style="display:flex;gap:6px">' + [['1 día', 1, 5.3], ['7 días', 7, 10], ['1 año', 365, 64.5]].map(function (q) { return '<button class="jg-b jg-b2" style="margin-top:0;padding:9px 4px" onclick="JUEGO_VIDA.vineta(' + q[1] + ',' + q[2] + ')">' + q[0] + '<br>' + eu(q[2]) + '</button>'; }).join('') + '</div>' +
      papel('🛡️ Seguro obligatorio (Гражданска отговорност)', v.go, v.dia, 'seguro()', 'Renovar 30 días · 25 €') + papel('🔍 Revisión anual, la ITV búlgara (ГТП)', v.gtp, v.dia, 'gtp()', 'Pasarla · 20 €') +
      '<div class="jg-p" style="color:var(--fg2)"><small>Los precios del seguro y de la revisión son inventados y duran menos que en la realidad.</small></div>' + LEY +
      (v.parado && v.go < v.dia ? '<div class="jg-p" style="color:#f87171">🚫 El coche está parado hasta que tenga seguro.</div>' : '<button class="jg-b" onclick="JUEGO_VIDA.salir()">🚗 Salir de viaje</button>') + '<button class="jg-b jg-b2" onclick="JUEGO_UI.menu()">Volver</button>');
  }
  function papel(t, hasta, dia, f, b) {
    var mal = hasta < dia; return '<div class="jg-p" style="margin-top:10px">' + t + ': <b style="color:' + (mal ? '#f87171' : 'inherit') + '">' + (mal ? (f[0] === 'g' ? 'caducada' : 'caducado') : 'vale hasta el día ' + hasta) + '</b></div>' + (hasta - dia > 3 ? '' : '<button class="jg-n" style="margin-top:0" onclick="JUEGO_VIDA.' + f + '"><span style="flex:1">' + b + '</span></button>');
  }
  var LEY = '<details class="jg-d"><summary>⚖️ ¿Qué me pasa si…?</summary><div class="jq-exp" style="margin-top:6px">🛡️ NO TENGO SEGURO: 127,82 € al dueño (204,52 € si conduces un coche ajeno). Te retiran el permiso y paran el coche hasta que haya seguro.\n\n🔍 NO PASÉ LA REVISIÓN ANUAL (ГТП, годишен технически преглед): 51,13 €. No te retienen el coche solo por eso, pero sí si tiene una avería peligrosa. Coche nuevo: antes de cumplir 3 y 5 años; después, cada año.\n\n🚫 CONDUZCO SIN PERMISO: 153,39 €. Al coche le dan de baja la matrícula de 6 meses a 1 año. Si repites en un año, es delito y puede haber cárcel.\n\n📄 ME OLVIDÉ EL PERMISO EN CASA: 15,34 €. No es lo mismo que no tenerlo.\n\n🍺 ALCOHOL: de 0,5 a 0,8, 255,65 € y 6 meses; hasta 1,2, 511,29 € y 12 meses. Negarse a soplar, 1.022,58 € y 2 años.\n\nImportes de la ley en levas, pasados a euros.</div></details>';
  function salir() { var x = X; X = null; U.empezar(dia(RUTAS[x.ruta]), {vida:x, viaje:'vida'}); }

  // ── Al llegar: el buzón ───────────────────────────────────────────
  var DESC = {camara:0.7, agente:0.8, fija:1};
  function fin(G) {
    var v = V(), b = G.buenas || 0, paga = 30 + b * 3, viejas = v.multas.filter(function (m) { return m.dia < v.dia; }), t = 0; v.dinero += paga;
    viejas.forEach(function (m) { t += m.e; }); v.dinero -= t; v.multas = v.multas.filter(function (m) { return m.dia >= v.dia; }); guarda(v);
    buzon('<div class="jg-t">🏁 Has llegado' + (G.nMultas ? '' : ' sin una sola multa 🏆') + '</div><div class="jg-p">Preguntas a la primera: ' + b + ' de ' + (G.total || 0) + '. Cobras ' + eu(paga) + ' (sueldo del juego).' + (viejas.length ? '<br>⚖️ No pagaste ' + viejas.length + (viejas.length > 1 ? ' multas' : ' multa') + ' del viaje anterior: se cobran enteras por la fuerza, ' + eu(t) + '.' : '') + '</div>');
  }
  function buzon(cab) {
    var v = V(), h = v.multas.map(function (m, i) { var p = m.e * DESC[m.tipo]; return '<div class="jq-exp" style="margin-top:6px"><b>' + esc(m.d) + '</b> · ' + eu(m.e) + ' <small>(' + esc(m.ley) + ')</small><button class="jg-b" style="padding:9px" onclick="JUEGO_VIDA.paga(' + i + ')">Pagar ' + eu(p) + (DESC[m.tipo] < 1 ? ' (' + DESC[m.tipo] * 100 + ' %)' : '') + '</button></div>'; }).join('');
    X = null; buzon.cab = cab;
    caja(cab + '<div class="jg-p">💶 Te quedan <b>' + eu(v.dinero) + '</b></div>' + (h ? '<div class="jg-t">📬 Multas en el buzón</div>' + h +
      '<details class="jg-d"><summary>❓ ¿Qué pasa si recibo una multa?</summary><div class="jq-exp" style="margin-top:6px">📸 De RADAR (електронен фиш): llega a nombre del dueño del coche. Tienes 14 días para pagar el 70 %, decir por escrito quién conducía, o recurrir al juez.\n\n👮 De un AGENTE (фиш): 7 días para pagar el 80 %.\n\n✍️ Si no firmas o no estás de acuerdo: se levanta acta (акт).\n\n🛣️ Sin VIÑETA: tasa compensatoria de 46,50 €. Si no la pagas, la multa es mayor (153,39 €).\n\n⏰ Si no pagas: la sanción queda firme y se cobra entera por la fuerza. En el juego, al final del viaje siguiente.</div></details>' + LEY +
      '<button class="jg-b jg-b2" onclick="JUEGO_VIDA.pregunta()">📋 Pregunta del examen sobre multas</button>' : '<div class="jg-p">📭 El buzón está vacío.</div>') +
      '<button class="jg-b" onclick="JUEGO_VIDA.otro()">🧳 Día siguiente</button><button class="jg-b jg-b2" onclick="JUEGO_VIDA.menu()">🗺️ Menú</button>');
  }
  function cierra() { var v = V(); v.dia++; if (v.dinero < 0) { v.dinero = 80; v.dia += 7; guarda(v); return true; } guarda(v); return false; }
  window.JUEGO_VIDA = {
    salida:salida, salir:salir, multar:multar, fin:fin, estado:V, dia:function () { return dia(azar(RUTAS)); }, porVelocidad:porVelocidad, limite:limite, control:control, zona:zona,
    pon:function (k) { X[k] = !X[k]; salida(); }, extintor:function () { if (X.rev) return; cobra(-10); var d = new Date(); d.setFullYear(d.getFullYear() + 1); X.ext = d; X.rev = true; salida(); },
    vineta:function (n, p) { var v = V(); if (v.vin >= v.dia) { toast('Ya tienes viñeta en vigor'); return; } v.vin = v.dia + n - 1; v.dinero -= p; guarda(v); salida(); },
    seguro:function () { var v = V(); v.go = v.dia + 29; v.parado = false; v.dinero -= 25; guarda(v); salida(); }, gtp:function () { var v = V(); v.gtp = v.dia + 59; v.dinero -= 20; guarda(v); salida(); }, cartas:CARTAS, carta:carta, pasos:{control:control, zona:zona, 'carta:autopista':carta('autopista'), 'carta:pueblo':carta('pueblo'), 'carta:ciudad':carta('ciudad')},
    paga:function (i) { var v = V(), m = v.multas.splice(i, 1)[0]; if (!m) return; v.dinero -= m.e * DESC[m.tipo]; guarda(v); buzon(buzon.cab); },
    otro:function () { if (cierra()) toast('Sin dinero: trabajas una semana', 4000); salida(); }, menu:function () { cierra(); U.menu(); },
    pregunta:function () { var G = {e:{tp:'multas'}, pasos:[], bien:true, alFin:function () { buzon(buzon.cab); }}, l = [8296, 8294, 8297, 11385, 5498, 5499, 11387, 11501].filter(function (i) { return ALL_MAP[i]; }); JUEGO_VIAJE.preguntar(G, azar(l)); },
    recuperar:function () { var q = JUEGO_VIAJE.elegirPreguntas(['multas'], 4, []).concat(JUEGO_VIAJE.elegirPreguntas(['velocidad'], 2, [])); U.empezar([{k:'suceso', tp:'multas', qs:q, ces:1, s:['policia', '📋 Recuperar el permiso', 'Responde para volver a conducir.']}], {viaje:'vida', recupera:true}); },
    recuperado:function () { var v = V(); v.retirado = false; guarda(v); caja('<div class="jg-t">🎉 Permiso recuperado</div><button class="jg-b" onclick="JUEGO_VIDA.salida()">🧳 Volver a viajar</button>'); }
  };
})();
