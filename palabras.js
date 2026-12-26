// ═══════════════════════════════════════════════════════════════════
// PALABRAS DE HOY · 10 palabras búlgaras al día, sacadas de las 10
// preguntas de hoy. Sustituye al candado de lectura: no bloquea nada.
// Datos: data-palabras.js (tools/palabras.py). Memoria: BRAIN.voc().
//   · Una palabra se da por sabida cuando se acierta a la primera en
//     dos días distintos. El porcentaje de lectura cuenta solo esas.
// ═══════════════════════════════════════════════════════════════════
var PAL = (function () {
  var NUEVAS = 10, MAX_GRAM = 3, MAX_REPASO = 20, TANDA = 5;
  var FAM = {}, DE = {}, _s = null;
  (typeof PALABRAS !== 'undefined' ? PALABRAS : []).forEach(function (p) {
    FAM[p.k] = p; p.w.forEach(function (w) { DE[w] = p; });
  });

  function trozos(t) { return String(t || '').toLowerCase().match(/[а-я]+/g) || []; }
  function deForma(w) { return DE[String(w || '').toLowerCase()] || null; }

  // qué palabras del banco ya se saben, y cuánto texto cubren
  function lectura() {
    var v = BRAIN.voc(), n = 0, sab = 0, curso = 0;
    Object.keys(v).forEach(function (k) {
      if (!FAM[k]) return;
      if (v[k].r >= 2) { n += FAM[k].n; sab++; } else curso++;
    });
    return { pct: Math.round(100 * n / PALABRAS_N), sabidas: sab, curso: curso, total: PALABRAS.length };
  }

  // las 10 nuevas: primero las que salen en las preguntas de hoy; dentro de
  // ellas, las que más se repiten en el banco (las que deciden, por delante)
  function elegir() {
    var v = BRAIN.voc(), en = {}, ids = [], gram = 0;
    try {
      _diezEstado().ids.forEach(function (i) {
        var q = ALL_MAP[i]; if (!q) return;
        trozos(q.bg + ' ' + (q.a || []).map(function (a) { return a.t || ''; }).join(' '))
          .forEach(function (w) { if (DE[w]) en[DE[w].k] = 1; });
      });
    } catch (e) { console.warn('[palabras]', e); }
    var peso = function (p) { return p.n * (p.d ? 3 : 1); };
    var mete = function (l) {
      l.sort(function (a, b) { return peso(b) - peso(a); }).forEach(function (p) {
        if (ids.length >= NUEVAS || v[p.k] || ids.indexOf(p.k) >= 0) return;
        if (p.g) { if (gram >= MAX_GRAM) return; gram++; }
        ids.push(p.k);
      });
    };
    mete(PALABRAS.filter(function (p) { return en[p.k]; }));
    mete(PALABRAS.slice());
    if (ids.length < NUEVAS) { gram = -99; mete(PALABRAS.slice()); }
    // las de significado claro primero; las gramaticales, al final
    return ids.filter(function (k) { return !FAM[k].g; }).concat(ids.filter(function (k) { return FAM[k].g; }));
  }

  function estado() {
    var hoy = new Date().toDateString(), e = null;
    try { e = JSON.parse(localStorage.getItem('palabras') || 'null'); } catch (err) {}
    if (e && e.d === hoy && e.ids && e.h) return e;
    e = { d: hoy, ids: elegir(), h: [] };
    guarda(e); return e;
  }
  function guarda(e) { try { localStorage.setItem('palabras', JSON.stringify(e)); } catch (err) {} }

  function repasos() {
    var v = BRAIN.voc(), hoy = new Date();
    return Object.keys(v).filter(function (k) { return FAM[k] && new Date(v[k].due) <= hoy; })
      .sort(function (a, b) { return v[a].r - v[b].r || FAM[b].n - FAM[a].n; }).slice(0, MAX_REPASO);
  }

  function pendientes() {
    var e = estado(), v = BRAIN.voc();
    return {
      nuevas: e.ids.filter(function (k) { return e.h.indexOf(k) < 0 && !v[k]; }),
      repaso: repasos(), total: e.ids.length
    };
  }

  // ── sesión: repasos, y después las nuevas de cinco en cinco (ver y preguntar)
  function abrir() {
    if (typeof PALABRAS === 'undefined' || !PALABRAS.length) { toast('Falta data-palabras.js'); return; }
    var p = pendientes(), pasos = [];
    p.repaso.forEach(function (k) { pasos.push({ t: 'q', k: k, rep: 1 }); });
    for (var i = 0; i < p.nuevas.length; i += TANDA) {
      var g = p.nuevas.slice(i, i + TANDA);
      g.forEach(function (k) { pasos.push({ t: 'v', k: k }); });
      BRAIN.shuffle(g.slice()).forEach(function (k) { pasos.push({ t: 'q', k: k }); });
    }
    _s = { pasos: pasos, i: 0, ok: 0, n: 0, fallo: {} };
    show('s-palabras');
    if (!pasos.length) return fin();
    pinta();
  }

  function cuerpo(h) { document.getElementById('pal-body').innerHTML = '<div style="padding:18px 6px;text-align:center">' + h + '</div>'; }
  function marcada(p) {   // el ejemplo, con la palabra en negrita
    return String(p.ej[0]).split(/([А-Яа-я]+)/).map(function (t) {
      return deForma(t) === p ? '<b style="color:var(--acc)">' + esc(t) + '</b>' : esc(t);
    }).join('');
  }
  function ejemplo(p) {
    return p.ej[0] ? '<div style="background:var(--bg2);border-radius:10px;padding:12px 14px;margin:14px 0;text-align:left">' +
      '<div style="font-size:0.66rem;color:var(--fg3);margin-bottom:4px">En el examen</div>' +
      '<div style="font-size:0.9rem;color:var(--fg);line-height:1.4">' + marcada(p) + '</div>' +
      '<div style="font-size:0.8rem;color:var(--fg2);line-height:1.4;margin-top:3px">' + esc(p.ej[1]) + '</div></div>' : '';
  }
  function formas(p) {
    var w = p.w.filter(function (x) { return p.k.toLowerCase().indexOf(x) < 0; }).slice(0, 5);
    return w.length ? '<div style="font-size:0.72rem;color:var(--fg3);line-height:1.5">También la verás así: ' + esc(w.join(', ')) + '</div>' : '';
  }
  function ojo(p) {   // aviso de las que se confunden (data-lex.js)
    var x = null;
    p.k.split(/[^А-Яа-я]+/).some(function (w) { x = w ? _lexPorClave(w) : null; return x && x.op; });
    return x && x.op ? '<div style="border:1px solid #ef4444;border-radius:8px;padding:9px 12px;margin:10px 0;font-size:0.76rem;color:var(--fg2)">No la confundas con <b>' +
      esc(x.op.bg) + '</b> = ' + esc(x.op.es) + '</div>' : '';
  }
  function cabeza(p, txt) {
    return '<div style="font-size:0.7rem;color:var(--fg3);margin-bottom:12px">' + txt + ' · ' + (_s.i + 1) + ' de ' + _s.pasos.length + '</div>' +
      '<div style="font-size:1.7rem;font-weight:800;color:var(--fg);line-height:1.25;word-break:break-word">' + esc(p.k) + '</div>' +
      '<button class="audio-btn" style="font-size:1.2rem;margin:6px 0 10px" onclick="PAL.oir()" aria-label="Escuchar">🔊</button>';
  }

  // tres significados falsos que no se parezcan al bueno
  function falsos(p) {
    var claves = function (t) { return t.toLowerCase().replace(/\(.*?\)/g, '').match(/[a-záéíóúñü]{4,}/g) || []; };
    var usadas = claves(p.es), sal = [];
    BRAIN.shuffle(PALABRAS.filter(function (x) { return x !== p && !!x.g === !!p.g; })).some(function (x) {
      var c = claves(x.es);
      if (x.es === p.es || c.some(function (w) { return usadas.some(function (u) { return u.slice(0, 5) === w.slice(0, 5); }); })) return false;
      usadas = usadas.concat(c); sal.push(x); return sal.length === 3;
    });
    return sal;
  }

  function pinta() {
    if (_s.i >= _s.pasos.length) return fin();
    var x = _s.pasos[_s.i], p = FAM[x.k];
    if (x.t === 'v') {
      cuerpo(cabeza(p, 'Palabra nueva') +
        '<div style="font-size:1.15rem;font-weight:800;color:var(--acc);line-height:1.35">' + esc(p.es) + '</div>' +
        ojo(p) + ejemplo(p) + formas(p) +
        '<button class="rbtn p" style="width:100%;margin-top:14px" onclick="PAL.sigue()">Siguiente</button>');
    } else {
      x.ops = BRAIN.shuffle([p].concat(falsos(p)));
      cuerpo(cabeza(p, x.rep ? 'Repaso' : '¿Qué significa?') +
        x.ops.map(function (o, i) {
          return '<button class="ans" id="pal-' + i + '" style="width:100%;margin-bottom:8px;padding:13px;text-align:left;font-size:0.88rem;color:var(--fg)" onclick="PAL.responde(' + i + ')">' + esc(o.es) + '</button>';
        }).join('') + '<div id="pal-res"></div>');
    }
    document.querySelector('#s-palabras .scr').scrollTop = 0;
  }

  function responde(i) {
    var x = _s.pasos[_s.i], p = FAM[x.k];
    if (x.hecha) return; x.hecha = 1;
    var bien = x.ops[i] === p;
    x.ops.forEach(function (o, j) {
      var b = document.getElementById('pal-' + j); b.disabled = true;
      if (o === p) b.classList.add('ok'); else if (j === i) b.classList.add('bad');
    });
    if (!x.otra) {                       // solo cuenta el primer intento del día
      _s.n++; if (bien) _s.ok++;
      BRAIN.vocMarca(p.k, bien);
      var e = estado(); if (e.ids.indexOf(p.k) >= 0 && e.h.indexOf(p.k) < 0) { e.h.push(p.k); guarda(e); }
    }
    if (!bien) _s.pasos.splice(Math.min(_s.i + 4, _s.pasos.length), 0, { t: 'q', k: p.k, rep: x.rep, otra: 1 });
    document.getElementById('pal-res').innerHTML =
      '<div style="font-weight:800;margin:6px 0;color:' + (bien ? '#22c55e' : '#ef4444') + '">' + (bien ? '✅ Correcto' : '❌ Era: ' + esc(p.es)) + '</div>' +
      (bien ? '' : ojo(p)) + ejemplo(p) + '<button class="rbtn p" style="width:100%" onclick="PAL.sigue()">Siguiente</button>';
  }
  function sigue() { _s.i++; pinta(); }
  function oir() { speak(_s.pasos[_s.i].k.split(/[,/]/)[0].replace(/\(.*?\)/g, '')); }

  function fin() {
    BRAIN.marcarBloque('palabras'); BRAIN.saveNow();
    var l = lectura(), d = 0;
    try { var e = _diezEstado(); d = e.ids.length - e.h.length; } catch (err) {}
    cuerpo('<div style="font-size:1.1rem;font-weight:800;color:var(--fg);margin-bottom:8px">✅ Palabras de hoy, hechas</div>' +
      (_s.n ? '<div style="font-size:0.85rem;color:var(--fg2);margin-bottom:14px">' + _s.ok + ' de ' + _s.n + ' a la primera</div>' : '') +
      barra(l) + '<div style="font-size:0.72rem;color:var(--fg3);line-height:1.5;margin:8px 0 16px">Una palabra cuenta como sabida cuando la aciertas en dos días distintos.</div>' +
      (d ? '<button class="rbtn p" style="width:100%" onclick="diezHoy()">▶ Ahora, las preguntas de hoy (' + d + ')</button>' : '') +
      '<button class="rbtn s" style="width:100%;margin-top:8px" onclick="show(\'home\')">Inicio</button>');
  }

  function barra(l) {
    l = l || lectura();
    return '<div style="text-align:left;margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:0.7rem;color:var(--fg2)"><span>Texto del examen que ya sabes leer</span><b>' + l.pct + ' %</b></div>' +
      '<div style="height:7px;background:var(--bg3);border-radius:4px;overflow:hidden;margin:4px 0"><div style="height:100%;width:' + l.pct + '%;background:var(--acc)"></div></div>' +
      '<div style="font-size:0.66rem;color:var(--fg3)">' + l.sabidas + ' palabras sabidas y ' + l.curso + ' en curso, de ' + l.total + '</div></div>';
  }

  function boton() {      // botón de la portada
    if (typeof PALABRAS === 'undefined') return '';
    var p = pendientes(), n = p.nuevas.length, r = p.repaso.length, fin = !n && !r;
    return '<button onclick="PAL.abrir()" style="width:100%;margin-top:10px;padding:11px;border-radius:9px;border:0;font-size:0.8rem;font-weight:800;background:' +
      (fin ? 'var(--bg3)' : 'var(--acc)') + ';color:' + (fin ? 'var(--fg2)' : '#fff') + '">' +
      (fin ? '✅ Palabras de hoy, hechas' : '🔤 Palabras de hoy: ' + [n ? n + (n === 1 ? ' nueva' : ' nuevas') : '', r ? r + ' de repaso' : ''].filter(Boolean).join(' y ')) + '</button>';
  }

  // ── en la pregunta: cada palabra se puede tocar para ver qué significa
  function tocable(t) {
    var hoy = {}; try { estado().ids.forEach(function (k) { hoy[k] = 1; }); } catch (e) {}
    return String(t || '').split(/([А-Яа-я]+)/).map(function (w) {
      var p = deForma(w);
      return p ? '<span onclick="PAL.toca(this)"' + (hoy[p.k] ? ' style="border-bottom:2px solid var(--acc)"' : '') + '>' + esc(w) + '</span>' : esc(w);
    }).join('');
  }
  function toca(el) { var p = deForma(el.textContent); if (p) toast(el.textContent + ' = ' + p.es, 4000); }

  return { abrir: abrir, sigue: sigue, responde: responde, oir: oir, boton: boton, barra: barra, lectura: lectura,
           pendientes: pendientes, estado: estado, tocable: tocable, toca: toca, deForma: deForma, _s: function () { return _s; } };
})();
window.PAL = PAL;
