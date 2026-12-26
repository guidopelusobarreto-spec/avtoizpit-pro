// ═══════════════════════════════════════════════════════════════════
// JUEGO «CONDUCIR» — tipos de escena y niveles. El motor está en juego.js.
// Cada escena copia una pregunta del banco (id) cuya imagen se ha mirado;
// las que no llevan imagen salen del texto de la pregunta.
// ces: lo que dice el BANCO → 1 = hay que parar, ceder o no hacerlo; 0 = se puede.
// Solo lo usa tools/prueba_juego.py para comprobar el juego.
// ═══════════════════════════════════════════════════════════════════
(function () {
  var U = JUEGO_UI, D = U.d, L = JUEGO.L, May = U.May;
  function R(t, l, b, e) { return {t:t, l:l || '', b:b || '', e:e || ''}; }
  function nombre(o) {
    var f = o.t === 'furgo' || o.t === 'ambul' || o.t === 'moto';
    var c = f ? {rojo:'roja', amarillo:'amarilla', blanco:'blanca'}[o.c] || o.c : o.c;
    return {tranvia:'el tranvía', furgo:'la furgoneta ' + c, coche:'el coche ' + c, ambul:'la ambulancia', bomb:'el camión de bomberos', bus:'el autobús', camion:'el camión', moto:'la moto', tractor:'el tractor', bici:'la bicicleta', sidecar:'la moto con sidecar'}[o.t];
  }
  function al(n) { return n.replace(/^el /, 'al ').replace(/^la /, 'a la '); }
  function del(n) { return n.replace(/^el /, 'del ').replace(/^la /, 'de la '); }
  var R_STOP = {t:'No paraste en el STOP', r:R('Con STOP te detienes siempre antes de la línea, con el coche quieto, aunque no venga nadie. Después cedes a quien le toque.', '', 'трябва да спра', 'debo parar')};
  var R_PEA = R('Al girar cedes a los peatones que cruzan la calle en la que entras, haya o no paso pintado.', 'чл. 119', 'да пропусна пешеходеца', 'dejar pasar al peatón');

  // ── CRUCE, con señales, semáforo o agente ─────────────────────────
  // luz: v verde, r rojo, ra rojo y ámbar, lejos/cerca (se pone ámbar), i ámbar intermitente.
  // ag: pecho, espalda, frente (cara y brazo hacia ti), der, arriba → cerrado; costado, izq → abierto.
  var AG = {
    pecho:['Le ves el pecho'], espalda:['Te da la espalda'], frente:['Lo tienes de cara, con el brazo hacia delante'],
    der:['Con el brazo extendido solo pasa quien ve su hombro izquierdo, y tú ves el derecho'], arriba:['Brazo en alto: «¡Atención, para!», para todos']
  };
  function abierto() { var a = U.estado().ag; return a === 'costado' || a === 'izq'; }
  function razonCedo(G, o, r) {
    var n = May(nombre(o));
    if (r === 'especial') return R(n + ' va con luces y sirena: le dejas pasar, aunque tengas verde o prioridad.', 'чл. 91', 'специален режим на движение', 'régimen especial de circulación');
    if (r === 'derecha') return R(n + ' viene por tu derecha y ninguna señal decide: pasa antes que tú.', 'чл. 48', 'от дясната ми страна', 'a mi derecha');
    if (r === 'bucle') return R('Es el bucle de tres: tú esperas ' + al(nombre(G.bu.X)) + ', que a su vez espera ' + al(nombre(o)) + '. Primero sale ' + nombre(o) + ', y tú el último.', '', 'да пропусна ' + 'двата автомобила', 'dejar pasar a los dos coches');
    if (r === 'giro') return R(n + ' viene de frente y tú giras a la izquierda: el que gira a la izquierda cede.', 'чл. 37, ал. 1', 'завивам наляво', 'giro a la izquierda');
    if (r === 'tranvia') return R('El tranvía pasa antes que tú, aunque sea él quien gira y aunque lleves el rombo.', 'чл. 48', 'да пропусна трамвая', 'dejar pasar al tranvía');
    return R(n + ' va por la vía con prioridad y tú no.' + (G.e.panel ? ' Míralo en el panel: el trazo grueso es la vía con prioridad.' : ''), 'чл. 50, ал. 1', 'пътя с предимство', 'la vía con prioridad');
  }
  function relaciones(G) {
    var e = G.e, l = G.luz, reg = G.ag || (l && l !== 'i');
    G.pp = G.ag ? (abierto() ? 'SN' : 'EO') : l === 'v' ? 'SN' : l && l !== 'i' ? 'EO' : e.pp;
    G.bu = JUEGO.bucle([G.yo].concat(G.otros), G.pp);
    G.otros.forEach(function (o) {
      o.razon = JUEGO.pasa(G.yo, o, G.pp, G.bu); o.libre = JUEGO.libre(G.yo, o);
      o.espera = G.otros.filter(function (u) { return u !== o && JUEGO.pasa(o, u, G.pp, G.bu); }).map(function (u) { return {u:u, s:JUEGO.libre(o, u)}; });
      if (JUEGO.pasa(o, G.yo, G.pp, G.bu)) o.espera.push({u:G.yo, s:JUEGO.libre(o, G.yo)});
      o.veto = !!reg && !o.sir && ((G.ag === 'arriba') || l === 'a' || l === 'ra' || G.pp.indexOf(o.b) < 0);
    });
  }
  function debo(G) { return G.otros.filter(function (o) { return o.razon && o.s < o.libre && !(o.veto && o.s <= o.lin); })[0]; }
  function motivoLuz(G) {
    if (G.ag && !abierto()) return {t:'El agente no te da paso', r:R(AG[G.ag][0] + (G.ag === 'arriba' ? '.' : ': para ti está cerrado.') + (G.e.luz || G.e.sen ? ' El agente manda sobre el semáforo y las señales.' : ''), 'ППЗДвП, чл. 29', 'преминаването е забранено', 'el paso está prohibido')};
    if (G.ag) return null;
    if (G.luz === 'r') return {t:'Pasaste en rojo', r:R('Con la luz roja no se entra en el cruce.', '', 'преминаването е забранено', 'el paso está prohibido')};
    if (G.luz === 'ra') return {t:'Saliste antes del verde', r:R('Rojo y ámbar juntos: prepárate, pero todavía no se entra.', '', 'навлизането в кръстовището е забранено', 'está prohibido entrar en la intersección')};
    if (G.luz === 'a' && !G.apurado) return {t:'Pasaste en ámbar', r:R('El ámbar fijo significa «¡Atención, para!». Solo se pasa si ya no puedes parar sin peligro, y tú tenías sitio.', '', 'внимание, спри', 'atención, para')};
    if (G.cola && G.cola[0].s < L + 24) return {t:'Te quedas dentro del cruce', r:R('Tienes verde, pero al otro lado no hay sitio. Si vas a quedarte parado dentro, no entras.', '', 'поради задръстване', 'a causa de un atasco')};
    return null;
  }
  JUEGO_K.cruce = {
    cargar:function (G) {
      var e = G.e, F = L - JUEGO.LINEA;
      G.brazos = e.sin ? 'SEO' : 'SENO'; G.ag = e.ag || null;
      G.luz = e.luz ? {lejos:'v', cerca:'v', cola:'v'}[e.luz] || e.luz : null;
      G.hud = [].concat(e.sen || [], e.luz ? 'luz' : [], e.panel ? 'panel:' + e.pp : [], e.ag ? 'agente' : []);
      G.pre = e.pre ? 1 : 0; G.apurado = false; G.suelta = false; G.quieto = 0; G.cola = null; G.tl = 0;
      G.otros.forEach(function (o) { o.lin = F - JUEGO.LARGO[o.t] / 2; o.s = o.lin - 14; o.v = 0; });
      if (e.luz === 'cola') G.cola = [0, 6, 12, 18].map(function (d, i) { var o = {b:'S', g:'R', t:i % 2 ? 'furgo' : 'coche', c:['rojo', 'gris', 'azul', 'amarillo'][i], s:L + 8.5 + d, v:0, lin:0, frena:true, fijo:true}; G.act.push(o); return o; });
      relaciones(G);
      var lin = F - 2.2, regula = e.ag || (e.luz && e.luz !== 'i');
      function linea2(s, q) { return {s:s, bloq:function () { return U.estorba(q) || (q.est === 0 && G.yo.s > s - 9) ? {t:'Tenías que dejar pasar al peatón', r:R_PEA, malo:q} : null; }}; }
      if (e.pea === 'S') {                            // peatón delante, antes del cruce
        var q0 = {eje:'x', c:-4.4, dir:1, carril:1.75, fijo:-10.4, v:1.5, est:0, color:'#2563eb'}; G.pea.push(q0);
        lin = L - 12.4 - 2.2; q0.sale = lin - 16;
        G.lin.push({s:lin, bloq:function () { return U.estorba(q0) || q0.est === 0 ? {t:'Tenías que dejar pasar al peatón', r:R('En el cruce, el peatón que sigue la línea de la acera va por un paso de peatones, aunque no esté pintado: le cedes.', 'чл. 119', 'да пропусна пешеходеца', 'dejar pasar al peatón'), malo:q0} : null; }});
        return;
      }
      G.lin.push({s:lin, para:e.sen === 'stop' && !regula ? R_STOP : null, bloq:function () {
        var m = motivoLuz(G); if (m) return m;
        var o = debo(G); return o ? {t:'Tenías que dejar pasar ' + al(nombre(o)), r:razonCedo(G, o, o.razon), malo:o} : null;
      }});
      if (G.bu) G.lin[0].paciencia = 1;               // en el bucle nadie te mete prisa
      if (e.pea) {                                    // peatón en la calle a la que giras
        var der = e.g === 'D', q = {eje:'y', c:der ? 4.4 : -4.4, dir:der ? -1 : 1, carril:der ? -1.75 : 1.75, fijo:der ? 10.4 : -10.4, v:1.5, est:0, color:'#dc2626'};
        G.pea.push(q); q.sale = lin - 20; G.lin[0].paciencia = 1; G.lin.push(linea2(der ? 80.6 : 86.2, q)); G.meta = der ? 90 : 95;
      }
    },
    mover:function (G, dt, falta) {
      var y = G.yo, e = G.e, ln = G.lin[0], f = ln.s - y.s, antes = G.luz, an = G.ag;
      if (G.pre === 1 && f < 14) { G.pre = 2; JUEGO_TRES.preguntar(G); return; }
      G.pea.forEach(function (q) { if (q.est === 0 && y.s > q.sale) q.est = 1; });
      // el semáforo y el agente cambian cuando llevas un rato parado
      if (G.luz === 'v' && !G.fin && !ln.hecho && ((e.luz === 'lejos' && f < 26) || (e.luz === 'cerca' && f < 5)) && !G.yaA) { G.luz = 'a'; G.yaA = 1; G.apurado = y.v * y.v / 16 > f; G.tl = 0; }
      G.tl += dt;
      if (G.luz === 'a' && G.tl > 2.5) { G.luz = 'r'; G.apurado = false; }
      var dentro = G.otros.some(function (o) { return !o.veto && (o.b === 'E' || o.b === 'O') && o.s > o.lin + 0.5 && o.s < L + 12; }), ya = !dentro && (ln.espera || 0) > 3;
      if (G.luz === 'r' && !G.ag && ya) { G.luz = 'ra'; G.tl = 0; }
      if (G.luz === 'ra' && !G.ag && ((G.tl > 1.6 && e.luz !== 'ra') || (e.luz === 'ra' && (ln.espera || 0) > 1.5))) G.luz = 'v';
      if (G.ag && !abierto() && ya) G.ag = 'costado';
      if (G.luz !== antes || G.ag !== an) relaciones(G);
      if (G.cola && (ln.espera || 0) > 2.5) G.cola.forEach(function (o, i) { if (ln.espera > 2.5 + 0.35 * (3 - i)) { o.frena = false; o.fijo = false; } });
      if (G.cola) G.cola.forEach(function (o) { if (!o.fijo) { o.v = Math.min(16, o.v + 5 * dt); o.s += o.v * dt; } });
      if (f < 10 || (f < 34 && y.v < 0.5 && (G.quieto += dt) > 1)) G.suelta = true;
      G.otros.forEach(function (o) {
        var tope = G.suelta ? o.lin : o.lin - 14 * Math.max(0, Math.min(1, (f - 16) / 26)), v = o.sir ? 12 : 9;
        if (G.suelta && !o.veto && o.espera.every(function (w) { return w.u.s > w.s; })) tope = 1e9;
        if (o.s > o.lin + 0.5) tope = 1e9;
        if (o.s > L + 8) v = 17;
        var obj = Math.min(v, Math.max(0, (tope - o.s) * 2.2));
        o.v += Math.max(-9 * dt, Math.min(9 * dt, obj - o.v));
        if (o.s < tope) o.s = Math.min(tope, o.s + Math.max(0, o.v) * dt);
      });
    },
    encima:function (G) { if (G.pre > 1 && !G.fin) JUEGO_TRES.flechas(G); },
    suelo:function (G) {
      if (G.ag) { var c = D.cx(); c.save(); c.scale(1.5, 1.5); var a = {pecho:[0, -1], frente:[0, -1], espalda:[0, 1], der:[1, 0], izq:[-1, 0]}[G.ag]; D.redondo(0, 0, a && a[0] ? 0.8 : 1.4, a && a[0] ? 1.4 : 0.8, 0.3, '#bef264'); D.bola(0, 0, 0.42, '#1e293b'); if (G.ag === 'der' || G.ag === 'izq' || G.ag === 'frente') D.rect(a[0] * 1, a[1] * 1, a[0] ? 1.7 : 0.25, a[0] ? 0.25 : 1.7, '#f8fafc'); c.restore(); }
    },
    bien:function (G) {
      var e = G.e, i, o, r, ce = G.otros.filter(function (o) { return o.razon && !o.veto; })[0];
      if (e.pea) return R(e.pea === 'S' ? 'Dejaste cruzar al peatón: la prolongación de la acera cuenta como paso, esté o no pintada.' : 'Dejaste cruzar al peatón de la calle a la que girabas.', '', 'да пропусна пешеходеца', 'dejar pasar al peatón');
      if (e.ag) return e.ag === 'costado' || e.ag === 'izq' ? R('El agente te da paso' + (e.ag === 'izq' ? ': ves su hombro izquierdo y el brazo delante' : ': le ves el costado') + '. Manda sobre semáforos y señales.', '', 'преминаването е разрешено', 'el paso está permitido') : R('Esperaste a que el agente te diera paso.', '', 'преминаването е забранено', 'el paso está prohibido');
      if (e.luz === 'r' || e.luz === 'ra') return R('Esperaste al verde.', '', 'преминаването е забранено', 'el paso está prohibido');
      if (e.luz === 'lejos') return R('El ámbar fijo manda parar si puedes hacerlo sin peligro.', '', 'внимание, спри', 'atención, para');
      if (e.luz === 'cerca') return R('Se puso ámbar cuando ya no podías parar sin peligro: en ese caso se pasa.', '', 'опасност', 'peligro');
      if (e.luz === 'cola') return R('Con verde tampoco se entra si vas a quedarte dentro del cruce.', '', 'поради задръстване', 'a causa de un atasco');
      if (G.bu && G.bu.T === G.yo) return R('Bucle de tres: saliste tú primero, porque no tenías a nadie por la derecha. En la calle, asegúrate antes de que el de frente te espera.', '', 'да премина преди двата автомобила', 'pasar antes que los dos coches');
      if (ce) { r = razonCedo(G, ce, ce.razon); return e.sen === 'stop' && !e.luz ? R('Paraste en el STOP. ' + r.t, r.l, 'трябва да спра', 'debo parar') : r; }
      if (e.luz === 'v' && !G.otros.some(function (o) { return !o.veto; })) return R(e.sen ? 'Tienes verde: el semáforo manda sobre la señal de prioridad.' : 'Tienes verde y nadie a quien ceder.', '', 'сигнала на светофара', 'la señal del semáforo');
      for (i = 0; i < G.otros.length; i++) {
        o = G.otros[i]; r = JUEGO.cede(o, G.yo, G.pp); if (o.veto) continue;
        if (r === 'prio') return R('Vas por la vía con prioridad: ' + nombre(o) + ' te cede.' + (o.t === 'bomb' ? ' Sin luces y sirena es un vehículo más.' : ''), 'чл. 50, ал. 1', 'път с предимство', 'vía con prioridad');
        if (r === 'derecha') return R('Tú vienes por la derecha ' + del(nombre(o)) + ': te cede.', 'чл. 48', 'от дясната страна', 'por la derecha');
        if (r === 'giro') return R(May(nombre(o)) + ' gira a su izquierda: le toca ceder.', 'чл. 37, ал. 1', 'завива наляво', 'gira a la izquierda');
      }
      return e.sen === 'stop' ? R('Paraste en el STOP. Hay que parar siempre, aunque no venga nadie.', '', 'трябва да спра', 'debo parar') : R('No venía nadie a quien ceder.');
    }
  };

  // ── CALLE RECTA: pasos de peatones, niños, paradas ────────────────
  // y en metros: 0 = lo que pasa; tú vienes de abajo (negativo).
  function yo(G) { return G.yo.s - L; }
  function quieto(t, c, x, y, mas) { return Object.assign({t:t, c:c, x:x, y:y, h:0, v:0}, mas || {}); }
  function rapido(G, motivo) {
    var y = yo(G), z = G.e.lento; if (!z || y < z[0] || y > z[1] || G.yo.v * 3.6 <= 33) return null;
    return {t:'Ibas demasiado rápido', r:R(motivo + ' La ley dice reducir, sin dar cifra; en el juego el tope es 30 km/h.', '', 'намаля скоростта', 'reduzca la velocidad')};
  }
  JUEGO_K.calle = {
    cargar:function (G) {
      var e = G.e, lin = L - 4 - 2.2; G.brazos = 'SN'; G.hud = e.hud || []; G.poste = [4.7, -4]; G.meta = L + 8;
      (e.fijos || []).forEach(function (f) { G.act.push(quieto(f[0], f[1], f[2], f[3], f[4])); });
      (e.gente || []).forEach(function (p) {          // [lado, qué hace, color, y]
        var d = p[0] === 'I' ? 1 : -1; G.pea.push({eje:'x', c:-d * (p[1] === 'mira' ? 4.9 : 4.3), dir:d, carril:1.75, fijo:p[3] || 0, v:p[1] === 'corre' ? 2.8 : 1.4, est:0, hace:p[1], color:p[2], nino:e.ninos, x:p[4] || 0});
      });
      if (e.bus) { G.bus = quieto('bus', 'amarillo', 4.9, 0, {inter:'I'}); G.act.push(G.bus); lin = L - 7.5 - 2.2; }
      if (e.tram) { G.tram = quieto('tranvia', 'naranja', -1.9, 2, {frena:true}); G.act.push(G.tram); lin = L - 6.2 - 2.2; }
      G.lin.push({s:lin, bloq:function () {
        var q = G.pea.filter(function (q) { return U.estorba(q) || (q.hace === 'cruza' && q.est === 0); })[0];
        if (q) return {t:'Tenías que dejar pasar ' + (e.ninos ? 'a los niños' : 'al peatón'), r:e.ninos ? R('Con niños cruzando te detienes y esperas a que terminen: pueden volver atrás o echar a correr.', 'чл. 117', 'с готовност за спиране', 'listo para frenar') : R('En el paso de peatones cedes a quien ya cruza, a quien acaba de pisarlo y a quien hace señal de cruzar, venga por el lado que venga.', 'чл. 119', 'да пропусна пешеходеца', 'dejar pasar al peatón'), malo:q};
        if (e.bus && G.bus.y < 13) return {t:'Tenías que dejar salir al autobús', r:R('En población, cuando el autobús señaliza que sale de su parada, reduces y, si hace falta, paras para que se incorpore.', '', 'да намаля скоростта', 'reducir la velocidad'), malo:G.bus};
        if (e.tram === 'sin' && G.tram.y < 5) return {t:'No paraste detrás del tranvía', r:R('Tranvía en la parada y sin isleta: te detienes a 1 metro detrás, aunque tenga las puertas cerradas y no baje nadie.', 'чл. 66', 'да спра на 1 м зад трамвая', 'parar a 1 m detrás del tranvía'), malo:G.tram};
        return null;
      }});
    },
    mover:function (G, dt) {
      var y = yo(G), e = G.e, ln = G.lin[0];
      G.pea.forEach(function (q) { if (q.est === 0 && ((q.hace === 'cruza' && y > -30) || (q.hace === 'corre' && y > -17))) q.est = 1; });
      if (e.bus && y > -34) { var b = G.bus; b.v = Math.min(b.y > 14 ? 15 : 6, b.v + 3 * dt); b.y += b.v * dt; b.x = Math.max(1.75, b.x - b.v * dt * 0.32); b.h = b.x > 1.8 ? 0.28 : 0; if (b.x <= 1.8) b.inter = ''; b.alfa = Math.max(0, Math.min(1, (40 - b.y) / 10)); b.nada = b.alfa === 0; }
      if (e.tram) { var t = G.tram; if (e.tram === 'con' ? y > 2 : (ln.espera || 0) > 3) { t.frena = false; t.v = Math.min(14, t.v + 2.5 * dt); t.y += t.v * dt; } t.alfa = Math.max(0, Math.min(1, (40 - t.y) / 10)); }
    },
    vigila:function (G) { return rapido(G, G.e.porque); },
    suelo:function (G) {
      var e = G.e;
      if (e.cebra) D.cebra(0, 0);
      if (e.bahia) D.rect(4.9, e.bahia[0], 2.8, e.bahia[1], '#4b5563');
      if (e.tram) {
        D.rect(-3.5, 0, 14.4, 66, '#374151'); [-1.9, -5.1].forEach(function (x) { D.rect(x - 0.7, 0, 0.14, 66, '#cbd5e1'); D.rect(x + 0.7, 0, 0.14, 66, '#cbd5e1'); });
        if (e.tram === 'con') { D.rect(0.1, 2, 0.9, 15, '#e5e7eb'); for (var i = -5; i < 9; i += 1.2) D.rect(0.1, i, 0.9, 0.5, '#9ca3af'); }
      }
      if (e.pelota) D.bola(3.4, 1, 0.28, '#f8fafc');
    },
    bien:function (G) { return R(G.e.bien[0], '', G.e.bien[1], G.e.bien[2]); }
  };

  // ── PASO A NIVEL ──────────────────────────────────────────────────
  // tr: barrera, rojo (barrera arriba), blanca, sin (sin barreras), cola
  JUEGO_K.tren = {
    cargar:function (G) {
      var e = G.e, x = e.tr; G.brazos = 'SN'; G.campo = true; G.hud = ['p:tren']; G.poste = [6.2, -14]; G.verhasta = L; G.meta = L + 8;
      G.tren = null; G.pasado = false; G.sube = x === 'barrera' ? 0 : 1; G.roja = x === 'barrera' || x === 'rojo'; G.cola = null;
      if (x === 'cola') G.cola = [0, 6.2, 12.4, 18.6].map(function (d, i) { var o = quieto(i % 2 ? 'coche' : 'furgo', ['gris', 'rojo', 'azul', 'blanco'][i], 1.75, 5.2 + d, {frena:true}); G.act.push(o); return o; });
      G.lin.push({s:L - 4.6 - 2.2, para:x === 'sin' ? {t:'No paraste ante el paso sin barreras', r:R('En un paso a nivel sin barreras se para siempre, venga o no un tren. Paras justamente para comprobarlo.', 'чл. 51-53', 'без бариери', 'sin barreras')} : null, bloq:function () {
        if (G.roja) return {t:'Entraste con el rojo encendido', r:R(e.tr === 'rojo' ? 'La luz roja manda aunque la barrera esté levantada: puede estar averiada.' : G.pasado ? 'La barrera está subiendo: hasta que no está arriba del todo y se apaga el rojo, no se pasa.' : 'Barrera bajada y luz roja: viene un tren.', 'чл. 51-53', 'при мигаща червена светлина', 'con luz roja intermitente')};
        if (G.tren && !G.pasado) return {t:'Venía un tren', r:R('Antes de entrar te aseguras de que no se acerca ningún tren.', 'чл. 51-53', 'не се приближава влак', 'no se acerca un tren')};
        if (G.cola && G.cola[0].y < 12) return {t:'Te quedas sobre las vías', r:R('Al otro lado no hay sitio. Esperas antes del paso, nunca sobre los raíles.', 'чл. 51-53', 'няма достатъчно място', 'no hay sitio suficiente')};
        return null;
      }});
    },
    mover:function (G, dt) {
      var e = G.e, ln = G.lin[0], y = yo(G), esp = ln.espera || 0;
      if (!G.tren && !G.pasado && e.tr !== 'blanca' && e.tr !== 'cola' && (e.tr !== 'sin' || e.viene) && (esp > 0.8 || (e.tr === 'sin' && y > -26))) G.tren = {x:e.tr === 'sin' ? -75 : -60};
      if (G.tren) { G.tren.x += 21 * dt; if (G.tren.x > 28) G.pasado = true; if (G.tren.x > 90) G.tren = null; }
      if (G.pasado && G.roja) { if (e.tr === 'barrera') { G.sube = Math.min(1, G.sube + dt / 1.8); if (G.sube >= 1) G.roja = false; } else { G.sube += dt / 1.5; if (G.sube > 2) G.roja = false; } }
      if (G.cola && esp > 2.2) G.cola.forEach(function (o, i) { if (esp > 2.2 + 0.35 * (3 - i)) { o.frena = false; o.v = Math.min(15, o.v + 5 * dt); o.y += o.v * dt; o.alfa = Math.max(0, Math.min(1, (42 - o.y) / 10)); o.nada = !o.alfa; } });
    },
    suelo:function () {
      D.rect(0, 0, 160, 4, '#78716c'); for (var x = -60; x < 60; x += 1.4) D.rect(x, 0, 0.5, 2.6, '#57534e');
      D.rect(0, 0, 7.4, 3.4, '#4b5563'); D.rect(0, -0.8, 160, 0.16, '#e5e7eb'); D.rect(0, 0.8, 160, 0.16, '#e5e7eb'); D.rect(1.75, -4.3, 3.3, 0.4, '#e5e7eb');
    },
    encima:function (G, t) {
      var c = D.cx(), i, g = Math.min(1, G.sube), par = (t % 700) < 350, e = G.e;
      if (G.tren) for (i = 0; i < 4; i++) { D.redondo(G.tren.x - 14 * i, 0, 13.4, 2.8, 0.5, i ? '#1d4ed8' : '#b91c1c'); D.rect(G.tren.x - 14 * i, 0, 11.5, 0.9, '#93c5fd'); }
      if (e.tr !== 'sin' && e.tr !== 'cola') [[4.3, -3.4, -1], [-4.3, 3.4, 1]].forEach(function (b) { c.save(); c.translate(b[0], b[1]); c.rotate(g * Math.PI / 2 * (b[2] < 0 ? -1 : -1)); for (var k = 0; k < 6; k++) D.rect(b[2] * (0.6 + k * 1.1), 0, 1.1, 0.28, k % 2 ? '#fff' : '#dc2626'); c.restore(); D.bola(b[0], b[1], 0.5, '#334155'); });
      if (e.tr !== 'sin' && e.tr !== 'cola') { D.redondo(5.4, -5.4, 2.6, 1.5, 0.2, '#111827'); D.bola(4.8, -5.2, 0.42, G.roja && par ? '#ef4444' : '#450a0a'); D.bola(6, -5.2, 0.42, G.roja && !par ? '#ef4444' : '#450a0a'); D.bola(5.4, -5.8, 0.3, !G.roja && (t % 1600) < 800 ? '#fff' : '#334155'); }
      else { c.save(); c.translate(5.4, -5.4); c.rotate(0.6); D.rect(0, 0, 3, 0.5, '#dc2626'); c.rotate(-1.2); D.rect(0, 0, 3, 0.5, '#fff'); c.restore(); }
    },
    bien:function (G) {
      return {barrera:R('Esperaste a la barrera arriba del todo y al rojo apagado.', '', 'бариерите са спуснати', 'las barreras están bajadas'), rojo:R('El rojo manda aunque la barrera esté levantada.', '', 'при мигаща червена светлина', 'con luz roja intermitente'),
        blanca:R('La luz blanca lenta dice que el equipo funciona y no viene tren: puedes pasar.', '', 'луннобял цвят', 'color blanco lunar'), sin:R('Sin barreras se para siempre y se comprueba.', '', 'без бариери', 'sin barreras'),
        cola:R('Solo entras si puedes salir por el otro lado.', '', 'няма достатъчно място', 'no hay sitio suficiente')}[G.e.tr];
    }
  };

  // ── PASO ESTRECHO ─────────────────────────────────────────────────
  // es: cede (señal roja), dentro (tienes prioridad pero ya ha entrado), sube, libre, obst
  JUEGO_K.estrecho = {
    cargar:function (G) {
      var e = G.e, m = e.es; G.brazos = 'SN'; G.campo = true; G.hud = e.hud || []; G.poste = [6.2, -15]; G.meta = L + 15;
      G.o = m === 'libre' ? null : quieto(m === 'obst' ? 'camion' : 'coche', 'rojo', m === 'dentro' ? 0 : -1.75, m === 'sube' ? 14 : m === 'dentro' ? 7 : m === 'obst' ? 34 : 26, {h:Math.PI});
      if (G.o) G.act.push(G.o);
      G.lin.push({s:L - 13 - 2.2, bloq:function () {
        if (!G.o || m === 'sube' || G.o.y < -13.5) return null;
        return {t:'Tenías que dejar pasar ' + al(nombre(G.o)), malo:G.o, r:{
          cede:R('El círculo rojo con una flecha negra y otra roja te obliga a ceder a los que vienen de frente.', 'чл. 44', 'насрещно движещите се', 'los que vienen de frente'),
          dentro:R('Tienes prioridad para entrar, pero él ya estaba dentro: esperas a que salga.', 'чл. 44', 'да пропусна червения автомобил', 'dejar pasar al coche rojo'),
          obst:R('El obstáculo está en tu carril. Para rodearlo invades el del otro, que lo tiene libre: cedes tú.', 'чл. 44', 'насрещно движещите се', 'los que vienen de frente')}[m]};
      }});
    },
    mover:function (G, dt) {
      var y = yo(G), m = G.e.es, o = G.o, f = function (a, b, z) { z = Math.max(0, Math.min(1, (z - a) / (b - a))); return z * z * (3 - 2 * z); };
      G.yo.dx = m === 'obst' ? -3.5 * (f(-14, -7, y) - f(6, 13, y)) : -1.75 * (f(-15, -9, y) - f(9, 15, y));
      if (!o) return;
      var va = m === 'sube' ? y > 12 : m === 'dentro' ? y > -40 : y > -45;
      if (va) { o.v = Math.min(m === 'dentro' ? 3.6 : 8, o.v + 5 * dt); o.y -= o.v * dt; }
      if (m !== 'obst') { var k = Math.abs(o.y); o.x = -1.75 * (k < 9 ? 0 : k > 14 ? 1 : (k - 9) / 5); }
      o.alfa = Math.max(0, Math.min(1, (o.y + 34) / 8)); if (o.y < -36) o.nada = true;
    },
    suelo:function (G) {
      if (G.e.es === 'obst') { D.redondo(1.9, 0, 3, 5, 1, '#57534e'); [[1.2, 1], [2.4, -0.8], [1.7, -1.6], [2.3, 1.5]].forEach(function (p) { D.bola(p[0], p[1], 0.7, '#78716c'); }); return; }
      D.rect(0, 0, 60, 17, '#38bdf8'); D.rect(0, 0, 4.6, 19, '#4b5563');
      [-1, 1].forEach(function (l) { D.rect(l * 2.5, 0, 0.4, 19, '#e2e8f0'); for (var i = -9; i < 9; i += 2) D.rect(l * 2.5, i, 0.4, 1, '#dc2626'); });
    },
    bien:function (G) {
      return {cede:R('La señal roja y negra te obliga a ceder a los de frente.', '', 'насрещно движещите се', 'los que vienen de frente'), dentro:R('Aunque tengas prioridad, dejas salir al que ya está dentro.', '', 'да пропусна червения автомобил', 'dejar pasar al coche rojo'),
        sube:R('Tú subes y él baja: en una cuesta fuerte y estrecha pasa el que sube.', 'чл. 44', 'насрещно движещите се', 'los que vienen de frente'), libre:R('El cuadrado azul te da prioridad y el paso está libre: entras sin parar.', '', 'ако пътят е свободен', 'si la vía está libre'),
        obst:R('Con el obstáculo en tu lado, cedes y después lo rodeas.', '', 'насрещно движещите се', 'los que vienen de frente')}[G.e.es];
    }
  };

  // ── ADELANTAR ─────────────────────────────────────────────────────
  JUEGO_K.adel = {
    cargar:function (G) {
      var e = G.e; G.brazos = e.cruz ? 'SENO' : 'SN'; G.campo = !e.pueblo; G.vmax = 70 / 3.6; G.hud = e.hud || []; G.poste = [6.2, -38]; G.verhasta = L + 45; G.meta = 1e9;
      G.orden = '¿Se puede adelantar?'; G.ln = null; G.fase = 0; G.cuenta = 0;
      G.o = quieto(e.que, e.col || 'rojo', e.que === 'moto' || e.que === 'bici' ? 2.3 : 1.75, -44, {v:e.que === 'bici' ? 4 : 5.5}); G.act.push(G.o);
      if (e.frente) G.fr = [quieto('coche', 'verde', -1.75, 34, {h:Math.PI, v:11}), quieto('coche', 'rojo', -1.75, 48, {h:Math.PI, v:11})], G.act = G.act.concat(G.fr); else G.fr = [];
      if (e.detras) { G.de = quieto('coche', 'azul', 1.75, -90, {inter:'I'}); G.act.push(G.de); } else G.de = null;
      G.botones = [{t:'⬅️ ADELANTAR', f:function () {
        if (G.fase) return null;
        if (e.mal) return {t:'Aquí no se puede adelantar', r:R(e.mal[0], e.mal[3] || '', e.mal[1], e.mal[2]), malo:G.de || G.o};
        var y = yo(G); if (G.fr.some(function (o) { return o.y > y - 8; })) return {t:'Venían coches de frente', r:R('Está permitido, pero no todavía: primero compruebas que el carril contrario está libre y que puedes volver al tuyo.', 'чл. 42', 'насрещно движещите се', 'los que vienen de frente'), malo:G.fr.filter(function (o) { return o.y > y - 8; })[0]};
        G.fase = 1; G.yo.inter = 'I'; G.botones = []; return null;
      }}];
    },
    mover:function (G, dt) {
      var y = yo(G), o = G.o, u = G.yo, lib = !G.fr.some(function (f) { return f.y > y - 8; });
      if (G.fin && !G.fase) { o.v = Math.min(24, o.v + 8 * dt); o.alfa = Math.max(0, (o.alfa === undefined ? 1 : o.alfa) - dt * 0.7); if (!o.alfa) o.nada = true; }
      if (G.fin && G.fase === 3) { o.alfa = Math.max(0, (o.alfa === undefined ? 1 : o.alfa) - dt); if (!o.alfa) o.nada = true; }
      o.y += o.v * dt; G.fr.forEach(function (f) { f.y -= f.v * dt; });
      if (G.de) { var d = G.de; if (G.t < 4.5) d.y = Math.min(y - 11, d.y + 16 * dt); else { d.x = Math.max(-1.75, d.x - 4 * dt); d.h = d.x > -1.7 ? 0.2 : 0; d.v = d.x > -0.9 ? 6 : 21; d.y += d.v * dt; d.alfa = Math.max(0, Math.min(1, (y + 38 - d.y) / 8)); d.nada = !d.alfa; } }
      if (G.fase === 1) { u.dx = Math.max(-3.5, u.dx - 3.2 * dt); if (y > o.y + 9) { G.fase = 2; u.inter = 'D'; } }
      if (G.fase === 2) { u.dx = Math.min(0, u.dx + 3.2 * dt); if (!u.dx) { G.fase = 3; u.inter = ''; G.meta = 0; } }
      if (!G.fase && o.y - y < 17 && lib) G.cuenta += dt;
      if (!G.fase && G.e.mal && G.cuenta > (G.de ? 5 : 4)) { G.meta = 0; G.botones = []; }
      if (!G.fin) G.sale = Math.max(45, Math.ceil((y + 1 - 45) / 15) * 15 + 45);
    },
    vigila:function (G) {
      if (G.fase === 0 && !G.e.mal && G.cuenta > 8) return {t:'Sí se podía adelantar', r:R(G.e.bien[0], '', G.e.bien[1], G.e.bien[2])};
      return null;
    },
    suelo:function (G) {
      if (G.e.linea) { D.rect(0, 0, 0.6, 150, '#374151'); D.rect(-0.14, 0, 0.14, 150, '#f8fafc'); D.rect(0.16, 0, 0.14, 150, '#f8fafc'); }
      if (G.e.cebra) D.cebra(0, 2); if (G.e.obras) { D.redondo(-12, -10, 5, 3, 0.4, '#f59e0b'); D.redondo(-13, 6, 4, 6, 0.4, '#a16207'); }
      if (G.e.vaca) [[9, 3], [11, -4], [10.5, 9]].forEach(function (p) { D.redondo(p[0], p[1], 1.1, 2.2, 0.4, '#f8fafc'); D.bola(p[0] + 0.2, p[1] + 0.4, 0.35, '#111'); });
    },
    bien:function (G) { return G.e.mal ? R('No se puede adelantar. ' + G.e.mal[0], '', G.e.mal[1], G.e.mal[2]) : R(G.e.bien[0], '', G.e.bien[1], G.e.bien[2]); }
  };

  // ── VELOCIDAD ─────────────────────────────────────────────────────
  JUEGO_K.vel = {
    cargar:function (G) {
      var e = G.e; G.brazos = 'SN'; G.campo = !e.pueblo; G.vmax = 110 / 3.6; G.hud = [e.sen]; G.poste = [6.2, -30]; G.verhasta = L + 20; G.meta = L + 30; G.mal = 0;
      G.orden = e.pueblo ? '🏘️ En población' : '🌳 Fuera de población';
    },
    vigila:function (G, dt) {
      var y = yo(G), v = G.yo.v * 3.6, e = G.e, max = y > -23 ? e.max : 90;
      if (e.pueblo && y <= -23) max = 50; if (y <= -23) max += 200;          // antes de la señal vienes de otra escena
      if (y > -5 && e.min && v < e.min - 1) { if ((G.mal += dt) > 0.8) return {t:'Ibas demasiado despacio', r:R('El círculo azul con un número es la velocidad mínima obligatoria: ' + e.min + ' km/h, salvo que no sea seguro.', '', 'по-ниска от означената', 'inferior a la indicada')}; return null; }
      if (v > max + 2) { if ((G.mal += dt) > 0.5) return {t:'Ibas a ' + Math.round(v) + ' km/h', r:R(e.porque, '', e.bg[0], e.bg[1])}; return null; }
      G.mal = 0; return null;
    },
    bien:function (G) { return R(G.e.bien, '', G.e.bg[0], G.e.bg[1]); }
  };

  // ── ELEGIR DIRECCIÓN ──────────────────────────────────────────────
  JUEGO_K.elige = {
    cargar:function (G) {
      var e = G.e, lin = L - JUEGO.LINEA - 2.2; G.luz = e.luz || null; G.ag = e.ag || null; G.hud = e.hud; G.orden = '¿Hacia dónde puedes ir?'; G.tope = lin - 0.4; G.elegida = '';
      G.lin.push({s:lin, bloq:function () { return null; }});
      G.botones = [['I', '⬅️'], ['R', '⬆️'], ['D', '➡️']].map(function (b) {
        return {t:b[1], f:function () {
          if (e.ok.indexOf(b[0]) < 0) return {t:'Por ahí no', r:R(e.porque, '', e.bg[0], e.bg[1])};
          G.yo.g = b[0]; G.elegida = b[0]; G.tope = 0; G.botones.forEach(function (x) { x.on = false; }); this.on = true; G.orden = null; return null;
        }};
      });
    },
    suelo:JUEGO_K.cruce.suelo,
    encima:function (G) { if (G.e.contra) { var c = D.cx(); [[1.75, 14], [-1.75, 20], [1.75, 27]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); D.rect(0, 0.6, 0.3, 2, '#e5e7eb'); D.rect(0, -0.7, 1, 0.3, '#e5e7eb'); D.rect(0, -1, 0.6, 0.3, '#e5e7eb'); c.restore(); }); } },
    bien:function (G) { return R(G.e.porque, '', G.e.bg[0], G.e.bg[1]); }
  };

  // ── PARAR Y APARCAR ───────────────────────────────────────────────
  // zonas: [desde, hasta, motivo] en metros; el coche ocupa y ± 2,2.
  JUEGO_K.aparca = {
    cargar:function (G) {
      var e = G.e; G.brazos = e.cruz ? 'SENO' : 'SN'; G.campo = !!e.campo; G.hud = e.hud || []; G.poste = [4.8, e.poste || -45]; G.verhasta = L + 12; G.meta = 1e9; G.zonas = e.zonas; G.hechoP = false; G.vmax = 40 / 3.6;
      G.orden = e.breve ? '🚶 Deja bajar a un pasajero' : '🅿️ Aparca donde se pueda';
      (e.fijos || []).forEach(function (y, i) { G.act.push(quieto(i % 3 === 1 ? 'furgo' : 'coche', ['gris', 'azul', 'rojo', 'blanco'][i % 4], 4.9, y)); });
      G.b = [{t:e.breve ? '🚶 PARAR AQUÍ' : '🅿️ APARCAR AQUÍ', f:function () {
        if (G.yo.v > 0.6) { U.pip([[330, 0, 0.1]]); var c = document.getElementById('jg-ok'); c.textContent = '👉 Primero para el coche del todo'; c.style.display = 'block'; clearTimeout(G.tOk); G.tOk = setTimeout(function () { c.style.display = 'none'; }, 1500); return null; }
        var y = yo(G), z = e.zonas.filter(function (z) { return y + 2.2 > z[0] && y - 2.2 < z[1]; })[0];
        if (z) return {t:'Aquí no se puede ' + (e.breve ? 'parar' : 'aparcar'), r:R(e.motivos[z[2]][0], e.motivos[z[2]][3] || '', e.motivos[z[2]][1], e.motivos[z[2]][2]), z:z[2]};
        G.hechoP = true; G.meta = 0; G.botones = []; return null;
      }}];
    },
    mover:function (G, dt) {
      var y = yo(G); if (!G.botones.length && !G.hechoP && !G.fin && y > -44) { G.botones = G.b; U.pintar(); }
      if (G.hechoP) { G.quietoP = (G.quietoP || 0) + dt; G.yo.dx = G.yo.v < 0.5 && G.quietoP < 60 ? Math.min(1, G.yo.dx + dt) : Math.max(0, G.yo.dx - 1.5 * dt); }
    },
    vigila:function (G) { return !G.hechoP && yo(G) > 40 ? {t:'Te pasaste', r:R('Había sitio permitido. En rojo tienes lo prohibido; en lo demás podías.', '', G.e.bg[0], G.e.bg[1])} : null; },
    suelo:function (G) {
      var e = G.e; if (e.cebra) D.cebra(0, 0);
      if (e.puente) { D.rect(0, 0, 60, 26, '#38bdf8'); D.rect(0, 0, 9, 30, '#374151'); for (var i = -14; i < 14; i += 5) D.rect(0, i + 1, 0.15, 2, '#e5e7eb'); [-1, 1].forEach(function (l) { D.rect(l * 4.5, 0, 0.5, 30, '#e2e8f0'); }); }
      if (e.fijos) D.rect(4.9, (e.fijos[0] + e.fijos[e.fijos.length - 1]) / 2, 2.6, Math.abs(e.fijos[0] - e.fijos[e.fijos.length - 1]) + 6, '#4b5563');
      if (e.marq) { D.redondo(6, -30, 1.4, 5, 0.3, '#0284c7'); }
    },
    bien:function (G) { return R(G.e.bien, '', G.e.bg[0], G.e.bg[1]); }
  };
  // ── NIVELES Y ESCENAS ─────────────────────────────────────────────
  JUEGO_NIVELES.push({t:'Semáforo y agente', i:'🚦', d:'Luces, brazos del agente y quién manda'}, {t:'Peatones, niños y paradas', i:'🚶', d:'Pasos, colegios, autobús y tranvía'},
    {t:'Señales y velocidad', i:'🚸', d:'Por dónde puedes ir y a cuánto'}, {t:'Adelantar y pasos estrechos', i:'↔️', d:'Cuándo sí, cuándo no y quién cede'},
    {t:'Emergencias y tren', i:'🚑', d:'Sirenas y pasos a nivel'}, {t:'Parar y aparcar', i:'🅿️', d:'Dónde se puede dejar el coche'});
  function nivel(n, k, lista) { lista.forEach(function (e) { e.n = n; e.k = e.k || k; JUEGO_ESC.push(e); }); }

  nivel(1, 'cruce', [
    {id:6582, g:'R', luz:'lejos', v:[], ces:1},
    {id:6583, g:'R', luz:'cerca', v:[], ces:0},
    {id:5900, g:'R', luz:'r', v:[['E','R','coche','azul']], ces:1},
    {id:6581, g:'R', luz:'ra', v:[], ces:1},
    {id:5884, g:'R', luz:'cola', v:[], ces:1},
    {id:5950, g:'R', sen:'stop', luz:'v', v:[], ces:0},
    {id:5935, g:'I', luz:'v', v:[['N','D','coche','azul'],['O','R','coche','rojo']], ces:1},
    {id:11484, g:'R', sen:'stop', luz:'v', v:[['N','I','coche','azul'],['O','R','coche','rojo']], ces:0},
    {id:5915, g:'R', luz:'i', pp:null, v:[], ces:0},
    {id:5845, g:'R', ag:'pecho', v:[], ces:1},
    {id:5847, g:'R', ag:'espalda', v:[], ces:1},
    {id:5850, g:'D', ag:'costado', v:[], ces:0},
    {id:5871, g:'R', ag:'izq', v:[], ces:0},
    {id:5873, g:'R', ag:'der', v:[], ces:1},
    {id:5882, g:'R', ag:'frente', v:[], ces:1},
    {id:5885, g:'R', ag:'arriba', v:[['O','R','coche','rojo'],['E','R','furgo','azul'],['N','R','coche','naranja']], ces:1},
    {id:6476, g:'D', ag:'espalda', v:[['O','R','coche','rojo']], ces:1},
    {id:6479, g:'R', sen:'stop', ag:'izq', v:[['E','R','furgo','azul']], ces:0},
    {id:5948, g:'R', luz:'v', ag:'espalda', v:[['O','I','furgo','azul']], ces:1},
    {id:5949, g:'R', luz:'r', ag:'costado', v:[['N','R','coche','rojo']], ces:0},
    {id:5942, g:'R', sen:'rombo', luz:'v', ag:'pecho', v:[], ces:1},
    {id:6673, g:'D', sen:'rombo', ag:'pecho', v:[['O','R','coche','rojo']], ces:1},
    {id:6483, g:'D', sen:'rombo', luz:'v', ag:'izq', v:[], ces:0}
  ]);

  var P_NIN = 'Hay niños cerca de la calzada: reduces y vas listo para frenar.';
  nivel(2, 'calle', [
    {id:5824, k:'cruce', g:'R', pp:null, pea:'S', v:[], ces:1},
    {id:6254, k:'cruce', g:'D', pp:null, pea:1, v:[], ces:1},
    {id:6259, k:'cruce', g:'I', pp:null, pea:1, v:[], ces:1},
    {id:13509, k:'cruce', g:'D', luz:'v', pea:1, v:[['N','R','coche','rojo']], ces:1},
    {id:6702, k:'cruce', g:'I', sen:'ceda', luz:'v', pea:1, v:[['N','R','coche','rojo']], ces:1},
    {id:5848, g:'R', cebra:1, hud:['peatones'], gente:[['I','cruza','#2563eb']], ces:1, bien:['El peatón venía por el otro carril, pero ya estaba en el paso: esperas.', 'да пропусна пешеходеца', 'dejar pasar al peatón']},
    {id:6030, g:'R', cebra:1, hud:['peatones'], gente:[['I','mira','#111827',0.8],['I','mira','#475569',-0.6]], ces:0, bien:['Nadie cruzaba ni hacía señal: sigues, listo para frenar.', 'с готовност за спиране', 'listo para frenar']},
    {id:6693, g:'R', cebra:1, hud:['peatones'], ninos:1, gente:[['D','mira','#1d4ed8']], lento:[-16, 3], porque:'Un niño junto al paso que no te mira puede entrar de repente.', ces:0, bien:['Pasaste despacio junto al niño, por si entraba de repente.', 'с готовност за спиране', 'listo para frenar']},
    {id:6699, g:'R', cebra:1, hud:['peatones'], fijos:[['bus','morado',4.9,-9]], bahia:[-9, 14], gente:[['D','corre','#e11d48']], lento:[-20, 3], porque:'El autobús parado antes del paso tapa a quien cruza.', ces:1, bien:['El autobús tapaba al peatón. Ibas despacio y pudiste parar.', 'да намаля скоростта', 'reducir la velocidad']},
    {id:6032, g:'R', ninos:1, pelota:1, gente:[['D','mira','#dc2626',2],['D','mira','#2563eb',0.6],['D','mira','#16a34a',-0.8]], lento:[-16, 4], porque:P_NIN, ces:0, bien:['Junto a niños que juegan: despacio y con sitio.', 'с готовност за спиране', 'listo para frenar']},
    {id:5889, g:'R', ninos:1, fijos:[['coche','amarillo',4.9,1]], bahia:[1, 8], gente:[['D','mira','#2563eb',4.4,5.4],['D','mira','#e11d48',2,6.9],['D','mira','#16a34a',-2.4,5.2]], lento:[-16, 6], porque:P_NIN, ces:0, bien:['Aunque no estén en la calzada, reduces por ellos.', 'с готовност за спиране', 'listo para frenar']},
    {id:5892, g:'R', ninos:1, fijos:[['camion','rojo',4.9,-7]], bahia:[-7, 11], gente:[['D','corre','#1d4ed8']], lento:[-20, 3], porque:'Detrás de un camión parado puede salir un niño.', ces:1, bien:['Salía un niño por delante del camión. Ibas despacio y pudiste parar.', 'с готовност за спиране', 'listo para frenar']},
    {id:6029, g:'R', ninos:1, gente:[['I','cruza','#e11d48'],['I','cruza','#2563eb',1.3]], ces:1, bien:['Esperaste a que los niños terminaran de cruzar.', 'с готовност за спиране', 'listo para frenar']},
    {id:5583, g:'R', fijos:[['bus','azul',4.9,-9,{inter:'D'}]], hud:['parada'], bahia:[-9, 14], gente:[['D','corre','#ea580c']], lento:[-20, 3], porque:'Por delante del autobús o trolebús parado puede salir alguien.', ces:1, bien:['Junto a un autobús o trolebús parado se va despacio: puede salir alguien por delante.', 'да намаля скоростта', 'reducir la velocidad']},
    {id:5615, g:'R', bus:1, hud:['parada'], bahia:[0, 15], ces:1, bien:['En población dejas salir al autobús que señaliza desde su parada.', 'да намаля скоростта', 'reducir la velocidad']},
    {id:5606, g:'R', tram:'sin', hud:['parada'], ces:1, bien:['Sin isleta se para a 1 metro detrás del tranvía, aunque no baje nadie.', 'да спра на 1 м зад трамвая', 'parar a 1 m detrás del tranvía']},
    {id:5588, g:'R', tram:'con', hud:['parada'], gente:[['D','mira','#e11d48',2],['D','mira','#2563eb',4]], ces:0, bien:['Con isleta puedes pasar sin parar, si no estorbas a los peatones.', 'мога да премина без да спирам', 'puedo pasar sin detenerme']}
  ]);

  nivel(3, 'elige', [
    {id:5916, luz:'v', hud:['solo:R','luz'], ok:'R', porque:'El círculo azul con la flecha hacia arriba obliga a seguir recto. El verde deja pasar, pero solo por donde dice la señal.', bg:['направо', 'recto'], ces:0},
    {id:6608, luz:'v', hud:['ceda','luz','solo:R'], ok:'R', porque:'Mandan el semáforo y la señal de dirección obligatoria: solo recto.', bg:['сигнала на светофара', 'la señal del semáforo'], ces:0},
    {id:5952, luz:'v', hud:['stop','luz','no:D'], ok:'RI', porque:'La señal prohíbe girar a la derecha. Recto y a la izquierda se puede.', bg:['надясно', 'a la derecha'], ces:0},
    {id:11618, luz:'v', hud:['solo:RD','luz'], ok:'RD', porque:'El círculo azul con dos flechas deja solo esas dos: recto y a la derecha.', bg:['пътният знак', 'la señal de tráfico'], ces:0},
    {id:6188, hud:['solo:D'], ok:'D', porque:'La señal obliga a girar a la derecha.', bg:['надясно', 'a la derecha'], ces:0},
    {id:6192, hud:['solo:I'], ok:'I', porque:'La señal obliga a ir a la izquierda.', bg:['наляво', 'a la izquierda'], ces:0},
    {id:5894, ag:'costado', hud:['ceda','solo:R','agente'], ok:'R', porque:'El agente te da paso, pero la señal obliga a seguir recto y sigue valiendo.', bg:['направо', 'recto'], ces:0},
    {id:5896, ag:'izq', hud:['no:D','agente'], ok:'RI', porque:'Con el brazo hacia tu izquierda el agente abre todas las direcciones, pero la señal prohíbe girar a la derecha.', bg:['забранено', 'prohibido'], ces:0}
  ]);
  nivel(3, 'vel', [
    {id:5795, g:'R', v:[], sen:'max:50', max:50, porque:'El círculo de borde rojo es la velocidad máxima: 50 km/h desde la señal.', bien:'Círculo de borde rojo: no pasas de 50.', bg:['по-висока от означената', 'superior a la indicada'], ces:1},
    {id:5833, g:'R', v:[], sen:'zona:40', max:40, pueblo:1, porque:'Zona de 40: vale en todas las calles de la zona, hasta la señal de fin.', bien:'Zona de 40: vale en todas sus calles.', bg:['всички улици в зоната', 'todas las calles de la zona'], ces:1},
    {id:5817, g:'R', v:[], sen:'rec:60', max:90, porque:'El cuadrado azul solo recomienda 60, pero fuera de población el máximo sigue siendo 90.', bien:'El cuadrado azul solo recomienda: se puede superar, sin pasar de 90.', bg:['по-висока от означената', 'superior a la indicada'], ces:1},
    {id:6694, g:'R', v:[], sen:'min:40', min:40, max:90, porque:'El círculo azul marca el mínimo. El máximo fuera de población es 90.', bien:'Círculo azul: mínimo 40, y puedes ir más rápido.', bg:['по-висока от означената', 'superior a la indicada'], ces:1},
    {id:11706, g:'R', v:[], sen:'finmin:50', max:90, porque:'Se acaba el mínimo de 50, no el máximo general de 90.', bien:'Círculo azul tachado: ya no hay velocidad mínima.', bg:['разрешено', 'permitido'], ces:1},
    {id:5798, g:'R', v:[], sen:'fin:60', max:90, porque:'Se acaba el límite de 60, pero vuelve el general: fuera de población, 90.', bien:'Fin del 60: vuelve el límite general de 90.', bg:['скоростта', 'la velocidad'], ces:1}
  ]);

  nivel(4, 'adel', [
    {id:6407, que:'tractor', hud:['noadel'], mal:['La señal prohíbe adelantar vehículos de motor, y el tractor lo es.', 'изпреварването', 'el adelantamiento'], ces:1},
    {id:6408, que:'moto', col:'gris', hud:['noadel'], bien:['La señal no se aplica a las motos sin sidecar ni a los ciclomotores: sí se puede.', 'мотоциклетиста', 'el motorista'], ces:0},
    {id:6406, que:'sidecar', col:'gris', hud:['noadel'], mal:['La excepción es solo para motos sin sidecar, y esta lo lleva.', 'с кош', 'con sidecar'], ces:1},
    {id:6397, que:'bici', col:'rojo', hud:['noadel'], bien:['La señal habla de vehículos de motor: una bicicleta sí se puede adelantar.', 'велосипед', 'bicicleta'], ces:0},
    {id:6704, que:'coche', hud:['noadel'], mal:['La señal prohíbe adelantar coches.', 'изпреварването', 'el adelantamiento'], ces:1},
    {id:6410, que:'coche', hud:['fin:60'], linea:1, mal:['La línea de tu lado es continua: no se cruza para adelantar.', 'изпреварването', 'el adelantamiento'], ces:1},
    {id:6409, que:'coche', detras:1, mal:['El coche de detrás ya ha señalizado que sale: le dejas a él.', 'изпреварването', 'el adelantamiento', 'чл. 42'], ces:1},
    {id:6421, que:'camion', col:'blanco', pueblo:1, cebra:1, hud:['peatones'], mal:['En un paso de peatones, y antes de él, no se adelanta: el camión te tapa a quien cruza.', 'пешеходна пътека', 'paso de peatones', 'чл. 43'], ces:1},
    {id:6418, que:'camion', col:'blanco', cruz:1, hud:['p:igual'], mal:['Viene un cruce de vías iguales, y ahí está prohibido adelantar.', 'равнозначни пътища', 'vías de igual valor', 'чл. 43'], ces:1},
    {id:6437, que:'coche', col:'azul', hud:['policia'], bien:['La señal de policía solo informa. Línea discontinua y nadie de frente: se puede.', 'разрешено', 'permitido'], ces:0},
    {id:6439, que:'coche', col:'azul', hud:['p:obras'], obras:1, bien:['El triángulo de obras avisa, no prohíbe, y las máquinas están fuera de la calzada.', 'разрешено', 'permitido'], ces:0},
    {id:9831, que:'coche', hud:['p:vaca'], vaca:1, bien:['El triángulo de animales avisa, no prohíbe adelantar.', 'разрешено', 'permitido'], ces:0},
    {id:9839, que:'coche', col:'gris', frente:1, bien:['En una vía de dos carriles se puede entrar en el contrario para adelantar, cuando está libre.', 'разрешено', 'permitido'], ces:0}
  ]);
  nivel(4, 'estrecho', [
    {id:6386, g:'R', es:'cede', hud:['cedefrente'], ces:1}, {id:6388, g:'R', es:'dentro', hud:['prioest'], ces:1},
    {id:6384, g:'R', es:'sube', hud:['p:estrecho','p:sube'], ces:0}, {id:6389, g:'R', es:'libre', hud:['prioest'], ces:0}, {id:6236, g:'R', es:'obst', ces:1}
  ]);

  nivel(5, 'cruce', [
    {id:5803, g:'R', luz:'v', v:[['O','R','ambul','blanco','sirena']], ces:1},
    {id:5804, g:'R', sen:'rombo', pp:'SN', v:[['E','R','coche','rojo','sirena']], ces:1},
    {id:5805, g:'R', pp:null, v:[['O','R','ambul','blanco','sirena'],['N','I','coche','azul']], ces:1},
    {id:5809, g:'R', sen:'rombo', pp:'SN', v:[['E','R','bomb','rojo']], ces:0},
    {id:5811, g:'R', sen:'rombo', pp:'SN', v:[['O','R','bomb','rojo','sirena'],['E','R','coche','rojo']], ces:1}
  ]);
  nivel(5, 'tren', [
    {id:6341, g:'R', tr:'barrera', ces:1}, {id:6338, g:'R', tr:'rojo', ces:1}, {id:5925, g:'R', tr:'blanca', ces:0},
    {id:6355, g:'R', tr:'sin', ces:1}, {id:6339, g:'R', tr:'sin', viene:1, ces:1}, {id:6349, g:'R', tr:'cola', ces:1}
  ]);

  var M_CRUCE = ['En un cruce, y a menos de 5 metros antes o después, no se para ni se aparca.', 'кръстовището', 'la intersección', 'чл. 98'];
  nivel(6, 'aparca', [
    {id:7809, g:'R', cebra:1, hud:['peatones'], poste:-4, fijos:[-39, -33, -27, -21, -15], zonas:[[-7, 2, 'c']], motivos:{c:['Sobre el paso de peatones, y a menos de 5 metros ANTES, no se aparca: el coche tapa a quien cruza. Después, sí.', 'преди пешеходна пътека', 'antes del paso de peatones', 'чл. 98']}, bien:'Antes del paso, 5 metros libres. Después, se puede.', bg:['пешеходна пътека', 'paso de peatones'], ces:1},
    {id:5657, g:'R', cruz:1, fijos:[-39, -33, -27, -21, -15], zonas:[[-12, 12, 'x']], motivos:{x:M_CRUCE}, bien:'A 5 metros o más del cruce, se puede.', bg:['кръстовището', 'la intersección'], ces:1},
    {id:5544, g:'R', cruz:1, hud:['aspa'], zonas:[[-45, -7, 's'], [-7, 12, 'x']], motivos:{s:['Dos barras en aspa: prohibido parar y aparcar, hasta el cruce siguiente.', 'паркирането', 'el aparcamiento'], x:M_CRUCE}, bien:'El aspa vale hasta el cruce. Pasado el cruce y sus 5 metros, se puede.', bg:['забранено', 'prohibido'], ces:1},
    {id:5549, g:'R', cruz:1, hud:['barra'], zonas:[[-45, -7, 's'], [-7, 12, 'x']], motivos:{s:['Una sola barra: prohibido aparcar, hasta el cruce siguiente. Una parada breve sí se permite.', 'паркирането', 'el aparcamiento'], x:M_CRUCE}, bien:'Una barra prohíbe aparcar hasta el cruce. Después, se puede.', bg:['паркирането', 'el aparcamiento'], ces:1},
    {id:5592, g:'R', cruz:1, breve:1, hud:['barra'], zonas:[[-12, 12, 'x']], motivos:{x:M_CRUCE}, bien:'Una sola barra prohíbe aparcar, pero deja parar para que baje alguien.', bg:['слизане на пътник', 'bajada de un pasajero'], ces:0},
    {id:5568, g:'R', cruz:1, campo:1, breve:1, hud:['noadel'], zonas:[[-45, -7, 's'], [-7, 12, 'x']], motivos:{s:['Donde está prohibido adelantar tampoco se puede parar ni aparcar sobre la calzada.', 'спирането за престой', 'la parada breve'], x:M_CRUCE}, bien:'La señal de no adelantar tampoco deja parar en la calzada, hasta el cruce.', bg:['спирането за престой', 'la parada breve'], ces:1},
    {id:5562, g:'R', marq:1, hud:['parada'], poste:-38, zonas:[[-38, 12, 'b']], motivos:{b:['La zona de la parada empieza en la señal y mide 50 metros: ahí no se aparca.', 'районът на спирката', 'la zona de la parada']}, bien:'La parada mide 50 metros desde la señal. Fuera de ella, se puede.', bg:['спирката', 'la parada'], ces:1},
    {id:5614, g:'R', puente:1, breve:1, zonas:[[-15, 15, 'p']], motivos:{p:['En un puente no se puede ni parar.', 'на мост', 'en puente', 'чл. 98']}, bien:'En puentes y túneles no se para nunca.', bg:['на мост', 'en puente'], ces:1}
  ]);
})();
