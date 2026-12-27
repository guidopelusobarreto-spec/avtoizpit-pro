if(typeof MREST==='undefined')var MREST=[];
// ═══════════════════════════════════════════════
// APP.JS — Авто Изпит PRO v2.0
// ═══════════════════════════════════════════════

// Versión visible en Inicio y en Ajustes. Cambiarla en cada publicación,
// a la vez que BUILD_ID de sw.js.
var APP_VERSION = '9.5';
var APP_FECHA   = '27.12.2026';   // última actualización de la app
var BANCO_FECHA = '01.12.2026';   // edición del banco oficial

var IMG      = 'https://avtoizpit.com/api/pictures/';
var VID      = 'https://avtoizpit.com/api/videos/video';
var IMG_LOC  = 'file:///storage/emulated/0/Download/avtoizpit_offline/img/';
var VID_LOC  = 'file:///storage/emulated/0/Download/avtoizpit_offline/vid/av_';
// Fotogramas de los vídeos: el instante que define cada clip, recortado
// de las capturas. Viven en la misma carpeta offline del teléfono que el
// resto del material, no en el repositorio.
var FRM_LOC  = 'file:///storage/emulated/0/Download/avtoizpit_offline/vidjpg/';

// Devuelve un <img> que intenta primero la carpeta local del teléfono y
// cae a la copia servida por la web. Mismo criterio que loadImg, pero en
// forma de cadena, para los módulos que pintan HTML de una vez.
// ¿Está esta imagen en la carpeta img/ de la propia web? Las propias se
// piden primero: son las únicas que se guardan bien para usar sin conexión.
var _PROPIAS = {};
if (typeof IMG_PROPIAS !== 'undefined') IMG_PROPIAS.split(' ').forEach(function(n){ _PROPIAS[n] = 1; });
function _fuentesImg(id) {
  var n = _nombreImg(id), propia = 'img/' + n;
  var remota = (typeof id === 'string' && id.indexOf('http') === 0) ? id : IMG + id + '.png?quality=2';
  return (_PROPIAS[n] ? [propia, remota] : [remota, propia]).concat(IMG_LOC + n);
}
// Pasa a la siguiente fuente cuando una falla. Devuelve false si no quedan.
function _otraFuente(el, id) {
  var f = _fuentesImg(id), k = (+el.dataset.k || 0) + 1;
  if (k >= f.length) return false;
  el.dataset.k = k; el.src = f[k]; return true;
}
window._otraFuente = _otraFuente;
function imgTag(id, estilo, alt) {
  if (!id) return '';
  return '<img src="'+_fuentesImg(id)[0]+'" alt="'+(alt||'')+'" loading="lazy" style="'+(estilo||'')+'" '+
    'onerror="if(!_otraFuente(this,\''+id+'\'))this.style.display=\'none\'">';
}

// Tres sitios donde puede estar el fotograma, en este orden:
//   1) la carpeta offline del teléfono (solo si la app se abre en local);
//   2) vidjpg/<id>.jpg, si la carpeta está subida al repositorio;
//   3) <id>.jpg en la raíz, por si los ficheros se subieron sueltos.
// El service worker guarda los .jpg en cache-first: se descargan una vez
// y a partir de ahí funcionan sin conexión.
function frameTag(id, estilo) {
  var web   = 'vidjpg/' + id + '.jpg',
      raiz  = id + '.jpg',
      local = FRM_LOC + id + '.jpg';
  return '<img src="'+web+'" alt="Instante que define la situación" loading="lazy" '+
    'style="'+(estilo||'')+'" onerror="'+
    'if(this.src.indexOf(\'vidjpg/\')>=0){this.src=\''+raiz+'\';}'+
    'else if(this.src.indexOf(\'file:\')!==0){this.src=\''+local+'\';}'+
    'else{this.style.display=\'none\';var a=document.getElementById(\'fvid-falta\');if(a)a.style.display=\'block\';}">';
}

// loadImg maneja 3 casos:
// 1. URL completa (rta.government.bg o http): extrae filename para local, usa URL como fallback online
// 2. ID numérico (respuestas MREST): local img/{ID}.png, fallback avtoizpit API
// 3. null/undefined: oculta el elemento
// Nombre de archivo que le corresponde a una imagen, venga de donde
// venga. Es la pieza que permite tener tres copias de lo mismo.
function _nombreImg(id) {
  if (typeof id === 'string' && id.indexOf('http') === 0)
    return id.split('/').pop().split('?')[0];
  return id + '.png';
}

function loadImg(el, id) {
  if (!id) { el.style.display='none'; return; }
  el.dataset.k = 0;
  el.onerror = function() {
    if (_otraFuente(el, id)) return;
    // Ninguna fuente respondió: aviso visible en vez de un hueco
    this.onerror = null;
    this.style.display = '';
    this.alt = '🖼️ Imagen no disponible (ID: ' + id + ')';
    this.style.cssText += ';min-height:60px;display:flex;align-items:center;justify-content:center;background:var(--bg3);color:var(--fg3);font-size:.74rem;text-align:center;border:1px dashed var(--bg4)';
  };
  el.src = _fuentesImg(id)[0];
}

// loadVid: q.v es siempre un número (48 → av_48.mp4 local)
// Fallback: avtoizpit → rta.government.bg
// qId es opcional: si se pasa y el vídeo no se puede reproducir por lo
// que sea, se cambia por el FOTOGRAMA de ese clip. Perder el vídeo no
// puede significar perder la pregunta: con el instante que decide la
// escena, la pregunta se sigue pudiendo contestar.
function loadVid(el, vidId, rtaUrl, qId) {
  if (!vidId && !rtaUrl) { el.style.display='none'; return; }
  var localSrc  = VID_LOC + vidId + '.mp4';
  var onlineSrc = VID + vidId + '.mp4';
  var rtaSrc    = rtaUrl || null;

  // Primero el vídeo guardado en el teléfono (Ajustes → Mis vídeos).
  _vidGuardado(vidId).then(function(url){ el.src = url || onlineSrc; });
  el.onerror = function() {
    if (this.src.indexOf('blob:') === 0) {
      this.src = onlineSrc;
    } else if (this.src === onlineSrc && rtaSrc) {
      this.src = rtaSrc;
    } else if (this.src !== localSrc) {
      this.src = localSrc;
    } else {
      this.style.display = 'none';
      if (qId) _ponerFotograma(el, qId);
    }
  };
}

// ── VÍDEOS GUARDADOS EN EL TELÉFONO ───────────────────────────────
// Una web no puede abrir sola una carpeta del teléfono: hay que dársela con
// el selector. Se copia una vez a esta caché, que no se borra al actualizar.
var CACHE_VID = 'avtoizpit-vid', _vidUrl = null;
function _claveVid(n) { return new URL('vid-guardado/' + n + '.mp4', location.href).href; }
function _vidGuardado(n) {
  if (!n || !window.caches) return Promise.resolve(null);
  return caches.open(CACHE_VID)
    .then(function(c){ return c.match(_claveVid(n)); })
    .then(function(r){ return r ? r.blob() : null; })
    .then(function(b){
      if (!b) return null;
      if (_vidUrl) URL.revokeObjectURL(_vidUrl);     // solo uno en memoria
      return (_vidUrl = URL.createObjectURL(b));
    }).catch(function(){ return null; });
}
function _numsVideo() {
  var v = {};
  VIDS.forEach(function(q){ var n = q.v || q.rta_v; if (n) v[n] = 1; });
  return Object.keys(v).map(Number).sort(function(a,b){ return a - b; });
}
// av_5.mp4, video5.mp4, 5.mp4 y «av_5 (1).mp4» son el vídeo 5.
function _numDeArchivo(nombre) {
  var m = /^(?:av_|video)?(\d{1,3})(?:\s*\(\d+\))?\.mp4$/i.exec(nombre);
  return m && _numsVideo().indexOf(+m[1]) >= 0 ? +m[1] : null;
}
function estadoVideos(extra) {
  var info = document.getElementById('vid-info');
  if (!info || !window.caches) return Promise.resolve(null);
  return caches.open(CACHE_VID).then(function(c){ return c.keys(); }).then(function(ks){
    var hay = {}; ks.forEach(function(r){ hay[r.url] = 1; });
    var nums = _numsVideo(), faltan = nums.filter(function(n){ return !hay[_claveVid(n)]; });
    var n = nums.length - faltan.length;
    info.textContent = (faltan.length ? '⚠️ ' : '✅ ') + n + ' de ' + nums.length + ' vídeos guardados en la app.' +
      (n && faltan.length ? ' Faltan: ' + faltan.map(function(x){ return 'av_' + x; }).join(', ') + '.' : '') + (extra || '');
    return { n: n, faltan: faltan };
  });
}
function elegirVideos(id) { var i = document.getElementById(id); if (i) { i.value = ''; i.click(); } }
function importarVideos(inp) {
  var info = document.getElementById('vid-info');
  var todos = Array.prototype.slice.call(inp.files || []);
  var lista = todos.map(function(f){ return { f: f, n: _numDeArchivo(f.name) }; }).filter(function(x){ return x.n; });
  if (!lista.length) {
    info.textContent = todos.length
      ? '⚠️ No reconozco ningún vídeo entre ' + todos.length + ' archivos. El primero se llama «' + todos[0].name + '» y espero nombres como av_5.mp4.'
      : '⚠️ El teléfono no ha entregado ningún archivo. Prueba con el otro botón.';
    return Promise.resolve();
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  var fallos = 0, motivo = '';
  return caches.open(CACHE_VID).then(function(c) {
    // de uno en uno: son unos 6 MB cada uno
    return lista.reduce(function(p, x, i) {
      return p.then(function() {
        info.textContent = '⏳ Guardando vídeo ' + (i + 1) + ' de ' + lista.length + '… No cierres la app.';
        return c.put(_claveVid(x.n), new Response(x.f, { headers: { 'Content-Type': 'video/mp4' } }));
      }).catch(function(e){ fallos++; motivo = e.name; });
    }, Promise.resolve());
  }).then(function() {
    return estadoVideos(fallos ? ' ' + fallos + ' no se pudieron guardar (' + (motivo === 'QuotaExceededError' ? 'falta espacio' : motivo) + ').' : '');
  });
}
window.elegirVideos = elegirVideos;
window.importarVideos = importarVideos;
window.estadoVideos = estadoVideos;

function _ponerFotograma(el, qId) {
  if (!el || !el.parentNode || el.parentNode.querySelector('.frm-sust')) return;
  var img = document.createElement('img');
  img.className = 'frm-sust';
  img.alt = 'Instante que define la situación';
  img.style.cssText = 'width:100%;border-radius:10px;margin-bottom:8px';
  var web = 'vidjpg/' + qId + '.jpg', loc = FRM_LOC + qId + '.jpg';
  img.src = web;
  img.onerror = function(){
    if (this.src.indexOf(web) >= 0) { this.src = loc; }
    else { this.style.display = 'none'; }
  };
  el.parentNode.insertBefore(img, el);
  var nota = document.createElement('div');
  nota.style.cssText = 'font-size:.74rem;color:var(--fg3);margin-bottom:8px;line-height:1.4';
  nota.textContent = 'El vídeo no está disponible ahora. Este es el instante que decide la escena: con él la pregunta se responde igual.';
  el.parentNode.insertBefore(nota, el);
}
var TTS_SPEED = parseFloat(localStorage.getItem('tts_speed') || '0.85');
var _deferredInstall = null;

// ── BORRAR EL PROGRESO ────────────────────────
function resetProgreso() {
  var st = BRAIN.get();
  var n  = Object.keys(st.seen || {}).length;
  if (!confirm('\u26A0\uFE0F ¿Borrar TODO el progreso de estudio?\n\n' +
      n + ' preguntas respondidas, racha, simulacros y estadísticas.\n\n' +
      'Se conservan: tema, tamaño de letra y fecha de examen.')) return;
  if (!confirm('Última confirmación. Esto NO se puede deshacer.\n\nPulsa Aceptar para reiniciar.')) return;
  BRAIN.resetProgress(); JUEGO_UI.soltar(); S = null;
  // lo del día, el juego y la fecha de la copia también son progreso
  ['estudio', 'palabras', 'juego', 'juego_vida', 'juego_medias', 'simulacro', 'copia'].forEach(function(k){ localStorage.removeItem(k); });
  alert('\u2705 Progreso reiniciado. La app se recarga.');
  location.reload();
}
window.resetProgreso = resetProgreso;

// ── PWA ───────────────────────────────────────
window.addEventListener('beforeinstallprompt', function(e) {
  e.preventDefault();
  _deferredInstall = e;
  if (!localStorage.getItem('pwa_installed') && !sessionStorage.getItem('banner_oculto')) {
    document.getElementById('install-banner').classList.add('show');
  }
  actualizarBotonInstalar();
});
window.addEventListener('appinstalled', function() {
  localStorage.setItem('pwa_installed', '1');
  document.getElementById('install-banner').classList.remove('show');
  toast('App instalada!');
});
function actualizarBotonInstalar() {
  var b = document.getElementById('btn-instalar');
  if (!b) return;
  var yaInstalada = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  if (yaInstalada) {
    b.textContent = 'Ya esta instalada';
    b.disabled = true; b.style.opacity = '.5';
  } else if (_deferredInstall) {
    b.textContent = 'Instalar en el teléfono';
    b.disabled = false; b.style.opacity = '1';
  } else {
    b.textContent = 'Usa el menú del navegador';
    b.disabled = true; b.style.opacity = '.5';
  }
}
window.actualizarBotonInstalar = actualizarBotonInstalar;

function installPWA() {
  if (_deferredInstall) {
    _deferredInstall.prompt();
    _deferredInstall.userChoice.then(function(r) {
      if (r.outcome === 'accepted') {
        localStorage.setItem('pwa_installed', '1');
        document.getElementById('install-banner').classList.remove('show');
      }
    });
  }
}
function dismissBanner() {
  document.getElementById('install-banner').classList.remove('show');
  // Solo oculta por esta sesion. Antes marcaba pwa_installed y la app
  // creia para siempre que ya estaba instalada.
  sessionStorage.setItem('banner_oculto', '1');
}


// ─── Fecha de examen ──────────────────────────────────────────────
function getExamDate() { return localStorage.getItem('exam_date') || ''; }

function daysToExam() {
  var d = getExamDate();
  if (!d) return null;
  var exam = new Date(d + 'T00:00:00');
  if (isNaN(exam.getTime())) return null;
  var today = new Date(); today.setHours(0,0,0,0);
  return Math.round((exam - today) / 86400000);
}

function saveExamDate() {
  var inp = document.getElementById('exam-date-inp');
  var st  = document.getElementById('exam-date-status');
  var v = inp ? inp.value : '';
  if (!v) {
    localStorage.removeItem('exam_date');
    if (st) st.textContent = 'Sin fecha — repasos con intervalos normales';
    return;
  }
  localStorage.setItem('exam_date', v);
  var n = daysToExam();
  if (st) st.textContent = n === null ? '' :
    n < 0  ? '⚠️ Esa fecha ya pasó — actualízala' :
    n === 0 ? '¡El examen es HOY! Успех! 🍀' :
    'Guardado: faltan ' + n + ' día' + (n===1?'':'s');
}

function setSpeed(s) {
  TTS_SPEED = s;
  TTS.setSpeedBG(s);
  toast('Velocidad: ' + (s === 0.6 ? 'lenta' : s === 0.85 ? 'normal' : 'rápida'));
}

// ── Tamano de letra (presbicia) ───────────────
var FS_VALS   = [1, 1.15, 1.3, 1.45, 1.6];
var FS_NOMBRES = ['Normal', 'Grande', 'Muy grande', 'Máximo', 'Enorme'];
function fsNombre(v) {
  for (var i = 0; i < FS_VALS.length; i++) if (Math.abs(FS_VALS[i] - v) < 0.001) return FS_NOMBRES[i];
  return 'Normal';
}
function applyFontScale(v) {
  document.documentElement.style.setProperty('--fs', String(v));
  for (var i = 0; i < FS_VALS.length; i++) {
    var b = document.getElementById('fs-' + (i + 1));
    if (!b) continue;
    var on = Math.abs(FS_VALS[i] - v) < 0.001;
    b.style.background = on ? 'var(--acc)' : 'var(--bg3)';
    b.style.color      = on ? '#fff' : 'var(--fg)';
  }
  var st = document.getElementById('fs-status');
  if (st) st.textContent = 'Actual: ' + fsNombre(v);
}
function setFontScale(v) {
  v = parseFloat(v);
  if (!isFinite(v) || v < 1 || v > 1.6) v = 1;
  localStorage.setItem('font_scale', String(v));
  applyFontScale(v);
  toast('Letra: ' + fsNombre(v));
}
function loadFontScale() {
  var v = parseFloat(localStorage.getItem('font_scale'));
  if (!isFinite(v) || v < 1 || v > 1.6) v = 1;
  applyFontScale(v);
}
window.setFontScale  = setFontScale;
window.applyFontScale = applyFontScale;


// ── BANCO ─────────────────────────────────────
var ALL_MAP = {}, ALL = [];

// Las explicaciones de respuestas con imagen citan las opciones por su
// orden en el banco («1)», «la segunda»), pero en pantalla salen
// barajadas. Se guarda ese número en la propia opción, que sobrevive al
// barajado, y se enseña al corregir. Se hace al cargar y no en buildAll():
// index.html tiene su propia copia de esa función y es la que se ejecuta.
[].concat(RANKED, TRAPS, PTS3, MULTI, MREST, VIDS).forEach(function(q) {
  if (q && q.a && q.a.some(function(a){ return a.i; }))
    q.a.forEach(function(a, k){ a.num = k + 1; });
});

// Número de la opción tal como la cita la explicación (solo imágenes).
function numExp(a) {
  return (a && a.num) ? '<div class="num-exp" style="font-size:.77rem;font-weight:700;'+
    'color:var(--acc);margin-top:4px">N.º '+a.num+' en la explicación</div>' : '';
}
// Lee en voz alta la explicación de una pregunta. Recibe el id y no el
// texto: metido dentro de un onclick, un texto con saltos de línea o
// comillas rompe el JavaScript y el botón no hacía nada.
function leerExp(id) {
  var q = ALL_MAP[id];
  if (q && q.explain) TTS.speakES(q.explain);
}
window.leerExp = leerExp;

// ── UI ────────────────────────────────────────
// ── Pila de pantallas para el boton ATRAS del movil ──────────────
// Antes cada show() dejaba el historial del navegador intacto, asi que el
// boton fisico de atras salia de la PWA. Ahora cada pantalla empuja un
// estado y popstate nos devuelve a la anterior.
var _PILA = ['home'];

function _volverAtras() {
  // dentro de una sesion de preguntas, atras NO debe perder el progreso
  var act = _PILA[_PILA.length-1];
  if (act === 's-q') {
    if (S && S.exam && !S.fin) {                     // en «Estudiar» no hace falta: nada se pierde
      if (!confirm('¿Salir del simulacro?\n\nSe guarda: puedes seguirlo desde la portada, con el reloj parado. En el examen real no hay pausas.')) {
        history.pushState({s:'s-q'}, '', '');   // reponer el estado consumido
        return;
      }
    }
    if (typeof TIMER !== 'undefined' && TIMER) { clearInterval(TIMER); TIMER = null; }
    guardarSimulacro(); _PILA = ['home']; show('home', true); return;
  }
  _PILA.pop();
  var prev = _PILA[_PILA.length-1] || 'home';
  if (_PILA.length === 0) _PILA = ['home'];
  show(prev, true);
}

window.addEventListener('popstate', function(){ _volverAtras(); });

function backC() { _volverAtras(); }
window.backC = backC;

function show(id, sinHistorial) {
  if (!sinHistorial) {
    if (_PILA[_PILA.length-1] !== id) {
      if (id === 'home') _PILA = ['home'];
      else _PILA.push(id);
      try { history.pushState({s:id}, '', ''); } catch(e) {}
    }
  }
  try {
    document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
    var el = document.getElementById(id);
    if (!el) { console.warn('[show] elemento no encontrado:', id); return; }
    el.classList.add('active');
    if (id === 'home') { try{uhome();}catch(e){console.warn(e);} }
    if (id === 's-prog') try{rendProg();}catch(e){console.warn(e);}
    if (id === 's-sett') {
      try {
        var edi = document.getElementById('exam-date-inp');
        if (edi) edi.value = getExamDate();
        var eds = document.getElementById('exam-date-status');
        var nd = daysToExam();
        if (eds) eds.textContent = nd===null ? 'Sin fecha configurada' :
          nd<0 ? '⚠️ Esa fecha ya pasó — actualízala' :
          nd===0 ? '¡El examen es HOY!' : 'Faltan ' + nd + ' día' + (nd===1?'':'s');
      } catch(e){console.warn(e);}
    }
  } catch(e) {
    console.error('[show] error:', e);
    // Intentar mostrar home como fallback
    var home = document.getElementById('home');
    if (home) home.classList.add('active');
  }
}
function toast(msg, ms) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.classList.add('show');
  setTimeout(function() { t.classList.remove('show'); }, ms || 2500);
}
function uhome() {
  try {
    if (typeof BRAIN === 'undefined' || !ALL || !ALL.length) return;
    BRAIN.fotoDelDia(ALL);
    EST.portada(); JUEGO_UI.portada();
  } catch(e) { console.warn('[uhome]', e); }
}
function bdg(p, cls, txt) {
  var b = document.createElement('span'); b.className = 'b ' + cls; b.textContent = txt; p.appendChild(b);
}
function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }


var _FOCO = null;   // foco en curso, para comparar al terminar
// ── MODOS ─────────────────────────────────────
// El estudio diario va por EST (estudio.js). Aquí quedan las prácticas
// sueltas, las consultas y el simulacro.
function mod(m) {
  var qs, title, sub, op = {explain:true};
  if (m === 'pares') {
    // OJO: aqui NO se baraja. El valor pedagogico esta en ver el grupo
    // completo y seguido: es lo que ensena que detalle mueve la respuesta.
    var _ids = BRAIN.colaPares(false);
    if (!_ids.length) _ids = [].concat.apply([], BRAIN.getGrupos().filter(function(g){return g.trampa;}).slice(0,6).map(function(g){return g.ids;}));
    qs = _ids.map(function(id){ return ALL_MAP[id]; }).filter(Boolean);
    title = 'Pares trampa';
    sub = qs.length + ' preg · grupos seguidos, mismo texto y distinta respuesta';
  } else if (String(m).indexOf('fam_') === 0) {
    var _fam = AGENTS.familiaPorId(m.slice(4));
    if (!_fam) { toast('Familia no encontrada'); return; }
    // Sesiones de 20 como mucho: primero las falladas, luego las no vistas.
    var _st = BRAIN.get(), _pf = function(q){
      return (_st.err[q.id] && !BRAIN.isDominated(q.id)) ? 0 : !_st.seen[q.id] ? 1 : !BRAIN.isDominated(q.id) ? 2 : 3; };
    qs = BRAIN.shuffle(_fam.ids.map(function(id){ return ALL_MAP[id]; }).filter(Boolean))
      .sort(function(a,b){ return _pf(a) - _pf(b); }).slice(0, 20);
    title = 'Familia: ' + _fam.t;
    sub = qs.length + ' preg de la misma regla · dominas ' + _fam.dominadas + '/' + _fam.total;
  } else if (m === 'foco') {
    var _cad = AGENTS.cadena();
    if (!_cad.focos.length) { toast('Todavía no hay un punto flojo claro. Sigue estudiando.'); return; }
    qs = AGENTS.buildFoco();
    title = 'Reforzar: ' + _cad.focos[0].fam.t;
    sub = qs.length + ' preg · tus tropiezos y nuevas de la misma regla';
    _FOCO = { id: _cad.focos[0].fam.id, antes: _cad.focos[0].riesgo };
  } else if (m === 'multi') {
    var _mu = ALL.filter(function(q){ return q.a.filter(function(a){ return a.ok; }).length > 1; });
    qs = BRAIN.interleave(BRAIN.shuffle(_mu).slice(0,30));
    title = 'Multirrespuesta'; sub = _mu.length + ' preg con varias correctas';
  } else if (m === 'realexam') {
    // Como el oficial: al azar, con su reparto por secciones, 40 minutos y sin
    // decir nada hasta el final. Es la única medida que cuenta para «listo».
    if (continuarSimulacro()) { toast('Sigues el simulacro que dejaste a medias'); return; }
    qs = AGENTS.buildExamFrom(ALL, VIDS);
    op = SIMULACRO;
  } else if (m === 'ultimahora') {
    qs = AGENTS.buildUltimaHora(ALL, VIDS, 60);
    if (!qs.length) { toast('¡Todas dominadas! Haz un simulacro.'); return; }
    title = '⚡ Última hora'; sub = qs.length + ' preg • lo que no dominas y más puntos vale';
  } else if (m === 'videocrit') {
    qs = AGENTS.buildVideoCrit(VIDS);
    title = '🎬 Vídeos'; sub = qs.length + ' vídeos • primero los que no dominas';
  } else if (m === 'search') {
    // Búsqueda — qs viene por parámetro global
    if (!window._searchResults || !window._searchResults.length) { toast('Sin resultados'); return; }
    qs = window._searchResults;
    title = '🔍 Búsqueda'; sub = qs.length+' resultados';
  } else if (m === 'banco') {
    qs = BRAIN.shuffle(ALL).slice(0,45);
    title = 'Banco completo'; sub = ALL.length + ' preg disponibles';
  }
  if (!qs || !qs.length) { toast('Sin preguntas disponibles'); return; }
  begin(Object.assign({mode:m, title:title, sub:sub, qs:qs}, op));
}
window.mod = mod;

// ── SESION ────────────────────────────────────
var S=null, TIMER=null, EXAM_LOG=[], _qStart=0;

// Reloj de estudio: no cuenta el rato con la app en segundo plano (una
// llamada, la pantalla apagada). Todos los tiempos de respuesta salen de aquí.
var _FUERA = 0, _OCULTA = 0;
function _ahora() { return (_OCULTA || Date.now()) - _FUERA; }
window._ahora = _ahora;
document.addEventListener('visibilitychange', function() {
  if (document.visibilityState === 'hidden') { if (!_OCULTA) _OCULTA = Date.now(); guardarSimulacro(); }
  else if (_OCULTA) { _FUERA += Date.now() - _OCULTA; _OCULTA = 0; }
});
window.addEventListener('pagehide', function() { guardarSimulacro(); });

// ── SIMULACRO A MEDIAS ────────────────────────
// Se guarda en cada respuesta y al salir: preguntas, orden de las opciones,
// lo respondido y el tiempo que queda. Se borra al terminar o descartarlo.
function guardarSimulacro() {
  if (!S || S.mode !== 'realexam' || S.fin) return;
  var d = { f: Date.now(), i: S.idx + (S.done ? 1 : 0), left: S.left,
    qs: S.qs.map(function(q) { return [q.id, q.a.map(function(a) {       // por su texto: los vídeos (VIDS) son otra copia
      return ALL_MAP[q.id].a.findIndex(function(b) { return b.t === a.t && (b.i || '') === (a.i || ''); }); })]; }),
    log: EXAM_LOG.map(function(e) { return [e.sel, e.cis, e.ok ? 1 : 0, e.time]; }) };
  ['score', 'ok', 'ko', 'failedIds', 'sinES', 'sinESok'].forEach(function(k) { d[k] = S[k]; });
  try { localStorage.setItem('simulacro', JSON.stringify(d)); } catch (e) {}
}
function simulacroPendiente() {
  var d = null; try { d = JSON.parse(localStorage.getItem('simulacro') || 'null'); } catch (e) {}
  var bien = d && d.left > 0 && Array.isArray(d.log) && Array.isArray(d.qs) && d.qs.length && d.qs.every(function(x) {
    var q = ALL_MAP[x[0]]; return q && q.a.length === x[1].length && x[1].every(function(k) { return q.a[k]; }); });
  return bien ? d : null;
}
function continuarSimulacro() {
  var d = simulacroPendiente(); if (!d) return false;
  var qs = d.qs.map(function(x) { var q = ALL_MAP[x[0]]; return Object.assign({}, q, { a: x[1].map(function(k) { return q.a[k]; }) }); });
  var r = { idx: d.i, left: d.left };
  ['score', 'ok', 'ko', 'failedIds', 'sinES', 'sinESok'].forEach(function(k) { r[k] = d[k]; });
  r.log = d.log.map(function(e, i) { return { q: qs[i], sel: e[0], cis: e[1], ok: !!e[2], time: e[3] }; });
  begin(Object.assign({ mode: 'realexam', qs: qs, retoma: r }, SIMULACRO));
  return true;
}
function descartarSimulacro() {
  if (!confirm('¿Descartar el simulacro a medias?\n\nNo tendrá nota. Las preguntas que ya respondiste siguen en tu progreso.')) return;
  olvidarSimulacro(); EST.portada();
}
function olvidarSimulacro() { if (S && S.mode === 'realexam') S.fin = true; localStorage.removeItem('simulacro'); }
var SIMULACRO = { title: '📋 Simulacro', sub: '45 preg • 40 min • como el oficial', explain: false, exam: true, timed: true, timeLimit: 2400, dryRun: true };
window.continuarSimulacro = continuarSimulacro; window.descartarSimulacro = descartarSimulacro;


function begin(opts) {
  if (TIMER) { clearInterval(TIMER); TIMER=null; }
  // BARAJAR SIEMPRE LAS OPCIONES. En el fichero del banco la respuesta
  // correcta está la PRIMERA en 800 de las 881 preguntas de respuesta
  // única: es un artefacto de cómo se extrajo, no del examen. Si un modo
  // se olvida de barajar, se entrena el reflejo «la de arriba» y en el
  // examen real, que las reordena, ese reflejo vale cero. Se hace aquí,
  // en el único sitio por el que pasan todos los modos, y no en cada uno.
  if (opts && opts.qs && opts.qs.length && !opts.retoma) {
    try { opts.qs = BRAIN.shA(opts.qs); } catch (e) {}
    // el recorte por nivel no se aplica en los modos que imitan el examen
    try {
      if (!MODOS_EXAMEN[opts.mode] && !opts.exam) {
        // material nuevo: solo lo verificado. Si el filtro deja la
        // sesión vacía se mantiene lo que había: más vale estudiar algo
        // que quedarse con una pantalla en blanco.
        if (!opts.sinFiltro) {
          var v = opts.qs.filter(esVerificada);
          if (v.length >= Math.min(5, opts.qs.length)) opts.qs = v;
        }
        opts.nivel = nivelJuego();
        opts.qs = _reducirOpciones(opts.qs, opts.nivel.ops);
      }
    } catch (e) {}
  }
  S = Object.assign({}, opts, {
    idx:0, score:0, ok:0, ko:0, t0:_ahora(),
    sel:[], done:false, showES:false, confidence:null, pista:false, sinES:0, sinESok:0,
    maxS: opts.qs.reduce(function(s,q){return s+(q.p||1);},0),
    dryRun: opts.dryRun||false,  // Examen Seco: sin feedback inmediato
    failedIds: [],  // para corrective feedback
    left: opts.timeLimit || 0, fin: false, _vistas: {}, _reponer: [], retoma: null
  });
  EXAM_LOG = [];
  if (opts.retoma) { Object.assign(S, opts.retoma); EXAM_LOG = S.log; delete S.log; }
  _qStart = _ahora();
  document.getElementById('qtit').textContent = opts.title;
  // Banner de examen seco
  var dryBanner = document.getElementById('dry-banner');
  if (dryBanner) dryBanner.style.display = S.dryRun ? '' : 'none';
  if (opts.timed && opts.timeLimit) {
    document.getElementById('qtimer').style.display = '';
    document.getElementById('timer-bar').style.display = '';
    startTimer(opts.timeLimit, S.left);
  } else {
    document.getElementById('qtimer').style.display = 'none';
    document.getElementById('timer-bar').style.display = 'none';
  }
  if (S.idx >= S.qs.length) { endS(); return; }      // se cerró tras la última respuesta
  renderQ(); show('s-q'); guardarSimulacro();
}

function startTimer(sec, left) {
  var bar = document.getElementById('timer-bar');
  var lbl = document.getElementById('qtimer');
  function tick() {
    if (document.hidden) return;                      // en segundo plano, el reloj espera
    left--; S.left = left;
    var mm = Math.floor(left/60), ss = left%60;
    lbl.textContent = mm + ':' + (ss<10?'0':'') + ss;
    var pct = left/sec*100;
    bar.style.width = pct + '%';
    bar.style.background = pct>50 ? '#22c55e' : pct>20 ? '#eab308' : '#ef4444';
    if (left <= 0) { clearInterval(TIMER); TIMER=null; toast('Tiempo agotado!',3000); endS(); }
  }
  tick(); TIMER = setInterval(tick, 1000);
}

// Modos que imitan el examen oficial: ahí no hay ninguna ayuda que el
// examen no dé. El oficial muestra los puntos de la pregunta y nada más.
var MODOS_EXAMEN = {realexam:1, ultimahora:1};

// ── MATERIAL VERIFICADO ───────────────────────────────────────────
// 847 preguntas tienen su explicación didáctica escrita y, si llevan
// imagen, la imagen auditada. Las otras 640 tienen explicaciones viejas,
// cortas o sin comprobar contra el dibujo.
// La respuesta correcta de TODAS es la oficial: se cotejó contra el
// metadato de la ДАИ y coincide en las 1.423 comprobables. Lo que no
// está verificado es la EXPLICACIÓN, no la respuesta. Por eso:
//   · los simulacros usan el banco entero, porque con 847 preguntas
//     sesgadas hacia las de 1 punto la nota saldría falsa;
//   · la explicación no verificada NO se muestra: mejor un hueco
//     honesto que una explicación que puede estar mal.
var _VERIF = null;
function _setVerif() {
  if (_VERIF) return _VERIF;
  _VERIF = {};
  if (typeof VERIFICADAS !== 'undefined')
    VERIFICADAS.forEach(function(id){ _VERIF[id] = 1; });
  return _VERIF;
}
function esVerificada(q) {
  var v = _setVerif();
  if (!Object.keys(v).length) return true;   // sin lista, no se bloquea nada
  return !!v[q && q.id];
}
window.esVerificada = esVerificada;

function _avisoSinRevisar() {
  return '<div class="exp-b" style="text-align:left;font-size:.76rem;color:var(--fg3);'+
    'border-left:3px solid #eab308;margin:10px 0">⏳ <b>Explicación pendiente de revisión.</b> '+
    'La respuesta correcta es la oficial y puedes fiarte de ella, pero el porqué todavía no '+
    'está comprobado y prefiero no enseñarte algo que puede estar mal. Se desbloquea cuando '+
    'la revisemos.</div>';
}

// ── NIVELES DE JUEGO ──────────────────────────────────────────────
// La app empieza fácil y se endurece sola, sin que haya que tocar
// ningún interruptor: lo decide lo que llevas dominado.
// Nivel 1, dos opciones. Nivel 2, tres. Nivel 3 y 4, todas.
// La ayuda es quitar distractores, NO enseñar atajos que en la tablet no
// existen: se entrena a descartar, que es lo que hará falta el día del
// examen. En los modos que imitan el examen no hay nivel que valga.
var NIVELES = [
  { n:1, t:'Asistido',  ops:2, desc:'Dos opciones: la buena y un cebo' },
  { n:2, t:'Guiado',    ops:3, desc:'Tres opciones' },
  { n:3, t:'Completo',  ops:0, desc:'Todas las opciones, como el examen' },
  { n:4, t:'Examen',    ops:0, desc:'Sin ninguna ayuda' }
];

function nivelJuego() {
  try {
    var d = BRAIN.countDominated(ALL.map(function(q){ return q.id; }));
    if (d < 50)  return NIVELES[0];
    if (d < 200) return NIVELES[1];
    if (d < 500) return NIVELES[2];
    return NIVELES[3];
  } catch (e) { return NIVELES[2]; }
}
window.nivelJuego = nivelJuego;

// Deja todas las correctas y recorta distractores hasta el tope del
// nivel. Nunca quita una correcta: eso cambiaría la respuesta.
// Prioriza dejar los cebos que el banco repite (empiezan por «само», o
// llevan «без ограничения»), porque son los que hay que aprender a ver.
function _reducirOpciones(qs, tope) {
  if (!tope) return qs;
  var vistas = BRAIN.get().seen;
  return qs.map(function(q){
    if (!q.a || q.a.length <= tope || vistas[q.id]) return q;   // en los repasos, todas, como en el examen
    var buenas = q.a.filter(function(a){ return a.ok; });
    var malas  = q.a.filter(function(a){ return !a.ok; });
    // Una pregunta de 3 correctas no cabe en 2 opciones. En ese caso el
    // recorte deja las correctas y UN cebo: sigue siendo más fácil que
    // las cuatro, y sigue obligando a descartar.
    var lim = Math.max(tope, buenas.length + 1);
    if (q.a.length <= lim) return q;
    var cebo = function(a){
      var t = (a.t || '').toLowerCase();
      return /^само/.test(t) || /без ограничени/.test(t) || /не се променя/.test(t) ? 0 : 1;
    };
    malas.sort(function(a,b){ return cebo(a) - cebo(b); });
    var lista = buenas.concat(malas.slice(0, lim - buenas.length));
    return Object.assign({}, q, { a: BRAIN.shuffle(lista) });
  });
}
function _modoExamenReal() {
  return !!(S && MODOS_EXAMEN[S.mode]);
}

// El «(2 correctas)» lo añadimos nosotros al traducir: no está en el
// búlgaro de ninguna de las 542 preguntas multirespuesta del banco. En
// los simulacros se quita del texto, no solo de la insignia, o la pista
// se cuela por la traducción.
function _sinPista(t, siempre) {
  if (!siempre && !_modoExamenReal()) return t;
  return String(t || '')
    .replace(/\s*[\(（]\s*\d+\s*correctas?\s*[\)）]/gi, '')
    .replace(/\s*⚠️?\s*\d+\s*correctas?/gi, '')
    .replace(/\s*\(VIDEO\)\s*/gi, ' ')
    .trim();
}
window._sinPista = _sinPista;

// ── ¿CUÁNTAS HAY QUE MARCAR? ──────────────────────────────────────
// La ayuda es NUESTRA: el examen solo enseña los puntos. Se da mientras
// aprendes la pregunta y se retira cuando la aciertas dos días seguidos; si
// después la fallas, vuelve. En los modos que imitan el examen, nunca.
// Sin ayuda se pueden marcar varias SIEMPRE: si no, no poder marcar dos ya
// diría que es una.
function _diceCuantas(id, enJuego) {          // S se queda con el último modo: el juego no lo mira
  if (!enJuego && _modoExamenReal()) return false;
  var r = BRAIN.get().seen[id];
  return !r || (r.streak || 0) < 2;
}
function _textoCuantas(n, sel, dice) {
  return dice ? 'Marca ' + n + (n > 1 && sel ? ' · llevas ' + sel : '') : '¿Cuántas son? Puede haber más de una.';
}
// al corregir: si marcaste de más o de menos, dilo
function _falloCuantas(n, sel) {
  return n === sel ? '' : '<div class="exp-b" style="color:#eab308;font-weight:700;margin-bottom:6px">☑️ ' +
    (n > 1 ? 'Eran ' + n + ' correctas' : 'Era 1 correcta') + ' y marcaste ' + sel + '.</div>';
}
window._diceCuantas = _diceCuantas; window._textoCuantas = _textoCuantas; window._falloCuantas = _falloCuantas;

function renderQ() {
  var q = S.qs[S.idx]; if (!q) { endS(); return; }
  S.sel=[]; S.done=false; S.confidence=null; _qStart=_ahora();

  document.getElementById('qpf').style.width = (S.qs.length>1 ? S.idx/S.qs.length*100 : 0)+'%';
  document.getElementById('qn').textContent = (S.idx+1)+'/'+S.qs.length;

  // ── VELOCIDAD: puntuación + proyección de tiempo ──────────────────
  var ptsStr = S.dryRun ? '' : S.score+' pts';      // en el simulacro, los puntos dirían si acertaste
  if (S.idx > 0 && !S.dryRun) {
    var elapsed = Math.round((_ahora()-S.t0)/1000);
    var secPerQ = elapsed / S.idx;
    var remaining = Math.round(secPerQ * (S.qs.length - S.idx));
    var totalMin = Math.round((elapsed + remaining) / 60);
    ptsStr = S.score+'pts | ⏱'+totalMin+'min';
  }
  document.getElementById('qsc2').textContent = ptsStr;
  document.getElementById('qsub').textContent = S.sub||'';

  var bdb = document.getElementById('bdg'); bdb.innerHTML='';
  bdg(bdb,'bp',(q.p||1)+'pt');
  if ((q.sim||0)>0.5 && !_modoExamenReal()) bdg(bdb,'bt','Trampa');
  var nc=(q.a||[]).filter(function(a){return a.ok;}).length;
  S.dice = _diceCuantas(q.id); S.nc = nc;
  if (q.v||q.rta_v) bdg(bdb,'bv','Vídeo');

  var body = document.getElementById('qbody'); body.innerHTML='';

  // Video — orden: local → avtoizpit → rta.government.bg
  if (q.v||q.rta_v||q.rta_url) {
    var wd=document.createElement('div'); wd.className='qvid';
    var vid=document.createElement('video'); vid.controls=true; vid.preload='metadata';
    vid.style.cssText='width:100%;border-radius:8px;max-height:220px;background:#000';
    var vidId = q.v||q.rta_v;
    if (vidId) {
      loadVid(vid, vidId, q.rta_url, q.id); // avtoizpit → rta → teléfono → fotograma
    } else {
      vid.src=q.rta_url;
      vid.onerror=function(){this.style.display='none';};
    }
    wd.appendChild(vid); body.appendChild(wd);
  } else if (q.i) {
    // Imagen — loadImg maneja URL completa y ID numérico
    var img=document.createElement('img'); img.className='qimg';
    loadImg(img, q.i);
    img.alt='';
    body.appendChild(img);
  }

  // Question row: BG text + audio button
  var qrow=document.createElement('div'); qrow.style.cssText='display:flex;align-items:flex-start;gap:6px;margin-bottom:6px';
  var qt=document.createElement('div'); qt.className='qtxt'; qt.style.flex='1'; qt.innerHTML=PAL.tocable(q.bg||'');
  var abt=document.createElement('button'); abt.className='audio-btn'; abt.innerHTML='&#x1F50A;';
  (function(txt){ abt.onclick=function(e){e.stopPropagation();speak(txt);}; })(q.bg||'');
  qrow.appendChild(qt); qrow.appendChild(abt); body.appendChild(qrow);

  // Español: tapado hasta que lo pidas o respondas
  if (q.es) {
    var ebt=document.createElement('button'); ebt.id='btn-es'; ebt.className='btn-es'; ebt.onclick=togLang; body.appendChild(ebt);
    var esb=document.createElement('div'); esb.id='qesbox'; esb.className='qes-box';
    esb.innerHTML='<div class="qes-lbl">Traducción ES</div><div class="qes-txt">'+
      esc(_sinPista(q.es, true))+'</div>';
    body.appendChild(esb);
  }

  // Cuántas hay que marcar, justo encima de las respuestas
  if (!_modoExamenReal()) {
    var cu=document.createElement('div'); cu.id='cuantas'; cu.className='cuantas'+(S.dice?'':' no');
    cu.textContent=_textoCuantas(nc,0,S.dice); body.appendChild(cu);
  }

  // Answers — LOCAL container (critical fix)
  var ad=document.createElement('div'); ad.className='answers'; ad.id='ans-box';
  (q.a||[]).forEach(function(a,i){
    var btn=document.createElement('button'); btn.className='ans'; btn.dataset.i=i;
    (function(idx){ btn.onclick=function(){selA(idx);}; })(i);
    var row=document.createElement('div'); row.className='ar';
    var lbl=document.createElement('span'); lbl.className='al'; lbl.textContent='ABCD'[i]||'?';
    var txd=document.createElement('div'); txd.className='at';
    // BG answer + audio
    var ar2=document.createElement('div'); ar2.style.cssText='display:flex;align-items:center;gap:4px';
    var atxt=document.createElement('div'); atxt.className='atxt'; atxt.style.flex='1'; atxt.textContent=a.t||'';
    var aab=document.createElement('button'); aab.className='audio-btn'; aab.innerHTML='&#x1F50A;';
    (function(txt){ aab.onclick=function(e){e.stopPropagation();speak(txt);}; })(a.t||'');
    ar2.appendChild(atxt); ar2.appendChild(aab); txd.appendChild(ar2);
    // ES answer (always visible)
    if (a.es) {
      var aes=document.createElement('div'); aes.className='aes'; aes.id='aes-'+i;
      aes.textContent=a.es; txd.appendChild(aes);
    }
    if (a.i) {
      var ai=document.createElement('img'); ai.className='aimg'; ai.alt='';
      loadImg(ai, a.i); txd.appendChild(ai);
    }
    row.appendChild(lbl); row.appendChild(txd); btn.appendChild(row); ad.appendChild(btn);
  });
  body.appendChild(ad);

  // Confidence selector
  var cr=document.createElement('div'); cr.id='conf-row'; cr.className='conf-row';
  cr.innerHTML='<button class="conf-btn" id="cb-s" onclick="setConf(\'sure\')">\u2705 Seguro</button>'+
    '<button class="conf-btn" id="cb-u" onclick="setConf(\'unsure\')">\uD83E\uDD14 Dudo</button>'+
    '<button class="conf-btn" id="cb-d" onclick="setConf(\'doubt\')">\uD83C\uDFB2 Adivino</button>';
  var ct=document.createElement('div'); ct.id='conf-tit';
  ct.style.cssText='font-size:.76rem;color:var(--fg3);margin:2px 0 5px';
  ct.textContent='\u00BFCu\u00E1nto te f\u00EDas de tu respuesta? (opcional)';
  body.appendChild(ct); body.appendChild(cr);

  // Explanation (hidden until confirmed)
  var ex=document.createElement('div'); ex.id='expbox'; ex.className='exp-box'; body.appendChild(ex);

  // BÚLGARO PRIMERO: la traducción está siempre a un toque, antes de
  // responder. El nivel solo decide si pedirla cuenta como pista.
  var _niv = 0;
  try { _niv = BRAIN.nivelIdioma(q.id); } catch(e) {}
  S.nivel = _niv;
  S.pista = false;
  S.showES = false;
  _pintarIdioma();
  document.getElementById('btn-ok').disabled = true;
  document.getElementById('btn-ok').style.display = '';
  document.getElementById('btn-nx').style.display = 'none';

  // ── VELOCIDAD INDIVIDUAL por pregunta ─────────────────────────────
  var speedEl = document.getElementById('q-speed');
  if (speedEl) speedEl.textContent = '';

  // ── AUTO-LEER pregunta al aparecer ───────────────────────────────
  if (TTS.isAutoRead()) {
    setTimeout(function(){ TTS.autoReadQuestion(q); }, 300);
  }
}

// ══════════════════════════════════════════════════════════════════
// ETAPA A · entrenamiento de lectura
// ══════════════════════════════════════════════════════════════════
// No es un test de vocabulario: es un entrenamiento de VELOCIDAD. Se
// cronometra cada tarjeta y solo cuenta lo que reconoces por debajo de
// 2 segundos. Alterna reconocer (BG->ES) y producir (ES->BG), que cuesta
// mas y fija mejor.
var _LEX = null;

// El umbral vive en brain.js. Aquí solo se lee: si la pantalla dijera
// una cifra y el cerebro contara con otra, el contador mentiría y no se
// notaría hasta mucho después.
function _umbralLex() {
  try { return BRAIN.umbralLex(); } catch (e) { return 3000; }
}
function _umbralSegs() { return Math.round(_umbralLex() / 1000); }

function _lexPorClave(k) {
  var r = null;
  if (typeof LEX_PARES !== 'undefined') LEX_PARES.forEach(function(p){
    if (p.bg === k) r = {bg:p.bg, es:p.es, nota:p.nota, ej:p.ej, op:p.op};
    if (p.op && p.op.bg === k) r = {bg:p.op.bg, es:p.op.es, nota:p.nota, ej:p.op.ej,
                                    op:{bg:p.bg, es:p.es}};
  });
  if (!r && typeof LEX_BLOQUES !== 'undefined') LEX_BLOQUES.forEach(function(b){
    if (b.bg === k) r = {bg:b.bg, es:b.es, ej:b.ej};
  });
  if (!r && typeof LEX_GRAM !== 'undefined') LEX_GRAM.forEach(function(g){
    if (g.bg === k) r = {bg:g.bg, es:g.es, nota:g.nota, ej:g.ej, gram:1};
  });
  if (!r && typeof LEX_PALABRAS !== 'undefined') LEX_PALABRAS.forEach(function(w){
    if (w.bg === k) r = {bg:w.bg, es:w.es, ej:w.ej};
  });
  return r;
}

function mostrarLex() {
  var c = document.getElementById('lex-body');
  if (!c) return;
  if (_LEX.i >= _LEX.cola.length) return _finLex();
  var k = _LEX.cola[_LEX.i];
  var e = _lexPorClave(k);
  if (!e) { _LEX.i++; return mostrarLex(); }
  _LEX.actual = e;
  // alternar reconocer y producir
  // La gramática solo se pregunta de búlgaro a español: producir «да» o
  // «се» a partir de su glosa no enseña nada, esas palabras se reconocen
  // dentro de la frase, no se recitan.
  // SIEMPRE BÚLGARO → ESPAÑOL. El examen no te pide escribir búlgaro, te
  // pide LEER búlgaro a una palabra por segundo. Preguntar «cómo se dice
  // PERMITIDO» entrena a producir, que es otra habilidad, más lenta de
  // adquirir y que el día del examen no se usa. Lo único que cuenta es
  // ver разрешено y que te salte el significado sin traducir.
  _LEX.dir = 'bg2es';
  var pregunta = _LEX.dir === 'bg2es' ? e.bg : e.es;
  var etiqueta = _LEX.dir === 'bg2es' ? 'Qué significa' : 'Cómo se dice en búlgaro';
  _LEX.t0 = _ahora();
  c.innerHTML =
    '<div style="text-align:center;padding:24px 8px">'+
      '<div style="font-size:.76rem;color:var(--fg3);margin-bottom:14px">'+etiqueta+
        ' &nbsp;·&nbsp; '+(_LEX.i+1)+' de '+_LEX.cola.length+'</div>'+
      '<div style="font-size:1.55rem;font-weight:800;color:var(--fg);line-height:1.3;'+
        'margin-bottom:22px;word-break:break-word">'+esc(pregunta)+'</div>'+
      '<button class="rbtn p" style="width:100%;max-width:320px" onclick="revelarLex()">Ver respuesta</button>'+
      '<div style="font-size:.74rem;color:var(--fg3);margin-top:14px;line-height:1.5">'+
        'Responde mentalmente ANTES de destapar. Solo cuenta si lo reconoces '+
        'en menos de '+_umbralSegs()+' segundos.</div>'+
    '</div>';
}
window.mostrarLex = mostrarLex;

function revelarLex() {
  var ms = _ahora() - _LEX.t0;
  var e = _LEX.actual;
  var c = document.getElementById('lex-body');
  var resp = _LEX.dir === 'bg2es' ? e.es : e.bg;
  var U = _umbralLex();
  var col = ms <= U ? '#22c55e' : ms <= U * 1.7 ? '#eab308' : '#ef4444';
  _LEX.ms = ms;
  c.innerHTML =
    '<div style="text-align:center;padding:20px 8px">'+
      '<div style="font-size:1.35rem;font-weight:800;color:var(--acc);margin-bottom:6px;'+
        'word-break:break-word">'+esc(resp)+'</div>'+
      '<div style="font-size:.77rem;color:'+col+';font-weight:700;margin-bottom:16px">'+
        (ms/1000).toFixed(1)+' s'+(ms<=U?' · automático':' · aún estás traduciendo')+'</div>'+
      (e.op ? '<div style="background:rgba(239,68,68,.10);border:1px solid #ef4444;border-radius:8px;'+
        'padding:10px 12px;margin-bottom:12px;font-size:.77rem;color:var(--fg2)">'+
        'No lo confundas con <b>'+esc(e.op.bg)+'</b> = '+esc(e.op.es)+'</div>' : '')+
      (e.nota ? '<div class="exp-b" style="text-align:left;font-size:.76rem;color:var(--fg3);'+
        'margin-bottom:12px">'+esc(e.nota)+'</div>' : '')+
      (e.ej ? '<div style="background:var(--bg2);border-radius:8px;padding:10px 12px;'+
        'margin-bottom:16px;text-align:left">'+
        '<div style="font-size:.74rem;color:var(--fg3);margin-bottom:4px">En el banco:</div>'+
        '<div style="font-size:.77rem;color:var(--fg)">'+esc(e.ej.bg)+'</div>'+
        '<div style="font-size:.76rem;color:var(--acc)">'+esc(e.ej.es)+'</div></div>' : '')+
      '<div style="display:flex;gap:8px">'+
        '<button class="rbtn" style="flex:1;background:#7f1d1d;color:#fff" onclick="calificarLex(0)">No lo sabía</button>'+
        '<button class="rbtn p" style="flex:1" onclick="calificarLex(1)">Lo sabía</button>'+
      '</div>'+
    '</div>';
}
window.revelarLex = revelarLex;

function calificarLex(ok) {
  var res = BRAIN.recordLex(_LEX.actual.bg, !!ok, _LEX.ms, _LEX.dir);
  if (ok && res.rapido) _LEX.rapidas++;
  if (ok) _LEX.ok++;
  _LEX.i++;
  mostrarLex();
}
window.calificarLex = calificarLex;

function _finLex() {
  var e = AGENTS.estadoLexico();
  var c = document.getElementById('lex-body');
  c.innerHTML = '<div style="padding:22px 12px;text-align:center">'+
    '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">Sesión terminada</div>'+
    '<div style="font-size:.79rem;color:var(--fg2);margin-bottom:16px">'+
      _LEX.rapidas+' de '+_LEX.cola.length+' reconocidas en menos de '+_umbralSegs()+' segundos</div>'+
    '<div style="background:var(--bg2);border-radius:10px;padding:12px 14px;text-align:left;'+
      'font-size:.76rem;color:var(--fg3);line-height:1.6;margin-bottom:16px">'+
      'Palabras decisivas: <b>'+e.decisivas.automatizadas+' de '+e.decisivas.total+'</b><br>'+
      'Léxico entero: <b>'+e.todo.automatizadas+' de '+e.todo.total+'</b><br>'+
      (e.superada ? 'Léxico terminado.'
        : 'Cada una necesita 3 aciertos rápidos en días distintos: es el espaciado, no la prisa, lo que las fija.')+
    '</div>'+
    _pausaHTML()+
    '<button class="rbtn p" style="width:100%" onclick="show(\'home\')">Volver</button></div>';
}

function openLex() {
  // Si el fichero de datos no ha cargado, hay que decirlo con claridad en
  // vez de fingir que no queda nada: son dos situaciones muy distintas y
  // el aviso genérico costó una sesión entera de diagnóstico.
  if (typeof LEX_PARES === 'undefined' || typeof LEX_BLOQUES === 'undefined') {
    toast('Falta data-lex.js: súbelo junto a los demás ficheros');
    return;
  }
  var claves = AGENTS.clavesLex();
  if (!claves.length) { toast('El léxico está vacío: revisa data-lex.js'); return; }
  var cola = BRAIN.colaLex(claves, 24);
  if (!cola.length) {
    toast('Léxico al día: vuelve mañana o repasa desde Reglas');
    return;
  }
  _LEX = { cola: cola, i: 0, ok: 0, rapidas: 0, t0: 0, ms: 0 };
  show('s-lex');
  mostrarLex();
}
window.openLex = openLex;

// ══════════════════════════════════════════════════════════════════
// VERDADERO O FALSO · la afirmación como unidad de estudio
// ══════════════════════════════════════════════════════════════════
// 258 frases del banco aparecen como opción en dos o más preguntas y su
// veredicto no cambia nunca: o son siempre correctas o siempre falsas.
// Tocan 361 preguntas y 726 puntos. Aprendida la frase, queda resuelta
// donde salga, y el examen puede recolocarla en otra pregunta sin que
// eso te afecte.
var _AF = null;

function openAfirm() {
  var lista;
  try { lista = AGENTS.afirmaciones(ALL); } catch (e) { lista = []; }
  if (!lista.length) { toast('No hay afirmaciones disponibles'); return; }
  var porClave = {};
  lista.forEach(function(a){ porClave[a.k] = a; });
  var cola = BRAIN.colaLex(lista.map(function(a){ return a.k; }), 15);
  if (!cola.length) { toast('Afirmaciones al día: vuelve mañana'); return; }
  _AF = { cola: cola, mapa: porClave, i: 0, ok: 0, t0: 0 };
  show('s-afirm');
  mostrarAf();
}
window.openAfirm = openAfirm;

function mostrarAf() {
  var c = document.getElementById('af-body');
  if (!c) return;
  if (_AF.i >= _AF.cola.length) return _finAf();
  var a = _AF.mapa[_AF.cola[_AF.i]];
  if (!a) { _AF.i++; return mostrarAf(); }
  _AF.actual = a; _AF.t0 = _ahora();
  c.innerHTML =
    '<div style="padding:20px 10px;text-align:center">'+
      '<div style="font-size:.74rem;color:var(--fg3);margin-bottom:14px">'+
        (_AF.i+1)+' de '+_AF.cola.length+' &nbsp;·&nbsp; sale en '+a.n+' preguntas</div>'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);line-height:1.35;'+
        'margin-bottom:20px">'+esc(a.bg)+'</div>'+
      '<div style="display:flex;gap:8px">'+
        '<button class="rbtn" style="flex:1;background:#7f1d1d;color:#fff" onclick="responderAf(0)">Falsa</button>'+
        '<button class="rbtn p" style="flex:1" onclick="responderAf(1)">Verdadera</button>'+
      '</div>'+
      '<div style="font-size:.74rem;color:var(--fg3);margin-top:14px;line-height:1.5">'+
        'Decide sin traducir. Si tienes que traducirla, ya has tardado demasiado.</div>'+
    '</div>';
}
window.mostrarAf = mostrarAf;

function responderAf(v) {
  var a = _AF.actual;
  var ms = _ahora() - _AF.t0;
  var bien = (!!v === !!a.v);
  if (bien) _AF.ok++;
  BRAIN.recordLex(a.k, bien, ms, 'af', 6000);
  document.getElementById('af-body').innerHTML =
    '<div style="padding:20px 10px;text-align:center">'+
      '<div style="font-size:1.35rem;font-weight:800;color:'+(bien?'#22c55e':'#ef4444')+';'+
        'margin-bottom:8px">'+(bien?'✅ ':'❌ ')+(a.v?'VERDADERA':'FALSA')+'</div>'+
      '<div style="font-size:0.95rem;color:var(--fg);line-height:1.35;margin-bottom:8px">'+
        esc(a.bg)+'</div>'+
      '<div style="font-size:.79rem;color:var(--acc);line-height:1.35;margin-bottom:14px">'+
        esc(a.es || '')+'</div>'+
      '<div class="exp-b" style="text-align:left;font-size:.76rem;color:var(--fg3);margin-bottom:14px">'+
        'Sale en '+a.n+' preguntas del banco y en todas es '+(a.v?'correcta':'falsa')+'. '+
        'Preguntas: '+a.ids.slice(0,6).join(', ')+(a.ids.length>6?'…':'')+'</div>'+
      '<button class="rbtn p" style="width:100%" onclick="siguienteAf()">Siguiente</button>'+
    '</div>';
}
window.responderAf = responderAf;

function siguienteAf() { _AF.i++; mostrarAf(); }
window.siguienteAf = siguienteAf;

function _finAf() {
  var e = BRAIN.estadoLex(Object.keys(_AF.mapa));
  document.getElementById('af-body').innerHTML =
    '<div style="padding:22px 12px;text-align:center">'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">'+
        _AF.ok+' de '+_AF.cola.length+'</div>'+
      '<div style="font-size:.77rem;color:var(--fg2);margin-bottom:16px">'+
        e.automatizadas+' de '+e.total+' afirmaciones fijadas</div>'+
      _pausaHTML()+
      '<button class="rbtn p" style="width:100%" onclick="show(\'s-reglas\')">Volver</button></div>';
}
window._finAf = _finAf;

// ══════════════════════════════════════════════════════════════════
// GALERÍA VISUAL · las familias donde manda el dibujo
// ══════════════════════════════════════════════════════════════════
// 86 familias comparten enunciado y llevan imagen, y en 80 de ellas cada
// imagen tiene SIEMPRE la misma respuesta: la familia es un diccionario
// foto → significado. Las 19 mayores cubren 201 preguntas. Estudiadas en
// bloque se ve el repertorio cerrado de respuestas posibles, que es lo
// que no se ve cuando salen sueltas cada tres días.
var _GAL = null;
function _familiasImagen() {
  if (_GAL) return _GAL;
  var g = {};
  (typeof ALL !== 'undefined' ? ALL : []).forEach(function(q){
    if (!q.i) return;
    var k = _normEnun(q.bg);
    (g[k] = g[k] || []).push(q);
  });
  _GAL = Object.keys(g).filter(function(k){ return g[k].length > 1; })
    .map(function(k){
      var qs = g[k].slice().sort(function(a,b){ return (b.f||0)-(a.f||0); });
      var resp = {};
      qs.forEach(function(q){
        var r = q.a.filter(function(a){ return a.ok; })
                 .map(function(a){ return a.es || a.t; }).join(' · ');
        resp[r] = (resp[r] || 0) + 1;
      });
      return { bg: qs[0].bg, es: qs[0].es || '', qs: qs, n: qs.length,
               distintas: Object.keys(resp).length };
    })
    .sort(function(a,b){ return b.n - a.n; });
  return _GAL;
}

function openGaleria() {
  if (typeof ALL === 'undefined' || !ALL.length) { toast('Banco no cargado'); return; }
  show('s-galeria');
  verGaleria();
}
window.openGaleria = openGaleria;

function verGaleria(idx) {
  var c = document.getElementById('gal-body');
  if (!c) return;
  var F = _familiasImagen();
  if (idx === undefined) {
    var top = F.filter(function(f){ return f.n >= 3; });
    c.innerHTML =
      '<div style="font-size:.76rem;color:var(--fg3);line-height:1.5;margin-bottom:12px">'+
        top.length+' familias en las que el enunciado se repite y lo que cambia es el dibujo. '+
        'Aquí la respuesta no está en las palabras: cada imagen tiene la suya, y el repertorio '+
        'de respuestas posibles es cerrado. Míralas juntas y deja de dudar.</div>'+
      top.map(function(f,i){
        var real = F.indexOf(f);
        return '<button onclick="verGaleria('+real+')" style="display:block;width:100%;'+
          'text-align:left;background:var(--bg2);border:1px solid var(--bg4);border-radius:10px;'+
          'padding:10px 12px;margin-bottom:8px;cursor:pointer">'+
          '<div style="font-size:.77rem;font-weight:700;color:var(--fg);line-height:1.35">'+
            esc(f.es || f.bg)+'</div>'+
          '<div style="font-size:.74rem;color:var(--acc);margin-top:3px">'+
            f.n+' imágenes · '+f.distintas+' respuestas distintas'+
            (f.distintas < f.n ? ' · se repiten' : '')+'</div>'+
          '</button>';
      }).join('');
    return;
  }
  var f = F[idx];
  if (!f) return verGaleria();
  c.innerHTML =
    '<button class="rbtn" style="margin-bottom:12px" onclick="verGaleria()">← Todas las familias</button>'+
    '<div style="font-size:0.86rem;font-weight:800;color:var(--fg);line-height:1.35">'+esc(f.bg)+'</div>'+
    '<div style="font-size:.77rem;color:var(--acc);margin-bottom:12px">'+esc(_sinPista(f.es))+'</div>'+
    f.qs.map(function(q){
      var ok = q.a.filter(function(a){ return a.ok; })
        .map(function(a){ return '<div style="font-size:.77rem;color:var(--fg);line-height:1.35">'+
          esc(a.t||'')+'</div>'+(a.es?'<div style="font-size:.76rem;color:var(--acc);line-height:1.35">'+
          esc(a.es)+'</div>':''); }).join('');
      return '<div style="background:var(--bg2);border-radius:10px;padding:10px;margin-bottom:10px">'+
        imgTag(q.i, 'width:100%;border-radius:8px;background:#fff;margin-bottom:8px', 'Imagen de la pregunta')+
        '<div style="border-left:3px solid #22c55e;padding-left:8px">'+ok+'</div>'+
        (esVerificada(q) && q.explain
          ? '<div style="font-size:.76rem;color:var(--fg3);line-height:1.45;margin-top:8px">'+
            esc(q.explain)+'</div>' : '')+
        '</div>';
    }).join('')+
    '<button class="rbtn p" style="width:100%" onclick="toast(\'Familia repasada\');verGaleria()">He repasado esta familia</button>';
}
window.verGaleria = verGaleria;

// ══════════════════════════════════════════════════════════════════
// FLASH DE VÍDEOS · el fotograma que decide, sin el vídeo
// ══════════════════════════════════════════════════════════════════
// Los 56 clips duran 15-20 segundos y los primeros 12 son paisaje: el
// suceso que define la respuesta ocurre al final. De cada uno hay un
// fotograma capturado justo en ese instante, guardado como vid/<id>.jpg.
// Repasar con el fotograma cuesta 3 segundos en vez de 20, y quita el
// ruido de todo lo que pasa antes y no importa. Para el examen sigue
// haciendo falta ver los clips enteros al menos una vez: allí el vídeo
// se reproduce un número limitado de veces y hay que saber dónde mirar.
var _VF = null;

function openFlashVideos() {
  var pool = (typeof VIDS !== 'undefined' ? VIDS : []).slice();
  if (!pool.length) { toast('No hay vídeos cargados'); return; }
  pool.sort(function(a,b){ return (b.f||0)*(b.p||1) - (a.f||0)*(a.p||1); });
  _VF = { pool: pool, i: 0, visto: false };
  show('s-flashvid');
  pintarFlashVid();
}
window.openFlashVideos = openFlashVideos;

function pintarFlashVid() {
  var c = document.getElementById('fvid-body');
  if (!c || !_VF) return;
  var q = _VF.pool[_VF.i];
  if (!q) { _VF = null; return show('s-examen'); }
  c.innerHTML =
    '<div style="font-size:.74rem;color:var(--fg3);text-align:center;margin-bottom:8px">'+
      (_VF.i+1)+' de '+_VF.pool.length+' · clip '+(q.v||q.rta_v)+' · '+(q.p||1)+' pt</div>'+
    frameTag(q.id, 'width:100%;border-radius:10px;margin-bottom:10px')+
    '<div id="fvid-falta" style="display:none;font-size:.76rem;color:var(--fg3);'+
      'background:var(--bg2);border-radius:8px;padding:10px;margin-bottom:10px">'+
      'No encuentro el fotograma de esta pregunta. Debe estar en '+
      'Download/avtoizpit_offline/vidjpg/'+q.id+'.jpg</div>'+
    '<div style="font-size:0.82rem;font-weight:700;color:var(--fg);line-height:1.35;margin-bottom:4px">'+
      esc(q.bg||'')+'</div>'+
    '<div style="font-size:.77rem;color:var(--fg3);margin-bottom:12px">'+esc(_sinPista(q.es||''))+'</div>'+
    (_VF.visto
      ? q.a.filter(function(a){ return a.ok; }).map(function(a){
          return '<div style="background:var(--bg2);border-left:3px solid #22c55e;border-radius:6px;'+
            'padding:8px 10px;margin-bottom:6px">'+
            '<div style="font-size:.77rem;color:var(--fg);line-height:1.4">'+esc(a.t||'')+'</div>'+
            (a.es?'<div style="font-size:.76rem;color:var(--acc);line-height:1.4">'+esc(a.es)+'</div>':'')+
            '</div>';
        }).join('')+
        (q.explain ? '<div class="exp-b" style="text-align:left;font-size:.76rem;color:var(--fg3);'+
          'margin:10px 0">'+esc(q.explain)+'</div>' : '')+
        (q.rta_url ? '<a href="'+q.rta_url+'" target="_blank" rel="noopener" '+
          'style="display:block;text-align:center;font-size:.76rem;color:var(--acc);'+
          'margin-bottom:10px">Ver el clip entero ↗</a>' : '')+
        '<div style="display:flex;gap:8px">'+
          '<button class="rbtn" style="flex:1" onclick="pasarFlashVid(-1)">Anterior</button>'+
          '<button class="rbtn p" style="flex:1" onclick="pasarFlashVid(1)">Siguiente</button>'+
        '</div>'
      : '<button class="rbtn p" style="width:100%" onclick="revelarFlashVid()">Ver la respuesta</button>'+
        '<div style="font-size:.74rem;color:var(--fg3);margin-top:10px;text-align:center;line-height:1.5">'+
        'Mira el fotograma y decide qué harías ANTES de destapar.</div>');
}
window.pintarFlashVid = pintarFlashVid;

function revelarFlashVid() { _VF.visto = true; pintarFlashVid(); }
window.revelarFlashVid = revelarFlashVid;

function pasarFlashVid(d) {
  if (!_VF) return;
  _VF.i = Math.max(0, Math.min(_VF.pool.length - 1, _VF.i + d));
  _VF.visto = false;
  pintarFlashVid();
}
window.pasarFlashVid = pasarFlashVid;


function _normEnun(t) {
  return String(t || '').toLowerCase()
    .replace(/[«»„”:.,;!?()]/g, '').replace(/\s+/g, ' ').trim();
}


// ══════════════════════════════════════════════════════════════════
// ¿CUÁNTAS HAY QUE MARCAR? · el reflejo de las multirrespuesta
// ══════════════════════════════════════════════════════════════════
// Marcar una casilla de menos da CERO puntos, igual que fallarlas todas.
// 542 preguntas del banco tienen más de una correcta, y en el examen no
// te dicen cuántas. Aquí no se contesta la pregunta: solo se decide
// cuántas casillas pide, que es una habilidad aparte y se entrena en
// segundos. Medido sobre el banco: con 2 opciones SIEMPRE es una sola
// (286 de 286); con 4 opciones y «забранено» en el enunciado, son varias
// el 92% de las veces.
var _CUA = null;

function openCuantas() {
  if (typeof ALL === 'undefined' || !ALL.length) { toast('Banco no cargado'); return; }
  // mezcla deliberada: la mitad de una sola y la mitad de varias, para
  // que no se pueda acertar respondiendo siempre lo mismo
  var una = [], varias = [];
  ALL.forEach(function(q){
    if (!q.a || q.a.length < 2) return;
    var n = q.a.filter(function(a){ return a.ok; }).length;
    (n > 1 ? varias : una).push(q);
  });
  var pool = BRAIN.shuffle(una).slice(0, 8).concat(BRAIN.shuffle(varias).slice(0, 8));
  pool = BRAIN.shuffle(pool);
  if (!pool.length) { toast('Sin preguntas disponibles'); return; }
  _CUA = { cola: pool, i: 0, ok: 0, t0: 0 };
  show('s-cuantas');
  mostrarCua();
}
window.openCuantas = openCuantas;

function mostrarCua() {
  var c = document.getElementById('cua-body');
  if (!c) return;
  if (_CUA.i >= _CUA.cola.length) return _finCua();
  var q = _CUA.cola[_CUA.i];
  _CUA.actual = q; _CUA.t0 = _ahora();
  var ops = q.a.map(function(a){
    return '<div style="background:var(--bg2);border:1px solid var(--bg4);border-radius:8px;'+
      'padding:8px 10px;margin-bottom:6px;font-size:.77rem;color:var(--fg2);text-align:left">'+
      (a.t ? esc(a.t) : '🖼️ (opción con imagen)')+'</div>';
  }).join('');
  c.innerHTML =
    '<div style="padding:16px 8px">'+
      '<div style="font-size:.74rem;color:var(--fg3);margin-bottom:10px;text-align:center">'+
        (_CUA.i+1)+' de '+_CUA.cola.length+' &nbsp;·&nbsp; '+(q.p||1)+' pt</div>'+
      '<div style="font-size:0.9rem;font-weight:700;color:var(--fg);line-height:1.35;'+
        'margin-bottom:12px">'+esc(q.bg||'')+'</div>'+
      ops+
      '<div style="font-size:.74rem;color:var(--fg3);margin:12px 0 8px;text-align:center">'+
        '¿Cuántas casillas pide esta pregunta?</div>'+
      '<div style="display:flex;gap:8px">'+
        '<button class="rbtn p" style="flex:1" onclick="responderCua(1)">1</button>'+
        '<button class="rbtn p" style="flex:1" onclick="responderCua(2)">2</button>'+
        '<button class="rbtn p" style="flex:1" onclick="responderCua(3)">3</button>'+
      '</div>'+
    '</div>';
}
window.mostrarCua = mostrarCua;

function responderCua(n) {
  var q = _CUA.actual;
  var real = q.a.filter(function(a){ return a.ok; }).length;
  var bien = (n === real);
  if (bien) _CUA.ok++;
  var pista = q.a.length === 2
    ? 'Con solo 2 opciones nunca son varias: 286 de 286 en el banco.'
    : (/забранено/i.test(q.bg||'') && q.a.length === 4
        ? 'Cuatro opciones y «забранено» en el enunciado: son varias el 92% de las veces.'
        : (/^кои/i.test((q.bg||'').trim())
            ? '«Кои» en plural: siempre son varias.'
            : (/\sли\s/i.test(' '+(q.bg||'')+' ')
                ? 'Lleva «ли», es una pregunta de sí o no: una sola el 95% de las veces.'
                : 'Con 4 opciones el reparto es 44% una, 33% dos, 24% tres. Aquí hay que leer.')));
  var c = document.getElementById('cua-body');
  c.innerHTML =
    '<div style="padding:22px 10px;text-align:center">'+
      '<div style="font-size:1.55rem;font-weight:800;color:'+(bien?'#22c55e':'#ef4444')+';'+
        'margin-bottom:6px">'+(bien?'✅':'❌')+' '+real+'</div>'+
      '<div style="font-size:.79rem;color:var(--fg2);margin-bottom:14px">'+
        (bien?'Correcto':'Eran '+real)+'</div>'+
      '<div class="exp-b" style="text-align:left;font-size:.76rem;color:var(--fg3);'+
        'margin-bottom:16px">'+esc(pista)+'</div>'+
      '<button class="rbtn p" style="width:100%" onclick="siguienteCua()">Siguiente</button>'+
    '</div>';
}
window.responderCua = responderCua;

function siguienteCua() { _CUA.i++; mostrarCua(); }
window.siguienteCua = siguienteCua;

function _finCua() {
  var pct = Math.round(_CUA.ok / _CUA.cola.length * 100);
  document.getElementById('cua-body').innerHTML =
    '<div style="padding:22px 12px;text-align:center">'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">'+
        _CUA.ok+' de '+_CUA.cola.length+' &nbsp;('+pct+'%)</div>'+
      '<div style="font-size:.77rem;color:var(--fg2);margin-bottom:16px">'+
        (pct >= 80
          ? 'Ese reflejo ya lo tienes. En el examen no perderás puntos por marcar de menos.'
          : 'Repásalo: en el examen, marcar una de menos vale lo mismo que fallarlas todas.')+
      '</div>'+
      _pausaHTML()+
      '<button class="rbtn p" style="width:100%" onclick="show(\'s-examen\')">Volver</button></div>';
}
window._finCua = _finCua;

// ══════════════════════════════════════════════════════════════════
// CIFRAS DURAS · los datos que no se razonan
// ══════════════════════════════════════════════════════════════════
// Metros, plazos y porcentajes son arbitrarios: no hay lógica que los
// deduzca, o se saben o se fallan. Están repartidos por 38 preguntas y
// se repiten entre ellas, así que 16 tarjetas los cubren. Reutiliza el
// motor de repetición espaciada del léxico con claves 'cif:', que no
// entran en el recuento del léxico.
var _CIF = null;
var CIF_MS = 6000;   // recordar un dato admite más tiempo que reconocer una palabra

function _cifClaves() {
  if (typeof CIFRAS === 'undefined') return [];
  return CIFRAS.map(function(c){ return c.k; });
}
function _cifPorClave(k) {
  if (typeof CIFRAS === 'undefined') return null;
  var r = null;
  CIFRAS.forEach(function(c){ if (c.k === k) r = c; });
  return r;
}

function openCifras() {
  if (typeof CIFRAS === 'undefined') {
    toast('Falta data-cifras.js: súbelo junto a los demás ficheros');
    return;
  }
  var claves = _cifClaves();
  if (!claves.length) { toast('El mazo de cifras está vacío'); return; }
  var cola = BRAIN.colaLex(claves, 12);
  if (!cola.length) { toast('Cifras al día: vuelve mañana'); return; }
  _CIF = { cola: cola, i: 0, ok: 0, rapidas: 0, t0: 0, ms: 0 };
  show('s-cifras');
  mostrarCif();
}
window.openCifras = openCifras;

function mostrarCif() {
  var c = document.getElementById('cif-body');
  if (!c) return;
  if (_CIF.i >= _CIF.cola.length) return _finCif();
  var e = _cifPorClave(_CIF.cola[_CIF.i]);
  if (!e) { _CIF.i++; return mostrarCif(); }
  _CIF.actual = e;
  _CIF.t0 = _ahora();
  c.innerHTML =
    '<div style="text-align:center;padding:24px 8px">'+
      '<div style="font-size:.76rem;color:var(--fg3);margin-bottom:14px">'+esc(e.t)+
        ' &nbsp;·&nbsp; '+(_CIF.i+1)+' de '+_CIF.cola.length+'</div>'+
      (e.img ? imgTag(e.img, 'max-width:170px;width:60%;border-radius:8px;background:#fff;margin-bottom:14px', 'Señal de la pregunta') : '')+
      '<div style="font-size:1.15rem;font-weight:800;color:var(--fg);line-height:1.35;'+
        'margin-bottom:22px">'+esc(e.q)+'</div>'+
      '<button class="rbtn p" style="width:100%;max-width:320px" onclick="revelarCif()">Ver respuesta</button>'+
      '<div style="font-size:.74rem;color:var(--fg3);margin-top:14px;line-height:1.5">'+
        'Di la cifra en voz alta antes de destapar. Si son dos números, hacen falta los dos.</div>'+
    '</div>';
}
window.mostrarCif = mostrarCif;

function revelarCif() {
  var ms = _ahora() - _CIF.t0;
  var e = _CIF.actual;
  _CIF.ms = ms;
  var col = ms <= CIF_MS ? '#22c55e' : '#eab308';
  document.getElementById('cif-body').innerHTML =
    '<div style="text-align:center;padding:20px 8px">'+
      (e.img ? imgTag(e.img, 'max-width:120px;width:45%;border-radius:8px;background:#fff;margin-bottom:10px', 'Señal de la pregunta') : '')+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--acc);margin-bottom:6px;'+
        'line-height:1.35">'+esc(e.r)+'</div>'+
      '<div style="font-size:.77rem;color:'+col+';font-weight:700;margin-bottom:14px">'+
        (ms/1000).toFixed(1)+' s</div>'+
      '<div style="background:var(--bg2);border-radius:8px;padding:10px 12px;'+
        'margin-bottom:12px;text-align:left">'+
        '<div style="font-size:.74rem;color:var(--fg3);margin-bottom:4px">Así aparece en el examen:</div>'+
        '<div style="font-size:.79rem;color:var(--fg);line-height:1.4">'+esc(e.bg)+'</div>'+
        '<div style="font-size:.76rem;color:var(--acc);line-height:1.4">'+esc(e.bges)+'</div></div>'+
      (e.nota ? '<div class="exp-b" style="text-align:left;font-size:.76rem;color:var(--fg3);'+
        'margin-bottom:14px">'+esc(e.nota)+'</div>' : '')+
      '<div style="display:flex;gap:8px">'+
        '<button class="rbtn" style="flex:1;background:#7f1d1d;color:#fff" onclick="calificarCif(0)">No la sabía</button>'+
        '<button class="rbtn p" style="flex:1" onclick="calificarCif(1)">La sabía</button>'+
      '</div>'+
    '</div>';
}
window.revelarCif = revelarCif;

function calificarCif(ok) {
  var res = BRAIN.recordLex(_CIF.actual.k, !!ok, _CIF.ms, 'cif', CIF_MS);
  if (ok && res.rapido) _CIF.rapidas++;
  if (ok) _CIF.ok++;
  _CIF.i++;
  mostrarCif();
}
window.calificarCif = calificarCif;

function _finCif() {
  var e = BRAIN.estadoLex(_cifClaves());
  document.getElementById('cif-body').innerHTML =
    '<div style="padding:22px 12px;text-align:center">'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">Sesión terminada</div>'+
      '<div style="font-size:.79rem;color:var(--fg2);margin-bottom:16px">'+
        _CIF.ok+' de '+_CIF.cola.length+' acertadas &nbsp;·&nbsp; '+
        e.automatizadas+' de '+e.total+' cifras fijadas</div>'+
      _pausaHTML()+
      '<button class="rbtn p" style="width:100%" onclick="show(\'s-reglas\')">Volver</button></div>';
}
window._finCif = _finCif;

// Aviso de consolidación. La memoria pasa a largo plazo en las pausas y
// durante el sueño, no mientras sigues metiendo información. Es un
// empujón, no una promesa: los 15 minutos son regla práctica, no una
// cifra medida.
function _pausaHTML() {
  return '<div style="background:rgba(59,130,246,.10);border:1px solid #3b82f6;border-radius:10px;'+
    'padding:10px 12px;margin-bottom:14px;font-size:.76rem;color:var(--fg2);line-height:1.5;text-align:left">'+
    '\uD83E\uDDE0 <b>Ahora no abras nada.</b> Lo que acabas de estudiar se fija en la pausa, no '+
    'mientras sigues leyendo. Quince minutos sin pantalla, o directamente a dormir, valen más '+
    'que otra sesión seguida.</div>';
}


// ── Meta de tiempo decreciente por pregunta ──────────────────────
function _metaSeg(id) {
  try {
    if (BRAIN.isDominated(id)) return 10;
    var r = BRAIN.get().seen[id];
    if (r && (r.streak||0) >= 2) return 15;
  } catch(e) {}
  return 25;
}
window._metaSeg = _metaSeg;

// ── Pausa de recuperacion ────────────────────────────────────────
var _RECUP = {t:null, html:'', n:0};
function _pausaRecup() {
  return localStorage.getItem('recup_off') !== '1';
}
function _verYa() {
  clearInterval(_RECUP.t); _RECUP.t = null;
  var ex = document.getElementById('expbox');
  if (ex && _RECUP.html) ex.innerHTML = _RECUP.html;
}
window._verYa = _verYa;
function togglePausaRecup() {
  var off = localStorage.getItem('recup_off') === '1';
  localStorage.setItem('recup_off', off ? '0' : '1');
  var b = document.getElementById('recup-btn');
  if (b) b.textContent = off ? 'Activada (3s)' : 'Desactivada';
}
window.togglePausaRecup = togglePausaRecup;

// Pantalla Reglas: la lista de familias con su estado, para practicar la
// que falle.
function openReglas() {
  var c = document.getElementById('reglas-familias');
  if (c) {
    var fams = [];
    try { fams = AGENTS.getFamilias(); } catch(e) {}
    fams.sort(function(a,b){
      if (b.falladas !== a.falladas) return b.falladas - a.falladas;
      return a.pct - b.pct;
    });
    var h = '';
    fams.forEach(function(f){
      var col = f.falladas >= 2 ? '#ef4444' : f.pct >= 70 ? '#22c55e' : '#eab308';
      h += '<button onclick="mod(\'fam_'+f.id+'\')" style="display:block;width:100%;text-align:left;'+
        'background:var(--bg2);border:1px solid var(--bg4);border-radius:8px;'+
        'padding:10px 12px;margin-bottom:6px;cursor:pointer">'+
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center">'+
          '<div style="font-size:.76rem;font-weight:700;color:var(--fg);flex:1">'+esc(f.t)+'</div>'+
          '<div style="font-size:.76rem;font-weight:700;color:'+col+'">'+f.dominadas+'/'+f.total+'</div>'+
        '</div>'+
        '<div style="height:5px;background:var(--bg4);border-radius:3px;overflow:hidden;margin:6px 0 4px">'+
          '<div style="height:100%;width:'+f.pct+'%;background:'+col+'"></div></div>'+
        '<div style="font-size:.74rem;color:var(--fg3)">'+
          (f.falladas ? '\u2717 fallas '+f.falladas+' de '+f.total : 'sin fallos pendientes')+
          (f.leida ? ' \u00b7 ley le\u00edda' : ' \u00b7 \ud83d\udcd6 ley sin leer')+'</div>'+
        '<div style="font-size:.76rem;color:var(--fg2);line-height:1.4;margin-top:4px">'+esc(f.regla)+'</div>'+
        '</button>';
    });
    c.innerHTML = h || '<div class="sett-row"><div class="sett-sub">Todav\u00eda no hay datos. '+
      'Estudia unos días y vuelve.</div></div>';
  }
  show('s-reglas');
}
window.openReglas = openReglas;


function setConf(c) {
  if (S.done) return;                       // ya corregida: no cambia nada
  if (S.confidence===c) c=null;             // tocar otra vez lo desmarca
  S.confidence=c;
  document.getElementById('cb-s').className='conf-btn'+(c==='sure'?' c-s':'');
  document.getElementById('cb-u').className='conf-btn'+(c==='unsure'?' c-u':'');
  document.getElementById('cb-d').className='conf-btn'+(c==='doubt'?' c-d':'');
}

function selA(i) {
  if (S.done) return;
  // CRITICAL FIX: use local container
  var box=document.getElementById('ans-box');
  if (!box) return;
  var btns=box.querySelectorAll('.ans');
  if (S.dice && S.nc<=1) {
    S.sel=[i];
    for(var j=0;j<btns.length;j++) btns[j].classList.toggle('sel',j===i);
  } else {
    var p=S.sel.indexOf(i);
    if(p>=0){S.sel.splice(p,1);if(btns[i])btns[i].classList.remove('sel');}
    else{S.sel.push(i);if(btns[i])btns[i].classList.add('sel');}
  }
  document.getElementById('btn-ok').disabled = S.sel.length===0;
  var cu=document.getElementById('cuantas'); if (cu) cu.textContent=_textoCuantas(S.nc,S.sel.length,S.dice);
}

// Qué significa el cruce entre lo que creías y lo que pasó.
function _avisoSeguridad(ok, c) {
  var t = (!ok && c==='sure')  ? ['#ef4444','\uD83D\uDEA8 Estabas seguro y era otra. Es el fallo m\u00E1s caro: en el examen no la revisar\u00EDas. Vuelve ma\u00F1ana.']
        : (ok && c==='doubt')  ? ['#eab308','\uD83C\uDFB2 Acertada, pero adivinando: no cuenta como aprendida y vuelve ma\u00F1ana.']
        : (ok && c==='unsure') ? ['#eab308','\uD83E\uDD14 Acertada con dudas. Lee por qu\u00E9: volver\u00E1 antes que las seguras.']
        : null;
  return t ? '<div class="exp-b" id="av-seg" style="color:'+t[0]+';font-weight:700;margin-bottom:6px">'+t[1]+'</div>' : '';
}

function confA() {
  if (S.done||!S.sel.length) return; S.done=true;
  var q=S.qs[S.idx];
  var timeSpent=Math.round((_ahora()-_qStart)/1000);
  var box=document.getElementById('ans-box');
  var btns=box?box.querySelectorAll('.ans'):[];
  var cis=(q.a||[]).reduce(function(acc,a,i){if(a.ok)acc.push(i);return acc;},[]);
  var isOK=cis.length===S.sel.length&&cis.every(function(i){return S.sel.indexOf(i)>=0;});

  for(var i=0;i<btns.length;i++){
    btns[i].disabled=true;
    // En modo seco: no colorear respuestas hasta el final
    if (!S.dryRun) {
      var cc=cis.indexOf(i)>=0, cs=S.sel.indexOf(i)>=0;
      if(cc&&cs) btns[i].classList.add('ok');
      else if(!cc&&cs) btns[i].classList.add('bad');
      else if(cc&&!cs) btns[i].classList.add('miss');
      if (esVerificada(q)) {
        var _at = btns[i].querySelector('.at');
        if (_at) _at.insertAdjacentHTML('beforeend', numExp((q.a||[])[i]));
      }
    } else {
      btns[i].classList.add('sel'); // solo marca seleccionada, sin revelar
    }
  }

  var _vuelve = false;
  if(isOK){S.score+=(q.p||1);S.ok++;}
  else {
    S.ko++;
    S.failedIds = (S.failedIds||[]).concat(q.id);
    // vuelve en esta misma sesión hasta acertarla (tres veces como mucho)
    S._vistas = S._vistas || {};
    if (!S.exam && (S._vistas[q.id] || 0) < 3) {
      S._vistas[q.id] = (S._vistas[q.id] || 0) + 1;
      S._reponer = (S._reponer||[]).concat(q); _vuelve = true;
    }
  }
  // las primeras veces, mirar el español es parte de aprender ('es');
  // más adelante cuenta como pista. Sin mirar es siempre 'bg'.
  var _modo = !S.pista ? 'bg' : (S.nivel === 0 ? 'es' : 'pista');
  if (!S.pista) { S.sinES = (S.sinES||0) + 1; if (isOK) S.sinESok = (S.sinESok||0) + 1; }
  BRAIN.recordAnswer(q.id,isOK,S.confidence,timeSpent,_modo);
  EST.hecha(q.id, isOK, !isOK && !S.exam && !_vuelve);   // tres repeticiones hoy: basta

  // Guardar QUE opcion elegiste mal, no solo que fallaste
  var _avisoConf = '';
  if (!isOK) {
    var _eleg = S.sel.map(function(i){ var a=(q.a||[])[i]; return a?(a.es||a.t||''):''; }).filter(Boolean);
    var _corr = cis.map(function(i){ var a=(q.a||[])[i]; return a?(a.es||a.t||''):''; }).filter(Boolean);
    var _repes = Math.max.apply(null, _eleg.map(function(x){ return BRAIN.vecesElegidaMal(q.id,x); }).concat([0]));
    BRAIN.recordWrongChoice(q.id, _eleg, _corr);
    // si la pregunta pertenece a un grupo trampa, avisarlo: es lo que
    // convierte un fallo suelto en una leccion sobre el metodo
    try {
      var _gr = BRAIN.getGrupos().filter(function(g){ return g.trampa && g.ids.indexOf(q.id) >= 0; })[0];
      if (_gr) {
        _avisoConf += '<div class="exp-b" style="color:#a78bfa;font-weight:700;margin-bottom:6px">' +
          '\ud83c\udfad Esta pregunta tiene ' + (_gr.ids.length-1) + ' gemela' + (_gr.ids.length>2?'s':'') +
          ' con el MISMO texto y las MISMAS opciones, pero otra imagen y otra respuesta. ' +
          'No la memorices: lee la escena.</div>';
      }
    } catch(e) {}
    if (_repes >= 1) {
      _avisoConf += '<div class="exp-b" style="color:#f97316;font-weight:700;margin-bottom:6px">' +
        '\u26A0\uFE0F Es la ' + (_repes+1) + '\u00AA vez que eliges esta misma opci\u00F3n. ' +
        'No es despiste: hay algo que est\u00E1s entendiendo al rev\u00E9s.</div>';
    }
  }

  _avisoConf = _falloCuantas(cis.length, S.sel.length) + _avisoSeguridad(isOK, S.confidence) + _avisoConf;

  var ex=document.getElementById('expbox');
  if (S.dryRun) {
    // Modo seco: solo muestra "→ Respuesta guardada"
    ex.className='exp-box show';
    ex.innerHTML='<div class="exp-h ok">✏️ Respuesta registrada</div>'+
      '<div class="exp-b" style="color:var(--fg3);font-size:.75rem">El resultado se revela al final del examen.</div>';
  } else {
    ex.className='exp-box show'+(isOK?'':' err');
    var _cuerpo = '<div class="exp-h '+(isOK?'ok':'err')+'">'+(isOK?'✅ Correcto':'❌ Incorrecto')+'</div>'+
      _avisoConf +
      (esVerificada(q)
        ? '<div class="exp-b">'+(q.explain||(isOK?'¡Bien hecho!':'Repasa esta pregunta.'))+'</div>'
        : _avisoSinRevisar())+
      (esVerificada(q) && q.explain
        ? '<button class="btn-speak-es" onclick="leerExp('+q.id+')">🔊 Escuchar</button>' : '')+
      _bloqueTipo(q);
    // PAUSA DE RECUPERACION: 3s para que intentes explicartelo tu antes de leerlo.
    // Recordar por que se falla consolida mucho mas que leer la respuesta.
    // Se salta en examenes y con el modo velocidad; se desactiva en Ajustes.
    if (_pausaRecup() && !S.exam && q.explain) {
      ex.innerHTML = '<div class="exp-h '+(isOK?'ok':'err')+'">'+(isOK?'✅ Correcto':'❌ Incorrecto')+'</div>'+
        _avisoConf +
        '<div class="exp-b" id="recup-msg" style="color:var(--acc2)">🤔 Antes de leer: ¿por qué es así? '+
        'Dilo mentalmente. <b id="recup-n">3</b></div>'+
        '<button class="btn-speak-es" onclick="_verYa()">Ver ya</button>';
      _RECUP.html = _cuerpo; _RECUP.n = 3;
      clearInterval(_RECUP.t);
      _RECUP.t = setInterval(function(){
        _RECUP.n--;
        var n = document.getElementById('recup-n');
        if (_RECUP.n <= 0) { _verYa(); return; }
        if (n) n.textContent = _RECUP.n;
      }, 1000);
    } else {
      ex.innerHTML = _cuerpo;
    }
  }

  if (!S.dryRun) { S.showES = true; _pintarIdioma(); }
  EXAM_LOG.push({q:q,sel:S.sel.slice(),cis:cis,ok:isOK,time:timeSpent});
  guardarSimulacro();
  document.getElementById('qsc2').textContent=S.dryRun?'':S.score+' pts';

  // ── FEEDBACK DE VELOCIDAD individual ─────────────────────────────
  var speedEl = document.getElementById('q-speed');
  if (speedEl && timeSpent > 0) {
    // La meta baja a medida que dominas la pregunta: 25s la primera vez,
    // 15s cuando ya llevas racha y 10s si esta dominada. Asi entrenas
    // los <20 min del examen, no solo el acierto.
    var meta  = _metaSeg(q.id);
    var color = timeSpent<=meta?'#22c55e':timeSpent<=meta*1.6?'#eab308':'#ef4444';
    var icon  = timeSpent<=meta?'⚡':timeSpent<=meta*1.6?'✓':'🐢';
    speedEl.innerHTML = '<span style="color:'+color+';font-size:.74rem">'+icon+' '+timeSpent+'s / meta '+meta+'s</span>';
  }

  document.getElementById('btn-ok').style.display='none';
  document.getElementById('btn-nx').style.display='';
  setTimeout(function(){ex.scrollIntoView({behavior:'smooth',block:'nearest'});},120);
}

function nextQ() {
  // RELEARNING EN LA MISMA SESION: una pregunta fallada vuelve a aparecer
  // unas cuantas despues, y no se da por cerrada hasta que la aciertas una
  // vez hoy. Fallar y seguir adelante no ensena nada; fallar, dejar hueco
  // y volver a intentarlo es lo que la fija.
  if (S._reponer && S._reponer.length && !S.exam) {
    var _pos = S.idx + 5;
    while (S._reponer.length && _pos <= S.qs.length) {
      S.qs.splice(Math.min(_pos, S.qs.length), 0, S._reponer.shift());
      _pos += 6;
    }
  }
  S.idx++;
  if(S.idx>=S.qs.length){endS();return;}
  renderQ();
  document.getElementById('qbody').scrollTop=0;
}

function endS() {
  if(TIMER){clearInterval(TIMER);TIMER=null;}
  if (S.mode === 'realexam') olvidarSimulacro();
  S.fin = true;
  var el=S.timed ? S.timeLimit-S.left : Math.round((_ahora()-S.t0)/1000);
  var mm=Math.floor(el/60),ss=el%60;
  BRAIN.recordSession(S.mode,S.idx,el);
  try { BRAIN.fotoDelDia(ALL); } catch(e) {}
  if (S.mode === 'foco' && _FOCO) {
    try {
      var _q = AGENTS.cadena().focos.filter(function(x){ return x.fam.id === _FOCO.id; })[0];
      var _c = function(n){ return String(n).replace('.', ','); };
      toast(_q ? 'En riesgo por examen: antes ' + _c(_FOCO.antes) + ', ahora ' + _c(_q.riesgo) + ' puntos'
               : 'Este tipo ya no es un punto flojo');
    } catch(e) {}
    _FOCO = null;
  }
  // el simulacro se guarda como medida semanal
  if (S.mode === 'realexam') {
    try {
      BRAIN.recordCheckpoint({
        forma: BRAIN.semanaDeEstudio(), pts: S.score, max: 97, seg: el,
        fallos: (S.failedIds||[]),
        estimado: (BRAIN.getSkillEstimate(ALL)||{}).pts
      });
    } catch(e) {}
  }

  if(S.exam){
    var examData={date:new Date().toLocaleDateString('es'),score:S.score,max:S.maxS,
      pass:S.score>=87,mode:S.title,ok:S.ok,ko:S.ko,time:el};
    BRAIN.recordExam(examData);
    if(S.mode==='realexam') {
      BRAIN.recordRealExam({
        date:new Date().toLocaleDateString('es'),
        pts:S.score, maxPts:S.maxS,
        pct:Math.round(S.score/(S.maxS||1)*100),
        pass:S.score>=87, secs:el,
        bg:EXAM_LOG.length===S.qs.length && S.sinES===S.qs.length   // todo sin mirar el español
      });
    }
  }

  document.getElementById('res-siguiente').innerHTML = EST.trasTanda();

  var pass=S.score>=87;
  var pct=Math.round(S.score/(S.maxS||1)*100);
  var isExamMode=S.exam;

  document.getElementById('ri').textContent=isExamMode?(pass?'🎉':'😓'):(S.ok>S.ko?'💪':'📚');
  document.getElementById('rsc').textContent=S.score;
  document.getElementById('ro').textContent='de '+S.maxS+' puntos';
  var rbg=document.getElementById('res-bg');
  if (rbg) rbg.textContent='🇧🇬 Sin mirar el español: '+(S.sinES||0)+' respondidas, '+(S.sinESok||0)+' bien';
  document.getElementById('rok').textContent=S.ok;
  document.getElementById('rko').textContent=S.ko;
  document.getElementById('rp3').textContent=S.qs.filter(function(q){return q.p===3;}).length;
  document.getElementById('rt').textContent=mm+':'+(ss<10?'0':'')+ss;

  var rb=document.getElementById('rbdg');
  if(isExamMode){
    rb.textContent=pass?'✅ APROBADO ('+S.score+'/87 mín)':'❌ SUSPENDIDO (mín 87 pts) — '+pct+'%';
    rb.className='rbdg '+(pass?'pass':'fail');
  } else {
    rb.textContent=pct+'% acierto';rb.className='rbdg neut';
  }

  // Panel extra según modo
  var extra=document.getElementById('res-extra');
  if(extra) {
    if(S.mode==='realexam') {
      // Hasta aquí no se ha dicho nada: ahora sí, pregunta a pregunta
      var html='<div style="padding:10px 0">';
      html+='<div style="font-size:0.82rem;font-weight:700;margin-bottom:10px;color:'+(pass?'var(--green)':'var(--red)')+'">'+
        (pass?'✅ APROBADO':'❌ SUSPENDIDO')+' — '+S.score+'/'+S.maxS+' pts ('+pct+'%)</div>';
      html+='<div style="font-size:.77rem;color:var(--fg3);margin-bottom:8px">Revisión completa:</div>';
      EXAM_LOG.forEach(function(log,idx){
        var q=log.q;
        var correctA=(q.a||[]).filter(function(a){return a.ok;}).map(function(a){return a.es||a.t||'';}).join(', ');
        html+='<div style="padding:8px;margin-bottom:6px;border-radius:8px;background:var(--bg2);border-left:3px solid '+(log.ok?'var(--green)':'var(--red)')+'">'+
          '<div style="font-size:.77rem;font-weight:600;color:'+(log.ok?'var(--green)':'var(--red)')+'">'+
          (log.ok?'✅':'❌')+' '+(idx+1)+'. '+(q.es||q.bg||'').substring(0,60)+'</div>'+
          (log.ok?'':'<div style="font-size:.76rem;color:var(--fg3);margin-top:3px">✓ '+correctA+'</div>')+
          (q.explain&&!log.ok&&esVerificada(q)?'<div style="font-size:.76rem;color:var(--acc2);margin-top:3px">'+q.explain.substring(0,120)+'</div>':'')+
          '</div>';
      });
      html+='</div>';
      extra.innerHTML=html;
      extra.style.display='';
    } else if(S.failedIds&&S.failedIds.length>0&&S.mode==='ultimahora') {
      // Corrective feedback disponible
      extra.innerHTML='<div style="padding:8px 0;font-size:.79rem;color:var(--red)">'+
        '❌ Fallaste '+S.ko+' pregunta'+(S.ko>1?'s':'')+'. ¿Repasar las falladas ahora?</div>';
      extra.style.display='';
    } else {
      extra.style.display='none';
    }
  }

  // Mostrar/ocultar botón corrective
  var btnCorr=document.getElementById('btn-corrective');
  if(btnCorr) {
    btnCorr.style.display=(S.failedIds&&S.failedIds.length>0)?'':'none';
  }

  show('s-res');
}

function startCorrectiveFeedback() {
  if(!S||!S.failedIds||!S.failedIds.length) return;
  var qs=AGENTS.buildCorrectiveFeedback(ALL,S.failedIds);
  if(!qs.length){toast('Sin errores para repasar');return;}
  begin({mode:'corrective',title:'🎯 Repasar falladas',sub:qs.length+' falladas → segundo intento',
    qs:qs,explain:true,exam:false,timed:false});
}
window.startCorrectiveFeedback=startCorrectiveFeedback;
function retry(){
  if(TIMER){clearInterval(TIMER);TIMER=null;}
  begin(Object.assign({},S,{idx:0,score:0,ok:0,ko:0,t0:_ahora(),qs:BRAIN.shA(BRAIN.shuffle([].concat(S.qs)))}));
}
// Aplica el estado de idioma actual a la pantalla.
function _pintarIdioma() {
  var esb = document.getElementById('qesbox');
  if (esb) esb.style.display = S.showES ? '' : 'none';
  ((S.qs[S.idx] && S.qs[S.idx].a) || []).forEach(function(a, i) {
    var el = document.getElementById('aes-' + i);
    if (el) el.style.display = S.showES ? '' : 'none';
  });
  var b = document.getElementById('btn-lang');
  if (!b) return;
  b.textContent = S.showES ? 'Solo BG' : '👁 Español';
  var be = document.getElementById('btn-es');
  if (be) { be.textContent = S.showES ? 'Tapar el español' : '👁 Ver en español'; be.style.display = S.done ? 'none' : ''; }
}

// Destapar la traducción en nivel 1 o 2 cuenta como PISTA: rompe la racha
// en búlgaro. En el nivel 0 no: hay que entender lo que te preguntan.
function togLang(){
  if (!S.showES && !S.done) {
    S.pista = true;
    if (S.exam) toast('Con el español a la vista, este simulacro no cuenta para «¿Listo?»', 4000);
    else if (S.nivel > 0) toast('Esta ya la acertaste dos veces: cuenta como pista');
  }
  S.showES = !S.showES;
  _pintarIdioma();
}
window._pintarIdioma = _pintarIdioma;


// ── REVISION ──────────────────────────────────
// ── TIPO DE PREGUNTA ──────────────────────────────────────────────
// Al corregir se enseña a qué tipo pertenece la pregunta y la regla que la
// resuelve. La ley se abre aquí mismo, sin salir de la sesión.
function _leyPorId(id) {
  return LEYES.concat(CASOS).filter(function(l){ return l.id === id; })[0] || null;
}
// Parte un texto largo en párrafos de dos frases: en el móvil se lee mejor.
function _parrafos(txt) {
  var f = String(txt || '').split(/(?<=[a-záéíóúñ0-9»)]\.) (?=[A-ZÁÉÍÓÚÑ¿«])/), h = '';
  for (var i = 0; i < f.length; i += 2) h += '<p style="margin:0 0 9px">' + f.slice(i, i + 2).join(' ') + '</p>';
  return h;
}
function _bloqueTipo(q) {
  var t = (typeof TIPO_DE !== 'undefined') ? TIPO_DE[q.id] : null;
  if (!t) return '';
  return '<div style="margin-top:12px;padding:10px 12px;background:var(--bg3);border-radius:9px;border-left:3px solid var(--acc)">'+
    '<div style="font-size:.74rem;color:var(--fg3)">TIPO DE PREGUNTA</div>'+
    '<div style="font-size:.79rem;font-weight:800;color:var(--fg)">'+esc(t.t)+'</div>'+
    '<div style="font-size:.78rem;color:var(--fg2);line-height:1.45;margin-top:3px">'+esc(t.r)+'</div>'+
    '<button class="btn-speak-es" style="margin-top:8px" onclick="verLeyAqui(\''+t.id+'\')">📖 Ver la ley</button>'+
    '<div id="ley-aqui" style="display:none"></div></div>';
}
function verLeyAqui(idTipo) {
  var c = document.getElementById('ley-aqui'); if (!c) return;
  if (c.style.display !== 'none') { c.style.display = 'none'; return; }
  var t = TIPOS.filter(function(x){ return x.id === idTipo; })[0], L = t && _leyPorId(t.ley);
  if (!L) return;
  c.innerHTML = '<div style="font-size:.78rem;line-height:1.55;color:var(--fg);margin-top:10px">'+
    '<b>'+esc(L.t)+'</b>'+(L.art ? ' · '+esc(L.art) : '')+'<div style="height:8px"></div>'+_parrafos(esc(L.txt))+(L.txt2 ? _parrafos(esc(L.txt2)) : '')+
    '<div style="margin-top:8px;color:var(--acc2)"><b>Clave:</b> '+esc(L.cl)+'</div></div>';
  c.style.display = '';
}
window.verLeyAqui = verLeyAqui;

function openReview(){
  var body=document.getElementById('rev-body'); body.innerHTML='';
  if(!EXAM_LOG.length){
    body.innerHTML='<div style="padding:20px;color:#8b949e;text-align:center">Sin datos de examen</div>';
    show('s-rev'); return;
  }

  // ── Resumen de velocidad ──────────────────────────────────────────
  var tiempos = EXAM_LOG.map(function(e){return e.time||0;}).filter(function(t){return t>0;});
  var avgTime = tiempos.length ? Math.round(tiempos.reduce(function(s,t){return s+t;},0)/tiempos.length) : 0;
  var lentas  = EXAM_LOG.filter(function(e){return e.time>40;});
  var rapidas = EXAM_LOG.filter(function(e){return e.time<=20;});
  var totalSec = tiempos.reduce(function(s,t){return s+t;},0);
  var totalMin = Math.round(totalSec/60*10)/10;

  var resumenVel = '';
  if (avgTime > 0) {
    var velColor = avgTime<=26?'#22c55e':avgTime<=35?'#eab308':'#ef4444';
    var velMsg   = avgTime<=26?'✅ Ritmo excelente — terminarías en <20 min':
                   avgTime<=35?'⚠️ Ritmo aceptable — ajusta para llegar a <20 min':
                   '🐢 Ritmo lento — entrena velocidad con F1 y F2';
    resumenVel =
      '<div style="padding:12px 16px;background:var(--bg2);border-radius:10px;margin-bottom:12px;border-left:3px solid '+velColor+'">'+
      '<div style="font-size:.77rem;font-weight:700;color:'+velColor+'">'+velMsg+'</div>'+
      '<div style="display:flex;gap:16px;margin-top:8px;font-size:.76rem;color:var(--fg3)">'+
      '<span>⏱ Media: <b style="color:var(--fg)">'+avgTime+'s</b>/preg</span>'+
      '<span>⚡ Rápidas ≤20s: <b style="color:#22c55e">'+rapidas.length+'</b></span>'+
      '<span>🐢 Lentas >40s: <b style="color:#ef4444">'+lentas.length+'</b></span>'+
      '<span>📋 Total: <b style="color:var(--fg)">'+totalMin+'min</b></span>'+
      '</div></div>';
  }

  var html = resumenVel;
  EXAM_LOG.forEach(function(entry,i){
    var t = entry.time||0;
    var velColor = t<=20?'#22c55e':t<=35?'#eab308':'#ef4444';
    var velIcon  = t<=20?'⚡':t<=35?'✓':'🐢';
    html += '<div class="rev-item">';
    html += '<div style="display:flex;justify-content:space-between;align-items:flex-start">';
    html += '<div class="rev-q" style="flex:1">'+(entry.ok?'✅':'❌')+' '+(i+1)+'. '+esc(entry.q.bg||'')+'</div>';
    if (t>0) html += '<div style="font-size:.74rem;color:'+velColor+';font-weight:700;margin-left:6px;flex-shrink:0">'+velIcon+' '+t+'s</div>';
    html += '</div>';
    if (entry.q.es) html += '<div class="rev-q-es">'+esc(entry.q.es)+'</div>';
    (entry.q.a||[]).forEach(function(a,ai){
      var isSel=entry.sel.indexOf(ai)>=0, isCorr=entry.cis.indexOf(ai)>=0;
      if(!isSel&&!isCorr) return;
      var cls=isCorr?'ok':'bad';
      var lbl=isCorr&&isSel?'✅':isCorr&&!isSel?'⚠️ (correcta)':'❌ (error)';
      html += '<div class="rev-a '+cls+'">'+lbl+' '+'ABCD'[ai]+'. '+esc(a.t||'')+(a.es?'<br><small>'+esc(a.es)+'</small>':'')+
        (a.i?imgTag(a.i,'max-width:160px;max-height:110px;display:block;margin-top:4px','')+numExp(a):'')+'</div>';
    });
    if (entry.q.explain && esVerificada(entry.q)) html += '<div class="rev-exp">'+esc(entry.q.explain)+
      '<button class="btn-speak-es" onclick="leerExp('+entry.q.id+')">🔊</button></div>';
    // Preg lenta: sugerir práctica
    if (t>40 && entry.q.fase<=2) {
      html += '<div style="font-size:.74rem;color:var(--acc);margin-top:4px">⚡ Esta preg de F'+entry.q.fase+' debería salir en <15s — practica hasta reconocimiento inmediato</div>';
    }
    html += '</div>';
  });

  document.getElementById('rev-body').innerHTML=html;
  show('s-rev');
}

// ── ANALYTICS ─────────────────────────────────
// Dónde estás hoy: nota estimada, español y transferencia.
function _nivel() {
  var est = BRAIN.getSkillEstimate(ALL), de = BRAIN.destete(ALL), tr = BRAIN.indiceTransferencia();
  function caja(c, t, b) { return '<div class="ins '+c+'"><div class="ins-t">'+t+'</div><div class="ins-b">'+b+'</div></div>'; }
  return '<div class="an-sec"><div class="an-t">Dónde estás hoy</div>' +
    caja(est.pts >= 90 ? 'g' : est.pts >= 80 ? 'w' : 'b', 'Nota estimada: ' + est.pts + ' de 97', 'Se aprueba con 87. ' + (est.muestraBase >= 30
      ? 'Lo que no has visto se calcula con tu acierto a la primera: ' + est.base + ' %.' : 'Todavía es poco fiable: lo no visto se cuenta al 50 % hasta que respondas 30 preguntas nuevas (' + est.muestraBase + ' de 30).')) +
    (!de.dominadas ? '' : caja('i', 'En búlgaro, sin ayuda: ' + de.dominadasBG + ' de ' + de.dominadas + ' preguntas sabidas', 'Las demás las aciertas, pero mirando el español. En el examen no lo tendrás.')) +
    (tr.tocados ? caja(tr.incoherentes ? 'w' : 'g', 'Preguntas gemelas: ' + tr.coherentes + ' de ' + tr.tocados + ' grupos bien', 'Mismo texto, otra imagen y otra respuesta. ' +
      (tr.incoherentes ? 'En ' + tr.incoherentes + ' aciertas una y fallas otra: ahí recuerdas el texto, no la regla.' : 'Respondes por la regla, no por el texto.')) : '') + '</div>';
}
function openAnalytics(){
  var body=document.getElementById('an-body');body.innerHTML='';
  var a=AGENTS.getFullAnalysis(ALL);
  if(!a.ready){
    body.innerHTML='<div style="padding:28px 16px;text-align:center;color:#8b949e">Responde unas cuantas preguntas primero.<br><br><button class="cbtn" onclick="EST.seguir()">▶ Estudiar</button></div>';
    show('s-an');return;
  }
  var html=_nivel();
  var sN={1:'Vehículo',2:'Vías',3:'Señales',4:'Normas',5:'Factores',6:'Obligaciones'};
  var sS={},sE={};
  Object.entries(BRAIN.get().seen).forEach(function(e){
    var q=ALL_MAP[+e[0]];if(!q)return;
    var m2=(q.s||'').match(/[0-9]/);var s=m2?m2[0]:'4';
    sS[s]=(sS[s]||0)+1;if(BRAIN.get().err[e[0]])sE[s]=(sE[s]||0)+1;
  });
  html+='<div class="an-sec"><div class="an-t">Rendimiento por sección</div><div class="chart-wrap">';
  [1,2,3,4,5,6].forEach(function(s){
    var n=sS[s]||0;var er=n?Math.round((sE[s]||0)/n*100):0;var ok=100-er;
    var col=!n?'#6e7681':ok>=85?'#22c55e':ok>=65?'#eab308':'#ef4444';
    html+='<div class="bar-row"><div class="bar-lbl">R'+s+' '+sN[s]+'</div>'+
      '<div class="bar-bg"><div class="bar-fill" style="width:'+(n?ok:0)+'%;background:'+col+'"></div></div>'+
      '<div class="bar-val" style="color:'+col+'">'+(n?ok+'%':'-')+'</div></div>';
  });
  html+='</div></div>';
  var exs=BRAIN.get().exams.filter(function(e){return e.max>0;});
  if(exs.length>=2){
    html+='<div class="an-sec"><div class="an-t">Curva de mejora</div><div class="chart-wrap">';
    exs.slice(-8).forEach(function(e,i){
      var pct2=Math.round(e.score/e.max*100);
      var col2=pct2>=90?'#22c55e':pct2>=75?'#eab308':'#ef4444';
      html+='<div class="bar-row"><div class="bar-lbl">Ex.'+(exs.length-Math.min(8,exs.length)+i+1)+'</div>'+
        '<div class="bar-bg"><div class="bar-fill" style="width:'+pct2+'%;background:'+col2+'"></div></div>'+
        '<div class="bar-val" style="color:'+col2+'">'+pct2+'%</div></div>';
    });
    html+='</div></div>';
  }
  var fo=AGENTS.cadena().focos.slice(0,3), cb=BRAIN.getCalib();
  if(fo.length){
    html+='<div class="an-sec"><div class="an-t">Tus puntos flojos</div>';
    fo.forEach(function(x){ html+='<div class="ins w"><div class="ins-b">'+esc(AGENTS.fraseFoco(x))+'</div></div>'; });
    html+='<button class="cbtn" onclick="mod(\'foco\')">🧩 Reforzar el primero</button></div>';
  }
  html+='<div class="an-sec"><div class="an-t">¿Puedes fiarte de tu seguridad?</div>';
  [['sure','✅ Seguro'],['unsure','🤔 Dudo'],['doubt','🎲 Adivino']].forEach(function(k){
    var x=cb[k[0]];
    html+='<div class="ins '+(k[0]==='sure'&&x.pct!==null?(x.pct>=95?'g':x.pct>=85?'w':'b'):'i')+'"><div class="ins-b">'+k[1]+': '+
      (x.pct===null?'faltan datos ('+x.n+' de 5 respuestas)':'aciertas el '+x.pct+'% ('+x.ok+' de '+x.n+')')+'</div></div>';
  });
  html+='</div>';
  html+='<div class="an-sec"><div class="an-t">En detalle</div>';
  (a.insights||[]).forEach(function(ins){
    html+='<div class="ins '+ins.c+'"><div class="ins-t">'+ins.t+'</div><div class="ins-b">'+ins.b+'</div></div>';
  });
  if(!a.insights||!a.insights.length)html+='<div class="ins i"><div class="ins-t">Sin alertas</div><div class="ins-b">Continúa con los repasos.</div></div>';
  html+='</div>';
  if(a.topErrors&&a.topErrors.length){
    html+='<div class="an-sec"><div class="an-t">Las 5 más falladas</div>';
    a.topErrors.forEach(function(e){
      html+='<div class="ins b"><div class="ins-t">ID '+e.id+' \u2014 fallada '+e.n+' veces</div>'+
        '<div class="ins-b">'+esc(e.bg||'')+(e.es?'<br><i>'+esc(e.es)+'</i>':'')+'</div></div>';
    });
    html+='</div>';
  }
  body.innerHTML=html;show('s-an');
}

// ── GLOSARIO ──────────────────────────────────
var _glosAll=[];
function openGlos(){
  _glosAll=[];
  if(typeof VOCAB_DATA!=='undefined')VOCAB_DATA.forEach(function(v){_glosAll.push({bg:v.bg,bg2:'',es:v.es,explain:v.explain});});
  if(typeof GLOS!=='undefined')GLOS.forEach(function(g){_glosAll.push({bg:g[0],bg2:g[1],es:g[2],explain:g[3]||''});});
  _glosAll.sort(function(a,b){return a.bg.localeCompare(b.bg);});
  rendG(_glosAll);document.getElementById('gi').value='';show('s-glos');
}
function rendG(items){
  var c=document.getElementById('glist');c.innerHTML='';
  items.forEach(function(item){
    var d=document.createElement('div');d.className='gitem';
    d.innerHTML='<div class="gterm">'+esc(item.bg)+'</div>'+
      (item.bg2?'<div class="gbg">'+esc(item.bg2)+'</div>':'')+
      '<div class="ges">ES: '+esc(item.es)+'</div>'+
      (item.explain?'<div class="gexp">'+esc(item.explain)+'</div>':'');
    if(item.explain){d.onclick=function(){this.classList.toggle('open');};}
    c.appendChild(d);
  });
}
function filtG(v){
  var lv=v.toLowerCase();
  rendG(_glosAll.filter(function(i){
    return i.bg.toLowerCase().indexOf(lv)>=0||i.es.toLowerCase().indexOf(lv)>=0||(i.explain||'').toLowerCase().indexOf(lv)>=0;
  }));
}


// ── PROGRESO ──────────────────────────────────
function openProg(){rendProg();show('s-prog');}

// ── PODCAST — escuchar mientras caminas ───────────────────────────
function openPodcast() {
  show('s-podcast');
  rendPodcastOptions();
}
window.openPodcast = openPodcast;

function rendPodcastOptions() {
  var el = document.getElementById('pod-options');
  if (!el) return;

  // Listas para podcast
  var opciones = [
    {id:'f1',   label:'🎯 Las que más puntos dan', n:20, desc:'Primero las que aún no has visto'},
    {id:'f2',   label:'🎬 Vídeos',          n:20,  desc:'Primero los que no dominas'},
    {id:'f3',   label:'💎 Las de 3 puntos',     n:40,  desc:'40 de 3 puntos, de todos los temas'},
    {id:'err',  label:'🎯 Mis Errores',        n:15,  desc:'Las que más has fallado'},
    {id:'all',  label:'📚 Banco Completo',     n:100, desc:'Las 100 que más puntos dan'},
    {id:'srs',  label:'📅 Repasos pendientes',     n:25,  desc:'Las que toca repasar hoy'},
  ];

  el.innerHTML = opciones.map(function(op){
    return '<button class="pod-option" onclick="startPodcastMode(\''+op.id+'\')" style="'+
      'display:flex;align-items:center;gap:12px;width:100%;background:var(--bg2);'+
      'border:1px solid var(--bg4);border-radius:10px;padding:14px 16px;'+
      'margin-bottom:8px;cursor:pointer;text-align:left">'+
      '<div style="font-size:1.15rem">'+op.label.split(' ')[0]+'</div>'+
      '<div><div style="font-size:.79rem;font-weight:600;color:var(--fg)">'+op.label.substring(op.label.indexOf(' ')+1)+'</div>'+
      '<div style="font-size:.76rem;color:var(--fg3)">'+op.desc+' ('+op.n+' preg)</div></div>'+
      '</button>';
  }).join('');
}
window.rendPodcastOptions = rendPodcastOptions;

function startPodcastMode(tipo) {
  var pool = [];
  var s = BRAIN.get();

  if (tipo === 'f1') {
    pool = AGENTS.buildFase1(ALL);
  } else if (tipo === 'f2') {
    pool = (typeof VIDS!=='undefined') ? AGENTS.buildVideoCrit(VIDS).slice(0,20) : [];
  } else if (tipo === 'f3') {
    pool = ALL.filter(function(q){ return q.fase===3; })
      .sort(function(a,b){return (b.val||0)-(a.val||0);}).slice(0,40);
  } else if (tipo === 'err') {
    var failIds = Object.entries(s.err||{}).sort(function(a,b){return b[1]-a[1];})
      .slice(0,15).map(function(e){return +e[0];});
    pool = ALL.filter(function(q){return failIds.indexOf(q.id)>=0;});
  } else if (tipo === 'srs') {
    pool = AGENTS.getSRSQueue(ALL).slice(0,25);
  } else {
    pool = ALL.filter(function(q){return !q.v;})
      .sort(function(a,b){return (b.val||0)-(a.val||0);}).slice(0,100);
  }

  if (!pool.length) { toast('Sin preguntas para podcast'); return; }
  // Asegurar que tienen texto
  pool = pool.filter(function(q){ return q.bg||q.es; });
  TTS.startPodcast(pool);
  show('s-podcast');
}
window.startPodcastMode = startPodcastMode;
window.pausePodcast  = function(){ TTS.pausePodcast(); };
window.nextPodcast   = function(){ TTS.nextPodcast(); };
window.prevPodcast   = function(){ TTS.prevPodcast(); };
window.stopPodcast = function(){
  TTS.stopPodcast();
  setTimeout(function(){ show('home'); }, 300);
};


// ── MODO VELOCIDAD PURA ──────────────────────────────────────────
function modoVelocidad() {
  // Banco completo con cronómetro visible — meta <20s/preg
  var pool = BRAIN.shA(ALL.filter(function(q){return !q.v;})
    .sort(function(a,b){return (b.val||0)-(a.val||0);}).slice(0,45));
  begin({
    mode:'velocidad', title:'⚡ Modo velocidad',
    sub:'45 preg • meta <20s/preg • terminar en <15 min',
    qs:pool, explain:false, exam:true, timed:true, timeLimit:1800
  });
}
window.modoVelocidad = modoVelocidad;

// ── TOGGLE AUTO-LEER ─────────────────────────────────────────────
function toggleAutoRead() { TTS.toggleAutoRead(); }

// ── Leyes de prioridad y casos de estudio ─────
var _leyVista = 'leyes';
function _leyLimpio(s) {
  // el TTS espanol no sabe leer cirilico: чл. -> articulo
  return String(s || '').replace(/\u0447\u043b\./g, 'art\u00edculo');
}
function leerLey(tipo, i) {
  var L = (tipo === 'casos' ? CASOS : LEYES)[i];
  if (!L) return;
  var t = L.t + '. ' + (L.art ? L.art + '. ' : '') + L.txt + (L.txt2 ? ' ' + L.txt2 : '') +
          (L.im ? ' ' + L.im.map(function(x){ return 'Pregunta ' + x.q + '. ' + x.a; }).join(' ') : '') +
          ' Clave: ' + L.cl;
  _leerCola([_leyLimpio(t)]);
}
function leerTodo(tipo) {
  var arr = (tipo === 'casos' ? CASOS : LEYES);
  // El sintetizador del navegador se queda mudo con textos largos. Los 24
  // casos juntos pasan de 40.000 caracteres, muy por encima de lo que
  // aguanta. Se trocea en fragmentos y se encadenan.
  var trozos = [];
  arr.forEach(function(L) {
    var t = L.t + '. ' + (L.art ? L.art + '. ' : '') + L.txt + (L.txt2 ? ' ' + L.txt2 : '') +
      (L.im ? ' ' + L.im.map(function(x){ return 'Pregunta ' + x.q + '. ' + x.a; }).join(' ') : '') +
      ' Clave: ' + (L.cl || '');
    t = _leyLimpio(t);
    while (t.length > 700) {
      var corte = t.lastIndexOf('. ', 700);
      if (corte < 200) corte = 700;
      trozos.push(t.slice(0, corte + 1));
      t = t.slice(corte + 1);
    }
    if (t.trim()) trozos.push(t);
    trozos.push('Siguiente.');
  });
  _leerCola(trozos);
}

// Encadena fragmentos y se puede cortar en cualquier momento.
var _colaTTS = null;
function _leerCola(trozos) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  _colaTTS = trozos.slice();
  _pintarBotonParar(true);
  (function siguiente() {
    if (!_colaTTS || !_colaTTS.length) { _colaTTS = null; _pintarBotonParar(false); return; }
    var u = new SpeechSynthesisUtterance(_colaTTS.shift());
    u.lang = 'es-ES'; u.rate = parseFloat(localStorage.getItem('tts_rate') || '1');
    u.onend = siguiente;
    u.onerror = siguiente;
    window.speechSynthesis.speak(u);
  })();
}
function _pintarBotonParar(on) {
  var b = document.getElementById('btn-parar-tts');
  if (b) b.style.display = on ? '' : 'none';
}
function pararLey() {
  _colaTTS = null;
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  _pintarBotonParar(false);
}
window.pararLey = pararLey;
function verLeyes(tipo) {
  _leyVista = tipo;
  var arr = (tipo === 'casos' ? CASOS : LEYES);
  var b1 = document.getElementById('ley-t1'), b2 = document.getElementById('ley-t2');
  if (b1) b1.className = (tipo === 'leyes' ? 'btn-ok' : 'btn-lang');
  if (b2) b2.className = (tipo === 'casos' ? 'btn-ok' : 'btn-lang');
  var pend = [];
  var html = '<div style="display:flex;gap:8px;margin-bottom:10px">' +
    '<button class="sett-btn" style="flex:1;margin-top:0" onclick="leerTodo(\'' + tipo + '\')">\u25b6\ufe0f Escuchar todo</button>' +
    '<button class="sett-btn" style="flex:0 0 auto;width:auto;margin-top:0;background:var(--bg3);color:var(--fg)" onclick="pararLey()">\u23f9\ufe0f</button></div>';
  for (var i = 0; i < arr.length; i++) {
    var L = arr[i];
    html += '<div class="sett-row" id="' + (tipo === 'casos' ? 'caso-' : 'ley-') + L.id + '">' +
      '<div style="display:flex;align-items:flex-start;gap:8px">' +
      '<div style="flex:1"><div class="sett-lbl">' + L.t + '</div>' +
      '<div class="sett-sub" style="margin-bottom:0">' +
      (tipo === 'casos' ? 'Preguntas ' + L.p : L.art) + '</div></div>' +
      '<button class="btn-speak-es" style="flex-shrink:0" onclick="leerLey(\'' + tipo + '\',' + i + ')">\ud83d\udd0a</button></div>' +
      '<details><summary style="margin-top:8px;padding:6px 0;font-size:.78rem;font-weight:700;color:var(--acc);cursor:pointer">Leer</summary>' +
      '<div class="exp-b" style="margin-top:8px">' + _parrafos(L.txt) + (L.txt2 ? _parrafos(L.txt2) : '') + '</div>' +
      '<div class="exp-b" style="margin-top:8px;color:var(--acc2)"><b>Clave:</b> ' + L.cl + '</div>';
    if (L.im) {
      for (var j = 0; j < L.im.length; j++) {
        var im = L.im[j];
        pend.push({ el: 'leyimg-' + i + '-' + j, id: im.f });
        html += '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bg4)">' +
          '<div class="sett-sub" style="margin-bottom:4px">Pregunta ' + im.q + '</div>' +
          '<img class="leyimg" id="leyimg-' + i + '-' + j + '" alt="">' +
          '<div class="exp-b" style="margin-top:6px">' + im.a + '</div></div>';
      }
    }
    {
      var leida = BRAIN.leyLeida(L.id);
      var d = BRAIN.diasDesdeLey(L.id);
      html += '<button class="sett-btn" style="margin-top:10px;width:100%;' +
        (leida ? 'background:var(--bg3);color:var(--fg3)' : 'background:#166534;color:#fff') +
        '" onclick="leyEstudiada(\'' + L.id + '\')">' +
        (leida ? '\u2705 Estudiada hace ' + d + (d===1?' d\u00eda':' d\u00edas') + ' \u00b7 volver a marcar'
               : '\u2705 Ya la he estudiado') + '</button>';
      // los tipos de pregunta que resuelve esta ley
      html += (typeof TIPOS !== 'undefined' ? TIPOS : []).filter(function(t){ return t.ley === L.id; }).map(function(t){
        return '<button class="sett-btn" style="margin-top:6px;width:100%;background:var(--bg3);color:var(--fg)" onclick="mod(\'fam_' + t.id + '\')">\ud83c\udfaf Practicar: ' + esc(t.t) + ' (' + t.ids.length + ')</button>';
      }).join('');
    }
    html += '</details></div>';
  }
  html += '<div style="height:70px"></div>';
  var body = document.getElementById('leyes-body');
  if (body) body.innerHTML = html;
  for (var k = 0; k < pend.length; k++) {
    var el = document.getElementById(pend[k].el);
    if (el && window.loadImg) loadImg(el, pend[k].id);
  }
}
function openLeyes() { show('s-leyes'); verLeyes(_leyVista); }

// Abre la seccion Leyes directamente en un caso y lo desplaza a la vista.
function abrirLey(id) {
  // Sirve para las dos cosas: un caso (una escena) o una ley (el
  // principio). Llega un id y aquí se decide en qué pestaña
  // está, en vez de obligarle a saberlo.
  var esLey = (typeof LEYES !== 'undefined') &&
    LEYES.some(function(l){ return l.id === id; });
  show('s-leyes');
  verLeyes(esLey ? 'leyes' : 'casos');
  setTimeout(function(){
    var el = document.getElementById((esLey ? 'ley-' : 'caso-') + id);
    if (el) {
      var dt = el.querySelector('details'); if (dt) dt.open = true;
      el.scrollIntoView({behavior:'smooth', block:'start'});
      el.style.borderColor = 'var(--acc)';
    }
  }, 150);
}
window.abrirLey = abrirLey;

// Marca la ley como estudiada y cierra el bloque del plan de hoy.
function leyEstudiada(id) {
  BRAIN.marcarLeyLeida(id);
  toast('📖 Marcada como estudiada');
  var esLey = (typeof LEYES !== 'undefined') &&
    LEYES.some(function(l){ return l.id === id; });
  verLeyes(esLey ? 'leyes' : 'casos');
}
window.leyEstudiada = leyEstudiada;
function openAjustes() { show('s-sett'); actualizarBotonInstalar(); estadoOffline(); estadoVideos(); infoCopia(); }
window.openAjustes = openAjustes;
window.openLeyes = openLeyes;
window.verLeyes  = verLeyes;
window.leerLey   = leerLey;
window.leerTodo  = leerTodo;
window.pararLey  = pararLey;
window.toggleAutoRead = toggleAutoRead;

// ── BÚSQUEDA DE PREGUNTA ──────────────────────────────────────────
function openSearch() {
  show('s-search');
  setTimeout(function(){ var inp=document.getElementById('search-inp'); if(inp) inp.focus(); }, 200);
}

function doSearch() {
  var inp = document.getElementById('search-inp');
  var q = (inp ? inp.value : '').trim().toLowerCase();
  var res = document.getElementById('search-results');
  if (!q || q.length < 2) { if(res) res.innerHTML='<div style="color:#8b949e;padding:12px 0">Escribe al menos 2 caracteres</div>'; return; }

  var found = ALL.filter(function(item){
    var bg = (item.bg||item.t||'').toLowerCase();
    var es = (item.es||'').toLowerCase();
    return bg.includes(q) || es.includes(q);
  }).slice(0, 30);

  if (!res) return;
  if (!found.length) { res.innerHTML='<div style="color:#8b949e;padding:12px 0">Sin resultados para "'+esc(q)+'"</div>'; return; }

  res.innerHTML = '<div style="color:#8b949e;font-size:.76rem;margin-bottom:8px">'+found.length+' resultado'+(found.length>1?'s':'')+'</div>' +
    found.map(function(item){
      var es = (item.es||'').substring(0,80);
      var bg = (item.bg||'').substring(0,60);
      return '<div class="search-result" onclick="launchSearch('+item.id+')" style="padding:10px;margin-bottom:6px;background:var(--bg2);border-radius:8px;cursor:pointer;border-left:3px solid '+((item.p||1)===3?'#f97316':'var(--bg4)')+'">'+
        '<div style="font-size:.77rem;font-weight:600;color:var(--fg)">'+esc(es||bg)+'</div>'+
        '<div style="font-size:.74rem;color:#8b949e;margin-top:2px">'+(item.p||1)+'pt • '+(item.s||'')+'</div>'+
        '</div>';
    }).join('');
}
window.doSearch = doSearch;

function launchSearch(id) {
  var q = ALL.find(function(item){return item.id===id;});
  if (!q) return;
  window._searchResults = [q];
  mod('search');
}
window.launchSearch = launchSearch;


// ── PRE-CACHEAR IMÁGENES OFFLINE ──────────────────────────────────
function _urlImg(id) {
  var u = _fuentesImg(id)[0];
  return u.indexOf('http') === 0 ? u : new URL(u, location.href).href;
}
function _urlsImagenes() {
  var urls = {};
  (typeof ALL !== 'undefined' ? ALL : []).concat(typeof VIDS !== 'undefined' ? VIDS : []).forEach(function(q){
    if (q.i) urls[_urlImg(q.i)] = 1;
    (q.a || []).forEach(function(a){ if (a.i) urls[_urlImg(a.i)] = 1; });
    if (q.v) urls[new URL('vidjpg/' + q.id + '.jpg', location.href).href] = 1;
  });
  (typeof CASOS !== 'undefined' ? CASOS : []).forEach(function(c){
    (c.im || []).forEach(function(m){ if (m.f) urls[_urlImg(m.f)] = 1; });
  });
  return Object.keys(urls);
}
// Cuenta lo que está guardado DE VERDAD en el teléfono, no lo que se pidió.
function estadoOffline() {
  var info = document.getElementById('cache-info');
  if (!info || !window.caches) return Promise.resolve(null);
  var urls = _urlsImagenes();
  return caches.open('avtoizpit-img').then(function(c){ return c.keys(); }).then(function(ks){
    var hay = {}; ks.forEach(function(r){ hay[r.url] = 1; });
    var n = urls.filter(function(u){ return hay[u]; }).length;
    info.textContent = (n === urls.length ? '✅ ' : '⚠️ ') + n + ' de ' + urls.length +
      ' imágenes guardadas en este teléfono para usarlas sin conexión.';
    return { n: n, total: urls.length };
  }).catch(function(){ return null; });
}
window.estadoOffline = estadoOffline;

// Los fotogramas de vídeo son del propio sitio, así que no pasan por el
// mensaje al service worker: se piden con un fetch normal y es el propio
// worker, en su rama de estáticos, quien los guarda en cache-first.

function _pedirCache(urls, btn, etiqueta, cb) {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    var ch = new MessageChannel();
    ch.port1.onmessage = function(e){ cb(e.data && e.data.cached || 0); };
    navigator.serviceWorker.controller.postMessage({type:'CACHE_IMAGES', urls:urls}, [ch.port2]);
  } else {
    // sin service worker aún: se piden a mano, que también las guarda
    var n = 0;
    Promise.allSettled(urls.map(function(u){
      return fetch(u).then(function(r){ if (r && r.ok) n++; });
    })).then(function(){ cb(n); });
  }
}

// TODAS las imágenes del banco, no solo las cien más frecuentes. Sin esto
// el offline se queda a medias: en cuanto sale una escena que no cacheaste,
// te quedas sin dibujo justo en las preguntas que más valen.
function preCacheImages() {
  var btn = document.getElementById('cache-btn');
  var urls = _urlsImagenes();
  if (btn) { btn.textContent = '⏳ Guardando ' + urls.length + ' imágenes...'; btn.disabled = true; }
  _pedirCache(urls, btn, 'imágenes', function(){
    estadoOffline().then(function(e){
      if (btn) { btn.disabled = false; btn.textContent = e && e.n === e.total ? '✅ Imágenes guardadas' : '⬇️ Reintentar las que faltan'; }
      if (e) toast('Sin conexión: ' + e.n + ' de ' + e.total + ' imágenes');
    });
  });
}
window.preCacheImages = preCacheImages;


// ── DIAGNÓSTICO DE OFFLINE ────────────────────────────────────────
// Antes de decidir nada conviene saber qué permite ESTE teléfono, no lo
// que yo suponga. Esto lo pregunta al navegador y lo enseña tal cual:
//   · si existe la API que permitiría leer una carpeta directamente;
//   · si el almacenamiento es persistente (si no, se puede borrar solo);
//   · cuánto hay guardado y cuánto queda;
//   · cuántos archivos hay realmente en la caché de imágenes y vídeos.
function diagnosticoOffline() {
  var cont = document.getElementById('diag-offline');
  if (!cont) return;
  cont.innerHTML = 'Consultando al navegador...';
  var lineas = [];

  lineas.push((typeof window.showDirectoryPicker === 'function'
    ? '✅ Lectura directa de carpetas: DISPONIBLE'
    : '❌ Lectura directa de carpetas: no disponible en este navegador') +
    ' — es la única forma de que la app abra la carpeta del teléfono cada vez, sin copiar nada.');

  var tareas = [];

  tareas.push(
    (navigator.storage && navigator.storage.persisted
      ? navigator.storage.persisted() : Promise.resolve(null)
    ).then(function(p){
      lineas.push(p === null ? '· Persistencia: el navegador no informa'
        : (p ? '✅ Almacenamiento persistente: SÍ (no se borra solo)'
             : '⚠️ Almacenamiento persistente: NO. El sistema puede borrar lo guardado si le falta espacio; pulsa Importar para volver a pedirlo.'));
    }).catch(function(){}));

  tareas.push(
    (navigator.storage && navigator.storage.estimate
      ? navigator.storage.estimate() : Promise.resolve(null)
    ).then(function(e){
      if (!e) return;
      var mb = function(n){ return Math.round((n||0)/1048576) + ' MB'; };
      lineas.push('· Guardado: ' + mb(e.usage) + ' de ' + mb(e.quota) + ' disponibles');
    }).catch(function(){}));

  tareas.push(caches.open('avtoizpit-img').then(function(c){
    return c.keys().then(function(ks){
      var img = ks.filter(function(r){ return /\.(png|jpe?g)/i.test(r.url); }).length;
      var vid = ks.filter(function(r){ return /\.mp4/i.test(r.url); }).length;
      lineas.push('· En la caché: ' + img + ' imágenes y ' + vid + ' vídeos');
    });
  }).catch(function(){ lineas.push('· No pude leer la caché de imágenes'); }));

  Promise.all(tareas).then(function(){
    cont.innerHTML = lineas.map(function(l){
      return '<div style="margin-bottom:6px;line-height:1.45">' + esc(l) + '</div>';
    }).join('');
  });
}
window.diagnosticoOffline = diagnosticoOffline;

// ── COPIA DE SEGURIDAD DEL PROGRESO ───────────────────────────────
// Todo lo que llevas estudiado vive en el almacenamiento del navegador,
// y ese almacenamiento va atado a la DIRECCIÓN desde la que abres la
// app. Cambiar de dirección —de github.io a una copia local, o a otro
// móvil— significa empezar de cero, y borrar los datos de Chrome también.
// Con esto el progreso deja de estar atrapado: sale a un fichero y entra
// donde haga falta.
// Lo que se guarda: todo menos la contraseña antigua y la fecha de la copia.
function _copiaProgreso() {
  BRAIN.saveNow();                                  // que no falten las últimas respuestas
  var datos = { app: 'avtoizpit-pro', fecha: new Date().toISOString(), claves: {} };
  for (var i = 0; i < localStorage.length; i++) {
    var k = localStorage.key(i);
    if (['app_pw', 'pw_session', 'copia', 'claude_api_key'].indexOf(k) < 0) datos.claves[k] = localStorage.getItem(k);
  }
  return { texto: JSON.stringify(datos), nombre: 'progreso-avtoizpit-' + datos.fecha.slice(0, 10) };
}
function _copiaHecha() {
  localStorage.setItem('copia', String(Date.now()));
  EST.portada(); infoCopia();
}
function diasSinCopia() {                           // null: nunca se ha hecho
  var t = +localStorage.getItem('copia');
  return t ? Math.floor((Date.now() - t) / 86400000) : null;
}
function infoCopia() {
  var c = document.getElementById('copia-info'), b = document.getElementById('btn-compartir'), d = diasSinCopia();
  if (c) c.textContent = d === null ? '⚠️ Todavía no has guardado ninguna copia.' : 'Última copia: ' + (d === 0 ? 'hoy.' : 'hace ' + d + (d === 1 ? ' día.' : ' días.'));
  if (b) b.style.display = _archivoCopia() ? '' : 'none';
}
function exportarProgreso() {
  try {
    var c = _copiaProgreso(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([c.texto], { type: 'application/json' }));
    a.download = c.nombre + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 5000);
    _copiaHecha();
    toast('💾 Copia enviada a Descargas');
  } catch (e) { toast('No se pudo guardar: ' + e.message); }
}
window.exportarProgreso = exportarProgreso;

// El archivo que el teléfono acepte compartir: .json si puede y, si no, .txt.
function _archivoCopia(c) {
  if (!navigator.canShare || !navigator.share) return null;
  var t = c ? c.texto : '{}', n = c ? c.nombre : 'x', f = null;
  [['.json', 'application/json'], ['.txt', 'text/plain']].some(function(x) {
    var y = new File([t], n + x[0], { type: x[1] });
    try { if (navigator.canShare({ files: [y] })) f = y; } catch (e) {}
    return !!f;
  });
  return f;
}
function compartirProgreso() {
  var f = _archivoCopia(_copiaProgreso());
  if (!f) { exportarProgreso(); return Promise.resolve(); }
  return navigator.share({ files: [f], title: 'Copia de mi progreso' })
    .then(function(){ _copiaHecha(); toast('📤 Copia enviada'); })
    .catch(function(e){ if (e.name !== 'AbortError') toast('No se pudo enviar. Usa «Guardar copia en el móvil».'); });
}
window.compartirProgreso = compartirProgreso;

function abrirImportProgreso() {
  var inp = document.getElementById('imp-prog');
  if (inp) { inp.value = ''; inp.click(); }
}
window.abrirImportProgreso = abrirImportProgreso;

function importarProgreso(inp) {
  var f = (inp.files || [])[0];
  if (!f) return;
  var lector = new FileReader();
  lector.onload = function(){
    var datos;
    try { datos = JSON.parse(lector.result); } catch (e) { toast('El fichero no es válido'); return; }
    if (!datos || datos.app !== 'avtoizpit-pro' || !datos.claves) { toast('Ese fichero no es un progreso de esta app'); return; }
    if (!confirm('Esto reemplaza el progreso actual de este dispositivo por el del fichero (' +
        (datos.fecha || '').slice(0,10) + '). ¿Seguir?')) return;
    try {
      BRAIN.saveNow(); JUEGO_UI.soltar(); S = null; // nada pendiente que pise lo restaurado al salir
      ['estudio', 'palabras', 'juego', 'juego_vida', 'juego_medias', 'simulacro'].forEach(function(k){ localStorage.removeItem(k); });
      Object.keys(datos.claves).forEach(function(k){ localStorage.setItem(k, datos.claves[k]); });
      location.reload();
    } catch (e) { toast('No se pudo restaurar: ' + e.message); }
  };
  lector.readAsText(f);
}
window.importarProgreso = importarProgreso;

// ═══════════════════════════════════════════════════════════════════
// TTS ENGINE — Motor bilingüe BG+ES
// Modos: manual (botón), auto-leer (toggle), podcast (solo escuchar)
// ═══════════════════════════════════════════════════════════════════

var TTS = (function() {
  var _speed_bg = parseFloat(localStorage.getItem('tts_speed')||'0.85');
  var _speed_es = parseFloat(localStorage.getItem('tts_speed_es')||'0.9');
  var _autoRead  = localStorage.getItem('tts_auto')==='1';
  var _voices    = [];
  var _voiceBG   = null;
  var _voiceES   = null;
  var _queue     = [];
  var _speaking  = false;
  var _podcastActive = false;
  var _podcastIdx    = 0;
  var _podcastList   = [];

  function init() {
    if (!window.speechSynthesis) return;
    function loadVoices() {
      _voices = window.speechSynthesis.getVoices();
      _voiceBG = _voices.find(function(v){return v.lang.startsWith('bg');}) || null;
      _voiceES = _voices.find(function(v){return v.lang.startsWith('es')&&!v.lang.includes('US');}) ||
                 _voices.find(function(v){return v.lang.startsWith('es');}) || null;
    }
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function _utter(text, lang, rate, onEnd) {
    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang || 'bg-BG';
    u.rate = rate || 0.85;
    var voice = lang && lang.startsWith('es') ? _voiceES : _voiceBG;
    if (voice) u.voice = voice;
    u.onend = onEnd || null;
    u.onerror = function() { if (onEnd) onEnd(); };
    window.speechSynthesis.speak(u);
  }

  // Leer texto en búlgaro
  function speakBG(text) {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    _utter(text, 'bg-BG', _speed_bg);
  }

  // Leer texto en español
  function speakES(text) {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    _utter(text, 'es-ES', _speed_es);
  }

  // Leer secuencia: [{text, lang}] en orden
  function speakSequence(items, onDone) {
    if (!window.speechSynthesis || !items || !items.length) { if(onDone)onDone(); return; }
    window.speechSynthesis.cancel();
    var i = 0;
    function next() {
      if (i >= items.length) { if(onDone)onDone(); return; }
      var item = items[i++];
      var pause = item.pause || 0;
      if (pause > 0) {
        setTimeout(function(){ _utter(item.text, item.lang||'bg-BG', item.rate||_speed_bg, next); }, pause);
      } else {
        _utter(item.text, item.lang||'bg-BG', item.rate||_speed_bg, next);
      }
    }
    next();
  }

  // Auto-leer pregunta cuando aparece (modo interactivo)
  function autoReadQuestion(q) {
    if (!_autoRead || !q) return;
    if (!window.speechSynthesis) return;
    try { window.speechSynthesis.cancel(); } catch(e){}
    setTimeout(function(){
      if (!_autoRead) return;
      // BG primero
      if (q.bg) {
        var u1 = new SpeechSynthesisUtterance(q.bg);
        u1.lang = 'bg-BG'; u1.rate = _speed_bg;
        if (_voiceBG) u1.voice = _voiceBG;
        u1.onend = function(){
          if (!_autoRead || !q.es) return;
          setTimeout(function(){
            var u2 = new SpeechSynthesisUtterance(q.es);
            u2.lang = 'es-ES'; u2.rate = _speed_es;
            if (_voiceES) u2.voice = _voiceES;
            try { window.speechSynthesis.speak(u2); } catch(e){}
          }, 400);
        };
        try { window.speechSynthesis.speak(u1); } catch(e){}
      } else if (q.es) {
        var u = new SpeechSynthesisUtterance(q.es);
        u.lang = 'es-ES'; u.rate = _speed_es;
        if (_voiceES) u.voice = _voiceES;
        try { window.speechSynthesis.speak(u); } catch(e){}
      }
    }, 300);
  }

  var _podcastActive = false; // kept for compat

  // ── MODO PODCAST ──────────────────────────────────────────────────
  // Android no soporta pause/resume de SpeechSynthesis correctamente.
  // Estrategia: guardamos posición exacta (pregunta + item dentro de la pregunta)
  // Al pausar: cancel() + guardar posición
  // Al continuar: relanzar desde la posición guardada
  // Al stop: cancel() + limpiar todo

  var _pod = {
    active:  false,
    paused:  false,
    idx:     0,      // índice de pregunta actual
    itemIdx: 0,      // índice de item dentro de la pregunta actual
    list:    [],
    items:   [],     // items de la pregunta actual (para reanudar desde itemIdx)
    timer:   null
  };

  function _podCancel() {
    if (_pod.timer) { clearTimeout(_pod.timer); _pod.timer = null; }
    try { window.speechSynthesis.cancel(); } catch(e){}
  }

  function _hardStop() {
    _pod.active = false;
    _pod.paused = false;
    _podcastActive = false;
    _pod.items = [];
    _pod.itemIdx = 0;
    _podCancel();
  }

  function startPodcast(questions) {
    if (!questions || !questions.length) { toast('Sin preguntas'); return; }
    _hardStop();
    _pod.active = true;
    _podcastActive = true;
    _pod.paused = false;
    _pod.idx = 0;
    _pod.list = questions.filter(function(q){ return q.bg||q.es; });
    _showPodcastUI(true);
    _pod.timer = setTimeout(_playQuestion, 300);
  }

  function _buildItems(q, qIdx, total) {
    var items = [];
    var correctAs = (q.a||[]).filter(function(a){return a.ok;});
    items.push({text:'Pregunta '+(qIdx+1)+' de '+total, lang:'es-ES', rate:_speed_es});
    if (q.bg) items.push({text:q.bg, lang:'bg-BG', rate:_speed_bg});
    if (q.es) items.push({text:q.es, lang:'es-ES', rate:_speed_es});
    items.push({text:'La respuesta correcta es:', lang:'es-ES', rate:_speed_es});
    correctAs.forEach(function(a){
      if (a.t)  items.push({text:a.t,  lang:'bg-BG', rate:_speed_bg});
      if (a.es) items.push({text:a.es, lang:'es-ES', rate:_speed_es});
    });
    if (q.explain) {
      var exp = q.explain.replace(/[⚠️🔥⚡📍✅❌💎🎯📋🎬]/g,'').trim();
      items.push({text:'Explicación.', lang:'es-ES', rate:_speed_es});
      items.push({text:exp, lang:'es-ES', rate:_speed_es});
    }
    return items.filter(function(it){ return it.text && it.text.trim().length > 1; });
  }

  function _playQuestion() {
    if (!_pod.active || _pod.paused) return;
    if (_pod.idx >= _pod.list.length) {
      _hardStop();
      _showPodcastUI(false);
      toast('🎧 Podcast completado');
      return;
    }
    _updatePodcastUI();
    _pod.items = _buildItems(_pod.list[_pod.idx], _pod.idx, _pod.list.length);
    _pod.itemIdx = 0;
    _playItem();
  }

  function _playItem() {
    if (!_pod.active || _pod.paused) return;
    if (_pod.itemIdx >= _pod.items.length) {
      // Pregunta terminada — pasar a la siguiente
      _pod.idx++;
      _pod.items = [];
      _pod.itemIdx = 0;
      _pod.timer = setTimeout(_playQuestion, 900);
      return;
    }
    var item = _pod.items[_pod.itemIdx];
    var u = new SpeechSynthesisUtterance(item.text);
    u.lang  = item.lang || 'bg-BG';
    u.rate  = item.rate || _speed_bg;
    var voice = (item.lang||'').startsWith('es') ? _voiceES : _voiceBG;
    if (voice) u.voice = voice;
    u.onend = function(){
      if (!_pod.active || _pod.paused) return; // pausa o stop en medio
      _pod.itemIdx++;
      _pod.timer = setTimeout(_playItem, 350);
    };
    u.onerror = function(){
      if (!_pod.active) return;
      _pod.itemIdx++;
      _pod.timer = setTimeout(_playItem, 200);
    };
    try { window.speechSynthesis.speak(u); } catch(e){
      _pod.itemIdx++;
      _pod.timer = setTimeout(_playItem, 200);
    }
  }

  function pausePodcast() {
    if (!_pod.active) return;
    if (_pod.paused) {
      // CONTINUAR
      _pod.paused = false;
      var btn = document.getElementById('pod-play');
      if (btn) btn.textContent = '⏸ Pausar';
      // Android: cancel() primero para limpiar estado bloqueado, luego relanzar
      try { window.speechSynthesis.cancel(); } catch(e){}
      setTimeout(function(){
        if (!_pod.active || _pod.paused) return;
        if (_pod.items && _pod.items.length > 0 && _pod.itemIdx < _pod.items.length) {
          _playItem();
        } else {
          _playQuestion();
        }
      }, 500);
    } else {
      // PAUSAR
      _pod.paused = true;
      _podCancel();
      var btn = document.getElementById('pod-play');
      if (btn) btn.textContent = '▶ Continuar';
    }
  }

  function nextPodcast() {
    _podCancel();
    _pod.paused = false;
    _pod.idx = Math.min(_pod.idx+1, _pod.list.length-1);
    _pod.items = [];
    _pod.itemIdx = 0;
    _pod.timer = setTimeout(_playQuestion, 300);
  }

  function prevPodcast() {
    _podCancel();
    _pod.paused = false;
    _pod.idx = Math.max(_pod.idx-1, 0);
    _pod.items = [];
    _pod.itemIdx = 0;
    _pod.timer = setTimeout(_playQuestion, 300);
  }

  function stopPodcast() {
    _hardStop();
    _showPodcastUI(false);
  }

  function _showPodcastUI(visible) {
    var panel = document.getElementById('pod-panel');
    if (panel) panel.style.display = visible ? 'flex' : 'none';
  }

  function _updatePodcastUI() {
    var lbl = document.getElementById('pod-lbl');
    if (lbl) lbl.textContent = 'Preg '+(_pod.idx+1)+'/'+_pod.list.length;
    var btn = document.getElementById('pod-play');
    if (btn) btn.textContent = '⏸ Pausar';
  }

  function isPodcastActive() { return _pod.active; }

  function toggleAutoRead() {
    _autoRead = !_autoRead;
    localStorage.setItem('tts_auto', _autoRead?'1':'0');
    var btn = document.getElementById('btn-auto-read');
    if (btn) btn.textContent = _autoRead ? '🔊 Auto: ON' : '🔇 Auto: OFF';
    btn && (btn.style.background = _autoRead ? 'rgba(249,115,22,.2)' : '');
    toast(_autoRead ? '🔊 Auto-leer activado' : '🔇 Auto-leer desactivado');
  }

  function setSpeedBG(s) { _speed_bg=s; localStorage.setItem('tts_speed',s); }
  function setSpeedES(s) { _speed_es=s; localStorage.setItem('tts_speed_es',s); }
  function isAutoRead() { return _autoRead; }

  init();

  return {
    speakBG, speakES, speakSequence,
    autoReadQuestion,
    startPodcast, pausePodcast, nextPodcast, prevPodcast, stopPodcast,
    toggleAutoRead, setSpeedBG, setSpeedES,
    isAutoRead, isPodcastActive
  };
})();

// Compatibilidad con código existente
function speak(t) { TTS.speakBG(t); }
function speakES(t) { TTS.speakES(t); }
window.speak = speak;
window.speakES = speakES;
window.TTS = TTS;

// ── TOGGLE TEMA CLARO/OSCURO ──────────────────────────────────────
var _theme = localStorage.getItem('theme') || 'dark';
function applyTheme(t) {
  _theme = t;
  localStorage.setItem('theme', t);
  document.documentElement.setAttribute('data-theme', t);
  var btn = document.getElementById('theme-btn');
  if (btn) btn.textContent = t==='dark' ? '☀️ Claro' : '🌙 Oscuro';
}
function toggleTheme() { applyTheme(_theme==='dark'?'light':'dark'); }
window.toggleTheme = toggleTheme;
function rendProg(){
  var s=BRAIN.get();
  var m=BRAIN.getMetrics();

  // ── Racha ────────────────────────────────────────────────────────
  document.getElementById('stn').textContent=s.streak||0;

  // ── CALENDARIO MEJORADO (90 días, con actividad por día) ──────────
  var cal=document.getElementById('cal');
  cal.innerHTML='<div class="cal-months" id="cal-months"></div>';
  var grid=document.createElement('div');
  grid.className='cal-grid';
  var today=new Date();
  var monthLabels=document.getElementById('cal-months')||document.createElement('div');
  var lastMonth=-1;
  var monthsHtml='';

  for(var d=89;d>=0;d--){
    var dt=new Date(today);dt.setDate(dt.getDate()-d);
    var key=dt.toDateString();
    var n=s.cal[key]||0;
    // Ver sesiones de ese día para tooltip detallado
    var daySessions=(s.sessions||[]).filter(function(ss){return ss.date===key;});
    var modes=[...new Set(daySessions.map(function(ss){return ss.mode;}))].join(', ');

    // Etiqueta de mes (cada vez que cambia)
    if(dt.getMonth()!==lastMonth){
      lastMonth=dt.getMonth();
      monthsHtml+='<span style="grid-column:'+(90-d)+'">'+dt.toLocaleDateString('es',{month:'short'})+'</span>';
    }

    var div=document.createElement('div');
    div.className='cal-day'+(n>=20?' d4':n>=10?' d3':n>=5?' d2':n>=1?' d1':'');
    var dayStr=dt.toLocaleDateString('es',{weekday:'short',month:'short',day:'numeric'});
    div.title=dayStr+': '+(n?n+' preg'+(modes?' ('+modes+')':''):'sin actividad');
    // Marcar hoy
    if(d===0) div.style.outline='2px solid #f97316';
    grid.appendChild(div);
  }
  cal.appendChild(grid);

  // ── GRÁFICO DE PUNTUACIÓN EN EL TIEMPO ───────────────────────────
  var chartEl=document.getElementById('score-chart');
  if(chartEl){
    var history=(s.scoreHistory||[]).slice(-20);
    if(history.length>=2){
      var maxPct=100, minPct=50;
      var W=chartEl.offsetWidth||300, H=120;
      chartEl.innerHTML='';
      var svg='<svg width="100%" height="'+H+'" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">';

      // Líneas de referencia
      svg+='<line x1="0" y1="'+Math.round((1-(90-minPct)/(maxPct-minPct))*H)+'" x2="'+W+'" y2="'+Math.round((1-(90-minPct)/(maxPct-minPct))*H)+'" stroke="#22c55e" stroke-width="1" stroke-dasharray="4,4" opacity="0.4"/>';
      svg+='<text x="4" y="'+Math.round((1-(90-minPct)/(maxPct-minPct))*H-3)+'" fill="#22c55e" font-size="9" opacity="0.7">90%</text>';

      // Línea de puntuación
      var pts=history.map(function(h,i){
        var x=Math.round(i/(history.length-1)*(W-20)+10);
        var y=Math.round((1-(Math.max(minPct,h.pct)-minPct)/(maxPct-minPct))*(H-20)+10);
        return {x:x,y:y,pct:h.pct,date:h.date,mode:h.mode};
      });

      // Área rellena
      var pathD='M '+pts[0].x+' '+H+' L '+pts[0].x+' '+pts[0].y;
      pts.forEach(function(p){pathD+=' L '+p.x+' '+p.y;});
      pathD+=' L '+pts[pts.length-1].x+' '+H+' Z';
      svg+='<path d="'+pathD+'" fill="rgba(249,115,22,0.1)"/>';

      // Línea
      var lineD='M '+pts[0].x+' '+pts[0].y;
      pts.forEach(function(p){lineD+=' L '+p.x+' '+p.y;});
      svg+='<path d="'+lineD+'" fill="none" stroke="#f97316" stroke-width="2"/>';

      // Puntos
      pts.forEach(function(p){
        var col=p.pct>=90?'#22c55e':p.pct>=75?'#eab308':'#ef4444';
        svg+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="'+col+'" stroke="#0d1117" stroke-width="2"/>';
        svg+='<title>'+p.date+' — '+p.pct+'% ('+p.mode+')</title>';
      });

      // Último valor
      var last=pts[pts.length-1];
      svg+='<text x="'+(last.x>W-30?last.x-22:last.x+6)+'" y="'+(last.y>10?last.y-6:last.y+14)+'" fill="#f97316" font-size="10" font-weight="bold">'+last.pct+'%</text>';

      svg+='</svg>';
      chartEl.innerHTML=svg;
    } else {
      chartEl.innerHTML='<div style="color:#8b949e;font-size:.76rem;text-align:center;padding:40px 0">Haz al menos 2 simulacros para ver el gráfico</div>';
    }
  }

  // ── ESTADÍSTICAS POR HORA ─────────────────────────────────────────
  var hourEl=document.getElementById('hour-stats');
  if(hourEl){
    var hs=s.hourStats||{};
    var hourData=[];
    for(var h=0;h<24;h++){
      if(hs[h]&&hs[h].total>=5){
        hourData.push({h:h,rate:Math.round(hs[h].ok/hs[h].total*100),total:hs[h].total});
      }
    }
    if(hourData.length>=2){
      var best=hourData.reduce(function(a,b){return b.rate>a.rate?b:a;});
      var html='<div style="margin-bottom:8px;font-size:.76rem;color:var(--fg3)">Tu mejor hora: <span style="color:#f97316;font-weight:700">'+best.h+'h-'+(best.h+1)+'h ('+best.rate+'% acierto)</span></div>';
      html+='<div class="hour-bars">';
      hourData.forEach(function(d){
        var col=d.rate>=85?'#22c55e':d.rate>=70?'#eab308':'#ef4444';
        html+='<div class="hour-bar-wrap" title="'+d.h+'h: '+d.rate+'% ('+d.total+' preg)">'+
          '<div class="hour-bar" style="height:'+Math.round(d.rate*0.6)+'px;background:'+col+'"></div>'+
          '<div class="hour-lbl">'+d.h+'h</div></div>';
      });
      html+='</div>';
      hourEl.innerHTML=html;
    } else {
      hourEl.innerHTML='<div style="color:#8b949e;font-size:.76rem;text-align:center;padding:12px 0">Estudia en distintas horas para ver cuándo rindes mejor</div>';
    }
  }

  // ── PROGRESO POR MÓDULO ──────────────────────────────────────────
  var pm=document.getElementById('pp-mods');if(pm){pm.innerHTML='';
  var mods=[];
  if(typeof TRAPS!=='undefined')  mods.push([TRAPS,'Trampas']);
  if(typeof PTS3!=='undefined')   mods.push([PTS3,'3 Pts']);
  if(typeof MULTI!=='undefined')  mods.push([MULTI,'Multi']);
  if(typeof VIDS!=='undefined')   mods.push([VIDS,'Vídeos']);
  if(typeof ALL!=='undefined')    mods.push([ALL,'Todo']);
  mods.forEach(function(item){
    var arr=item[0],n=item[1];
    var seen3=arr.filter(function(q){return s.seen[q.id];}).length;
    var pct=arr.length?Math.min(100,Math.round(seen3/arr.length*100)):0;
    pm.innerHTML+='<div class="pr"><div class="prl">'+n+'</div><div class="pm"><div class="pmf" style="width:'+pct+'%"></div></div><div class="prp">'+pct+'%</div></div>';
  });}

  // ── HISTORIAL DE SIMULACROS (con realExams) ───────────────────────
  var pe=document.getElementById('pp-ex');
  if(pe){
    // Combinar exams y realExams
    var allExams=[].concat(
      (s.exams||[]).map(function(e){return {date:e.date,label:e.mode||'Simulacro',score:e.score,max:e.max,pct:Math.round(e.score/e.max*100)};})
    ).concat(
      (s.realExams||[]).map(function(e){return {date:e.date,label:'Real',score:e.pts,max:e.maxPts,pct:e.pct};})
    ).sort(function(a,b){return new Date(b.date)-new Date(a.date);}).slice(0,12);

    pe.innerHTML=allExams.length?allExams.map(function(e){
      var col=e.pct>=90?'#22c55e':e.pct>=75?'#eab308':'#ef4444';
      return '<div class="pex"><div class="pex-l">'+e.label+' &bull; '+e.date+'</div>'+
        '<div class="pex-r" style="color:'+col+'">'+e.pct+'%'+(e.pct>=90?' ✅':'')+'</div></div>';
    }).join(''):'<div style="color:#8b949e;font-size:.76rem;padding:5px 0">Sin simulacros aún. Haz uno ahora.</div>';
  }

  // ── LOGROS ───────────────────────────────────────────────────────
  var ag=document.getElementById('ach-grid');
  if(ag){ag.innerHTML='';
  BRAIN.getAchievements().forEach(function(ach){
    var d=document.createElement('div');d.className='ach'+(ach.earned?' earned':'');
    d.innerHTML='<div class="ach-icon" style="opacity:'+(ach.earned?'1':'.3')+'">'+ach.icon+'</div>'+
      '<div class="ach-lbl">'+ach.label+(ach.earned?'<br><span style="font-size:.74rem;color:#f97316">'+ach.earned+'</span>':'')+'</div>';
    ag.appendChild(d);
  });}

  // ── MÉTRICAS RESUMEN ─────────────────────────────────────────────
  var msum=document.getElementById('m-summary');
  if(msum){
    msum.innerHTML=
      '<div class="msum-item"><div class="msum-n">'+m.totalHours+'h</div><div class="msum-l">Estudio total</div></div>'+
      '<div class="msum-item"><div class="msum-n">'+m.dominated+'</div><div class="msum-l">Dominadas</div></div>'+
      '<div class="msum-item"><div class="msum-n">'+m.freqCoverage+'%</div><div class="msum-l">De 3 pts</div></div>'+
      '<div class="msum-item"><div class="msum-n">'+(m.avgRealPts||m.avgScore)+'%</div><div class="msum-l">Nota media</div></div>';
  }
}


// ── INIT ──────────────────────────────────────
function initApp(){
  ['app_pw', 'pw_session'].forEach(function(k){ localStorage.removeItem(k); });   // hasta la 9.1 había contraseña
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   // que el móvil no borre el progreso por falta de espacio
  applyTheme(localStorage.getItem('theme')||'dark');
  loadFontScale();
  if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function(){};
  }
}

