// ═══════════════════════════════════════════════════════════════════
// AGENTS.JS v7.0 — Plan Máxima Puntuación / Mínimo Tiempo
// OBJETIVO: 97/97 pts, terminar en <20 minutos
//
// ORDEN DE ESTUDIO (desde la 8.9): por los puntos que cada pregunta puede dar
// según el reparto oficial de la ИААА. Lo calcula valorar() al arrancar. El
// campo «f» de los archivos de datos viene de tests de práctica de
// avtoizpit.com y ya no se usa: valorar() lo sustituye en memoria.
//   F1: las de 3 puntos de señales, semáforo y agente (las que más dan)
//   F2: vídeos (siempre 2 en el examen)
//   F3: las de 3 puntos de normas → casi la mitad de los puntos
//   F4: resto del banco
// ═══════════════════════════════════════════════════════════════════

var AGENTS = (function() {

  // Preguntas por sección en el examen de la B, VÍDEOS INCLUIDOS (siempre 2).
  // Fuente: Методика de la ИААА, tabla 7, y punto 1.5 (rta.government.bg/upload/13306/
  // Metodika_izpiti.pdf). Es el proyecto de 2024; el texto firmado no está publicado.
  var DIST_REAL = {1:1, 2:5, 3:8, 4:25, 5:3, 6:3};
  function _sec(q) { return +((q.s || '').match(/[0-9]/) || [4])[0]; }
  function _dosVideos(vids, orden) {                  // y lo que queda por sacar de cada sección
    var v = (orden || BRAIN.shuffle([].concat(vids || []))).slice(0, 2), d = Object.assign({}, DIST_REAL);
    v.forEach(function (q) { d[_sec(q)]--; });
    return {v:v, d:d};
  }

  // Vídeos: en el examen todos salen por igual. Primero los que no dominas,
  // después los de más puntos.
  function ordenVids(vids) {
    var d = {}; (vids || []).forEach(function (q) { d[q.id] = BRAIN.isDominated(q.id) ? 1 : 0; });
    return [].concat(vids || []).sort(function (a, b) { return d[a.id] - d[b.id] || (b.val || 0) - (a.val || 0); });
  }

  var IDS_FASE1 = [];                                 // la llena valorar()

  // Pone a cada pregunta, en TODAS sus copias:
  //   f    = veces que saldría en 200 exámenes con el reparto oficial
  //   val  = f × puntos. A igual valor se reparte por tipos, para que no
  //          salgan seguidas las 116 de prioridad en cruces.
  //   fase = 1 a 4 (arriba)
  function valorar(todas, copias) {
    var tipo = typeof TIPO_DE !== 'undefined' ? TIPO_DE : {}, g = {}, V = {};
    todas.forEach(function (q) {
      var f = Math.round(prob(q, todas) * 2000) / 10, v = !!(q.v || q.rta_v), p = q.p || 1;
      var x = V[q.id] = {f:f, val:f * p, fase: v ? 2 : p === 3 ? (_sec(q) === 3 ? 1 : 3) : 4};
      var k = x.fase + '|' + x.val.toFixed(1) + '|' + ((tipo[q.id] || {}).id || ''); (g[k] = g[k] || []).push(q.id);
    });
    Object.keys(g).forEach(function (k) {             // la 1.ª de cada tipo antes que la 2.ª…, en proporción
      g[k].forEach(function (id, i) { V[id].val = Math.round((V[id].val + 0.09 * (1 - (i + 0.5) / g[k].length)) * 1e5) / 1e5; });
    });
    IDS_FASE1.length = 0;
    todas.forEach(function (q) { if (V[q.id].fase === 1) IDS_FASE1.push(q.id); });
    (copias || []).concat([todas]).forEach(function (l) { l.forEach(function (q) { if (q && V[q.id]) Object.assign(q, V[q.id]); }); });
  }

  // Nombres de fases para el Coach
  var FASE_INFO = {
    1: {n:'Las que más puntos dan', desc:'Semáforo y agente, 3 puntos cada una', emoji:'🎯'},
    2: {n:'Vídeos', desc:'Siempre salen 2 en el examen', emoji:'🎬'},
    3: {n:'3 Puntos',  desc:'Las de 3 puntos de normas: casi la mitad de los puntos', emoji:'💎'},
    4: {n:'Banco Completo', desc:'resto del banco para cobertura total', emoji:'📚'},
  };

  // ─── AGENTE 1: Coach Máxima Puntuación ───────────────────────────
  // ── AFIRMACIONES ESTABLES DEL BANCO ───────────────────────────────
  // Una misma frase aparece como opción en varias preguntas distintas.
  // En 258 de ellas el veredicto NO cambia nunca: o es siempre correcta
  // o es siempre falsa, da igual en qué pregunta salga. Esas 258 frases
  // tocan 361 preguntas y 726 puntos del banco. Aprendida la frase, está
  // resuelta allá donde aparezca, y eso convierte la unidad de estudio
  // en la AFIRMACIÓN y no la pregunta.
  // Se excluyen a propósito las que nombran un coche por su color: esas
  // dependen de la escena y cambian de veredicto según el dibujo (por
  // ejemplo «ceder al coche rojo», 7 veces correcta y 10 falsa).
  var _AFIRM = null;
  var _AF_ESCENA = /(червен|син|жълт|зелен)(ия|ата|ото|и)?\s+(автомобил|мотоциклет|камион|трамвай)/i;

  function _afNorm(t) {
    return String(t || '').toLowerCase()
      .replace(/[«»„”:.,;!?()]/g, '').replace(/\s+/g, ' ').trim();
  }

  // Clave estable derivada del texto: no del orden ni del id de la
  // pregunta, para que el historial de repasos sobreviva a que el banco
  // cambie de orden o mejoren las traducciones.
  function _afHash(t) {
    var h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function afirmaciones(all) {
    if (_AFIRM) return _AFIRM;
    var mapa = {};
    (all || []).forEach(function(q){
      (q.a || []).forEach(function(a){
        if (!a.t) return;
        var k = _afNorm(a.t);
        if (k.split(' ').length < 4) return;
        if (_AF_ESCENA.test(k)) return;
        var m = mapa[k] || (mapa[k] = { bg:a.t, es:a.es || '', ok:0, ko:0, ids:[] });
        if (!m.es && a.es) m.es = a.es;
        if (a.ok) m.ok++; else m.ko++;
        if (m.ids.indexOf(q.id) < 0) m.ids.push(q.id);
      });
    });
    _AFIRM = Object.keys(mapa)
      .filter(function(k){ var m = mapa[k];
        return (m.ok + m.ko) >= 2 && (m.ok === 0 || m.ko === 0); })
      .map(function(k){ var m = mapa[k];
        return { k:'af:' + _afHash(k), bg:m.bg, es:m.es,
                 v: m.ko === 0, n: m.ok + m.ko, ids: m.ids };
      })
      .sort(function(a,b){ return b.n - a.n; });
    return _AFIRM;
  }

  // ── EL PASO DE AHORA ──────────────────────────────────────────────
  // El plan del día es una SECUENCIA, no un menú. Esta función devuelve
  // el único bloque que toca ahora: el primero sin hacer que cabe en el
  // tiempo declarado. Todo lo demás se cierra hasta que este se termine.
  // Elegir entre cuatro botones devuelve la decisión a quien todavía no
  // sabe qué le conviene, que es justo lo que este modo evita.
  function pasoActual(all, vids, presupuesto) {
    var plan = planDia(all || [], vids || [], presupuesto || null);
    var caben = plan.bloques.filter(function(x){ return x.cabe !== false; });
    var pend  = caben.filter(function(x){ return !x.hecho; });
    var hechos = caben.filter(function(x){ return x.hecho; }).length;
    return {
      bloque: pend.length ? pend[0] : null,
      paso: hechos + 1,
      total: caben.length,
      cerrado: !pend.length,
      plan: plan
    };
  }

  function _recorta(t, n) {
    t = String(t || '');
    if (t.length <= n) return t;
    var corte = t.slice(0, n);
    var p = corte.lastIndexOf('. ');
    return (p > 40 ? corte.slice(0, p + 1) : corte.trim() + '…');
  }

  function _presupuestoDeHoy() {
    try { if (typeof _presupuestoHoy === 'function') return _presupuestoHoy(); }
    catch (e) {}
    return null;
  }

  function runCoach(onResult) {
    var m = BRAIN.getMetrics();
    var s = BRAIN.get();
    var prediction = BRAIN.predictReadyDate();
    var fase = _detectarFaseActual(s);

    var h = new Date().getHours();
    var saludo = h < 6 ? 'Madrugador' : h < 12 ? 'Buenos días'
               : h < 19 ? 'Buenas tardes' : 'Buenas noches';

    var eA = etapaA();
    var p = pasoActual(typeof ALL !== 'undefined' ? ALL : [],
                       typeof VIDS !== 'undefined' ? VIDS : [],
                       _presupuestoDeHoy());

    // Día cerrado. No se ofrece «algo más»: seguir ahora rinde menos que
    // dormir, y ofrecerlo desmonta el propio plan.
    if (!p.bloque) {
      onResult({
        msg: saludo + '! <b>Día cerrado.</b> Has hecho los ' + p.total + ' bloques de hoy. ' +
          (eA.activa
            ? 'Mañana sigue la lectura: el espaciado necesita que pase la noche para fijar lo de hoy.'
            : 'Lo que estudies ahora de más rinde menos que lo que hagas mañana temprano.'),
        acts: [], urgency: 'normal', prediction: prediction, fase: fase,
        paso: p.paso, total: p.total, cerrado: true
      });
      return;
    }

    var b = p.bloque;
    var foco = cadena().focos[0];
    var debil = foco && b.id !== 'familia'
      ? '<br><span style="color:var(--fg3)">🔎 Tu punto flojo: ' + fraseFoco(foco) + '</span>' : '';
    var aviso = '';
    if (m.regression)          aviso = '📉 Bajada en las últimas sesiones, lo tengo en cuenta. ';
    else if (m.hotStreak >= 5) aviso = '🔥 ' + m.hotStreak + ' seguidas. ';

    var msg = aviso + saludo + '! <b>Paso ' + p.paso + ' de ' + p.total + ': ' + b.t + '.</b> ' +
      (b.detalle ? b.detalle + '. ' : '') + _recorta(b.porque, 200) + debil;

    onResult({
      msg: msg,
      acts: [{ t: (b.emoji || '▶') + ' Empezar: ' + b.t, fn: b.fn }],
      urgency: eA.activa ? 'high' : (m.regression ? 'high' : 'normal'),
      prediction: prediction, fase: fase,
      paso: p.paso, total: p.total, cerrado: false
    });
  }


  // ─── Detectar fase actual ─────────────────────────────────────────
  function _detectarFaseActual(s) {
    // F1: ¿domina el 90 % de las que más puntos dan?
    var f1done = BRAIN.countDominated(IDS_FASE1);
    if(f1done < IDS_FASE1.length * 0.9) return 1;

    // F2: ¿tiene los videos críticos dominados?
    var vidsDone = _countVideoDominados(s);
    if(vidsDone < 15) return 2;

    // F3: ¿tiene el 60%+ de preguntas 3pt dominadas?
    var pts3done = _countPts3Dominados(s);
    if(pts3done < 200) return 3;

    return 4;
  }

  function _countVideoDominados(s) {
    if(typeof VIDS === 'undefined') return 0;
    return BRAIN.countDominated((VIDS||[]).map(function(q){return q.id;}));
  }

  function _countPts3Dominados(s) {
    if(typeof PTS3 === 'undefined') return 0;
    return BRAIN.countDominated((PTS3||[]).map(function(q){return q.id;}));
  }

  var TIPS = [
    'Las señales (R3) son 8 de las 45 preguntas y unos 17 puntos: después de las normas, lo que más vale.',
    'Para terminar en 20 min: no leas respuestas que ya sabes. Reconocimiento instantáneo = velocidad.',
    'Los videos siempre son 2 en el examen. Si los dominas, son 6pts rápidos y seguros.',
    'Técnica de velocidad: en el examen real, responde primero las que sabes al 100%. Deja las dudosas para el final.',
    'No hay preguntas casi seguras: cada una sale en el 2-4 % de los exámenes. Lo que da puntos es la regla, no la pregunta suelta.',
    'R4 (Normas) tiene 25 preguntas por test — el bloque más grande. Vale unos 60 de los 97 puntos.',
    'Examen seco cronometrado 2x por semana: la única forma de entrenar la velocidad real.',
    'Las multirespuesta: selecciona la 1ª, PAUSA, busca la 2ª antes de confirmar.',
  ];
  function _getTip() { return TIPS[new Date().getDay()%TIPS.length]; }

  // ─── AGENTE 2: SRS con pesos reales ──────────────────────────────
  function getSRSQueue(all) {
    // Delegamos en BRAIN: alli esta la puntuacion completa (errores, confianza,
    // vocabulario, lentitud, atraso) combinada con fase y valor estrategico.
    return BRAIN.getSRSQueue(all, 25);
  }

  // ═══════════════════════════════════════════════════════════════
  // EL PROFESOR — plan diario cerrable y medicion semanal
  // ═══════════════════════════════════════════════════════════════
  // Cada bloque responde a un principio concreto de aprendizaje, no a un
  // capricho de orden: recuperacion espaciada primero (lo vencido pierde
  // valor cada dia), correccion de errores sistematicos despues (mientras
  // hay atencion fresca), material nuevo en el medio, y cierre con practica
  // cronometrada para entrenar la velocidad, que es un objetivo aparte.

  function _diasHastaExamen() {
    try {
      var ed = localStorage.getItem('exam_date');
      if (!ed) return null;
      var ex = new Date(ed + 'T00:00:00'), hoy = new Date(); hoy.setHours(0,0,0,0);
      return Math.round((ex - hoy) / 86400000);
    } catch(e) { return null; }
  }

  // Cuantas preguntas NUEVAS toca hoy para llegar al examen sin atracones
  function _cargaNuevas(all) {
    var s = BRAIN.get();
    var pendientes = all.filter(function(q){ return !s.seen[q.id]; }).length;
    var dias = _diasHastaExamen();
    if (pendientes === 0) return 0;
    if (dias === null || dias <= 0) return 20;              // sin fecha: ritmo comodo
    var necesarias = Math.ceil(pendientes / Math.max(1, dias));
    // REACCIÓN A LA ÚLTIMA MEDICIÓN: si la prueba patrón salió por debajo de
    // lo que hace falta, se sube la carga; si salió holgada, se relaja. Medir
    // sin reaccionar no sirve de nada.
    var cps = BRAIN.getCheckpoints();
    if (cps.length) {
      var pts = cps[cps.length-1].pts;
      if (pts < 70)       necesarias = Math.ceil(necesarias * 1.35);
      else if (pts < 87)  necesarias = Math.ceil(necesarias * 1.15);
      else if (pts >= 94) necesarias = Math.ceil(necesarias * 0.85);
    }
    return Math.max(10, Math.min(45, necesarias));
  }

  // ═══════════════════════════════════════════════════════════════
  // FAMILIAS DE REGLAS
  // ═══════════════════════════════════════════════════════════════
  // Fallar 3 preguntas sueltas no dice nada. Fallar 3 de las 8 que dependen
  // de la MISMA regla madre dice exactamente que estudiar. Cada caso de la
  // seccion Leyes es una familia: lleva la lista de preguntas que dependen
  // de el, asi que el diagnostico sale de ahi sin inventar agrupaciones.

  function _idsDeCaso(c) {
    return String(c.p || '').split(',')
      .map(function(x){ return parseInt(x, 10); })
      .filter(function(x){ return !isNaN(x); });
  }

  function getFamilias() {
    // Desde la 5.5 las familias son los TIPOS (data-tipos.js): cubren las
    // 1440 preguntas y cada pregunta está en uno solo. Los CASOS quedan
    // como material de lectura.
    if (typeof TIPOS === 'undefined' || !TIPOS.length) return [];
    var s = BRAIN.get();
    return TIPOS.map(function(c) {
      var ids = c.ids;
      var dom = 0, fall = 0, vistas = 0, aciertos = 0, intentos = 0;
      ids.forEach(function(id) {
        var r = (s.seen || {})[id];
        if (BRAIN.isDominated(id)) dom++;
        if ((s.err || {})[id]) fall++;
        if (r) {
          vistas++;
          aciertos += (r.c || 0);
          intentos += (r.c || 0) + (r.w || 0);
        }
      });
      return {
        id: c.id, t: c.t, art: '', ley: c.ley, regla: c.r, total: ids.length, ids: ids,
        dominadas: dom, falladas: fall, vistas: vistas,
        pct: ids.length ? Math.round(dom / ids.length * 100) : 0,
        acierto: intentos ? Math.round(aciertos / intentos * 100) : null,
        leida: BRAIN.leyLeida(c.ley)
      };
    });
  }

  // Familia debil: la has tocado lo suficiente para tener datos y aun asi
  // fallas en varias de sus preguntas. Ordenadas por cuantas fallas.
  function familiasDebiles(minFallos) {
    var min = minFallos || 2;
    return getFamilias()
      .filter(function(f){ return f.falladas >= min && f.pct < 70; })
      .sort(function(a, b){
        if (b.falladas !== a.falladas) return b.falladas - a.falladas;
        return a.pct - b.pct;
      });
  }

  function familiaPorId(id) {
    return getFamilias().filter(function(f){ return f.id === id; })[0] || null;
  }

  // ═══════════════════════════════════════════════════════════════
  // CADENA: Detector → Predictor → Adaptador → Coach
  // ═══════════════════════════════════════════════════════════════
  // Cada agente trabaja con lo que le entrega el anterior. Tus respuestas
  // de la sesión vuelven a entrar por el Detector y el ciclo se repite.
  //   Detector  : en qué tipos de pregunta flojeas y por qué
  //   Predictor : cuántos puntos por examen te cuesta cada uno
  //   Adaptador : la sesión que más puntos recupera
  //   Coach     : lo mete en el plan de hoy y te lo dice

  var CAUSAS = {
    falsa:  'crees que la sabes y eliges otra',
    fallo:  'fallas la regla',
    suerte: 'aciertas adivinando',
    duda:   'aciertas con dudas',
    lenta:  'aciertas, pero tardas demasiado',
    fresca: 'recién corregida, falta confirmarla'
  };
  var PESO_SENAL = { falsa:3, fallo:2, suerte:2, duda:1, lenta:1, fresca:1 };

  function _senal(id) {
    var r = (BRAIN.get().seen || {})[id];
    if (!r || BRAIN.isDominated(id)) return null;
    // Un solo acierto después de fallar no basta: puede ser memoria de hace un minuto.
    if (r.sn === 'bien') return (r.w || 0) > 0 && (r.streak || 0) < 2 ? 'fresca' : null;
    if (r.sn) return r.sn;
    return (r.streak || 0) === 0 && (r.w || 0) > 0 ? 'fallo' : null;  // historial anterior a la 6.7
  }

  // 1. DETECTOR. Hace falta más de un tropiezo: uno solo puede ser despiste.
  function detector() {
    return getFamilias().map(function(f) {
      var n = {}, ids = [], peso = 0;
      f.ids.forEach(function(id) {
        var s = _senal(id); if (!s) return;
        n[s] = (n[s] || 0) + 1; peso += PESO_SENAL[s]; ids.push(id);
      });
      if (ids.length < 2 || peso < 3) return null;
      var causa = Object.keys(n).sort(function(a, b) {
        return n[b]*PESO_SENAL[b] - n[a]*PESO_SENAL[a]; })[0];
      return { fam: f, ids: ids, n: n, causa: causa, porque: CAUSAS[causa] };
    }).filter(Boolean);
  }

  // Puntos que vale de media una pregunta en un examen: el reparto oficial por
  // secciones (DIST_REAL) dividido entre las que hay en cada una. Dentro de una
  // sección todas pesan igual, porque la ИААА no publica otra cosa.
  var _K = null;
  var _P = null;
  function prob(q, todas) {                                  // probabilidad de que salga en un examen
    if (!_P || (todas && _P.t !== todas)) {
      _P = {n:{}, v:0, vs:{}, t:todas || ALL};
      _P.t.forEach(function (x) { var s = _sec(x); if (x.v || x.rta_v) { _P.v++; _P.vs[s] = (_P.vs[s] || 0) + 1; } else _P.n[s] = (_P.n[s] || 0) + 1; });
    }
    if (q.v || q.rta_v) return 2 / _P.v;
    var s = _sec(q); return (DIST_REAL[s] - 2 * (_P.vs[s] || 0) / _P.v) / _P.n[s];
  }
  function _peso(q) { return prob(q) * (q.p || 1); }
  function _valor(q) {
    if (!_K) _K = 97 / ALL.reduce(function(a, x){ return a + _peso(x); }, 0);
    return _K * _peso(q);
  }

  // 2. PREDICTOR. Puntos por examen que se pierden hoy en cada foco. En las
  // que no has visto usa tu acierto en esa misma familia.
  function predictor(focos) {
    focos.forEach(function(x) {
      var f = x.fam, base = ((f.acierto || 0) / 100 * f.vistas + 1) / (f.vistas + 2);
      x.riesgo = 0;
      f.ids.forEach(function(id) {
        var q = ALL_MAP[id]; if (!q) return;
        var p = BRAIN.get().seen[id] ? BRAIN.pAcierto(id) : base;
        x.riesgo += _valor(q) * Math.max(0, 0.97 - p);
      });
      x.riesgo = Math.round(x.riesgo * 10) / 10;
    });
    return focos.sort(function(a, b){ return b.riesgo - a.riesgo; });
  }

  // 3. ADAPTADOR. Primero tus tropiezos, después preguntas nuevas de la MISMA
  // regla (si las aciertas, has aprendido la regla y no la foto) y al final
  // unas pocas del segundo foco.
  function adaptador(focos) {
    if (!focos.length) return [];
    function porValor(ids) {
      return ids.map(function(id){ return ALL_MAP[id]; }).filter(Boolean)
        .sort(function(a, b){ return _valor(b) - _valor(a); });
    }
    var x = focos[0], seen = BRAIN.get().seen;
    var nuevas = x.fam.ids.filter(function(id){ return !seen[id]; });
    return porValor(x.ids).slice(0, 10)
      .concat(porValor(nuevas).slice(0, 5))
      .concat(focos[1] ? porValor(focos[1].ids).slice(0, 3) : []);
  }

  function cadena() {
    if (typeof ALL === 'undefined' || !ALL.length) return { focos: [], sesion: [] };
    var focos = predictor(detector());
    return { focos: focos, sesion: adaptador(focos) };
  }

  function buildFoco() { return _shA(cadena().sesion); }

  function _puntos(n) { return String(n).replace('.', ',') + (n === 1 ? ' punto' : ' puntos'); }

  function fraseFoco(x) {
    return '«' + x.fam.t + '»: ' + x.porque + '. Te cuesta unos ' + _puntos(x.riesgo) + ' por examen.';
  }

  // Frase de diagnostico lista para mostrar
  function fraseFamilia(f) {
    if (!f) return '';
    if (f.falladas) {
      return 'Fallas ' + f.falladas + ' de las ' + f.total + ' preguntas de «' + f.t + '»' +
             (f.leida ? '' : ' — y todavía no has leído la regla');
    }
    return 'Dominas ' + f.dominadas + ' de ' + f.total + ' en «' + f.t + '»';
  }

  // ═══════════════════════════════════════════════════════════════
  // PROYECCIÓN: ¿vas a llegar?
  // ═══════════════════════════════════════════════════════════════
  // El plan no debe salir de tus errores, debe salir de tu objetivo.
  // Aquí se calcula hacia atrás: cuántas te faltan, cuántos días quedan,
  // a qué ritmo vas de verdad, y si con ese ritmo llegas o no.

  var META_PTS = 97, APROBADO = 87;

  function proyeccion(all) {
    var banco = all || (typeof ALL !== 'undefined' ? ALL : []);
    if (!banco.length) return null;
    var dias = _diasHastaExamen();
    var pendientes = banco.filter(function(q){ return !BRAIN.isDominated(q.id); }).length;
    var dominadas = banco.length - pendientes;
    var ritmo = BRAIN.ritmoDominio(7);
    var est = BRAIN.getSkillEstimate(banco) || {pts:0};
    var cps = BRAIN.getCheckpoints();

    var necesario = (dias && dias > 0) ? pendientes / dias : null;
    var proyectadas = (ritmo && dias && dias > 0) ? dominadas + ritmo.porDia * dias : null;
    var pctProy = proyectadas !== null ? Math.min(1, proyectadas / banco.length) : null;
    // el nivel proyectado no es lineal con las dominadas: se apoya en la
    // misma estimación que ya usamos, escalada por la cobertura prevista
    var ptsProy = pctProy !== null
      ? Math.round(97 * (0.42 + 0.55 * pctProy))
      : null;

    var veredicto = 'sin_datos', margen = null;
    if (ritmo && necesario !== null) {
      margen = ritmo.porDia - necesario;
      if (ritmo.porDia >= necesario * 1.15)      veredicto = 'holgado';
      else if (ritmo.porDia >= necesario * 0.95) veredicto = 'justo';
      else                                       veredicto = 'no_llegas';
    }

    return {
      dias: dias, total: banco.length, dominadas: dominadas, pendientes: pendientes,
      necesarioPorDia: necesario !== null ? Math.ceil(necesario) : null,
      ritmoPorDia: ritmo ? Math.round(ritmo.porDia * 10) / 10 : null,
      diasDeHistoria: ritmo ? ritmo.muestras : 0,
      ptsHoy: est.pts, ptsProyectados: ptsProy,
      veredicto: veredicto, margen: margen,
      mediciones: cps.length,
      ultima: cps.length ? cps[cps.length-1] : null,
      fiable: !!ritmo && cps.length >= 3
    };
  }

  // ─── Qué ley toca leer hoy ────────────────────────────────────────
  // Elegimos el caso de estudio que cubre MÁS preguntas que aún no dominas.
  // Leer la regla antes de practicarla es lo que convierte el acierto en
  // comprensión: sin la regla delante, aciertas por reconocimiento visual
  // y eso no se transfiere a las preguntas gemelas del examen.
  function leyDeHoy() {
    if (typeof CASOS === 'undefined' || !CASOS.length) return null;
    // Prioridad 1: la familia en la que MAS fallas y cuya regla no has leido.
    // Es el diagnostico mas directo que existe: fallas ahi porque no sabes
    // la regla, no porque te despistes.
    var debiles = cadena().focos.map(function(x){ return x.fam; })
      .filter(function(f){ return !f.leida; });
    if (debiles.length) {
      return _leyDeFamilia(debiles[0], 'fallos');
    }
    // Prioridad 2: el tipo con más preguntas sin dominar cuya ley no has leído.
    var porTipo = getFamilias().filter(function(f){ return !f.leida && f.dominadas < f.total; })
      .sort(function(a, b){ return (b.total - b.dominadas) - (a.total - a.dominadas); });
    if (porTipo.length) return _leyDeFamilia(porTipo[0], 'cobertura');
    // Prioridad 3: el caso de estudio que cubre más preguntas sin dominar.
    var mejor = null, mejorN = 0;
    CASOS.forEach(function(c) {
      if (BRAIN.leyLeida(c.id)) return;
      var ids = _idsDeCaso(c);
      if (!ids.length) return;
      var pendientes = ids.filter(function(id){ return !BRAIN.isDominated(id); }).length;
      if (pendientes > mejorN) { mejorN = pendientes; mejor = c; }
    });
    if (!mejor) {
      // Sin casos pendientes, quedan los principios generales que no
      // cuelgan de ningún caso todavía. Leerlos también es estudiar.
      var suelta = (typeof LEYES !== 'undefined' ? LEYES : [])
        .filter(function(l){ return !BRAIN.leyLeida(l.id); })[0];
      if (!suelta) return null;
      return { caso: null, ley: suelta, esLey: true, pendientes: 0, total: 0,
               motivo: 'principio' };
    }
    return _conPrincipio({ caso: mejor, pendientes: mejorN, total: _idsDeCaso(mejor).length,
             motivo: 'cobertura' });
  }

  // La ley de un tipo puede ser un principio (LEYES) o un caso (CASOS).
  function _leyDeFamilia(f, motivo) {
    var L = LEYES.filter(function(l){ return l.id === f.ley; })[0];
    var C = L ? null : CASOS.filter(function(c){ return c.id === f.ley; })[0];
    var r = { caso: C, pendientes: f.total - f.dominadas, total: f.total, motivo: motivo, fam: f };
    if (L) { r.ley = L; r.esLey = true; }
    return r;
  }

  // EL PRINCIPIO ANTES QUE EL CASO. Un caso es la aplicación de una ley a
  // una escena concreta. Si se estudia el caso sin haber leído la ley, se
  // aprende esa escena y no se transfiere a la siguiente, que es el fallo
  // que este proyecto lleva persiguiendo desde el principio. Así que si la
  // ley del caso elegido no está leída, hoy toca la ley.
  function _conPrincipio(r) {
    if (!r || !r.caso || !r.caso.ley || typeof LEYES === 'undefined') return r;
    if (BRAIN.leyLeida(r.caso.ley)) return r;
    var L = LEYES.filter(function(l){ return l.id === r.caso.ley; })[0];
    if (!L) return r;
    r.ley = L; r.esLey = true; r.casoDespues = r.caso;
    return r;
  }

  // ═══════════════════════════════════════════════════════════════
  // ETAPA A · aprender a LEER antes de practicar
  // ═══════════════════════════════════════════════════════════════
  // Todo el léxico en una sola lista, con su frecuencia real en el banco.
  // El ORDEN es parte del método, no un detalle: primero las decisivas
  // (fallarlas invierte la respuesta, cueste lo que cueste su frecuencia)
  // y después el resto de mayor a menor frecuencia, porque cada clave
  // automatizada compra tanto texto legible como veces aparece.
  function _lexTodo() {
    var k = [];
    if (typeof LEX_PARES !== 'undefined')
      LEX_PARES.forEach(function(p){
        k.push({ bg:p.bg, freq:p.freq||0, dec:1 });
        if (p.op) k.push({ bg:p.op.bg, freq:p.op.freq||0, dec:1 });
      });
    if (typeof LEX_BLOQUES !== 'undefined')
      LEX_BLOQUES.forEach(function(b){ k.push({ bg:b.bg, freq:b.freq||0, dec:0 }); });
    if (typeof LEX_GRAM !== 'undefined')
      LEX_GRAM.forEach(function(g){ k.push({ bg:g.bg, freq:g.freq||0, dec:0 }); });
    if (typeof LEX_PALABRAS !== 'undefined')
      LEX_PALABRAS.forEach(function(w){ k.push({ bg:w.bg, freq:w.freq||0, dec:0 }); });
    // sin duplicados: una clave repetida saldría dos veces en la cola y
    // falsearía el recuento. Si una de las dos copias era decisiva, la
    // que se queda hereda la marca.
    var visto = {}, out = [];
    k.forEach(function(x){
      if (visto[x.bg]) { if (x.dec) visto[x.bg].dec = 1; return; }
      visto[x.bg] = x; out.push(x);
    });
    out.sort(function(a,b){
      if (a.dec !== b.dec) return b.dec - a.dec;
      return (b.freq||0) - (a.freq||0);
    });
    return out;
  }

  function _clavesLex() { return _lexTodo().map(function(x){ return x.bg; }); }

  // LA PUERTA. Lo que hay que saber leer ANTES de tocar una pregunta. No
  // es un porcentaje redondo: son las 18 claves decisivas (invierten el
  // sentido de la frase) más todo lo que aparece 150 veces o más en el
  // banco. Son 45 claves y cubren el 71% del texto del examen. El resto
  // del léxico se sigue entrenando después, ya con las preguntas abiertas.
  var LEX_PUERTA_FREQ = 150;
  function _clavesPuerta() {
    return _lexTodo()
      .filter(function(x){ return x.dec || (x.freq||0) >= LEX_PUERTA_FREQ; })
      .map(function(x){ return x.bg; });
  }
  function _clavesDecisivas() {
    return _lexTodo().filter(function(x){ return x.dec; }).map(function(x){ return x.bg; });
  }

  // Se sale de la Etapa A por RENDIMIENTO, no por tiempo: hay que reconocer
  // las 45 claves de la puerta por debajo del umbral de automaticidad.
  // Si data-lex.js no ha cargado, esto devuelve activa:false a propósito:
  // un fallo de carga no puede dejar la app entera cerrada.
  function etapaA() {
    var claves = _clavesLex();
    if (!claves.length) return { activa: false, abierta: true, superada: true };
    var puerta = _clavesPuerta();
    var eP = BRAIN.estadoLex(puerta),
        eD = BRAIN.estadoLex(_clavesDecisivas()),
        eT = BRAIN.estadoLex(claves);
    var abierta = eP.automatizadas >= eP.total;
    return {
      activa: !abierta,                    // candado echado
      abierta: abierta,                    // preguntas desbloqueadas
      superada: eT.automatizadas >= eT.total,   // léxico terminado del todo
      puerta: eP, decisivas: eD, todo: eT, claves: claves,
      pendientes: BRAIN.colaLex(claves, 999).length,
      pendientesPuerta: BRAIN.colaLex(puerta, 999).length,
      umbralMs: eT.umbralMs
    };
  }

  // OJO: no vale (x.prio||5). En JS el 0 es falso, así que un bloque con
  // prioridad 0 — el máximo — caería al valor por defecto y perdería.
  function _n(v) { return (v === undefined || v === null) ? 5 : v; }

  function planDia(all, vids, presupuesto) {
    var s = BRAIN.get();
    var m = BRAIN.getMetrics();
    var hechos = BRAIN.bloquesHechos();
    var fase = _detectarFaseActual(s);
    var nuevas = _cargaNuevas(all);
    var dias = _diasHastaExamen();
    var confus = BRAIN.getConfusiones(2).length;
    var hoy = new Date().toDateString();
    var falladasHoy = Object.keys(s.err || {}).filter(function(id){
      var r = s.seen[id]; return r && r.last === hoy && (r.streak||0) === 0;
    }).length;

    var b = [];

    // ETAPA A: mientras no sepas leer el búlgaro del examen, es lo único
    // que tiene sentido hacer. Practicar preguntas antes es memorizar la
    // forma del texto en vez de entenderlo.
    var eA = etapaA();
    var segs = Math.round((eA.umbralMs || 3000) / 1000);
    // Con el candado echado va el primero y bloquea el resto. Abierta la
    // puerta el bloque NO desaparece: quedan claves por automatizar y
    // dejarlas a medias es perder la mitad de la lectura ganada.
    if (eA.activa || (eA.todo && eA.todo.automatizadas < eA.todo.total)) {
      var pendLex = Math.min(24, Math.max(8, eA.pendientes));
      b.push({ prio: eA.activa ? 0 : 4, orden: eA.activa ? 0 : 1,
        id:'lex', emoji:'🔤', escalable:1, n:pendLex,
        t: eA.activa ? 'Aprender a leer el examen' : 'Seguir con la lectura',
        detalle: eA.activa
          ? eA.puerta.automatizadas + '/' + eA.puerta.total + ' claves para abrir las preguntas · ' +
            eA.todo.automatizadas + '/' + eA.todo.total + ' del léxico entero'
          : eA.todo.automatizadas + '/' + eA.todo.total + ' claves automatizadas',
        porque: eA.activa
          ? 'El examen es entero en búlgaro y hay que leerlo a una palabra por segundo. A esa velocidad no se lee, se reconoce. Hasta que no reconozcas las ' + eA.puerta.total + ' claves de la puerta — las que invierten la respuesta y las que salen en casi todas las preguntas — las preguntas están cerradas: acertarías por la forma del texto, no por entenderlo. Se sale reconociéndolas en menos de ' + segs + ' segundos, no por tiempo.'
          : 'Ya lees lo esencial, pero el léxico no está terminado. Cada clave que automatizas es una palabra menos que te frena dentro del examen.',
        min: Math.max(6, Math.round(pendLex * 0.5)), fn:"mod('lex')" });
    }

    // CIFRAS DURAS. Teoría, no práctica de preguntas: entra también con
    // la puerta cerrada, y es lo que queda por hacer los días en que el
    // léxico ya está al día y el espaciado manda esperar.
    if (typeof CIFRAS !== 'undefined' && CIFRAS.length) {
      var clavesCif = CIFRAS.map(function(c){ return c.k; });
      var colaCif = BRAIN.colaLex(clavesCif, 12);
      var eCif = BRAIN.estadoLex(clavesCif);
      if (colaCif.length) {
        b.push({ prio: eA.activa ? 1 : 5, orden: eA.activa ? 2 : 6,
          id:'cifras', emoji:'🔢', escalable:1, n:colaCif.length,
          t:'Cifras duras',
          detalle: eCif.automatizadas + '/' + eCif.total + ' fijadas · ' + colaCif.length + ' para hoy',
          porque:'Metros, plazos y porcentajes no se deducen de ninguna regla: o se saben o se fallan. Son 38 preguntas del banco y 66 puntos, y las dos más frecuentes de todo el examen (el triángulo a 30 o a 100 metros) están aquí dentro.',
          min: Math.max(3, Math.round(colaCif.length * 0.4)), fn:"openCifras()" });
      }
    }

    // La lectura va PRIMERA: la regla antes que la práctica.
    var ley = leyDeHoy();
    if (ley) {
      var _idL = ley.esLey ? ley.ley.id : ley.caso.id;
      var _tL  = ley.esLey ? ley.ley.t   : ley.caso.t;
      b.push({ prio:1, orden:1, id:'ley', emoji:'📖',
        t: (ley.esLey ? 'Estudiar el principio: ' : 'Estudiar el caso: ') + _tL,
        detalle: ley.esLey && ley.casoDespues
          ? 'La regla de la que salen ' + ley.pendientes + ' preguntas sin dominar'
          : (ley.total
              ? ley.pendientes + ' de ' + ley.total + ' preguntas sin dominar dependen de ella'
              : 'Principio general, sin caso todavía'),
        porque: ley.esLey
          ? 'Primero el principio, después la escena. Un caso es una ley aplicada a una foto concreta: si estudias la foto sin la regla, aciertas esa y fallas la siguiente, que es la misma ley con otro dibujo. Léela, escúchala si quieres, y márcala como estudiada.'
          : 'Va primero a propósito. Si practicas sin haber leído la regla aciertas por reconocer la foto, y eso no te sirve cuando el examen te pregunta lo mismo con otra imagen. Léela, escúchala si quieres, y márcala como estudiada.',
        min: 6, fn: "abrirLey('" + _idL + "')", ley: _idL });
    }

    if (m.due > 0) {
      b.push({ prio:2, orden:5, id:'srs', emoji:'🔁', escalable:1, n:m.due, t:'Repaso vencido',
        detalle: m.due + ' preguntas tocan hoy',
        porque:'Lo vencido es lo que estas a punto de olvidar. Repasarlo hoy vale mucho mas que manana.',
        min: Math.max(2, Math.round(m.due * 0.4)), fn:"mod('srs')" });
    }

    // Los pares trampa van ANTES que el refuerzo de familia: una incoherencia
    // es la senal mas fuerte que existe de que estas memorizando en vez de
    // aplicar la regla, y ademas son preguntas de f x p muy alto.
    var inco = BRAIN.incoherencias(false);
    if (inco.length) {
      var npreg = inco.reduce(function(a,g){ return a + g.ids.length; }, 0);
      b.push({ prio:4, orden:3, id:'pares', emoji:'🎭', t:'Pares trampa: aciertas una y fallas su gemela',
        detalle: inco.length + (inco.length===1?' grupo':' grupos') + ' · ' + npreg + ' preguntas',
        porque:'Estas preguntas tienen el MISMO enunciado y las MISMAS opciones que otra, y distinta respuesta porque cambia la imagen. Que aciertes una y falles la otra significa que respondes por el texto, no por la regla. Se estudian juntas y seguidas.',
        min: Math.max(4, Math.round(npreg * 0.7)), fn:"mod('pares')" });
    }

    // DESTETE: preguntas que ya dominas CON la traducción delante y que
    // todavía no has confirmado en búlgaro puro. El examen no lleva español,
    // así que hasta que no las aciertes sin muleta no están realmente hechas.
    var sinDestetar = BRAIN.colaDestete(all, 60);
    if (sinDestetar.length >= 5) {
      var lote = Math.min(20, sinDestetar.length);
      b.push({ prio:4, orden:3, id:'destete', emoji:'🇧🇬', escalable:1, n:lote,
        t:'Confirmar en búlgaro',
        detalle: lote + ' de ' + sinDestetar.length + ' que dominas solo con traducción',
        porque:'Ya sabes la respuesta; lo que falta es reconocer la pregunta sin español delante. El examen es entero en búlgaro, así que una pregunta dominada con muleta todavía no está dominada.',
        min: Math.max(4, Math.round(lote * 0.5)), fn:"mod('destete')" });
    }

    // El bloque que sale de la cadena de agentes.
    var cad = cadena(), foco = cad.focos[0];
    if (foco) {
      b.push({ prio:5, orden:4, id:'familia', emoji:'🧩', t:'Reforzar: ' + foco.fam.t,
        detalle: foco.ids.length + ' tropiezos · sesión de ' + cad.sesion.length,
        porque: fraseFoco(foco) + ' Primero van tus tropiezos y después preguntas nuevas de la misma regla.',
        min: Math.max(4, Math.round(cad.sesion.length * 0.6)), fn: "mod('foco')",
        familia: foco.fam.id });
    }

    if (confus > 0) {
      b.push({ prio:6, orden:6, id:'confus', emoji:'🔀', t:'Corregir confusiones',
        detalle: confus + ' donde fallas siempre igual',
        porque:'No son despistes: eliges siempre la misma opcion equivocada. Hasta que no rompas el patron seguiran costandote puntos.',
        min: Math.max(3, Math.round(confus * 0.5)), fn:"mod('confus')" });
    }

    if (nuevas > 0) {
      var nomFase = FASE_INFO[fase];
      b.push({ prio:3, orden:2, id:'nuevas', emoji: nomFase.emoji, escalable:1, n:nuevas, t:'Material nuevo — ' + nomFase.n,
        detalle: nuevas + ' preguntas que aun no has visto',
        porque: dias !== null
          ? 'A este ritmo cubres todo el banco antes del examen (' + dias + ' dias). Menos hoy significa mas manana.'
          : nomFase.desc,
        min: Math.round(nuevas * 0.6), fn: "mod('fase" + fase + "')" });
    }

    if (falladasHoy > 0) {
      b.push({ prio:7, orden:7, id:'errores', emoji:'🎯', t:'Cerrar los fallos de hoy',
        detalle: falladasHoy + ' falladas sin recuperar',
        porque:'Una pregunta fallada y no vuelta a acertar el mismo dia se pierde. Volver a acertarla hoy es lo que la fija.',
        min:4, fn:"mod('errors')" });
    }

    b.push({ prio:8, orden:8, id:'velocidad', emoji:'⚡', t:'Cierre cronometrado',
      detalle:'10 preguntas contrarreloj',
      porque:'Acertar y acertar RAPIDO son dos habilidades distintas. Los <20 min se entrenan aparte.',
      min:5, fn:"mod('quick')" });

    var toca = BRAIN.tocaCheckpoint();
    if (toca) {
      b.push({ prio:9, orden:9, id:'prueba', emoji:'📏', t:'Prueba patron semanal',
        detalle:'45 preguntas • 97 puntos • forma nueva',
        porque:'Misma estructura que el examen real y mismo reparto de puntos cada semana, para que la nota de una semana se pueda comparar con la de otra.',
        min:25, fn:"mod('prueba')" });
    }

    // CANDADO DE LA ETAPA A. Se construye el plan entero y después se
    // recorta: cualquier bloque que abra preguntas se cae. Recortar aquí
    // y no en cada push es lo que garantiza que no queda ninguno suelto,
    // porque el modo guiado deriva sus permisos de esta misma lista.
    if (eA.activa) b = b.filter(function(x){
      return x.id === 'lex' || x.id === 'ley' || x.id === 'cifras';
    });

    b.forEach(function(x){ x.hecho = !!hechos[x.id]; });
    var hechosN = b.filter(function(x){ return x.hecho; }).length;

    // PRESUPUESTO DE TIEMPO. Si declaras cuántos minutos tienes hoy, los
    // bloques entran por PRIORIDAD (lo que más importa si el tiempo es corto)
    // y se muestran por ORDEN (lo que más cabeza exige, primero).
    var pres = presupuesto || null;
    if (pres) {
      var acum = 0;
      b.slice().sort(function(x,y){ return _n(x.prio) - _n(y.prio); })
       .forEach(function(x){
         if (x.hecho) { x.cabe = true; return; }
         if (acum + x.min <= pres) { x.cabe = true; acum += x.min; return; }
         // Un bloque por cantidad no se tira: se RECORTA. Si no, en los dias
         // cortos nunca avanzas en material nuevo, que es justo lo que mas
         // cuesta recuperar despues.
         var resto = pres - acum;
         if (x.escalable && x.n > 0 && resto >= 4) {
           var porPreg = x.min / x.n;
           var caben = Math.max(3, Math.floor(resto / porPreg));
           if (caben < x.n) {
             x.recortado = x.n;
             x.n = caben;
             x.min = Math.max(3, Math.round(caben * porPreg));
             x.detalle = caben + ' de ' + x.recortado + ' (recortado a tu tiempo)';
           }
           x.cabe = true; acum += x.min; return;
         }
         x.cabe = false;
       });
    } else {
      b.forEach(function(x){ x.cabe = true; });
    }
    b.sort(function(x,y){
      if (!!x.cabe !== !!y.cabe) return x.cabe ? -1 : 1;   // lo que no cabe, al final
      return _n(x.orden) - _n(y.orden);
    });

    return {
      bloques: b,
      hechos: hechosN,
      total: b.length,
      cerrado: hechosN >= b.length,
      minutos: b.reduce(function(a,x){ return a + ((x.hecho || x.cabe === false) ? 0 : x.min); }, 0),
      presupuesto: presupuesto || null,
      fuera: b.filter(function(x){ return x.cabe === false; }).length,
      minutosTotal: b.reduce(function(a,x){ return a + x.min; }, 0),
      fase: fase,
      dias: dias,
      semana: BRAIN.semanaDeEstudio(),
      tocaPrueba: toca,
      etapaA: eA.activa,
      puerta: eA.puerta || null
    };
  }

  // ─── Prueba patron: formas paralelas ──────────────────────────────
  // Para poder comparar semana con semana hace falta un instrumento estable.
  // Repetir el MISMO test lo invalida (te lo aprendes). Repetir uno aleatorio
  // tampoco sirve (la nota oscila por suerte). La solucion estandar son formas
  // PARALELAS: preguntas distintas cada semana pero con el mismo reparto exacto
  // de puntos que el examen real (12 de 1pt + 14 de 2pt + 19 de 3pt = 97).
  function _prng(seed) {
    var a = seed >>> 0;
    return function() {
      a += 0x6D2B79F5; var x = a;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  var CUOTA = {1:12, 2:14, 3:19};   // 12 + 28 + 57 = 97 puntos exactos

  function buildPrueba(all, semana) {
    var sem = semana || BRAIN.semanaDeEstudio();
    var rnd = _prng(sem * 7919 + 13);
    var out = [];
    [1,2,3].forEach(function(pts) {
      var pool = all.filter(function(q){ return (q.p||1) === pts; });
      // barajado determinista: la misma semana da siempre la misma forma
      var orden = pool.map(function(q){ return {q:q, k:rnd()}; })
                      .sort(function(a,b){ return a.k - b.k; })
                      .map(function(x){ return x.q; });
      out = out.concat(orden.slice(0, CUOTA[pts]));
    });
    return _shA(_int(out));
  }

  function _int(qs) {
    return (BRAIN.interleave ? BRAIN.interleave(qs) : qs);
  }

  // ─── AGENTE 3: Las que más puntos dan ───────────────────────────
  // 20 por sesión. Primero las que no has visto; si no quedan, las que aún
  // no dominas. Los vídeos tienen su propio modo.
  function buildFase1(all) {
    var seen = BRAIN.get().seen || {};
    var l = all.filter(function(q){ return !(q.v||q.rta_v) && !BRAIN.isDominated(q.id); })
      .sort(function(a,b){ return (seen[a.id]?1:0)-(seen[b.id]?1:0) || (b.val||0)-(a.val||0); });
    return _shA(l.slice(0,20));
  }

  // Cambia preguntas (nunca los vídeos) por otras de la misma sección que
  // valgan un punto más o menos, hasta sumar exactamente `meta`.
  function _cuadrarPuntos(out, libres, meta) {
    function sec(q){ return ((q.s||'').match(/[0-9]/)||['0'])[0]; }
    for (var vuelta=0; vuelta<60; vuelta++) {
      var falta = meta - out.reduce(function(s,q){ return s+(q.p||1); }, 0);
      if (!falta) return;
      var paso = falta>0 ? 1 : -1, hecho = false;
      for (var i=0; i<out.length && !hecho; i++) {
        if (out[i].v||out[i].rta_v) continue;
        for (var j=0; j<libres.length; j++) {
          if (sec(libres[j])===sec(out[i]) && (libres[j].p||1)===(out[i].p||1)+paso) {
            out[i] = libres.splice(j,1)[0]; hecho = true; break;
          }
        }
      }
      if (!hecho) return;
    }
  }

  // ─── AGENTE 4: Simulacro Real con pesos reales ───────────────────
  function buildRealExam(all, vids) {
    var s = BRAIN.get();
    var byS={1:[],2:[],3:[],4:[],5:[],6:[],mrest:[]};

    all.forEach(function(q){
      if(q.v||q.rta_v) return;
      var m2=(q.s||'').match(/[0-9]/); var sec=m2?+m2[0]:0;
      if(sec>=1&&sec<=6) byS[sec].push(q); else byS.mrest.push(q);
    });

    function scoreQ(q) {
      var r=(s.seen||{})[q.id];
      // Score = valor estratégico + penalización si dominada + boost si fallada
      var score = q.val || BRAIN.getFreq(q.id)*q.p||0;
      if(r) {
        var er=r.w/(r.c+r.w+0.1);
        score += er*30;
        if(BRAIN.isDominated(q.id)) score -= 15; // dominada, baja prioridad
        if((s.conf||{})[q.id]==='unsure') score += 10;
      } else {
        score += 20; // no vista aún
      }
      return score;
    }

    // Primero los vídeos: ocupan plaza de su sección
    var dv = _dosVideos(vids, BRAIN.shuffle([].concat(vids||[]).sort(function(a,b){return scoreQ(b)-scoreQ(a);}).slice(0,12)));
    var out=[];
    Object.keys(dv.d).forEach(function(sec){
      var pool=(byS[sec]||[]).sort(function(a,b){return scoreQ(b)-scoreQ(a);});
      out=out.concat(BRAIN.shuffle(pool.slice(0,dv.d[sec]*3)).slice(0,dv.d[sec]));
    });

    out=out.concat(dv.v);

    while(out.length>45) out.pop();
    // Se ajusta a 45 preguntas y 97 puntos exactos.
    var libres=all.filter(function(q){
      return !(q.v||q.rta_v) && !out.find(function(o){return o.id===q.id;});
    }).sort(function(a,b){return scoreQ(b)-scoreQ(a);});
    libres=BRAIN.shuffle(libres.slice(0,60)).concat(libres.slice(60));
    while(out.length<45&&libres.length) out.push(libres.shift());
    _cuadrarPuntos(out, libres, 97);
    return _shA(BRAIN.shuffle(out));
  }

  // ─── AGENTE 5: Adaptativo con Interleaving ────────────────────────
  function buildAdaptive(all, vids) {
    var s = BRAIN.get();
    var now = new Date();
    // lo que señalan el Detector y el Predictor entra antes
    var extra = {};
    cadena().focos.slice(0, 3).forEach(function(x, i){
      x.ids.forEach(function(id){ extra[id] = 30 - i * 8; });
    });

    var scored = all.map(function(q){
      var r=(s.seen||{})[q.id];
      var score = (q.val||0) * 0.5; // base por valor estratégico real

      if(!r) {
        score += 15 + (q.val||0)*0.3;
      } else {
        var er=r.w/(r.c+r.w+0.1);
        score += er*35 + (new Date(r.due)<=now?8:0);
        if(BRAIN.isDominated(q.id)) score -= 10;
      }

      if((s.conf||{})[q.id]==='unsure'||(s.conf||{})[q.id]==='doubt') score += 12;
      // Boost por fase (F1 siempre prioritaria)
      var fase = q.fase||4;
      score += (5-fase)*5;
      score += extra[q.id] || 0;

      return {q, score, sec: +((q.s||'').match(/[0-9]/)||[4])[0]};
    }).sort(function(a,b){return b.score-a.score;});

    // Interleaving: mezclar secciones
    var bySec={};
    scored.forEach(function(x){
      if(!bySec[x.sec]) bySec[x.sec]=[];
      bySec[x.sec].push(x.q);
    });
    var secs=Object.keys(bySec).sort(function(a,b){return (bySec[b]||[]).length-(bySec[a]||[]).length;});
    var result=[];
    for(var round=0;round<45;round++){
      var added=false;
      for(var i=0;i<secs.length;i++){
        if(bySec[secs[i]]&&bySec[secs[i]].length>0){
          result.push(bySec[secs[i]].shift());
          added=true; if(result.length>=40) break;
        }
      }
      if(!added||result.length>=40) break;
    }
    // Añadir videos top
    var topVids=ordenVids(vids).slice(0,20);
    return _shA(result.concat(BRAIN.shuffle(topVids).slice(0,Math.max(0,45-result.length))));
  }

  // ─── AGENTE 6: Última Hora ────────────────────────────────────────
  function buildUltimaHora(all, vids, n) {
    n=n||45;
    var s=BRAIN.get();
    var scored=all.map(function(q){
      if(q.v||q.rta_v||BRAIN.isDominated(q.id)) return null;
      var r=(s.seen||{})[q.id];
      var score=q.val||0;
      if(r) {                                         // fallada antes que nueva
        var er=r.w/(r.c+r.w+0.1);
        score+=er*20;
        if((s.conf||{})[q.id]==='sure'&&r.c>=2) score-=15;
      }
      return {q,score};
    }).filter(Boolean).sort(function(a,b){return b.score-a.score;});

    var out=scored.slice(0,n).map(function(x){return x.q;});
    // Y 5 vídeos de los que no dominas
    var topVids5=ordenVids(vids).filter(function(v){return !BRAIN.isDominated(v.id);}).slice(0,5);
    topVids5.forEach(function(v){
      if(!out.find(function(o){return o.id===v.id;})) out.push(v);
    });
    return _shA(out);
  }

  // ─── Builders de soporte ─────────────────────────────────────────
  function buildFlash(all) {
    var s=BRAIN.get();
    // Los 5 con mayor valor estratégico no dominados
    return _shA(BRAIN.shuffle(all.filter(function(q){return !(q.v||q.rta_v) && !BRAIN.isDominated(q.id);}))
      .map(function(q){
        var r=(s.seen||{})[q.id];
        var score=Math.round(q.val||0);
        if(r) {var er=r.w/(r.c+r.w+0.1);score+=er*20;}
        return {q,score};
      }).sort(function(a,b){return b.score-a.score;}).slice(0,5).map(function(x){return x.q;}));
  }

  function buildVideoCrit(vids) {
    if(!vids||!vids.length) return [];
    return _shA(ordenVids(vids));
  }

  function buildCorrectiveFeedback(all, failedIds) {
    // Ordenar falladas por valor estratégico
    return _shA(all.filter(function(q){return failedIds.indexOf(q.id)>=0;})
      .sort(function(a,b){return (b.val||0)-(a.val||0);}));
  }

  function buildExamFrom(pool, vids, useDist) {
    // El examen como el oficial: al azar, 2 vídeos dentro de su sección.
    var dv=_dosVideos(vids), dist=useDist||dv.d;
    var byS={};
    pool.forEach(function(q){if(q.v||q.rta_v)return;var s=+((q.s||'').match(/[0-9]/)||[4])[0];if(!byS[s])byS[s]=[];byS[s].push(q);});
    var out=[];
    [1,2,3,4,5,6].forEach(function(s){out=out.concat(BRAIN.shuffle(byS[s]||[]).slice(0,dist[s]));});
    out=out.concat(dv.v);
    var libres=BRAIN.shuffle(pool.filter(function(q){return !(q.v||q.rta_v)&&out.indexOf(q)<0;}));
    while(out.length<45&&libres.length) out.push(libres.shift());
    _cuadrarPuntos(out, libres, 97);
    return BRAIN.shuffle(out).slice(0,45);
  }

  // ─── Análisis completo ────────────────────────────────────────────
  function detectPatterns() {
    var s=BRAIN.get();
    var seenArr=Object.entries(s.seen||{});
    var mS=0,mE=0,tS=0,tE=0,vS=0,vE=0,secS={},secE={};
    seenArr.forEach(function(e){
      var q=(typeof ALL_MAP!=='undefined')?ALL_MAP[+e[0]]:null; if(!q) return;
      var nc=(q.a||[]).filter(function(a){return a.ok;}).length;
      if(nc>1){mS++;if(s.err[e[0]])mE++;}
      if((q.sim||0)>0.5){tS++;if(s.err[e[0]])tE++;}
      if(q.v){vS++;if(s.err[e[0]])vE++;}
      var m2=(q.s||'').match(/[0-9]/);var sec=m2?+m2[0]:4;
      secS[sec]=(secS[sec]||0)+1; if(s.err[e[0]])secE[sec]=(secE[sec]||0)+1;
    });
    var worstSection=null,worstRate=0;
    Object.keys(secS).forEach(function(sec){
      if(secS[sec]<5) return;
      var er=(secE[sec]||0)/secS[sec];
      if(er>worstRate){worstRate=er;worstSection=+sec;}
    });
    return {
      multiErrorRate:mS>5?mE/mS:0, trapErrorRate:tS>5?tE/tS:0,
      videoErrorRate:vS>3?vE/vS:0, worstSection, worstSectionRate:worstRate,
      secStats:{s:secS,e:secE}
    };
  }

  function getFullAnalysis(all) {
    var s=BRAIN.get(), m=BRAIN.getMetrics(), patterns=detectPatterns();
    var prediction=BRAIN.predictReadyDate();
    var insights=[], seenArr=Object.entries(s.seen||{});
    if(seenArr.length<5) return {ready:false};

    var fase=_detectarFaseActual(s);

    // Estado de la fase actual
    insights.push({c:'i',
      t:'🎯 Fase actual: F'+fase+' — '+FASE_INFO[fase].n,
      b:FASE_INFO[fase].desc
    });

    // F1: las que más puntos dan
    var f1done=BRAIN.countDominated(IDS_FASE1);
    insights.push({c:f1done>=IDS_FASE1.length*0.9?'g':f1done>=IDS_FASE1.length/2?'w':'b',
      t:'F1 Las que más puntos dan: '+f1done+'/'+IDS_FASE1.length+' dominadas',
      b:'Son las de 3 puntos de dos temas: el semáforo y el agente.'
    });

    // F2: videos
    var vidsDone=_countVideoDominados(s);
    var totalVids=typeof VIDS!=='undefined'?VIDS.length:56;
    insights.push({c:vidsDone>=15?'g':vidsDone>=8?'w':'b',
      t:'F2 Videos: '+vidsDone+'/'+totalVids+' dominados',
      b:'Siempre salen 2 en el examen. No todos valen 3 puntos. Son 58 preguntas y 57 clips: el 30 lleva dos (12008 y 12050), así que se estudian juntas.'
    });

    // F3: 3pt
    insights.push({c:m.p3pct>=80?'g':m.p3pct>=50?'w':'b',
      t:'F3 Tres Puntos: '+m.p3pct+'% dominadas',
      b:'Las de 3 puntos dan más de la mitad de la nota: unas 19 preguntas y 57 de los 97 puntos.'
    });

    // Velocidad
    if(m.avgTime>0){
      insights.push({c:m.avgTime<25?'g':m.avgTime<40?'w':'b',
        t:'Velocidad: '+Math.round(m.avgTime)+'s/preg',
        b:'Meta: <27s/preg para terminar en 20 min. '+
          (m.avgTime>40?'Demasiado lento — practica reconocimiento instantáneo en F1 y videos.':
           m.avgTime<25?'¡Excelente velocidad! Mantén la precisión.':'Buen ritmo.')
      });
    }

    // Simulacros
    if(m.realExamsCount>0){
      var diff=m.avgRealPts-87;
      insights.push({c:m.avgRealPts>=90?'g':m.avgRealPts>=87?'w':'b',
        t:'Simulacros: '+m.avgRealPts+'% media ('+m.realPassed+'/'+m.realExamsCount+' aprobados)',
        b:diff>=0?'Aprobando. Meta final: 95%+ estable antes del КАТ real.':
          'Faltan '+(87-m.avgRealPts)+'% para aprobado. F3 es la clave — más preg de 3pt.'
      });
    }

    if(m.regression){
      insights.push({c:'b',t:'📉 Regresión detectada',
        b:'Tu nota bajó en las últimas sesiones. SRS inmediato para recuperar.'});
    }

    var sN={1:'Vehículo',2:'Vías',3:'Señales',4:'Normas',5:'Factores',6:'Obligaciones'};
    var sReal=DIST_REAL;
    var ss=patterns.secStats;
    [1,2,3,4,5,6].forEach(function(sec){
      var n=ss.s[sec]||0; if(n<5) return;
      var er=Math.round((ss.e[sec]||0)/n*100);
      if(er>35) insights.push({c:'b',
        t:'R'+sec+' ('+sN[sec]+'): '+er+'% error',
        b:'Salen '+sReal[sec]+'x por test. Esta sección te está costando puntos.'
      });
    });

    return {ready:true,insights,prediction,metrics:m,patterns,fase,
      f1done,vidsDone,topErrors:Object.entries(s.err||{})
        .sort(function(a,b){return b[1]-a[1];}).slice(0,5)
        .map(function(e){var q=(typeof ALL_MAP!=='undefined')?ALL_MAP[+e[0]]:null;
          return {id:+e[0],n:e[1],es:q?(q.es||'').substring(0,60):'?',
            val:q?q.val:0,freq:BRAIN.getFreq(+e[0])};})
    };
  }

  // ─── Helpers ──────────────────────────────────────────────────────
  function _shA(qs) {
    return qs.map(function(q){
      return Object.assign({},q,{a:q.a?BRAIN.shuffle([].concat(q.a)):q.a});
    });
  }

  return {
    planDia, pasoActual, afirmaciones, buildPrueba, leyDeHoy, proyeccion, etapaA, clavesLex: _clavesLex,
    getFamilias, familiasDebiles, familiaPorId, fraseFamilia,
    cadena, buildFoco, fraseFoco,
    runCoach, getSRSQueue, buildFase1,
    buildRealExam, buildAdaptive, buildUltimaHora,
    buildFlash, buildVideoCrit, buildCorrectiveFeedback, buildExamFrom,
    detectPatterns, getFullAnalysis,
    prob, valorar, ordenVids, IDS_FASE1, DIST_REAL, FASE_INFO
  };

})();
