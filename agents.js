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


  // ═══════════════════════════════════════════════════════════════
  // FAMILIAS DE REGLAS
  // ═══════════════════════════════════════════════════════════════
  // Fallar 3 preguntas sueltas no dice nada. Fallar 3 de las 8 que dependen
  // de la MISMA regla madre dice exactamente que estudiar. Cada caso de la
  // seccion Leyes es una familia: lleva la lista de preguntas que dependen
  // de el, asi que el diagnostico sale de ahi sin inventar agrupaciones.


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


  function familiaPorId(id) {
    return getFamilias().filter(function(f){ return f.id === id; })[0] || null;
  }

  // ═══════════════════════════════════════════════════════════════
  // CADENA: Detector → Predictor → Adaptador
  // ═══════════════════════════════════════════════════════════════
  // Cada agente trabaja con lo que le entrega el anterior. Tus respuestas
  // de la sesión vuelven a entrar por el Detector y el ciclo se repite.
  //   Detector  : en qué tipos de pregunta flojeas y por qué
  //   Predictor : cuántos puntos por examen te cuesta cada uno
  //   Adaptador : la sesión que más puntos recupera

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


  // ═══════════════════════════════════════════════════════════════
  // PROYECCIÓN: ¿vas a llegar?
  // ═══════════════════════════════════════════════════════════════
  // El plan no debe salir de tus errores, debe salir de tu objetivo.
  // Aquí se calcula hacia atrás: cuántas te faltan, cuántos días quedan,
  // a qué ritmo vas de verdad, y si con ese ritmo llegas o no.



  // ═══════════════════════════════════════════════════════════════
  // LÉXICO DE LECTURA (data-lex.js), contrarreloj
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

  function _clavesDecisivas() {
    return _lexTodo().filter(function(x){ return x.dec; }).map(function(x){ return x.bg; });
  }

  function estadoLexico() {
    var eT = BRAIN.estadoLex(_clavesLex());
    return { decisivas: BRAIN.estadoLex(_clavesDecisivas()), todo: eT, superada: eT.automatizadas >= eT.total };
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


  // ─── Última hora ────────────────────────────────────────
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
    var insights=[], seenArr=Object.entries(s.seen||{});
    if(seenArr.length<5) return {ready:false};

    var fase=_detectarFaseActual(s);

    // F1: las que más puntos dan
    var f1done=BRAIN.countDominated(IDS_FASE1);
    insights.push({c:f1done>=IDS_FASE1.length*0.9?'g':f1done>=IDS_FASE1.length/2?'w':'b',
      t:'Las que más puntos dan: '+f1done+'/'+IDS_FASE1.length+' dominadas',
      b:'Son las de 3 puntos de dos temas: el semáforo y el agente.'
    });

    // F2: videos
    var vidsDone=_countVideoDominados(s);
    var totalVids=typeof VIDS!=='undefined'?VIDS.length:56;
    insights.push({c:vidsDone>=15?'g':vidsDone>=8?'w':'b',
      t:'Vídeos: '+vidsDone+'/'+totalVids+' dominados',
      b:'Siempre salen 2 en el examen. No todos valen 3 puntos. Son 58 preguntas y 57 clips: el 30 lleva dos (12008 y 12050), así que se estudian juntas.'
    });

    // F3: 3pt
    insights.push({c:m.p3pct>=80?'g':m.p3pct>=50?'w':'b',
      t:'Las de 3 puntos: '+m.p3pct+'% dominadas',
      b:'Las de 3 puntos dan más de la mitad de la nota: unas 19 preguntas y 57 de los 97 puntos.'
    });

    // Velocidad
    if(m.avgTime>0){
      insights.push({c:m.avgTime<25?'g':m.avgTime<40?'w':'b',
        t:'Velocidad: '+Math.round(m.avgTime)+'s/preg',
        b:'Meta: <27s/preg para terminar en 20 min. '+
          (m.avgTime>40?'Demasiado lento — se arregla leyendo mejor el búlgaro: haz las palabras a diario.':
           m.avgTime<25?'¡Excelente velocidad! Mantén la precisión.':'Buen ritmo.')
      });
    }

    // Simulacros
    if(m.realExamsCount>0){
      // En PUNTOS: 87 de 97 es el 89,7 %. Antes se comparaba el porcentaje con 87.
      var re=s.realExams, media=Math.round(re.reduce(function(a,e){return a+(e.pts||0);},0)/re.length);
      insights.push({c:media>=90?'g':media>=87?'w':'b',
        t:'Simulacros: '+media+' de 97 de media ('+m.realPassed+'/'+m.realExamsCount+' aprobados)',
        b:media>=87?'Aprobando. Antes del examen, tres seguidos de 90 o más sin mirar el español.':
          'Te faltan '+(87-media)+' puntos para el aprobado. Las de 3 puntos son las que más suben la nota.'
      });
    }

    if(m.regression){
      insights.push({c:'b',t:'📉 Tu nota ha bajado',
        b:'Bajó en las últimas sesiones. Haz primero los repasos de «Estudiar».'});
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

    return {ready:true,insights,metrics:m,patterns,fase,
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
    afirmaciones, estadoLexico, clavesLex: _clavesLex,
    getFamilias, familiaPorId,
    cadena, buildFoco, fraseFoco,
    getSRSQueue, buildFase1, buildUltimaHora,
    buildVideoCrit, buildCorrectiveFeedback, buildExamFrom,
    detectPatterns, getFullAnalysis,
    prob, valorar, ordenVids, IDS_FASE1, DIST_REAL
  };

})();
