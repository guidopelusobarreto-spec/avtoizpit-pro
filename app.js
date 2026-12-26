if(typeof MREST==='undefined')var MREST=[];
// ═══════════════════════════════════════════════
// APP.JS — Авто Изпит PRO v2.0
// ═══════════════════════════════════════════════

// Versión visible en Inicio y en Ajustes. Cambiarla en cada publicación,
// a la vez que BUILD_ID de sw.js.
var APP_VERSION = '8.8';
var APP_FECHA   = '26.12.2026';   // última actualización de la app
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
    this.style.cssText += ';min-height:60px;display:flex;align-items:center;justify-content:center;background:var(--bg3);color:var(--fg3);font-size:0.62rem;text-align:center;border:1px dashed var(--bg4)';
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
  nota.style.cssText = 'font-size:0.62rem;color:var(--fg3);margin-bottom:8px;line-height:1.4';
  nota.textContent = 'El vídeo no está disponible ahora. Este es el instante que decide la escena: con él la pregunta se responde igual.';
  el.parentNode.insertBefore(nota, el);
}
var SC  = ['#f97316','#3b82f6','#22c55e','#eab308','#a855f7','#ec4899','#06b6d4','#84cc16'];
var APP_PW = localStorage.getItem('app_pw') || 'guido2024';
var TTS_SPEED = parseFloat(localStorage.getItem('tts_speed') || '0.85');
var _deferredInstall = null;

// ── PASSWORD ──────────────────────────────────
// checkPW handled by doPW in index.html
function resetProgreso() {
  var st = BRAIN.get();
  var n  = Object.keys(st.seen || {}).length;
  if (!confirm('\u26A0\uFE0F Borrar TODO el progreso de estudio?\n\n' +
      n + ' preguntas respondidas, racha, simulacros y estadisticas.\n\n' +
      'Se conservan: contrasena, tema, tamano de letra, fecha de examen y clave de API.')) return;
  if (!confirm('Ultima confirmacion. Esto NO se puede deshacer.\n\nPulsa Aceptar para reiniciar.')) return;
  BRAIN.resetProgress();
  alert('\u2705 Progreso reiniciado. La app se recarga.');
  location.reload();
}
window.resetProgreso = resetProgreso;

function changePassword() {
  var np = document.getElementById('new-pw-inp').value.trim();
  if (!np || np.length < 4) { toast('Minimo 4 caracteres'); return; }
  APP_PW = np;
  localStorage.setItem('app_pw', np);
  document.getElementById('new-pw-inp').value = '';
  toast('Contrasena cambiada');
}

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
    b.textContent = 'Instalar en el telefono';
    b.disabled = false; b.style.opacity = '1';
  } else {
    b.textContent = 'Usa el menu del navegador';
    b.disabled = true; b.style.opacity = '.5';
  }
}
function cerrarSesion() {
  localStorage.removeItem('pw_session');
  sessionStorage.removeItem('banner_oculto');
  location.reload();
}
window.actualizarBotonInstalar = actualizarBotonInstalar;
window.cerrarSesion = cerrarSesion;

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

// ── SETTINGS ──────────────────────────────────
function saveAPIKey() {
  var key = document.getElementById('api-key-inp').value.trim();
  if (!key || !key.startsWith('sk-')) { toast('API key invalida — debe empezar con sk-'); return; }
  localStorage.setItem('claude_api_key', key);
  document.getElementById('api-key-inp').value = '';
  document.getElementById('api-key-status').textContent = 'API key guardada';
  toast('API key guardada');
}
function getAPIKey() { return localStorage.getItem('claude_api_key') || ''; }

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
    renderExamCountdown();
    return;
  }
  localStorage.setItem('exam_date', v);
  var n = daysToExam();
  if (st) st.textContent = n === null ? '' :
    n < 0  ? '⚠️ Esa fecha ya pasó — actualízala' :
    n === 0 ? '¡El examen es HOY! Успех! 🍀' :
    'Guardado: faltan ' + n + ' día' + (n===1?'':'s');
  renderExamCountdown();
}

function renderExamCountdown() {
  var el = document.getElementById('exam-countdown');
  if (!el) return;
  var n = daysToExam();
  if (n === null || n < 0) { el.style.display = 'none'; return; }
  el.style.display = '';
  el.innerHTML = n === 0
    ? '🎯 <b>¡El examen es HOY!</b> Успех! 🍀'
    : '🎯 <b>' + n + ' día' + (n===1?'':'s') + '</b> para el examen · objetivo 97/97 en &lt;20 min';
}
function setSpeed(s) {
  TTS_SPEED = s;
  localStorage.setItem('tts_speed', String(s));
  toast('Velocidad: ' + (s === 0.6 ? 'lenta' : s === 0.85 ? 'normal' : 'rapida'));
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

// ── TTS ───────────────────────────────────────
var _ttsVoice = null;
function initTTS() {
  if (!window.speechSynthesis) return;
  function findVoice() {
    var voices = window.speechSynthesis.getVoices();
    _ttsVoice = voices.find(function(v) { return v.lang && v.lang.toLowerCase().startsWith('bg'); }) || null;
  }
  findVoice();
  window.speechSynthesis.onvoiceschanged = findVoice;
}
function speak(text) {
  if (!window.speechSynthesis || !text) return;
  window.speechSynthesis.cancel();
  var utt = new SpeechSynthesisUtterance(text);
  utt.lang = 'bg-BG';
  utt.rate = TTS_SPEED;
  if (_ttsVoice) utt.voice = _ttsVoice;
  window.speechSynthesis.speak(utt);
}

// ── BANCO ─────────────────────────────────────
var ALL_MAP = {}, ALL = [];
function buildAll() {
  [].concat(RANKED, TRAPS, PTS3, MULTI, MREST, VIDS).forEach(function(q) {
    if (q && q.id && typeof q.id === 'number' && !ALL_MAP[q.id]) ALL_MAP[q.id] = q;
  });
  ALL = Object.values(ALL_MAP);
  // Inicializar frecuencias reales en BRAIN
  BRAIN.initFreq(ALL);
  document.getElementById('hero-sub').textContent =
    ALL.length + ' preg \u2022 4 agentes \u2022 Simulacro Real \u2022 TTS bulgaro';
}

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
  return (a && a.num) ? '<div class="num-exp" style="font-size:0.72rem;font-weight:700;'+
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
var _navInterna = false;

function _volverAtras() {
  // dentro de una sesion de preguntas, atras NO debe perder el progreso
  var act = _PILA[_PILA.length-1];
  if (act === 's-quiz') {
    if (S && S.idx > 0 && !S.done) {
      if (!confirm('¿Salir de la sesión?\n\nLlevas ' + S.idx + ' preguntas. El progreso de cada pregunta ya está guardado, pero la sesión se cierra.')) {
        history.pushState({s:'s-quiz'}, '', '');   // reponer el estado consumido
        return;
      }
    }
    if (typeof TIMER !== 'undefined' && TIMER) { clearInterval(TIMER); TIMER = null; }
    _PILA = ['home']; show('home', true); return;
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
    if (id === 'home') { try{aplicarModoGuiado();}catch(e){console.warn(e);} try{uhome();}catch(e){console.warn(e);} try{doCoach();}catch(e){console.warn(e);} try{renderExamCountdown();}catch(e){console.warn(e);} }
    if (id === 's-prog') try{rendProg();}catch(e){console.warn(e);}
    if (id === 's-sett') {
      try {
        var k = getAPIKey();
        var el2 = document.getElementById('api-key-status');
        if(el2) el2.textContent = k ? 'API key configurada' : 'Sin API key';
      } catch(e){console.warn(e);}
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
    var m = BRAIN.getMetrics();
    var el;
    el = document.getElementById('s-seen'); if(el) el.textContent = m.seen;
    el = document.getElementById('s-dom'); if(el) el.textContent = m.dominated;
    el = document.getElementById('s-str'); if(el) el.textContent = BRAIN.getDiario().racha;
    el = document.getElementById('gpct'); if(el) el.textContent = m.pct+'%';
    el = document.getElementById('gbar'); if(el) el.style.width = m.pct+'%';
    pintarDiario();
  } catch(e) { console.warn('[uhome]', e); }
}
// Meta de hoy: cuánto llevas, los últimos siete días y la racha.
function _diezBoton() {
  var h = 0, n = 10;
  try { var e = _diezEstado(); h = e.h.length; n = e.ids.length; } catch (err) { console.warn('[diez]', err); return ''; }
  var fin = h >= n;
  return '<button onclick="diezHoy()" style="width:100%;margin-top:10px;padding:11px;border-radius:9px;border:0;font-size:0.8rem;font-weight:800;'+
    'background:'+(fin?'var(--bg3)':'var(--green)')+';color:'+(fin?'var(--fg2)':'#fff')+'">'+
    (fin ? '✅ Las 10 de hoy, hechas' : h ? '▶ Seguir con las 10 de hoy ('+h+'/'+n+')' : '▶ Las '+n+' preguntas de hoy')+'</button>';
}
function pintarDiario() {
  var c = document.getElementById('diario'); if (!c) return;
  var d = BRAIN.getDiario(), falta = Math.max(0, d.meta - d.hoy);
  var ex = daysToExam();
  var frase = !falta ? '✅ Meta cumplida. Mañana, otra vez.'
    : !d.hoy ? (d.racha ? 'Haz una hoy y salvas tu racha de ' + d.racha + (d.racha === 1 ? ' día.' : ' días.') : 'Empieza con una sola. Lo difícil es empezar.')
    : 'Te faltan ' + falta + ' para la meta de hoy.';
  if (ex > 0) frase += ' Quedan ' + ex + (ex === 1 ? ' día' : ' días') + ' para el examen.';
  c.innerHTML = '<div style="background:var(--bg2);border:1px solid '+(falta?'var(--bg4)':'var(--green)')+';border-radius:12px;padding:12px 14px">'+
    '<div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:800;color:var(--fg)"><span>🎯 Meta de hoy: '+d.hoy+'/'+d.meta+'</span><span>🔥 '+d.racha+'</span></div>'+
    '<div style="height:9px;background:var(--bg3);border-radius:5px;overflow:hidden;margin:8px 0"><div style="height:100%;width:'+Math.min(100, Math.round(d.hoy/d.meta*100))+'%;background:'+(falta?'var(--acc)':'var(--green)')+'"></div></div>'+
    '<div style="font-size:0.7rem;color:var(--fg2);line-height:1.4">'+frase+'</div>'+
    _diezBoton()+
    '<div style="display:flex;justify-content:space-between;margin-top:9px">'+d.dias.map(function(x){
      var ok = x.n >= d.meta, algo = x.n > 0;
      return '<div style="text-align:center;font-size:0.6rem;color:var(--fg2)"><div style="width:1.35rem;height:1.35rem;line-height:1.35rem;border-radius:50%;font-weight:700;'+
        'background:'+(ok?'var(--green)':algo?'var(--acc)':'var(--bg3)')+';color:'+(algo?'#fff':'var(--fg3)')+(x.hoy?';outline:2px solid var(--acc)':'')+'">'+(ok?'✓':x.n||'')+'</div>'+x.letra+'</div>';
    }).join('')+'</div>'+
    '<div style="display:flex;gap:6px;margin-top:10px">'+[10,20,40].map(function(n){
      return '<button onclick="cambiarMeta('+n+')" style="flex:1;padding:7px;border-radius:8px;border:1px solid var(--bg4);font-size:0.65rem;font-weight:700;background:'+(d.meta===n?'var(--acc)':'var(--bg3)')+';color:'+(d.meta===n?'#fff':'var(--fg2)')+'">'+n+' al día</button>';
    }).join('')+'</div></div>';
}
function cambiarMeta(n) { BRAIN.setMeta(n); pintarDiario(); }
window.cambiarMeta = cambiarMeta;
function doCoach() {
  AGENTS.runCoach(function(res) {
    document.getElementById('coach-msg').innerHTML = res.msg;
    var ac = document.getElementById('coach-acts'); ac.innerHTML = '';
    res.acts.forEach(function(a) {
      var btn = document.createElement('button'); btn.className = 'cbtn';
      btn.innerHTML = a.t; btn.setAttribute('onclick', a.fn); ac.appendChild(btn);
    });
    var pb = document.getElementById('predict-box');
    var m = BRAIN.getMetrics();
    if (res.prediction && m.seen >= 50) {
      pb.classList.add('show');
      var p = res.prediction;
      if (m.avgScore >= 90 && m.examsCount >= 3 && m.pct >= 60) {
        pb.className = 'predict-box show go';
        pb.innerHTML = '\u2705 Listo para presentarte &mdash; ' + p.date;
      } else if (m.avgScore >= 80) {
        pb.className = 'predict-box show soon';
        pb.innerHTML = '\u26A1 Estimado listo: ' + p.date + ' (' + p.days + ' dias)';
      } else {
        pb.className = 'predict-box show notyet';
        pb.innerHTML = '\uD83D\uDCAA Estimado: ' + p.date + ' &mdash; ' + p.days + ' dias a este ritmo';
      }
    } else {
      pb.className = 'predict-box';
    }
  });
}
function bdg(p, cls, txt) {
  var b = document.createElement('span'); b.className = 'b ' + cls; b.textContent = txt; p.appendChild(b);
}
function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// ── SETS ──────────────────────────────────────
function openSets() {
  var c = document.getElementById('sets-c'); c.innerHTML = '';
  for (var i = 0; i < 8; i++) {
    var qs = RANKED.slice(i*45, (i+1)*45);
    var af = (qs.reduce(function(s,q){return s+(q.f||0);},0)/45/200*100).toFixed(1);
    var sp = BRAIN.get().sp['s'+i] || {seen:0};
    var pct = Math.round(sp.seen/45*100); var col = SC[i];
    var withES = qs.filter(function(q){return q.es;}).length;
    var d = document.createElement('div'); d.className = 'set-row';
    (function(idx){ d.onclick = function(){ startSet(idx); }; })(i);
    d.innerHTML = '<div class="set-c" style="background:'+col+'22;color:'+col+'">'+(i+1)+'</div>'+
      '<div class="set-i"><div class="set-t">Set '+(i+1)+' \u2014 Ranks '+(i*45+1)+'\u2013'+((i+1)*45)+'</div>'+
      '<div class="set-m">Frec. '+af+'% &bull; '+sp.seen+'/45 vistas &bull; '+withES+'/45 ES</div>'+
      '<div class="set-b"><div class="set-bf" style="width:'+pct+'%;background:'+col+'"></div></div></div>'+
      '<div class="set-p" style="color:'+col+'">'+pct+'%</div>';
    c.appendChild(d);
  }
  show('s-sets');
}
function startSet(i) {
  begin({mode:'set', title:'Set '+(i+1), sub:'Ranks '+(i*45+1)+'-'+((i+1)*45),
    qs:BRAIN.shA(RANKED.slice(i*45,(i+1)*45)), si:i, explain:true, exam:false, timed:false});
}

var _FOCO = null;   // foco en curso, para comparar al terminar
// ── MODOS ─────────────────────────────────────
function mod(m) {
  var qs, title, sub, explain=true, exam=false, timed=false, timeLimit=0, dryRun=false;
  if (m === 'prueba') {
    qs = AGENTS.buildPrueba(ALL, BRAIN.semanaDeEstudio());
    title = 'Prueba patrón · semana ' + BRAIN.semanaDeEstudio();
    sub = '45 preg • 97 pts • 30 min de entrenamiento';
    // 30 min y no 40: entrenar con menos tiempo del que da el examen deja
    // margen el día real para revisar las multirrespuesta con calma.
    explain = false; exam = true; timed = true; timeLimit = 1800; dryRun = true;
  } else
  if (m === 'lex') { openLex(); return; }
  if (m === 'destete') {
    var _d = BRAIN.colaDestete(ALL, 20);
    qs = _d.map(function(id){ return ALL_MAP[id]; }).filter(Boolean);
    if (!qs.length) { toast('Nada pendiente de confirmar en búlgaro'); return; }
    title = 'Confirmar en búlgaro';
    sub = qs.length + ' preg · las sabes, ahora sin traducción';
    explain = true;
  } else
  if (m === 'pares') {
    // OJO: aqui NO se baraja. El valor pedagogico esta en ver el grupo
    // completo y seguido: es lo que ensena que detalle mueve la respuesta.
    var _ids = BRAIN.colaPares(false);
    if (!_ids.length) _ids = [].concat.apply([], BRAIN.getGrupos().filter(function(g){return g.trampa;}).slice(0,6).map(function(g){return g.ids;}));
    qs = _ids.map(function(id){ return ALL_MAP[id]; }).filter(Boolean);
    if (!qs.length) { toast('Sin pares pendientes'); return; }
    title = 'Pares trampa';
    sub = qs.length + ' preg · grupos seguidos, mismo texto y distinta respuesta';
    explain = true;
  } else
  if (typeof m === 'string' && m.indexOf('fam_') === 0) {
    var _fam = AGENTS.familiaPorId(m.slice(4));
    if (!_fam) { toast('Familia no encontrada'); return; }
    // Sesiones de 20 como mucho: primero las falladas, luego las no vistas.
    var _st = BRAIN.get(), _pf = function(q){
      return (_st.err[q.id] && !BRAIN.isDominated(q.id)) ? 0 : !_st.seen[q.id] ? 1 : !BRAIN.isDominated(q.id) ? 2 : 3; };
    qs = BRAIN.shuffle(_fam.ids.map(function(id){ return ALL_MAP[id]; }).filter(Boolean))
      .sort(function(a,b){ return _pf(a) - _pf(b); }).slice(0, 20);
    if (!qs.length) { toast('Sin preguntas en esta familia'); return; }
    title = 'Familia: ' + _fam.t;
    sub = qs.length + ' preg de la misma regla · dominas ' + _fam.dominadas + '/' + _fam.total;
    explain = true;
  } else
  if (m === 'foco') {
    var _cad = AGENTS.cadena();
    if (!_cad.focos.length) { toast('Todavía no hay un punto flojo claro. Sigue estudiando.'); return; }
    qs = AGENTS.buildFoco();
    title = 'Reforzar: ' + _cad.focos[0].fam.t;
    sub = qs.length + ' preg · tus tropiezos y nuevas de la misma regla';
    _FOCO = { id: _cad.focos[0].fam.id, antes: _cad.focos[0].riesgo };
  } else
  if (m === 'confus') {
    title='Confusiones'; sub='las que fallas siempre igual'; explain=true;
    var _ids={}; BRAIN.getConfusiones(2).forEach(function(x){_ids[x.id]=1;});
    qs = BRAIN.shA(BRAIN.interleave(Object.keys(_ids).map(function(id){return ALL_MAP[id];}).filter(Boolean)));
    if(!qs.length){ toast('Todavía no hay confusiones repetidas'); return; }
  } else
  if (m === 'srs') {
    qs = AGENTS.getSRSQueue(ALL);
    if (!qs.length) { toast('Sin preguntas pendientes hoy!'); return; }
    title = 'Plan SRS'; sub = qs.length + ' preg SRS inteligente';
  } else if (m === 'adaptive') {
    qs = BRAIN.interleave(AGENTS.buildAdaptive(ALL, VIDS));
    title = 'Examen Adaptativo'; sub = 'empieza por tus puntos flojos'; explain=false; exam=true;
  } else if (m === 'exam') {
    qs = AGENTS.buildExamFrom(ALL, VIDS);
    title = 'Simulacro Oficial'; sub = '45 preg \u2022 30 min de entrenamiento';
    explain=false; exam=true; timed=true; timeLimit=1800;
  } else if (m === 'quick') {
    qs = BRAIN.shA(AGENTS.buildAdaptive(ALL,VIDS).slice(0,10));
    title = 'Prueba Rapida'; sub = '10 preg \u2022 5 min'; timed=true; timeLimit=300;
  } else if (m === 'pts3') {
    qs = BRAIN.shA(BRAIN.interleave(BRAIN.shuffle([].concat(PTS3)).slice(0,45)));
    title = '3 Puntos'; sub = PTS3.length + ' preg de maximo valor';
  } else if (m === 'traps') {
    qs = BRAIN.shA(BRAIN.interleave(BRAIN.shuffle([].concat(TRAPS)).slice(0,30)));
    title = 'Trampas'; sub = 'Respuestas casi identicas';
  } else if (m === 'multi') {
    qs = BRAIN.shA(BRAIN.interleave(BRAIN.shuffle([].concat(MULTI)).slice(0,30)));
    title = 'Multirespuesta'; sub = MULTI.length + ' preg con varias correctas';
  } else if (m === 'video') {
    if (!VIDS.length) { toast('Sin preguntas de video'); return; }
    qs = BRAIN.shA(BRAIN.shuffle([].concat(VIDS)));
    title = 'Videos RTA'; sub = VIDS.length + ' situaciones reales';
  } else if (m === 'errors') {
    var ids = Object.entries(BRAIN.get().err).sort(function(a,b){return b[1]-a[1];})
      .slice(0,40).map(function(e){return +e[0];});
    qs = BRAIN.shA(ids.map(function(id){return ALL_MAP[id];}).filter(Boolean));
    if (!qs.length) { toast('Sin errores aun!'); return; }
    title = 'Mis Errores'; sub = qs.length + ' preguntas mas falladas';
  } else if (m === 'realexam') {
    // Como el oficial: al azar y con su reparto por secciones. (El Seco sí
    // carga lo que llevas flojo; aquí falsearía la nota.)
    qs = AGENTS.buildExamFrom(ALL, VIDS);
    // EL ÚNICO que replica el examen oficial: 40 minutos exactos, sin
    // ninguna ayuda que la tablet no dé. Todo lo demás se entrena a 30.
    title = '📋 Simulacro Real'; sub = '45 preg • 40 min • sin ayudas, como el oficial';
    explain=false; exam=true; timed=true; timeLimit=2400;
  } else if (m === 'ultimahora') {
    // AGENTE 6: Última Hora — Top frecuentes no dominadas
    qs = AGENTS.buildUltimaHora(ALL, VIDS, 60);
    if (!qs.length) { toast('¡Todas dominadas! Haz un Simulacro Real.'); return; }
    title = '⚡ Última Hora'; sub = qs.length + ' preg más probables del examen';
    explain=true; exam=false; timed=false;
  } else if (m === 'videocrit') {
    // Videos Críticos — los más frecuentes del examen
    qs = AGENTS.buildVideoCrit(VIDS);
    if (!qs.length) { toast('Sin preguntas de video'); return; }
    title = '🎬 Videos Críticos'; sub = qs.length + ' situaciones reales más frecuentes';
    explain=true; exam=false; timed=false;
  } else if (m === 'examdry') {
    // Examen Seco — sin feedback, condiciones reales КАТ
    qs = AGENTS.buildRealExam(ALL, VIDS);
    title = '📋 Examen Seco'; sub = 'Sin feedback • 45 preg • 30 min de entrenamiento';
    explain=false; exam=true; timed=true; timeLimit=1800;
    dryRun = true;
  } else if (m === 'fase1') {
    qs = AGENTS.buildFase1(ALL);
    if (!qs.length) { toast('Sin preguntas F1'); return; }
    title = '🎯 F1: Casi-Seguras'; sub = '8 preg • en 1 de cada 4 tests de avtoizpit.com • 2pt c/u';
    explain=true; exam=false; timed=false;
  } else if (m === 'fase2') {
    qs = AGENTS.buildVideoCrit(VIDS);
    if (!qs.length) { toast('Sin videos'); return; }
    title = '🎬 F2: Videos Críticos'; sub = '20 videos • 3pt c/u • siempre 2 en el examen';
    explain=true; exam=false; timed=false;
  } else if (m === 'fase3') {
    var f3pool = ALL.filter(function(q){ return q.fase===3; })
      .sort(function(a,b){ return (b.val||0)-(a.val||0); });
    if (!f3pool.length) f3pool = ALL.filter(function(q){ return q.p===3&&!q.v; });
    var s3=BRAIN.get();
    f3pool.sort(function(a,b){
      var ra=s3.seen[a.id],rb=s3.seen[b.id];
      var ea=ra?ra.w/(ra.c+ra.w+0.1):1, eb=rb?rb.w/(rb.c+rb.w+0.1):1;
      return eb-ea;
    });
    qs = BRAIN.shA(f3pool.slice(0,40));
    if (!qs.length) { toast('Sin preguntas F3'); return; }
    title = '💎 F3: 3 Puntos'; sub = '360 preg • 47% de los pts • priorizando las no dominadas';
    explain=true; exam=false; timed=false;
  } else if (m === 'fase4') {
    var s4=BRAIN.get();
    var f4pool = ALL.filter(function(q){ return !q.v; })
      .sort(function(a,b){
        var ra=s4.seen[a.id],rb=s4.seen[b.id];
        if(!ra&&!rb) return (b.val||0)-(a.val||0);
        if(!ra) return -1; if(!rb) return 1;
        return (rb.w/(rb.c+rb.w+0.1))-(ra.w/(ra.c+ra.w+0.1));
      });
    qs = BRAIN.shA(f4pool.slice(0,40));
    if (!qs.length) { toast('Sin preguntas F4'); return; }
    title = '📚 F4: Banco Completo'; sub = f4pool.length + ' preg • cobertura total • priorizando débiles';
    explain=true; exam=false; timed=false;
  } else if (m === 'flash') {
    qs = AGENTS.buildFlash(ALL);
    if (!qs.length) { toast('Sin preguntas disponibles'); return; }
    title = '⚡ Relámpago'; sub = '5 preg • 2 min • máxima frecuencia';
    explain=true; exam=false; timed=true; timeLimit=120;
  } else if (m === 'signals') {
    // Señales visuales — solo preguntas de señales (Раздел 3)
    qs = BRAIN.shA(BRAIN.shuffle(ALL.filter(function(q){
      return (q.s||'').indexOf('3')>=0 && !q.v;
    }))).slice(0,30);
    if (!qs.length) { toast('Sin señales disponibles'); return; }
    title = '🚦 Señales'; sub = '30 señales más frecuentes de la sección 3';
    explain=true; exam=false; timed=false;
  } else if (m === 'corrective') {
    // Corrective Feedback — las más falladas para reintento
    var failedIds = Object.entries(BRAIN.get().err||{})
      .sort(function(a,b){return b[1]-a[1];})
      .slice(0,15).map(function(e){return +e[0];});
    qs = BRAIN.interleave(AGENTS.buildCorrectiveFeedback(ALL, failedIds));
    if (!qs.length) { toast('¡Sin errores! Haz un simulacro primero.'); return; }
    title = '🎯 Mis Errores'; sub = qs.length+' preguntas más falladas • enfoque máximo';
    explain=true; exam=false; timed=false;
  } else if (typeof m === 'string' && m.startsWith('sec_')) {
    // Modo por sección específica
    var secNum = m.replace('sec_','');
    var SNOMS = {1:'Vehículo',2:'Vías',3:'Señales',4:'Normas',5:'Factores',6:'Obligaciones'};
    var secName = SNOMS[secNum] || ('Sección '+secNum);
    var secPool = ALL.filter(function(q){ return ((q.s||'').match(/[0-9]/)||[])[0]===secNum && !q.v; });
    if (!secPool.length) { toast('Sin preguntas para Раздел '+secNum); return; }
    var sS = BRAIN.get();
    secPool.sort(function(a,b){
      var ea = (sS.err[a.id]||0)*2 + (sS.seen[a.id]?0:8) + BRAIN.getFreq(a.id)*0.1;
      var eb = (sS.err[b.id]||0)*2 + (sS.seen[b.id]?0:8) + BRAIN.getFreq(b.id)*0.1;
      return eb-ea;
    });
    qs = BRAIN.shA(secPool.slice(0,40));
    title = 'Раздел '+secNum+' — '+secName;
    sub = qs.length+' preg • priorizando débiles y frecuentes';
    explain=true; exam=false; timed=false;
  } else if (m === 'search') {
    // Búsqueda — qs viene por parámetro global
    if (!window._searchResults || !window._searchResults.length) { toast('Sin resultados'); return; }
    qs = BRAIN.shA(window._searchResults);
    title = '🔍 Búsqueda'; sub = qs.length+' resultados';
    explain=true; exam=false; timed=false;
  } else if (m === 'banco') {
    qs = BRAIN.shA(BRAIN.shuffle([].concat(ALL)).slice(0,45));
    title = 'Banco Completo'; sub = ALL.length + ' preg disponibles';
  }
  if (!qs || !qs.length) { toast('Sin preguntas disponibles'); return; }
  begin({mode:m, title:title, sub:sub, qs:qs, explain:explain, exam:exam, timed:timed, timeLimit:timeLimit, dryRun:dryRun});
}

// ── SESION ────────────────────────────────────
var S=null, TIMER=null, EXAM_LOG=[], _qStart=0;

// ── CANDADO DE LA ETAPA A ─────────────────────────────────────────
// A las preguntas se entra por seis sitios distintos —mod(), los sets,
// modo velocidad, repaso nocturno, señales visuales y el repaso de
// falladas— y los seis terminan en begin(). Cerrar aquí es lo único que
// no deja agujeros. No depende del modo guiado a propósito: ese
// interruptor reordena el día, no autoriza a estudiar lo que todavía no
// se sabe leer. Si algo falla al consultarlo, se abre: un error de carga
// no puede dejar la app entera cerrada.
function _puertaCerrada() {
  try { var e = AGENTS.etapaA(); return !!(e && e.activa); }
  catch (err) { return false; }
}
window._puertaCerrada = _puertaCerrada;

function avisoPuerta() {
  var falta = 0;
  try { var e = AGENTS.etapaA(); if (e && e.puerta) falta = e.puerta.total - e.puerta.automatizadas; }
  catch (err) {}
  toast('🔒 Primero leer' + (falta ? ': faltan ' + falta + ' claves' : ''));
  try { openMisionDia(); } catch (err) { show('home'); }
}
window.avisoPuerta = avisoPuerta;

// ── LAS 10 DE HOY ─────────────────────────────────────────────────
// Diez preguntas al día, siempre con la traducción a la vista, también
// con el candado de la Etapa A echado. Las diez se eligen una vez al día
// y no se reponen: el candado sigue valiendo para todo lo demás.
var _DIEZ_LLAVE = {};
function _diezEstado() {
  var hoy = new Date().toDateString(), e = null;
  try { e = JSON.parse(localStorage.getItem('diez') || 'null'); } catch (err) {}
  if (e && e.d === hoy && e.ids && e.ids.length) return e;
  e = {d: hoy, ids: _diezElegir(), h: []};
  try { localStorage.setItem('diez', JSON.stringify(e)); } catch (err) {}
  return e;
}
function _diezElegir() {
  var ids = [], usa = function(q){ if (q && ids.length < 10 && ids.indexOf(q.id) < 0) ids.push(q.id); };
  // hasta 4 de repaso: las que ya tocan, primero las falladas
  var vistas = BRAIN.get().seen, ahora = new Date();
  ALL.filter(function(q){ return vistas[q.id] && new Date(vistas[q.id].due) <= ahora; })
    .sort(function(a,b){ return BRAIN.srsScore(b) - BRAIN.srsScore(a); }).slice(0, 4).forEach(usa);
  // hasta 2 situaciones falladas en el juego «Conducir»
  try { var _j = JSON.parse(localStorage.getItem('juego') || '{}'); Object.keys(_j).filter(function(i){ return _j[i] && !_j[i].ult; }).slice(0, 2).forEach(function(i){ usa(ALL_MAP[i]); }); } catch (err) {}
  // el resto, nuevas: las que más salen y, entre medias, con imagen y sin ella
  var nueva = function(q){ return q && !vistas[q.id] && esVerificada(q); };
  AGENTS.IDS_FASE1.map(function(i){ return ALL_MAP[i]; }).filter(nueva).slice(0, 4).forEach(usa);
  var orden = RANKED.concat(ALL).map(function(q){ return ALL_MAP[q.id]; }).filter(nueva);
  var con = orden.filter(function(q){ return q.i || q.v; }), sin = orden.filter(function(q){ return !q.i && !q.v; });
  for (var k = 0; ids.length < 10 && (k < con.length || k < sin.length); k++) { usa(sin[k]); usa(con[k]); }
  return ids;
}
function _diezHecha(id) {
  var e = _diezEstado();
  if (e.ids.indexOf(id) >= 0 && e.h.indexOf(id) < 0) e.h.push(id);
  try { localStorage.setItem('diez', JSON.stringify(e)); } catch (err) {}
}
function diezHoy() {
  var e = _diezEstado();
  var qs = e.ids.filter(function(i){ return e.h.indexOf(i) < 0 && ALL_MAP[i]; }).map(function(i){ return ALL_MAP[i]; });
  if (!qs.length) { toast('✅ Ya hiciste las 10 de hoy. Mañana, otras 10.'); return; }
  begin({mode:'diez', diez:_DIEZ_LLAVE, title:'Las 10 de hoy', sub:'', qs:qs, explain:true, sinFiltro:true});
}
window.diezHoy = diezHoy;

function begin(opts) {
  // única excepción al candado: las 10 de hoy (ver diezHoy)
  if (_puertaCerrada() && !(opts && opts.diez === _DIEZ_LLAVE)) { avisoPuerta(); return; }
  if (TIMER) { clearInterval(TIMER); TIMER=null; }
  // BARAJAR SIEMPRE LAS OPCIONES. En el fichero del banco la respuesta
  // correcta está la PRIMERA en 800 de las 881 preguntas de respuesta
  // única: es un artefacto de cómo se extrajo, no del examen. Si un modo
  // se olvida de barajar, se entrena el reflejo «la de arriba» y en el
  // examen real, que las reordena, ese reflejo vale cero. Se hace aquí,
  // en el único sitio por el que pasan todos los modos, y no en cada uno.
  if (opts && opts.qs && opts.qs.length) {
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
    idx:0, score:0, ok:0, ko:0, t0:Date.now(),
    sel:[], done:false, showES:true, confidence:null, pista:false,
    maxS: opts.qs.reduce(function(s,q){return s+(q.p||1);},0),
    dryRun: opts.dryRun||false,  // Examen Seco: sin feedback inmediato
    failedIds: []  // para corrective feedback
  });
  EXAM_LOG = []; _qStart = Date.now();
  document.getElementById('qtit').textContent = opts.title;
  // Banner de examen seco
  var dryBanner = document.getElementById('dry-banner');
  if (dryBanner) dryBanner.style.display = S.dryRun ? '' : 'none';
  if (opts.timed && opts.timeLimit) {
    document.getElementById('qtimer').style.display = '';
    document.getElementById('timer-bar').style.display = '';
    startTimer(opts.timeLimit);
  } else {
    document.getElementById('qtimer').style.display = 'none';
    document.getElementById('timer-bar').style.display = 'none';
  }
  renderQ(); show('s-q');
}

function startTimer(sec) {
  var left = sec;
  var bar = document.getElementById('timer-bar');
  var lbl = document.getElementById('qtimer');
  function tick() {
    left--;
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
var MODOS_EXAMEN = {realexam:1, examdry:1, prueba:1, ultimahora:1, quick:1};

// ── MATERIAL VERIFICADO ───────────────────────────────────────────
// 847 preguntas tienen su explicación didáctica escrita y, si llevan
// imagen, la imagen auditada. Las otras 640 tienen explicaciones viejas,
// cortas o sin comprobar contra el dibujo.
// La respuesta correcta de TODAS es la oficial: se cotejó contra el
// metadato de la ДАИ y coincide en las 1.423 comprobables. Lo que no
// está verificado es la EXPLICACIÓN, no la respuesta. Por eso:
//   · el Profesor solo enseña material nuevo de la lista verificada;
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

function _explicacionDe(q) {
  if (!q || !q.explain) return '';
  if (esVerificada(q)) return q.explain;
  return '';
}
function _avisoSinRevisar() {
  return '<div class="exp-b" style="text-align:left;font-size:0.68rem;color:var(--fg3);'+
    'border-left:3px solid #eab308;margin:10px 0">⏳ <b>Explicación pendiente de revisión.</b> '+
    'La respuesta correcta es la oficial y puedes fiarte de ella, pero el porqué todavía no '+
    'está comprobado y prefiero no enseñarte algo que puede estar mal. Se desbloquea cuando '+
    'la revisemos.</div>';
}

// ── NIVELES DE JUEGO ──────────────────────────────────────────────
// La app empieza fácil y se endurece sola, sin que haya que tocar
// ningún interruptor: lo decide el Profesor con lo que llevas dominado.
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
  return qs.map(function(q){
    if (!q.a || q.a.length <= tope) return q;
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
function _sinPista(t) {
  if (!_modoExamenReal()) return t;
  return String(t || '')
    .replace(/\s*[\(（]\s*\d+\s*correctas?\s*[\)）]/gi, '')
    .replace(/\s*⚠️?\s*\d+\s*correctas?/gi, '')
    .replace(/\s*\(VIDEO\)\s*/gi, ' ')
    .trim();
}
window._sinPista = _sinPista;

function renderQ() {
  var q = S.qs[S.idx]; if (!q) { endS(); return; }
  S.sel=[]; S.done=false; S.confidence=null; _qStart=Date.now();

  document.getElementById('qpf').style.width = (S.qs.length>1 ? S.idx/S.qs.length*100 : 0)+'%';
  document.getElementById('qn').textContent = (S.idx+1)+'/'+S.qs.length;

  // ── VELOCIDAD: puntuación + proyección de tiempo ──────────────────
  var ptsStr = S.score+' pts';
  if (S.idx > 0 && !S.dryRun) {
    var elapsed = Math.round((Date.now()-S.t0)/1000);
    var secPerQ = elapsed / S.idx;
    var remaining = Math.round(secPerQ * (S.qs.length - S.idx));
    var totalMin = Math.round((elapsed + remaining) / 60);
    ptsStr = S.score+'pts | ⏱'+totalMin+'min';
  }
  document.getElementById('qsc2').textContent = ptsStr;
  document.getElementById('qsub').textContent = S.sub||'';

  var bdb = document.getElementById('bdg'); bdb.innerHTML='';
  bdg(bdb,'bp',(q.p||1)+'pt');
  if (S.nivel && S.nivel.ops) bdg(bdb,'bm','Nivel '+S.nivel.n+' · '+S.nivel.t);

  // NUEVO: Indicador de probabilidad real
  var prob = BRAIN.getProb(q.id);
  var heat = BRAIN.getHeatIcon(q.id);
  if (heat) bdg(bdb,'bheat',heat+' '+prob+'%');
  else if (q.f) bdg(bdb,'bf',(q.f/200*100).toFixed(0)+'%');

  if ((q.sim||0)>0.5) bdg(bdb,'bt','Trampa');
  var nc=(q.a||[]).filter(function(a){return a.ok;}).length;
  // Cuántas respuestas son correctas es una muleta NUESTRA: el examen
  // solo muestra los puntos de cada pregunta. Se mantiene mientras se
  // entrena y desaparece en los modos que imitan el examen real, porque
  // saber que son dos ya descarta la mitad de las combinaciones.
  if (nc>1 && !_modoExamenReal()) bdg(bdb,'bm',nc+' correctas');
  if (q.v||q.rta_v) bdg(bdb,'bv','Video');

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
  var qt=document.createElement('div'); qt.className='qtxt'; qt.style.flex='1'; qt.textContent=q.bg||'';
  var abt=document.createElement('button'); abt.className='audio-btn'; abt.innerHTML='&#x1F50A;';
  (function(txt){ abt.onclick=function(e){e.stopPropagation();speak(txt);}; })(q.bg||'');
  qrow.appendChild(qt); qrow.appendChild(abt); body.appendChild(qrow);

  // ES translation (always visible)
  if (q.es) {
    var esb=document.createElement('div'); esb.id='qesbox'; esb.className='qes-box';
    esb.innerHTML='<div class="qes-lbl">Traduccion ES</div><div class="qes-txt">'+
      esc(_sinPista(q.es))+'</div>';
    body.appendChild(esb);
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
    var atxt=document.createElement('div'); atxt.className='atxt'; atxt.textContent=a.t||'';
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
  ct.style.cssText='font-size:0.68rem;color:var(--fg3);margin:2px 0 5px';
  ct.textContent='\u00BFCu\u00E1nto te f\u00EDas de tu respuesta? (opcional)';
  body.appendChild(ct); body.appendChild(cr);

  // Explanation (hidden until confirmed)
  var ex=document.createElement('div'); ex.id='expbox'; ex.className='exp-box'; body.appendChild(ex);

  // DESTETE: el idioma lo decide la pregunta, no un interruptor global.
  // Nivel 0 -> BG+ES.  Nivel 1 y 2 -> BG, con la traducción a un toque.
  var _niv = 0;
  try { _niv = S.diez ? 0 : BRAIN.nivelIdioma(q.id); } catch(e) {}
  S.nivel = _niv;
  S.pista = false;
  S.showES = (_niv === 0);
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
  _LEX.t0 = Date.now();
  c.innerHTML =
    '<div style="text-align:center;padding:24px 8px">'+
      '<div style="font-size:0.68rem;color:var(--fg3);margin-bottom:14px">'+etiqueta+
        ' &nbsp;·&nbsp; '+(_LEX.i+1)+' de '+_LEX.cola.length+'</div>'+
      '<div style="font-size:1.55rem;font-weight:800;color:var(--fg);line-height:1.3;'+
        'margin-bottom:22px;word-break:break-word">'+esc(pregunta)+'</div>'+
      '<button class="rbtn p" style="width:100%;max-width:320px" onclick="revelarLex()">Ver respuesta</button>'+
      '<div style="font-size:0.62rem;color:var(--fg3);margin-top:14px;line-height:1.5">'+
        'Responde mentalmente ANTES de destapar. Solo cuenta si lo reconoces '+
        'en menos de '+_umbralSegs()+' segundos.</div>'+
    '</div>';
}
window.mostrarLex = mostrarLex;

function revelarLex() {
  var ms = Date.now() - _LEX.t0;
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
      '<div style="font-size:0.72rem;color:'+col+';font-weight:700;margin-bottom:16px">'+
        (ms/1000).toFixed(1)+' s'+(ms<=U?' · automático':' · aún estás traduciendo')+'</div>'+
      (e.op ? '<div style="background:rgba(239,68,68,.10);border:1px solid #ef4444;border-radius:8px;'+
        'padding:10px 12px;margin-bottom:12px;font-size:0.72rem;color:var(--fg2)">'+
        'No lo confundas con <b>'+esc(e.op.bg)+'</b> = '+esc(e.op.es)+'</div>' : '')+
      (e.nota ? '<div class="exp-b" style="text-align:left;font-size:0.68rem;color:var(--fg3);'+
        'margin-bottom:12px">'+esc(e.nota)+'</div>' : '')+
      (e.ej ? '<div style="background:var(--bg2);border-radius:8px;padding:10px 12px;'+
        'margin-bottom:16px;text-align:left">'+
        '<div style="font-size:0.62rem;color:var(--fg3);margin-bottom:4px">En el banco:</div>'+
        '<div style="font-size:0.72rem;color:var(--fg)">'+esc(e.ej.bg)+'</div>'+
        '<div style="font-size:0.68rem;color:var(--acc)">'+esc(e.ej.es)+'</div></div>' : '')+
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
  BRAIN.marcarBloque('lex');
  var e = AGENTS.etapaA();
  var c = document.getElementById('lex-body');
  c.innerHTML = '<div style="padding:22px 12px;text-align:center">'+
    '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">Sesión terminada</div>'+
    '<div style="font-size:0.78rem;color:var(--fg2);margin-bottom:16px">'+
      _LEX.rapidas+' de '+_LEX.cola.length+' reconocidas en menos de '+_umbralSegs()+' segundos</div>'+
    '<div style="background:var(--bg2);border-radius:10px;padding:12px 14px;text-align:left;'+
      'font-size:0.68rem;color:var(--fg3);line-height:1.6;margin-bottom:16px">'+
      (e.puerta
        ? 'Claves de la puerta: <b>'+e.puerta.automatizadas+' de '+e.puerta.total+'</b><br>' : '')+
      'Palabras decisivas: <b>'+e.decisivas.automatizadas+' de '+e.decisivas.total+'</b><br>'+
      'Léxico entero: <b>'+e.todo.automatizadas+' de '+e.todo.total+'</b><br>'+
      (e.abierta
        ? (e.superada
            ? 'Léxico terminado. Ya lees el examen entero sin muleta.'
            : 'Las preguntas están abiertas. El léxico sigue cada día hasta terminarlo.')
        : 'Faltan '+(e.puerta.total - e.puerta.automatizadas)+' claves para abrir las preguntas. '+
          'Cada una necesita 3 aciertos rápidos en días distintos: es el espaciado, no la prisa, '+
          'lo que las fija.')+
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
// eso te afecte. Va cerrado durante la Etapa A: son frases en búlgaro y
// juzgarlas sin saber leerlas es adivinar.
var _AF = null;

function openAfirm() {
  if (_puertaCerrada()) { avisoPuerta(); return; }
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
  _AF.actual = a; _AF.t0 = Date.now();
  c.innerHTML =
    '<div style="padding:20px 10px;text-align:center">'+
      '<div style="font-size:0.62rem;color:var(--fg3);margin-bottom:14px">'+
        (_AF.i+1)+' de '+_AF.cola.length+' &nbsp;·&nbsp; sale en '+a.n+' preguntas</div>'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);line-height:1.35;'+
        'margin-bottom:20px">'+esc(a.bg)+'</div>'+
      '<div style="display:flex;gap:8px">'+
        '<button class="rbtn" style="flex:1;background:#7f1d1d;color:#fff" onclick="responderAf(0)">Falsa</button>'+
        '<button class="rbtn p" style="flex:1" onclick="responderAf(1)">Verdadera</button>'+
      '</div>'+
      '<div style="font-size:0.62rem;color:var(--fg3);margin-top:14px;line-height:1.5">'+
        'Decide sin traducir. Si tienes que traducirla, ya has tardado demasiado.</div>'+
    '</div>';
}
window.mostrarAf = mostrarAf;

function responderAf(v) {
  var a = _AF.actual;
  var ms = Date.now() - _AF.t0;
  var bien = (!!v === !!a.v);
  if (bien) _AF.ok++;
  BRAIN.recordLex(a.k, bien, ms, 'af', 6000);
  document.getElementById('af-body').innerHTML =
    '<div style="padding:20px 10px;text-align:center">'+
      '<div style="font-size:1.35rem;font-weight:800;color:'+(bien?'#22c55e':'#ef4444')+';'+
        'margin-bottom:8px">'+(bien?'✅ ':'❌ ')+(a.v?'VERDADERA':'FALSA')+'</div>'+
      '<div style="font-size:0.95rem;color:var(--fg);line-height:1.35;margin-bottom:8px">'+
        esc(a.bg)+'</div>'+
      '<div style="font-size:0.78rem;color:var(--acc);line-height:1.35;margin-bottom:14px">'+
        esc(a.es || '')+'</div>'+
      '<div class="exp-b" style="text-align:left;font-size:0.68rem;color:var(--fg3);margin-bottom:14px">'+
        'Sale en '+a.n+' preguntas del banco y en todas es '+(a.v?'correcta':'falsa')+'. '+
        'Preguntas: '+a.ids.slice(0,6).join(', ')+(a.ids.length>6?'…':'')+'</div>'+
      '<button class="rbtn p" style="width:100%" onclick="siguienteAf()">Siguiente</button>'+
    '</div>';
}
window.responderAf = responderAf;

function siguienteAf() { _AF.i++; mostrarAf(); }
window.siguienteAf = siguienteAf;

function _finAf() {
  BRAIN.marcarBloque('afirm');
  var e = BRAIN.estadoLex(Object.keys(_AF.mapa));
  document.getElementById('af-body').innerHTML =
    '<div style="padding:22px 12px;text-align:center">'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">'+
        _AF.ok+' de '+_AF.cola.length+'</div>'+
      '<div style="font-size:0.72rem;color:var(--fg2);margin-bottom:16px">'+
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
  if (_puertaCerrada()) { avisoPuerta(); return; }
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
      '<div style="font-size:0.68rem;color:var(--fg3);line-height:1.5;margin-bottom:12px">'+
        top.length+' familias en las que el enunciado se repite y lo que cambia es el dibujo. '+
        'Aquí la respuesta no está en las palabras: cada imagen tiene la suya, y el repertorio '+
        'de respuestas posibles es cerrado. Míralas juntas y deja de dudar.</div>'+
      top.map(function(f,i){
        var real = F.indexOf(f);
        return '<button onclick="verGaleria('+real+')" style="display:block;width:100%;'+
          'text-align:left;background:var(--bg2);border:1px solid var(--bg4);border-radius:10px;'+
          'padding:10px 12px;margin-bottom:8px;cursor:pointer">'+
          '<div style="font-size:0.72rem;font-weight:700;color:var(--fg);line-height:1.35">'+
            esc(f.es || f.bg)+'</div>'+
          '<div style="font-size:0.62rem;color:var(--acc);margin-top:3px">'+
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
    '<div style="font-size:0.72rem;color:var(--acc);margin-bottom:12px">'+esc(_sinPista(f.es))+'</div>'+
    f.qs.map(function(q){
      var ok = q.a.filter(function(a){ return a.ok; })
        .map(function(a){ return '<div style="font-size:0.72rem;color:var(--fg);line-height:1.35">'+
          esc(a.t||'')+'</div>'+(a.es?'<div style="font-size:0.68rem;color:var(--acc);line-height:1.35">'+
          esc(a.es)+'</div>':''); }).join('');
      return '<div style="background:var(--bg2);border-radius:10px;padding:10px;margin-bottom:10px">'+
        imgTag(q.i, 'width:100%;border-radius:8px;background:#fff;margin-bottom:8px', 'Imagen de la pregunta')+
        '<div style="border-left:3px solid #22c55e;padding-left:8px">'+ok+'</div>'+
        (esVerificada(q) && q.explain
          ? '<div style="font-size:0.66rem;color:var(--fg3);line-height:1.45;margin-top:8px">'+
            esc(q.explain)+'</div>' : '')+
        '</div>';
    }).join('')+
    '<button class="rbtn p" style="width:100%" onclick="BRAIN.marcarBloque(\'galeria\');toast(\'Familia repasada\');verGaleria()">He repasado esta familia</button>';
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
function _fotoVideo(q) {
  return (q && (q.v || q.rta_v)) ? 'vid/' + q.id + '.jpg' : null;
}

function openFlashVideos() {
  if (_puertaCerrada()) { avisoPuerta(); return; }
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
    '<div style="font-size:0.62rem;color:var(--fg3);text-align:center;margin-bottom:8px">'+
      (_VF.i+1)+' de '+_VF.pool.length+' · clip '+(q.v||q.rta_v)+' · '+(q.p||1)+' pt</div>'+
    frameTag(q.id, 'width:100%;border-radius:10px;margin-bottom:10px')+
    '<div id="fvid-falta" style="display:none;font-size:0.68rem;color:var(--fg3);'+
      'background:var(--bg2);border-radius:8px;padding:10px;margin-bottom:10px">'+
      'No encuentro el fotograma de esta pregunta. Debe estar en '+
      'Download/avtoizpit_offline/vidjpg/'+q.id+'.jpg</div>'+
    '<div style="font-size:0.82rem;font-weight:700;color:var(--fg);line-height:1.35;margin-bottom:4px">'+
      esc(q.bg||'')+'</div>'+
    '<div style="font-size:0.72rem;color:var(--fg3);margin-bottom:12px">'+esc(_sinPista(q.es||''))+'</div>'+
    (_VF.visto
      ? q.a.filter(function(a){ return a.ok; }).map(function(a){
          return '<div style="background:var(--bg2);border-left:3px solid #22c55e;border-radius:6px;'+
            'padding:8px 10px;margin-bottom:6px">'+
            '<div style="font-size:0.72rem;color:var(--fg);line-height:1.4">'+esc(a.t||'')+'</div>'+
            (a.es?'<div style="font-size:0.68rem;color:var(--acc);line-height:1.4">'+esc(a.es)+'</div>':'')+
            '</div>';
        }).join('')+
        (q.explain ? '<div class="exp-b" style="text-align:left;font-size:0.68rem;color:var(--fg3);'+
          'margin:10px 0">'+esc(q.explain)+'</div>' : '')+
        (q.rta_url ? '<a href="'+q.rta_url+'" target="_blank" rel="noopener" '+
          'style="display:block;text-align:center;font-size:0.68rem;color:var(--acc);'+
          'margin-bottom:10px">Ver el clip entero ↗</a>' : '')+
        '<div style="display:flex;gap:8px">'+
          '<button class="rbtn" style="flex:1" onclick="pasarFlashVid(-1)">Anterior</button>'+
          '<button class="rbtn p" style="flex:1" onclick="pasarFlashVid(1)">Siguiente</button>'+
        '</div>'
      : '<button class="rbtn p" style="width:100%" onclick="revelarFlashVid()">Ver la respuesta</button>'+
        '<div style="font-size:0.62rem;color:var(--fg3);margin-top:10px;text-align:center;line-height:1.5">'+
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
  if (_VF.i === _VF.pool.length - 1) BRAIN.marcarBloque('videos');
}
window.pasarFlashVid = pasarFlashVid;

// ══════════════════════════════════════════════════════════════════
// SOLO LAS VERDADES · leer lo cierto, sin elegir
// ══════════════════════════════════════════════════════════════════
// Medido sobre el banco: hay 57 familias de preguntas que comparten el
// mismo enunciado y NO dependen de ninguna imagen. Dentro de ellas, el
// 100% de las opciones es siempre verdadera o siempre falsa, en las 202
// preguntas que las forman. Es decir: no son 202 preguntas, son 57 listas.
// Aprendida la lista, se contesta cualquier permutación que salga.
// En las familias CON imagen esto NO vale: ahí la misma opción es cierta
// con un dibujo y falsa con otro, y por eso quedan fuera de aquí.
var _VER = null;

function _normEnun(t) {
  return String(t || '').toLowerCase()
    .replace(/[«»„”:.,;!?()]/g, '').replace(/\s+/g, ' ').trim();
}

// Construye las familias una sola vez por sesión: recorrer todas las
// preguntas en cada pintado sería tirar batería sin motivo.
var _VER_FAM = null;
function _familiasVerdad() {
  if (_VER_FAM) return _VER_FAM;
  var g = {};
  (typeof ALL !== 'undefined' ? ALL : []).forEach(function(q){
    if (q.i) return;                       // con imagen manda el dibujo
    if (!q.a || q.a.some(function(a){ return !a.t; })) return;
    var k = _normEnun(q.bg);
    (g[k] = g[k] || []).push(q);
  });
  _VER_FAM = Object.keys(g).filter(function(k){ return g[k].length > 1; })
    .map(function(k){
      var qs = g[k], op = {};
      qs.forEach(function(q){ q.a.forEach(function(a){
        var t = a.t;
        if (!op[t]) op[t] = { bg:t, es:a.es || '', ok:0, ko:0 };
        a.ok ? op[t].ok++ : op[t].ko++;
      }); });
      var lista = Object.keys(op).map(function(t){ return op[t]; });
      return {
        bg: qs[0].bg, es: qs[0].es || '', n: qs.length,
        ver: lista.filter(function(o){ return o.ok && !o.ko; }),
        fal: lista.filter(function(o){ return !o.ok && o.ko; }),
        mix: lista.filter(function(o){ return o.ok && o.ko; }).length
      };
    })
    .filter(function(f){ return f.ver.length; })
    .sort(function(a,b){ return b.n - a.n; });
  return _VER_FAM;
}

function openVerdades() {
  if (_puertaCerrada()) { avisoPuerta(); return; }
  if (typeof ALL === 'undefined' || !ALL.length) { toast('Banco no cargado'); return; }
  show('s-verdades');
  verVerdades('fam');
}
window.openVerdades = openVerdades;

function verVerdades(tipo, idx) {
  var c = document.getElementById('ver-body');
  if (!c) return;
  var fams = _familiasVerdad();
  var tabs =
    '<div style="display:flex;gap:8px;margin-bottom:12px">'+
      '<button class="rbtn'+(tipo==='fam'?' p':'')+'" style="flex:1" onclick="verVerdades(\'fam\')">Por familias</button>'+
      '<button class="rbtn'+(tipo==='una'?' p':'')+'" style="flex:1" onclick="verVerdades(\'una\')">Una a una</button>'+
    '</div>';

  if (tipo === 'fam' && idx === undefined) {
    var preg = fams.reduce(function(a,f){ return a + f.n; }, 0);
    c.innerHTML = tabs +
      '<div style="font-size:0.68rem;color:var(--fg3);line-height:1.5;margin-bottom:12px">'+
        fams.length+' familias que se repiten con el mismo enunciado y sin imagen, '+
        preg+' preguntas en total. Dentro de cada una, cada afirmación es siempre '+
        'verdadera o siempre falsa: apréndete la lista y da igual cómo te la permuten.</div>'+
      fams.map(function(f,i){
        return '<button onclick="verVerdades(\'fam\','+i+')" style="display:block;width:100%;'+
          'text-align:left;background:var(--bg2);border:1px solid var(--bg4);border-radius:10px;'+
          'padding:10px 12px;margin-bottom:8px;cursor:pointer">'+
          '<div style="font-size:0.72rem;font-weight:700;color:var(--fg);line-height:1.35">'+
            esc(f.es || f.bg)+'</div>'+
          '<div style="font-size:0.62rem;color:var(--acc);margin-top:3px">'+
            f.n+' preguntas · '+f.ver.length+' verdaderas · '+f.fal.length+' falsas</div>'+
          '</button>';
      }).join('');
    return;
  }

  if (tipo === 'fam') {
    var f = fams[idx];
    if (!f) return verVerdades('fam');
    var fila = function(o, verde){
      return '<div style="background:var(--bg2);border-left:3px solid '+(verde?'#22c55e':'#ef4444')+';'+
        'border-radius:6px;padding:8px 10px;margin-bottom:6px">'+
        '<div style="font-size:0.72rem;color:var(--fg);line-height:1.4">'+esc(o.bg)+'</div>'+
        (o.es ? '<div style="font-size:0.68rem;color:'+(verde?'var(--acc)':'var(--fg3)')+';line-height:1.4">'+esc(o.es)+'</div>' : '')+
        '</div>';
    };
    c.innerHTML =
      '<button class="rbtn" style="margin-bottom:12px" onclick="verVerdades(\'fam\')">← Todas las familias</button>'+
      '<div style="font-size:0.9rem;font-weight:800;color:var(--fg);line-height:1.35;margin-bottom:4px">'+
        esc(f.bg)+'</div>'+
      '<div style="font-size:0.78rem;color:var(--acc);margin-bottom:12px">'+esc(f.es)+'</div>'+
      '<div style="font-size:0.62rem;color:#22c55e;font-weight:700;margin-bottom:6px">SIEMPRE VERDADERAS ('+f.ver.length+')</div>'+
      f.ver.map(function(o){ return fila(o, true); }).join('')+
      (f.fal.length
        ? '<div style="font-size:0.62rem;color:#ef4444;font-weight:700;margin:14px 0 6px">SIEMPRE FALSAS ('+f.fal.length+')</div>'+
          f.fal.map(function(o){ return fila(o, false); }).join('')
        : '')+
      (f.mix ? '<div style="font-size:0.62rem;color:var(--fg3);margin-top:10px">'+f.mix+
        ' opción(es) de esta familia cambian según el caso: esas hay que leerlas.</div>' : '');
    return;
  }

  // UNA A UNA: el enunciado con su respuesta correcta, para leer seguido
  if (!_VER || _VER.tipo !== 'una') {
    var pool = (typeof ALL !== 'undefined' ? ALL : []).filter(function(q){
      return q.a && q.a.some(function(a){ return a.ok && a.t; });
    }).sort(function(a,b){ return (b.f||0)*(b.p||1) - (a.f||0)*(a.p||1); });
    _VER = { tipo:'una', pool: pool, i: 0 };
  }
  var q = _VER.pool[_VER.i];
  if (!q) { _VER = null; return verVerdades('fam'); }
  c.innerHTML = tabs +
    '<div style="font-size:0.62rem;color:var(--fg3);text-align:center;margin-bottom:10px">'+
      (_VER.i+1)+' de '+_VER.pool.length+' · ordenadas por lo que valen en el examen</div>'+
    '<div style="font-size:0.82rem;font-weight:700;color:var(--fg);line-height:1.35;margin-bottom:4px">'+
      esc(q.bg)+'</div>'+
    '<div style="font-size:0.72rem;color:var(--fg3);margin-bottom:12px">'+esc(_sinPista(q.es||''))+'</div>'+
    q.a.filter(function(a){ return a.ok; }).map(function(a){
      return '<div style="background:var(--bg2);border-left:3px solid #22c55e;border-radius:6px;'+
        'padding:8px 10px;margin-bottom:6px">'+
        '<div style="font-size:0.72rem;color:var(--fg);line-height:1.4">'+esc(a.t||'(imagen)')+'</div>'+
        (a.es ? '<div style="font-size:0.68rem;color:var(--acc);line-height:1.4">'+esc(a.es)+'</div>' : '')+
        '</div>';
    }).join('')+
    '<div style="display:flex;gap:8px;margin-top:12px">'+
      '<button class="rbtn" style="flex:1" onclick="pasarVerdad(-1)">Anterior</button>'+
      '<button class="rbtn p" style="flex:1" onclick="pasarVerdad(1)">Siguiente</button>'+
    '</div>';
}
window.verVerdades = verVerdades;

function pasarVerdad(d) {
  if (!_VER) return;
  _VER.i = Math.max(0, Math.min(_VER.pool.length - 1, _VER.i + d));
  verVerdades('una');
}
window.pasarVerdad = pasarVerdad;

// ══════════════════════════════════════════════════════════════════
// ¿CUÁNTAS HAY QUE MARCAR? · el reflejo de las multirrespuesta
// ══════════════════════════════════════════════════════════════════
// Marcar una casilla de menos da CERO puntos, igual que fallarlas todas.
// 542 preguntas del banco tienen más de una correcta, y en el examen no
// te dicen cuántas. Aquí no se contesta la pregunta: solo se decide
// cuántas casillas pide, que es una habilidad aparte y se entrena en
// segundos. Medido sobre el banco: con 2 opciones SIEMPRE es una sola
// (291 de 291); con 4 opciones y «забранено» en el enunciado, son varias
// el 92% de las veces.
var _CUA = null;

function openCuantas() {
  if (_puertaCerrada()) { avisoPuerta(); return; }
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
  _CUA.actual = q; _CUA.t0 = Date.now();
  var ops = q.a.map(function(a){
    return '<div style="background:var(--bg2);border:1px solid var(--bg4);border-radius:8px;'+
      'padding:8px 10px;margin-bottom:6px;font-size:0.72rem;color:var(--fg2);text-align:left">'+
      (a.t ? esc(a.t) : '🖼️ (opción con imagen)')+'</div>';
  }).join('');
  c.innerHTML =
    '<div style="padding:16px 8px">'+
      '<div style="font-size:0.62rem;color:var(--fg3);margin-bottom:10px;text-align:center">'+
        (_CUA.i+1)+' de '+_CUA.cola.length+' &nbsp;·&nbsp; '+(q.p||1)+' pt</div>'+
      '<div style="font-size:0.9rem;font-weight:700;color:var(--fg);line-height:1.35;'+
        'margin-bottom:12px">'+esc(q.bg||'')+'</div>'+
      ops+
      '<div style="font-size:0.62rem;color:var(--fg3);margin:12px 0 8px;text-align:center">'+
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
    ? 'Con solo 2 opciones nunca son varias: 291 de 291 en el banco.'
    : (/забранено/i.test(q.bg||'') && q.a.length === 4
        ? 'Cuatro opciones y «забранено» en el enunciado: son varias el 92% de las veces.'
        : (/^кои/i.test((q.bg||'').trim())
            ? '«Кои» en plural: siempre son varias.'
            : (/\sли\s/i.test(' '+(q.bg||'')+' ')
                ? 'Lleva «ли», es una pregunta de sí o no: una sola el 95% de las veces.'
                : 'Con 4 opciones el reparto es 44% una, 32% dos, 23% tres. Aquí hay que leer.')));
  var c = document.getElementById('cua-body');
  c.innerHTML =
    '<div style="padding:22px 10px;text-align:center">'+
      '<div style="font-size:1.55rem;font-weight:800;color:'+(bien?'#22c55e':'#ef4444')+';'+
        'margin-bottom:6px">'+(bien?'✅':'❌')+' '+real+'</div>'+
      '<div style="font-size:0.78rem;color:var(--fg2);margin-bottom:14px">'+
        (bien?'Correcto':'Eran '+real)+'</div>'+
      '<div class="exp-b" style="text-align:left;font-size:0.68rem;color:var(--fg3);'+
        'margin-bottom:16px">'+esc(pista)+'</div>'+
      '<button class="rbtn p" style="width:100%" onclick="siguienteCua()">Siguiente</button>'+
    '</div>';
}
window.responderCua = responderCua;

function siguienteCua() { _CUA.i++; mostrarCua(); }
window.siguienteCua = siguienteCua;

function _finCua() {
  BRAIN.marcarBloque('cuantas');
  var pct = Math.round(_CUA.ok / _CUA.cola.length * 100);
  document.getElementById('cua-body').innerHTML =
    '<div style="padding:22px 12px;text-align:center">'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">'+
        _CUA.ok+' de '+_CUA.cola.length+' &nbsp;('+pct+'%)</div>'+
      '<div style="font-size:0.72rem;color:var(--fg2);margin-bottom:16px">'+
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
// entran en el recuento de la Etapa A ni tocan la puerta.
// Va abierto durante la Etapa A a propósito: es teoría, no práctica de
// preguntas, y es lo que se puede hacer los días en que el léxico ya
// está al día.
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
  _CIF.t0 = Date.now();
  c.innerHTML =
    '<div style="text-align:center;padding:24px 8px">'+
      '<div style="font-size:0.68rem;color:var(--fg3);margin-bottom:14px">'+esc(e.t)+
        ' &nbsp;·&nbsp; '+(_CIF.i+1)+' de '+_CIF.cola.length+'</div>'+
      (e.img ? imgTag(e.img, 'max-width:170px;width:60%;border-radius:8px;background:#fff;margin-bottom:14px', 'Señal de la pregunta') : '')+
      '<div style="font-size:1.15rem;font-weight:800;color:var(--fg);line-height:1.35;'+
        'margin-bottom:22px">'+esc(e.q)+'</div>'+
      '<button class="rbtn p" style="width:100%;max-width:320px" onclick="revelarCif()">Ver respuesta</button>'+
      '<div style="font-size:0.62rem;color:var(--fg3);margin-top:14px;line-height:1.5">'+
        'Di la cifra en voz alta antes de destapar. Si son dos números, hacen falta los dos.</div>'+
    '</div>';
}
window.mostrarCif = mostrarCif;

function revelarCif() {
  var ms = Date.now() - _CIF.t0;
  var e = _CIF.actual;
  _CIF.ms = ms;
  var col = ms <= CIF_MS ? '#22c55e' : '#eab308';
  document.getElementById('cif-body').innerHTML =
    '<div style="text-align:center;padding:20px 8px">'+
      (e.img ? imgTag(e.img, 'max-width:120px;width:45%;border-radius:8px;background:#fff;margin-bottom:10px', 'Señal de la pregunta') : '')+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--acc);margin-bottom:6px;'+
        'line-height:1.35">'+esc(e.r)+'</div>'+
      '<div style="font-size:0.72rem;color:'+col+';font-weight:700;margin-bottom:14px">'+
        (ms/1000).toFixed(1)+' s</div>'+
      '<div style="background:var(--bg2);border-radius:8px;padding:10px 12px;'+
        'margin-bottom:12px;text-align:left">'+
        '<div style="font-size:0.62rem;color:var(--fg3);margin-bottom:4px">Así aparece en el examen:</div>'+
        '<div style="font-size:0.78rem;color:var(--fg);line-height:1.4">'+esc(e.bg)+'</div>'+
        '<div style="font-size:0.68rem;color:var(--acc);line-height:1.4">'+esc(e.bges)+'</div></div>'+
      (e.nota ? '<div class="exp-b" style="text-align:left;font-size:0.68rem;color:var(--fg3);'+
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
  BRAIN.marcarBloque('cifras');
  var e = BRAIN.estadoLex(_cifClaves());
  document.getElementById('cif-body').innerHTML =
    '<div style="padding:22px 12px;text-align:center">'+
      '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin-bottom:10px">Sesión terminada</div>'+
      '<div style="font-size:0.78rem;color:var(--fg2);margin-bottom:16px">'+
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
    'padding:10px 12px;margin-bottom:14px;font-size:0.68rem;color:var(--fg2);line-height:1.5;text-align:left">'+
    '\uD83E\uDDE0 <b>Ahora no abras nada.</b> Lo que acabas de estudiar se fija en la pausa, no '+
    'mientras sigues leyendo. Quince minutos sin pantalla, o directamente a dormir, valen más '+
    'que otra sesión seguida.</div>';
}

// ── Presupuesto de tiempo del dia ────────────────────────────────
// Declarar cuantos minutos tienes cambia QUE bloques entran, no solo el
// orden. Sin esto, un plan de 70 minutos con 20 disponibles se abandona
// siempre por el final, que es donde estan velocidad y errores.
function _presupuestoHoy() {
  try {
    var v = JSON.parse(localStorage.getItem('presupuesto') || 'null');
    if (v && v.d === new Date().toDateString()) return v.m;
  } catch(e) {}
  return null;
}
function setPresupuesto(m) {
  if (m) localStorage.setItem('presupuesto', JSON.stringify({d:new Date().toDateString(), m:m}));
  else localStorage.removeItem('presupuesto');
  openMisionDia();
}
window.setPresupuesto = setPresupuesto;

// ── MODO GUIADO ──────────────────────────────────────────────────
// El Profesor decide QUE toca hoy. Con el modo guiado activo, los modos
// que no estan en el plan del dia quedan bloqueados: no es un castigo,
// es que elegir bien que estudiar es justo lo dificil, y esa decision es
// precisamente el trabajo del entrenador.
function _guiadoOn() { return localStorage.getItem('guiado_off') !== '1'; }

// CARRIL ÚNICO. Abierto solo el modo del paso que toca AHORA, no los
// cuatro bloques del día. El plan es una secuencia: mientras el paso 2
// esté por delante, abrirlo es saltarse el orden que lo hace funcionar.
// Con el día cerrado se devuelve null y se abre todo: ya ha hecho lo
// que tocaba, y de ahí en adelante manda él. Con la Etapa A activa no,
// porque cerrar el día leyendo no desbloquea preguntas.
function _modosPermitidos() {
  var permitidos = {};
  try {
    var p = AGENTS.pasoActual(ALL, VIDS, _presupuestoHoy());
    if (!p.bloque) return p.plan && p.plan.etapaA ? permitidos : null;
    var m = ((p.bloque.fn || '').match(/mod\('([^']+)'\)/) || [])[1];
    if (m) permitidos[m] = p.bloque.t;
  } catch(e) { return null; }
  return permitidos;
}

// Botones que abren preguntas sin pasar por mod(). Con el candado
// echado hay que marcarlos igual: un botón que se pulsa y no hace nada
// parece una avería, no un candado.
var _ABRE_PREGUNTAS = ['modoVelocidad(', 'modoNocturno(', 'modoSe\u00f1alesVisual(',
                       'startSet(', 'startCorrectiveFeedback(', 'openSearch('];

function aplicarModoGuiado() {
  var permitidos = _guiadoOn() ? _modosPermitidos() : null;
  var cerrada = _puertaCerrada();
  document.querySelectorAll('[onclick]').forEach(function(btn){
    var oc = btn.getAttribute('onclick') || '';
    var m = oc.match(/^mod\('([^']+)'\)/);
    var otro = _ABRE_PREGUNTAS.some(function(pre){ return oc.indexOf(pre) === 0; });
    if (!m && !otro) return;
    var modo = m ? m[1] : null;
    // siempre se parte de limpio: si no, un botón desbloqueado ayer se
    // queda gris para siempre
    btn.classList.remove('bloq');
    var cd = btn.querySelector('.cd');
    if (cd && btn.dataset.cdOrig) { cd.textContent = btn.dataset.cdOrig; }
    var bloq;
    if (cerrada)          bloq = (modo !== 'lex');
    else if (otro)        bloq = false;      // fuera de la Etapa A, como antes
    else if (!permitidos) bloq = false;
    else                  bloq = !permitidos[modo];
    if (!bloq) return;
    btn.classList.add('bloq');
    if (cd) {
      if (!btn.dataset.cdOrig) btn.dataset.cdOrig = cd.textContent;
      cd.textContent = cerrada ? '🔒 Primero, aprender a leer' : '🔒 Hoy no toca';
    }
  });
  var av = document.getElementById('guiado-aviso');
  if (av) {
    // guardar el texto original ANTES de pisarlo: si el primer render ya
    // es con el candado echado y no se guarda aquí, al abrir la puerta el
    // aviso se queda contando un candado que ya no existe
    if (!av.dataset.orig) av.dataset.orig = av.innerHTML;
    av.style.display = ((permitidos || cerrada) ? '' : 'none');
    if (cerrada) {
      var falta = 0;
      try { var eG = AGENTS.etapaA(); if (eG && eG.puerta) falta = eG.puerta.total - eG.puerta.automatizadas; }
      catch (e) {}
      av.innerHTML = '\uD83D\uDD12 <b>Etapa A: primero, aprender a leer.</b> Las preguntas est\u00e1n ' +
        'cerradas (salvo las 10 de hoy) hasta que reconozcas las claves que abren la puerta' +
        (falta ? ' (faltan ' + falta + ')' : '') + '. Mientras tanto: l\u00e9xico y leyes. ' +
        'Este candado no lo levanta el interruptor de Ajustes.';
    } else {
      av.innerHTML = av.dataset.orig;
    }
  }
}
window.aplicarModoGuiado = aplicarModoGuiado;

function toggleGuiado() {
  var off = localStorage.getItem('guiado_off') === '1';
  localStorage.setItem('guiado_off', off ? '0' : '1');
  var b = document.getElementById('guiado-btn');
  if (b) b.textContent = off ? 'Activado' : 'Desactivado';
  try { aplicarModoGuiado(); } catch(e) {}
}
window.toggleGuiado = toggleGuiado;

// intercepta mod() cuando el modo esta bloqueado
var _modOrig = null;
function _modGuard(m) {
  // Con la puerta cerrada solo pasa el léxico. Las excepciones de abajo
  // (secciones, familias, pares, destete) abren preguntas: valen dentro
  // del modo guiado, no contra el candado.
  if (m !== 'lex' && _puertaCerrada()) { avisoPuerta(); return; }
  var permitidos = _guiadoOn() ? _modosPermitidos() : null;
  if (permitidos && !permitidos[m] && String(m).indexOf('sec_') !== 0 && String(m).indexOf('fam_') !== 0 && m !== 'pares' && m !== 'destete' && m !== 'lex') {
    var sig = AGENTS.planDia(ALL, VIDS).bloques.filter(function(b){return !b.hecho;})[0];
    if (sig && sig.ley) {
      toast('📖 Antes toca leer la ley de hoy');
      abrirLey(sig.ley);
      return;
    }
    toast('🔒 Hoy no toca. El Profesor pide: ' + (sig ? sig.t : 'nada más por hoy'));
    openMisionDia();
    return;
  }
  return _modOrig(m);
}

// ── Siguiente paso al terminar una sesion ────────────────────────
function _pintarSiguientePaso() {
  var cont = document.getElementById('res-siguiente');
  if (!cont) return;
  var plan, sig;
  try { plan = AGENTS.planDia(ALL, VIDS); } catch(e) { cont.innerHTML=''; return; }
  sig = plan.bloques.filter(function(b){ return !b.hecho; })[0];
  if (!sig) {
    cont.innerHTML = '<div style="background:rgba(34,197,94,.12);border:1px solid #22c55e;'+
      'border-radius:10px;padding:14px;margin-bottom:10px;text-align:left">'+
      '<div style="font-weight:800;color:var(--fg);margin-bottom:4px">✅ Has terminado el día</div>'+
      '<div style="font-size:0.68rem;color:var(--fg2);line-height:1.6">Seguir ahora rinde poco: '+
      'lo estudiado necesita una noche para consolidarse. Vuelve mañana.</div></div>';
    return;
  }
  cont.innerHTML = '<div style="background:var(--bg2);border:1px solid var(--acc);border-radius:10px;'+
    'padding:14px;margin-bottom:10px;text-align:left">'+
    '<div style="font-size:0.62rem;color:var(--fg3);text-transform:uppercase;letter-spacing:.5px">Ahora toca</div>'+
    '<div style="font-weight:800;color:var(--fg);margin:2px 0 4px">'+sig.emoji+' '+esc(sig.t)+'</div>'+
    '<div style="font-size:0.68rem;color:var(--fg3);line-height:1.5;margin-bottom:10px">'+esc(sig.porque)+'</div>'+
    '<button class="rbtn p" style="width:100%" onclick="'+sig.fn+'">Empezar · '+esc(sig.detalle)+' · ~'+sig.min+' min</button>'+
    '</div>';
}
window._pintarSiguientePaso = _pintarSiguientePaso;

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

// ── Modo Confusiones ─────────────────────────────────────────────
// Pantalla Reglas: la lista de familias con su estado, para practicar la
// que falle. Es el mismo diagnostico del Profesor, accesible por su cuenta.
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
          '<div style="font-size:0.68rem;font-weight:700;color:var(--fg);flex:1">'+esc(f.t)+'</div>'+
          '<div style="font-size:0.68rem;font-weight:700;color:'+col+'">'+f.dominadas+'/'+f.total+'</div>'+
        '</div>'+
        '<div style="height:5px;background:var(--bg4);border-radius:3px;overflow:hidden;margin:6px 0 4px">'+
          '<div style="height:100%;width:'+f.pct+'%;background:'+col+'"></div></div>'+
        '<div style="font-size:0.62rem;color:var(--fg3)">'+
          (f.falladas ? '\u2717 fallas '+f.falladas+' de '+f.total : 'sin fallos pendientes')+
          (f.leida ? ' \u00b7 ley le\u00edda' : ' \u00b7 \ud83d\udcd6 ley sin leer')+'</div>'+
        '<div style="font-size:0.66rem;color:var(--fg2);line-height:1.4;margin-top:4px">'+esc(f.regla)+'</div>'+
        '</button>';
    });
    c.innerHTML = h || '<div class="sett-row"><div class="sett-sub">Todav\u00eda no hay datos. '+
      'Empieza por Hoy y vuelve cuando el Profesor tenga algo que medir.</div></div>';
  }
  show('s-reglas');
}
window.openReglas = openReglas;

function openConfusiones() {
  var lista = BRAIN.getConfusiones(2);
  var c = document.getElementById('conf-list');
  if (!c) { show('home'); return; }
  if (!lista.length) {
    c.innerHTML = '<div class="sett-row"><div class="sett-sub">Todavía no hay confusiones repetidas. ' +
      'Aparecen aquí cuando eliges DOS veces la misma respuesta equivocada en una pregunta. ' +
      'Son las que más puntos te quitan, porque no fallas al azar: entiendes algo al revés.</div></div>';
    show('s-confus'); return;
  }
  var html = '<div class="sett-row"><div class="sett-sub">' + lista.length +
    ' confusiones repetidas. No son despistes: en cada una eliges siempre la misma opción equivocada.</div>' +
    '<button class="sett-btn" style="margin-top:8px" onclick="mod(\'confus\')">🎯 Practicar solo estas</button></div>';
  lista.slice(0, 40).forEach(function(x) {
    var q = ALL_MAP[x.id];
    html += '<div class="sett-row">' +
      '<div class="sett-lbl" style="font-size:0.7rem">' + esc((q && (q.es||q.bg) || ('#'+x.id)).substring(0,110)) + '</div>' +
      '<div class="exp-b" style="color:#ef4444;margin-top:6px">✗ Tú eliges (' + x.veces + ' veces): ' + esc(x.elegida) + '</div>' +
      '<div class="exp-b" style="color:#22c55e">✓ Correcta: ' + esc(x.correcta) + '</div>' +
      '</div>';
  });
  c.innerHTML = html;
  show('s-confus');
}
window.openConfusiones = openConfusiones;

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
  var q=S.qs[S.idx];
  var nc=(q.a||[]).filter(function(a){return a.ok;}).length;
  // CRITICAL FIX: use local container
  var box=document.getElementById('ans-box');
  if (!box) return;
  var btns=box.querySelectorAll('.ans');
  if (nc<=1) {
    S.sel=[i];
    for(var j=0;j<btns.length;j++) btns[j].classList.toggle('sel',j===i);
  } else {
    var p=S.sel.indexOf(i);
    if(p>=0){S.sel.splice(p,1);if(btns[i])btns[i].classList.remove('sel');}
    else{S.sel.push(i);if(btns[i])btns[i].classList.add('sel');}
  }
  document.getElementById('btn-ok').disabled = S.sel.length===0;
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
  var timeSpent=Math.round((Date.now()-_qStart)/1000);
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

  if(isOK){S.score+=(q.p||1);S.ok++;}
  else {
    S.ko++;
    S.failedIds = (S.failedIds||[]).concat(q.id);
    // reencolar para relearning (una sola vez por pregunta y sesion)
    S._vistas = S._vistas || {};
    if (!S.exam && !S._vistas[q.id]) {
      S._vistas[q.id] = 1;
      S._reponer = (S._reponer||[]).concat(q);
    }
  }
  var _modo = (S.nivel === 0) ? 'es' : (S.pista ? 'pista' : 'bg');
  BRAIN.recordAnswer(q.id,isOK,S.confidence,timeSpent,_modo);
  if (S.diez) _diezHecha(q.id);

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

  _avisoConf = _avisoSeguridad(isOK, S.confidence) + _avisoConf;

  var ex=document.getElementById('expbox');
  if (S.dryRun) {
    // Modo seco: solo muestra "→ Respuesta guardada"
    ex.className='exp-box show';
    ex.innerHTML='<div class="exp-h ok">✏️ Respuesta registrada</div>'+
      '<div class="exp-b" style="color:var(--fg3);font-size:0.65rem">El resultado se revela al final del examen.</div>';
  } else {
    ex.className='exp-box show'+(isOK?'':' err');
    var _cuerpo = '<div class="exp-h '+(isOK?'ok':'err')+'">'+(isOK?'✅ Correcto':'❌ Incorrecto')+'</div>'+
      _avisoConf +
      (esVerificada(q)
        ? '<div class="exp-b">'+(q.explain||(isOK?'Bien hecho!':'Repasa esta pregunta.'))+'</div>'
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

  EXAM_LOG.push({q:q,sel:S.sel.slice(),cis:cis,ok:isOK,time:timeSpent});
  document.getElementById('qsc2').textContent=S.dryRun?'?':S.score+' pts';

  // ── FEEDBACK DE VELOCIDAD individual ─────────────────────────────
  var speedEl = document.getElementById('q-speed');
  if (speedEl && timeSpent > 0) {
    // La meta baja a medida que dominas la pregunta: 25s la primera vez,
    // 15s cuando ya llevas racha y 10s si esta dominada. Asi entrenas
    // los <20 min del examen, no solo el acierto.
    var meta  = _metaSeg(q.id);
    var color = timeSpent<=meta?'#22c55e':timeSpent<=meta*1.6?'#eab308':'#ef4444';
    var icon  = timeSpent<=meta?'⚡':timeSpent<=meta*1.6?'✓':'🐢';
    speedEl.innerHTML = '<span style="color:'+color+';font-size:0.62rem">'+icon+' '+timeSpent+'s / meta '+meta+'s</span>';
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
  var el=Math.round((Date.now()-S.t0)/1000);
  var mm=Math.floor(el/60),ss=el%60;
  BRAIN.recordSession(S.mode,S.idx,el);
  try { BRAIN.fotoDelDia(ALL); } catch(e) {}
  // marcar el bloque del plan de hoy como hecho
  try {
    var _mapa = {srs:'srs', confus:'confus', errors:'errores', quick:'velocidad', prueba:'prueba', pares:'pares', destete:'destete', foco:'familia'};
    if (String(S.mode).indexOf('fam_') === 0) _mapa[S.mode] = 'familia';
    var _b = _mapa[S.mode] || (String(S.mode).indexOf('fase')===0 ? 'nuevas' : null);
    if (_b) BRAIN.marcarBloque(_b);
  } catch(e) {}
  if (S.mode === 'foco' && _FOCO) {
    try {
      var _q = AGENTS.cadena().focos.filter(function(x){ return x.fam.id === _FOCO.id; })[0];
      var _c = function(n){ return String(n).replace('.', ','); };
      toast(_q ? 'En riesgo por examen: antes ' + _c(_FOCO.antes) + ', ahora ' + _c(_q.riesgo) + ' puntos'
               : 'Este tipo ya no es un punto flojo');
    } catch(e) {}
    _FOCO = null;
  }
  // la prueba patron se guarda como medida semanal
  if (S.mode === 'prueba') {
    try {
      BRAIN.recordCheckpoint({
        forma: BRAIN.semanaDeEstudio(), pts: S.score, max: 97, seg: el,
        fallos: (S.failedIds||[]),
        estimado: (BRAIN.getSkillEstimate(ALL)||{}).pts
      });
    } catch(e) {}
  }

  if(S.exam||S.mode==='set'||S.mode==='examdry'||S.mode==='realexam'){
    var examData={date:new Date().toLocaleDateString('es'),score:S.score,max:S.maxS,
      pass:S.score>=87,mode:S.title,ok:S.ok,ko:S.ko,time:el};
    BRAIN.recordExam(examData);
    if(S.mode==='realexam'||S.mode==='examdry') {
      BRAIN.recordRealExam({
        date:new Date().toLocaleDateString('es'),
        pts:S.score, maxPts:S.maxS,
        pct:Math.round(S.score/(S.maxS||1)*100),
        pass:S.score>=87, secs:el
      });
    }
  }
  if(S.mode==='set'&&S.si!==undefined){
    BRAIN.get().sp['s'+S.si]={seen:S.qs.length,ok:S.ok};BRAIN.save();
  }

  try { _pintarSiguientePaso(); } catch(e) {}

  var pass=S.score>=87;
  var pct=Math.round(S.score/(S.maxS||1)*100);
  var isExamMode=S.exam||S.mode==='realexam'||S.mode==='examdry'||S.mode==='set';

  document.getElementById('ri').textContent=isExamMode?(pass?'🎉':'😓'):(S.ok>S.ko?'💪':'📚');
  document.getElementById('rsc').textContent=S.dryRun?'Revelado →':S.score;
  document.getElementById('ro').textContent='de '+S.maxS+' puntos';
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
      extra.innerHTML='<div style="padding:8px 0;font-size:0.78rem;color:var(--fg2);text-align:center">'+
        '📊 Dist. real: R4=22 • R3=7 • R2=4 • Vid=2<br>'+
        (pass?'🚗 Nivel aprobado. Repite hasta estabilizar 90%':'📚 Revisa errores → Última Hora')+
        '</div>';
      extra.style.display='';
    } else if(S.mode==='examdry') {
      // Modo seco: ahora sí revelar resultados pregunta a pregunta
      var html='<div style="padding:10px 0">';
      html+='<div style="font-size:0.82rem;font-weight:700;margin-bottom:10px;color:'+(pass?'var(--green)':'var(--red)')+'">'+
        (pass?'✅ APROBADO':'❌ SUSPENDIDO')+' — '+S.score+'/'+S.maxS+' pts ('+pct+'%)</div>';
      html+='<div style="font-size:0.72rem;color:var(--fg3);margin-bottom:8px">Revisión completa:</div>';
      EXAM_LOG.forEach(function(log,idx){
        var q=log.q;
        var correctA=(q.a||[]).filter(function(a){return a.ok;}).map(function(a){return a.es||a.t||'';}).join(', ');
        html+='<div style="padding:8px;margin-bottom:6px;border-radius:8px;background:var(--bg2);border-left:3px solid '+(log.ok?'var(--green)':'var(--red)')+'">'+
          '<div style="font-size:0.72rem;font-weight:600;color:'+(log.ok?'var(--green)':'var(--red)')+'">'+
          (log.ok?'✅':'❌')+' '+(idx+1)+'. '+(q.es||q.bg||'').substring(0,60)+'</div>'+
          (log.ok?'':'<div style="font-size:0.68rem;color:var(--fg3);margin-top:3px">✓ '+correctA+'</div>')+
          (q.explain&&!log.ok&&esVerificada(q)?'<div style="font-size:0.68rem;color:var(--acc2);margin-top:3px">'+q.explain.substring(0,120)+'</div>':'')+
          '</div>';
      });
      html+='</div>';
      extra.innerHTML=html;
      extra.style.display='';
    } else if(S.failedIds&&S.failedIds.length>0&&(S.mode==='adaptive'||S.mode==='ultimahora')) {
      // Corrective feedback disponible
      extra.innerHTML='<div style="padding:8px 0;font-size:0.78rem;color:var(--red)">'+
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
  begin({mode:'corrective',title:'🎯 Corrective',sub:qs.length+' falladas → segundo intento',
    qs:qs,explain:true,exam:false,timed:false});
}
window.startCorrectiveFeedback=startCorrectiveFeedback;
function retry(){
  if(TIMER){clearInterval(TIMER);TIMER=null;}
  begin(Object.assign({},S,{idx:0,score:0,ok:0,ko:0,t0:Date.now(),qs:BRAIN.shA(BRAIN.shuffle([].concat(S.qs)))}));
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
  if (S.nivel === 0) {
    b.textContent = 'BG+ES';
    b.style.opacity = '.6';
  } else if (S.showES) {
    b.textContent = 'ES visible';
    b.style.opacity = '1';
  } else {
    b.textContent = S.nivel === 2 ? '👁 Ver ES' : '👁 Traducción';
    b.style.opacity = '1';
  }
}

// Destapar la traducción en nivel 1 o 2 cuenta como PISTA: rompe la racha
// en búlgaro. No se penaliza el acierto, se penaliza la dependencia.
function togLang(){
  if (S.nivel === 0) { toast('Esta pregunta aún es de aprendizaje: el español va incluido'); return; }
  if (!S.showES && !S.done) {
    S.pista = true;
    toast('Traducción destapada · cuenta como pista');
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
    '<div style="font-size:0.62rem;color:var(--fg3)">TIPO DE PREGUNTA</div>'+
    '<div style="font-size:0.78rem;font-weight:800;color:var(--fg)">'+esc(t.t)+'</div>'+
    '<div style="font-size:0.74rem;color:var(--fg2);line-height:1.45;margin-top:3px">'+esc(t.r)+'</div>'+
    '<button class="btn-speak-es" style="margin-top:8px" onclick="verLeyAqui(\''+t.id+'\')">📖 Ver la ley</button>'+
    '<div id="ley-aqui" style="display:none"></div></div>';
}
function verLeyAqui(idTipo) {
  var c = document.getElementById('ley-aqui'); if (!c) return;
  if (c.style.display !== 'none') { c.style.display = 'none'; return; }
  var t = TIPOS.filter(function(x){ return x.id === idTipo; })[0], L = t && _leyPorId(t.ley);
  if (!L) return;
  c.innerHTML = '<div style="font-size:0.74rem;line-height:1.55;color:var(--fg);margin-top:10px">'+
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
      '<div style="font-size:0.72rem;font-weight:700;color:'+velColor+'">'+velMsg+'</div>'+
      '<div style="display:flex;gap:16px;margin-top:8px;font-size:0.68rem;color:var(--fg3)">'+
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
    if (t>0) html += '<div style="font-size:0.62rem;color:'+velColor+';font-weight:700;margin-left:6px;flex-shrink:0">'+velIcon+' '+t+'s</div>';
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
      html += '<div style="font-size:0.62rem;color:var(--acc);margin-top:4px">⚡ Esta preg de F'+entry.q.fase+' debería salir en <15s — practica hasta reconocimiento inmediato</div>';
    }
    html += '</div>';
  });

  document.getElementById('rev-body').innerHTML=html;
  show('s-rev');
}

// ── ANALYTICS ─────────────────────────────────
function openAnalytics(){
  var body=document.getElementById('an-body');body.innerHTML='';
  var a=AGENTS.getFullAnalysis(ALL);
  if(!a.ready){
    body.innerHTML='<div style="padding:28px 16px;text-align:center;color:#8b949e">Estudia al menos 10 preguntas primero.<br><br><button class="cbtn" onclick="startSet(0)">Empezar Set 1</button></div>';
    show('s-an');return;
  }
  var m=a.metrics;var p=a.prediction;var html='';
  if(p){
    var cls2=m.avgScore>=90&&m.examsCount>=3?'g':m.avgScore>=80?'w':'i';
    html+='<div class="an-sec"><div class="an-t">Prediccion de preparacion</div>'+
      '<div class="ins '+cls2+'"><div class="ins-t">Listo en ~'+p.days+' dias &mdash; '+p.date+'</div>'+
      '<div class="ins-b">Ritmo: '+p.qPerDay+' preg/dia. Confianza: '+p.confidence+'.'+
      (p.blockers&&p.blockers.length?'<br>Pendiente: '+p.blockers.join('; '):'')+'</div></div></div>';
  }
  var sN={1:'Datos veh.',2:'Vias',3:'Senales',4:'Normas',5:'Factores',6:'Obligaciones'};
  var sS={},sE={};
  Object.entries(BRAIN.get().seen).forEach(function(e){
    var q=ALL_MAP[+e[0]];if(!q)return;
    var m2=(q.s||'').match(/[0-9]/);var s=m2?m2[0]:'4';
    sS[s]=(sS[s]||0)+1;if(BRAIN.get().err[e[0]])sE[s]=(sE[s]||0)+1;
  });
  html+='<div class="an-sec"><div class="an-t">Rendimiento por Razdel</div><div class="chart-wrap">';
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
  html+='<div class="an-sec"><div class="an-t">Insights</div>';
  (a.insights||[]).forEach(function(ins){
    html+='<div class="ins '+ins.c+'"><div class="ins-t">'+ins.t+'</div><div class="ins-b">'+ins.b+'</div></div>';
  });
  if(!a.insights||!a.insights.length)html+='<div class="ins i"><div class="ins-t">Sin alertas</div><div class="ins-b">Continua con el SRS.</div></div>';
  html+='</div>';
  if(a.topErrors&&a.topErrors.length){
    html+='<div class="an-sec"><div class="an-t">Top 5 mas falladas</div>';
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

// ── FLASHCARDS ────────────────────────────────
var FC={queue:[],idx:0};
function openFlash(){
  FC.queue=[];
  if(typeof VOCAB_DATA!=='undefined'){
    VOCAB_DATA.forEach(function(v){
      var vd=BRAIN.get().vocab&&BRAIN.get().vocab[v.key];
      var score=(BRAIN.get().unknownWords||[]).indexOf(v.key)>=0?20:(!vd||!vd.known?10:0);
      FC.queue.push({front:v.bg,back:v.es,hint:v.explain||'',key:v.key,score:score});
      FC.queue.push({front:v.es,back:v.bg,hint:'BG: '+v.bg,key:v.key+'_r',score:score-2});
    });
  }
  if(typeof GLOS!=='undefined'){
    GLOS.forEach(function(g){FC.queue.push({front:g[0],back:g[2],hint:g[1],key:'g_'+g[0],score:0});});
  }
  FC.queue.sort(function(a,b){return b.score-a.score;});
  FC.idx=0;
  document.getElementById('fc-sub').textContent=FC.queue.length+' tarjetas';
  renderFC();show('s-flash');
}
function renderFC(){
  if(!FC.queue.length){show('home');return;}
  var card=FC.queue[FC.idx%FC.queue.length];
  document.getElementById('fc-front').textContent=card.front;
  document.getElementById('fc-back').textContent=card.back;
  document.getElementById('fc-back').style.display='none';
  document.getElementById('fc-sub2').textContent=card.hint||'Toca para ver';
  document.getElementById('fc-btns').style.display='none';
  document.getElementById('fc-flip-btn').style.display='';
  document.getElementById('fc-prog').textContent=(FC.idx+1)+' / '+FC.queue.length;
}
function flipCard(){
  document.getElementById('fc-back').style.display='block';
  document.getElementById('fc-sub2').textContent='';
  document.getElementById('fc-flip-btn').style.display='none';
  document.getElementById('fc-btns').style.display='';
  var front=document.getElementById('fc-front').textContent;
  if(/[а-яА-Я]/.test(front))speak(front);
}
function fcAnswer(knew){
  var card=FC.queue[FC.idx%FC.queue.length];
  if(card.key&&!card.key.endsWith('_r')&&!card.key.startsWith('g_'))BRAIN.markWordKnown(card.key,knew);
  if(!knew){FC.queue.push(FC.queue.splice(FC.idx%FC.queue.length,1)[0]);}
  else{FC.queue.splice(FC.idx%FC.queue.length,1);}
  if(!FC.queue.length){toast('Ronda completada!');show('home');return;}
  FC.idx=FC.idx%FC.queue.length;renderFC();
}
function shuffleFlash(){FC.queue=BRAIN.shuffle([].concat(FC.queue));FC.idx=0;renderFC();toast('Mezcladas');}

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
  var s = BRAIN.get();
  var fase = typeof AGENTS!=='undefined' ? AGENTS.detectPatterns() : {};

  // Listas para podcast
  var opciones = [
    {id:'f1',   label:'🎯 F1 Casi-Seguras',   n:8,   desc:'Las 8 más probables del examen'},
    {id:'f2',   label:'🎬 F2 Videos',          n:20,  desc:'Los 20 videos críticos'},
    {id:'f3',   label:'💎 F3 Tres Puntos',     n:40,  desc:'Las 40 de 3pt más frecuentes'},
    {id:'err',  label:'🎯 Mis Errores',        n:15,  desc:'Las que más has fallado'},
    {id:'all',  label:'📚 Banco Completo',     n:100, desc:'Todas las preguntas de alta frecuencia'},
    {id:'srs',  label:'📅 SRS Pendientes',     n:25,  desc:'Las que toca repasar hoy'},
  ];

  el.innerHTML = opciones.map(function(op){
    return '<button class="pod-option" onclick="startPodcastMode(\''+op.id+'\')" style="'+
      'display:flex;align-items:center;gap:12px;width:100%;background:var(--bg2);'+
      'border:1px solid var(--bg4);border-radius:10px;padding:14px 16px;'+
      'margin-bottom:8px;cursor:pointer;text-align:left">'+
      '<div style="font-size:1.15rem">'+op.label.split(' ')[0]+'</div>'+
      '<div><div style="font-size:0.78rem;font-weight:600;color:var(--fg)">'+op.label.substring(op.label.indexOf(' ')+1)+'</div>'+
      '<div style="font-size:0.68rem;color:var(--fg3)">'+op.desc+' ('+op.n+' preg)</div></div>'+
      '</button>';
  }).join('');
}
window.rendPodcastOptions = rendPodcastOptions;

function startPodcastMode(tipo) {
  var pool = [];
  var s = BRAIN.get();

  if (tipo === 'f1') {
    pool = ALL.filter(function(q){ return AGENTS.IDS_FASE1.indexOf(q.id)>=0; });
  } else if (tipo === 'f2') {
    pool = (typeof VIDS!=='undefined') ? AGENTS.buildVideoCrit(VIDS) : [];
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
    // all — top 100 por frecuencia
    pool = ALL.filter(function(q){return BRAIN.getFreq(q.id)>=5 && !q.v;})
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

// ── MISIÓN DEL DÍA ────────────────────────────────────────────────
function saltarPaso(id) {
  try { BRAIN.marcarBloque(id); } catch(e) {}
  toast('Paso saltado. Queda registrado como no hecho hoy.');
  openMisionDia();
}
window.saltarPaso = saltarPaso;

function openMisionDia() {
  try { BRAIN.fotoDelDia(ALL); } catch(e) {}
  var panel = document.getElementById('mision-panel');
  if (!panel) { show('home'); return; }
  var plan = AGENTS.planDia(ALL, VIDS, _presupuestoHoy());
  var est  = BRAIN.getSkillEstimate(ALL) || {pts:0,pct:0,base:0,muestraBase:0};
  var cps  = BRAIN.getCheckpoints();
  var hoy  = new Date().toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'});

  // ── cabecera: donde estas hoy
  var delta = '';
  if (cps.length >= 2) {
    var d = cps[cps.length-1].pts - cps[cps.length-2].pts;
    delta = '<span style="color:'+(d>=0?'#22c55e':'#ef4444')+';font-weight:700"> '+
      (d>=0?'+':'')+d+' pts vs semana anterior</span>';
  } else if (cps.length === 1) {
    delta = '<span style="color:var(--fg3)"> · primera medición hecha</span>';
  }

  var h = '<div style="padding:16px">';
  h += '<div style="font-size:0.72rem;color:var(--fg3)">'+hoy+' · semana '+plan.semana+
       (plan.dias!==null?' · faltan '+plan.dias+' días':'')+'</div>';
  h += '<div style="font-size:1.05rem;font-weight:800;color:var(--fg);margin:4px 0 10px">'+
       (plan.cerrado?'✅ Día cerrado':'Tu clase de hoy')+'</div>';

  // ── medidor de nivel
  h += '<div style="background:var(--bg2);border:1px solid var(--bg4);border-radius:10px;padding:12px 14px;margin-bottom:14px">'+
    '<div style="font-size:0.68rem;color:var(--fg3)">Nivel estimado si te examinaras hoy</div>'+
    '<div style="font-size:1.35rem;font-weight:800;color:var(--acc)">'+est.pts+' <span style="font-size:0.78rem;color:var(--fg3)">/ 97 pts</span></div>'+
    '<div style="height:8px;background:var(--bg4);border-radius:4px;overflow:hidden;margin:8px 0">'+
      '<div style="height:100%;width:'+Math.min(100,est.pct)+'%;background:var(--acc)"></div></div>'+
    '<div style="font-size:0.62rem;color:var(--fg3)">Aprobado en 87. '+
      (est.muestraBase>=30
        ? 'Calculado con tu acierto real a la primera ('+est.base+'% en '+est.muestraBase+' preguntas).'
        : 'Aún estimado al 50% en lo no visto: hacen falta 30 preguntas nuevas para afinarlo ('+est.muestraBase+'/30).')+
    '</div>'+ (delta?'<div style="font-size:0.68rem;margin-top:6px">'+delta+'</div>':'') +
    '</div>';

  // ── proyeccion: vas a llegar?
  try {
    var pr = AGENTS.proyeccion(ALL);
    if (pr && pr.dias !== null) {
      var col = {holgado:'#22c55e', justo:'#eab308', no_llegas:'#ef4444', sin_datos:'var(--fg3)'}[pr.veredicto];
      var titulo = {holgado:'Vas holgado', justo:'Vas justo', no_llegas:'A este ritmo NO llegas',
                    sin_datos:'Todavía no puedo proyectar'}[pr.veredicto];
      h += '<div style="background:var(--bg2);border:1px solid '+(pr.veredicto==='no_llegas'?'#ef4444':'var(--bg4)')+
        ';border-radius:10px;padding:12px 14px;margin-bottom:14px">'+
        '<div style="font-size:0.68rem;color:var(--fg3)">Camino hasta el examen</div>'+
        '<div style="font-size:0.90rem;font-weight:800;color:'+col+'">'+titulo+'</div>'+
        '<div style="font-size:0.68rem;color:var(--fg2);line-height:1.6;margin-top:6px">'+
          'Te faltan <b>'+pr.pendientes+'</b> por dominar en <b>'+pr.dias+'</b> días: '+
          '<b>'+pr.necesarioPorDia+' al día</b>.'+
          (pr.ritmoPorDia !== null
            ? ' Tu ritmo real de los últimos días es <b>'+pr.ritmoPorDia+'</b>.'
            : ' Aún no tengo ritmo medido.')+
        '</div>'+
        (pr.ptsProyectados !== null
          ? '<div style="font-size:0.68rem;color:var(--fg2);margin-top:4px">Llegarías con unos <b>'+
            pr.ptsProyectados+' de 97</b>.</div>' : '')+
        (!pr.fiable
          ? '<div style="font-size:0.62rem;color:var(--fg3);margin-top:6px;line-height:1.5">'+
            'Esta proyección todavía no es fiable: hacen falta al menos 3 días de uso y 3 '+
            'mediciones semanales. Llevas '+pr.diasDeHistoria+' y '+pr.mediciones+'.</div>' : '')+
        '</div>';
    }
  } catch(e) {}

  // ── cuanto tiempo tengo hoy
  var presAct = _presupuestoHoy();
  h += '<div style="margin-bottom:12px">'+
    '<div style="font-size:0.68rem;color:var(--fg3);margin-bottom:6px">¿Cuánto tiempo tienes hoy?</div>'+
    '<div style="display:flex;gap:6px;flex-wrap:wrap">';
  [15,30,45,60].forEach(function(m){
    var act = presAct === m;
    h += '<button onclick="setPresupuesto('+m+')" style="flex:1;min-width:56px;padding:8px 4px;'+
      'border-radius:8px;font-size:0.68rem;font-weight:700;cursor:pointer;'+
      'background:'+(act?'var(--acc)':'var(--bg2)')+';color:'+(act?'#fff':'var(--fg2)')+';'+
      'border:1px solid '+(act?'var(--acc)':'var(--bg4)')+'">'+m+' min</button>';
  });
  h += '<button onclick="setPresupuesto(0)" style="flex:1;min-width:56px;padding:8px 4px;'+
    'border-radius:8px;font-size:0.68rem;font-weight:700;cursor:pointer;'+
    'background:'+(presAct?'var(--bg2)':'var(--acc)')+';color:'+(presAct?'var(--fg2)':'#fff')+';'+
    'border:1px solid '+(presAct?'var(--bg4)':'var(--acc)')+'">Todo</button>';
  h += '</div>'+ (plan.fuera ? '<div style="font-size:0.62rem;color:var(--fg3);margin-top:6px">'+
    plan.fuera+' bloque'+(plan.fuera>1?'s':'')+' no cabe'+(plan.fuera>1?'n':'')+
    ' en '+presAct+' min. Están abajo, en gris.</div>' : '') + '</div>';

  // ── barra de avance del dia
  h += '<div style="font-size:0.68rem;color:var(--fg3);margin-bottom:8px">'+
       plan.hechos+' de '+plan.total+' bloques · '+
       (plan.cerrado?'nada pendiente':'~'+plan.minutos+' min restantes')+'</div>';

  // ── bloques. Solo el paso de ahora se puede pulsar: los siguientes
  // se ven, para saber qué viene, pero no se abren hasta su turno.
  var _pasoAct = null;
  try { _pasoAct = AGENTS.pasoActual(ALL, VIDS, presAct); } catch(e) {}
  var _idAct = _pasoAct && _pasoAct.bloque ? _pasoAct.bloque.id : null;
  var _n = 0;
  plan.bloques.forEach(function(b){
    var esAhora = (b.id === _idAct);
    if (b.cabe !== false) _n++;
    var esperando = !b.hecho && !esAhora && b.cabe !== false;
    var op = b.hecho ? 'opacity:.45;' : (b.cabe === false ? 'opacity:.35;' : (esperando ? 'opacity:.5;' : ''));
    var borde = esAhora ? 'var(--acc)' : 'var(--bg4)';
    var icono = b.hecho ? '✅' : (b.cabe === false ? '⏳' : (esperando ? '🔒' : b.emoji));
    h += '<button onclick="'+(esAhora ? b.fn : '')+'" style="display:block;width:100%;text-align:left;'+op+
      'background:var(--bg2);border:'+(esAhora?'2px':'1px')+' solid '+borde+';'+
      'border-radius:10px;padding:12px 14px;margin-bottom:'+(esAhora?'4px':'8px')+';cursor:'+(esAhora?'pointer':'default')+'">'+
      '<div style="display:flex;gap:10px;align-items:center">'+
        '<div style="font-size:1.15rem">'+icono+'</div>'+
        '<div style="flex:1">'+
          '<div style="font-size:0.78rem;font-weight:700;color:var(--fg)">'+
            (b.cabe===false?'':'Paso '+_n+' · ')+b.t+'</div>'+
          '<div style="font-size:0.68rem;color:'+(esAhora?'var(--acc)':'var(--fg3)')+';font-weight:600">'+
            b.detalle+' · ~'+b.min+' min'+(b.cabe===false?' · no cabe hoy':'')+
            (esperando?' · después de este':'')+'</div>'+
        '</div></div>'+
      (esAhora || b.hecho
        ? '<div style="font-size:0.62rem;color:var(--fg3);margin-top:6px;line-height:1.5">'+b.porque+'</div>'
        : '')+
      '</button>';
    // Válvula de escape: si un paso no se puede hacer (por ejemplo, no
    // queda nada vencido que repasar), sin esto el día entero se queda
    // atascado en él. Se salta a mano y queda registrado como saltado.
    if (esAhora) {
      h += '<div style="text-align:right;margin-bottom:10px">'+
        '<button onclick="saltarPaso(\''+b.id+'\')" style="background:none;border:none;'+
        'color:var(--fg3);font-size:0.62rem;text-decoration:underline;cursor:pointer;padding:4px 2px">'+
        'No puedo con este ahora · saltar</button></div>';
    }
  });

  if (plan.cerrado) {
    h += '<div style="background:rgba(34,197,94,.1);border:1px solid #22c55e;border-radius:10px;'+
      'padding:12px 14px;margin-top:6px;font-size:0.68rem;color:var(--fg2);line-height:1.6">'+
      'Has hecho todo lo de hoy. Seguir estudiando ahora rinde poco: el material '+
      'necesita una noche para consolidarse. Vuelve mañana.</div>';
  }

  // ── destete del español: el examen es en búlgaro
  try {
    var de = BRAIN.destete(ALL);
    if (de.vistas > 0) {
      var colD = de.pctBG >= 80 ? '#22c55e' : de.pctBG >= 40 ? '#eab308' : '#ef4444';
      h += '<div style="background:var(--bg2);border:1px solid var(--bg4);border-radius:10px;'+
        'padding:12px 14px;margin-bottom:14px">'+
        '<div style="font-size:0.68rem;color:var(--fg3)">Destete del español</div>'+
        '<div style="font-size:1.25rem;font-weight:800;color:'+colD+'">'+de.dominadasBG+
          ' <span style="font-size:0.78rem;color:var(--fg3)">de '+de.dominadas+' dominadas ya son en búlgaro puro</span></div>'+
        '<div style="height:8px;background:var(--bg4);border-radius:4px;overflow:hidden;margin:8px 0">'+
          '<div style="height:100%;width:'+de.pctBG+'%;background:'+colD+'"></div></div>'+
        '<div style="font-size:0.62rem;color:var(--fg3);line-height:1.5">'+
        'Nivel de cada pregunta: <b>'+de.nivel0+'</b> con traducción, <b>'+de.nivel1+
        '</b> en búlgaro con la traducción a un toque, <b>'+de.nivel2+'</b> en búlgaro puro. '+
        'El examen es entero en búlgaro: lo que cuenta al final es la tercera cifra.</div></div>';
    }
  } catch(e) {}

  // ── indice de transferencia: sabes la regla o memorizas?
  try {
    var tr = BRAIN.indiceTransferencia();
    if (tr.tocados > 0) {
      var colT = tr.pct >= 80 ? '#22c55e' : tr.pct >= 50 ? '#eab308' : '#ef4444';
      h += '<div style="background:var(--bg2);border:1px solid var(--bg4);border-radius:10px;'+
        'padding:12px 14px;margin-bottom:14px">'+
        '<div style="font-size:0.68rem;color:var(--fg3)">Índice de transferencia</div>'+
        '<div style="font-size:1.25rem;font-weight:800;color:'+colT+'">'+tr.pct+'%'+
          ' <span style="font-size:0.68rem;color:var(--fg3)">'+tr.coherentes+' de '+tr.tocados+' grupos</span></div>'+
        '<div style="font-size:0.62rem;color:var(--fg3);line-height:1.5;margin-top:4px">'+
        'De los grupos de preguntas gemelas que has tocado, en cuántos respondes bien a TODAS. '+
        'Mide si sabes la regla o si recuerdas el texto.'+
        (tr.incoherentes ? ' <b style="color:#ef4444">Hay '+tr.incoherentes+' donde aciertas una y fallas otra.</b>' : '')+
        '</div></div>';
    }
  } catch(e) {}

  // ── familias de reglas: el diagnostico por regla madre
  var fams = [];
  try { fams = AGENTS.getFamilias().filter(function(f){ return f.vistas > 0; }); } catch(e) {}
  if (fams.length) {
    fams.sort(function(a,b){
      if (b.falladas !== a.falladas) return b.falladas - a.falladas;
      return a.pct - b.pct;
    });
    h += '<div style="margin-top:18px;font-size:0.72rem;font-weight:700;color:var(--fg)">Familias de reglas</div>'+
         '<div style="font-size:0.62rem;color:var(--fg3);margin-bottom:8px">Cada familia son las preguntas '+
         'que dependen de UNA misma regla. Fallar varias de la misma familia no es despiste: '+
         'es que falta la regla.</div>';
    fams.slice(0, 10).forEach(function(f){
      var col = f.falladas >= 2 ? '#ef4444' : f.pct >= 70 ? '#22c55e' : '#eab308';
      h += '<button onclick="mod(\'fam_'+f.id+'\')" style="display:block;width:100%;text-align:left;'+
        'background:var(--bg2);border:1px solid var(--bg4);border-radius:8px;'+
        'padding:10px 12px;margin-bottom:6px;cursor:pointer">'+
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center">'+
          '<div style="font-size:0.68rem;font-weight:700;color:var(--fg);flex:1">'+esc(f.t)+'</div>'+
          '<div style="font-size:0.68rem;font-weight:700;color:'+col+'">'+f.dominadas+'/'+f.total+'</div>'+
        '</div>'+
        '<div style="height:5px;background:var(--bg4);border-radius:3px;overflow:hidden;margin:6px 0 4px">'+
          '<div style="height:100%;width:'+f.pct+'%;background:'+col+'"></div></div>'+
        '<div style="font-size:0.62rem;color:var(--fg3)">'+
          (f.falladas ? '✗ fallas '+f.falladas+' de '+f.total : 'sin fallos pendientes')+
          (f.leida ? ' · regla leída' : ' · 📖 regla sin leer')+
          (f.art ? ' · '+esc(f.art) : '')+'</div>'+
        '</button>';
    });
  }

  // ── historial de mediciones
  if (cps.length) {
    h += '<div style="margin-top:18px;font-size:0.72rem;font-weight:700;color:var(--fg)">Mediciones semanales</div>'+
         '<div style="font-size:0.62rem;color:var(--fg3);margin-bottom:8px">Misma estructura cada semana '+
         '(12 de 1pt + 14 de 2pt + 19 de 3pt) con preguntas distintas, para que las notas sean comparables.</div>';
    cps.slice(-8).forEach(function(c){
      var mm = Math.floor((c.seg||0)/60), ss = (c.seg||0)%60;
      h += '<div style="display:flex;justify-content:space-between;background:var(--bg2);'+
        'border-radius:8px;padding:9px 12px;margin-bottom:6px;font-size:0.68rem">'+
        '<span style="color:var(--fg3)">Semana '+c.semana+'</span>'+
        '<span style="color:'+(c.pts>=87?'#22c55e':c.pts>=70?'#eab308':'#ef4444')+';font-weight:700">'+
          c.pts+'/97 · '+mm+'m'+(ss<10?'0':'')+ss+'s</span></div>';
    });
  }

  h += '</div>';
  panel.innerHTML = h;
  show('s-mision');
}
window.openMisionDia = openMisionDia;

// ── REPASO NOCTURNO ───────────────────────────────────────────────
function modoNocturno() {
  // 10 preguntas F1+F2, máximo 5 min — para antes de dormir
  var f1 = ALL.filter(function(q){ return AGENTS.IDS_FASE1.indexOf(q.id)>=0; });
  var f2 = typeof VIDS!=='undefined' ?
    (VIDS||[]).sort(function(a,b){
      var ia=AGENTS.TOP_VIDS.indexOf(a.v||0), ib=AGENTS.TOP_VIDS.indexOf(b.v||0);
      return (ia<0?99:ia)-(ib<0?99:ib);
    }).slice(0,5) : [];
  var pool = BRAIN.shuffle([].concat(f1,f2)).slice(0,10);
  if (!pool.length) { toast('Sin preguntas para repaso nocturno'); return; }
  pool = BRAIN.shA(pool);
  begin({
    mode:'nocturno', title:'🌙 Repaso Nocturno',
    sub:'10 preg F1+F2 • 5 min • consolida mientras duermes',
    qs:pool, explain:true, exam:false, timed:true, timeLimit:300
  });
}
window.modoNocturno = modoNocturno;

// ── FLASHCARDS SEÑALES VISUALES ───────────────────────────────────
function modoSeñalesVisual() {
  // Solo señales con imagen — mostrar imagen, elegir nombre
  var señales = ALL.filter(function(q){
    return (q.s||'').indexOf('3')>=0 && q.i && !q.v && q.es;
  }).sort(function(a,b){return BRAIN.getFreq(b.id)-BRAIN.getFreq(a.id);});

  if (!señales.length) { toast('Sin señales con imagen'); return; }
  begin({
    mode:'señales_visual', title:'🚦 Señales Visuales',
    sub:señales.length+' señales • imagen → identificar • por frecuencia real',
    qs:BRAIN.shA(señales.slice(0,40)), explain:true, exam:false, timed:false
  });
}
window.modoSeñalesVisual = modoSeñalesVisual;

// ── MODO VELOCIDAD PURA ──────────────────────────────────────────
function modoVelocidad() {
  // Banco completo con cronómetro visible — meta <20s/preg
  var pool = BRAIN.shA(ALL.filter(function(q){return !q.v;})
    .sort(function(a,b){return (b.val||0)-(a.val||0);}).slice(0,45));
  begin({
    mode:'velocidad', title:'⚡ Modo Velocidad',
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
    '<button class="sett-btn" style="flex:0 0 auto;margin-top:0;background:var(--bg3);color:var(--fg)" onclick="pararLey()">\u23f9\ufe0f</button></div>';
  for (var i = 0; i < arr.length; i++) {
    var L = arr[i];
    html += '<div class="sett-row" id="' + (tipo === 'casos' ? 'caso-' : 'ley-') + L.id + '">' +
      '<div style="display:flex;align-items:flex-start;gap:8px">' +
      '<div style="flex:1"><div class="sett-lbl">' + L.t + '</div>' +
      '<div class="sett-sub" style="margin-bottom:0">' +
      (tipo === 'casos' ? 'Preguntas ' + L.p : L.art) + '</div></div>' +
      '<button class="btn-speak-es" style="flex-shrink:0" onclick="leerLey(\'' + tipo + '\',' + i + ')">\ud83d\udd0a</button></div>' +
      '<details><summary style="margin-top:8px;padding:6px 0;font-size:0.74rem;font-weight:700;color:var(--acc);cursor:pointer">Leer</summary>' +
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
  // principio). El Profesor manda un id y aquí se decide en qué pestaña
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
  BRAIN.marcarBloque('ley');
  toast('📖 Marcada como estudiada');
  var esLey = (typeof LEYES !== 'undefined') &&
    LEYES.some(function(l){ return l.id === id; });
  verLeyes(esLey ? 'leyes' : 'casos');
}
window.leyEstudiada = leyEstudiada;
function openAjustes() { show('s-sett'); actualizarBotonInstalar(); estadoOffline(); estadoVideos(); }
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

  res.innerHTML = '<div style="color:#8b949e;font-size:0.68rem;margin-bottom:8px">'+found.length+' resultado'+(found.length>1?'s':'')+'</div>' +
    found.map(function(item){
      var heat = BRAIN.getHeatIcon(item.id);
      var es = (item.es||'').substring(0,80);
      var bg = (item.bg||'').substring(0,60);
      return '<div class="search-result" onclick="launchSearch('+item.id+')" style="padding:10px;margin-bottom:6px;background:var(--bg2);border-radius:8px;cursor:pointer;border-left:3px solid '+(heat?'#f97316':'var(--bg4)')+'">'+
        '<div style="font-size:0.72rem;font-weight:600;color:var(--fg)">'+esc(es||bg)+'</div>'+
        '<div style="font-size:0.62rem;color:#8b949e;margin-top:2px">'+(item.p||1)+'pt • '+(item.s||'')+(heat?' • '+heat+' '+BRAIN.getProb(item.id)+'%':'')+'</div>'+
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

// ── NOTIFICACIONES PUSH (recordatorio diario) ─────────────────────
function setupNotifications() {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    toast('Notificaciones no disponibles en este navegador'); return;
  }
  Notification.requestPermission().then(function(perm) {
    if (perm === 'granted') {
      var hour = document.getElementById('notif-hour');
      var h = hour ? parseInt(hour.value)||9 : 9;
      localStorage.setItem('notif_hour', String(h));
      scheduleDaily(h);
      toast('✅ Recordatorio diario a las '+h+'h activado');
    } else {
      toast('Permiso denegado. Activa en ajustes del navegador.');
    }
  });
}
window.setupNotifications = setupNotifications;

function scheduleDaily(hour) {
  var now = new Date();
  var target = new Date();
  target.setHours(hour, 0, 0, 0);
  if (target <= now) target.setDate(target.getDate()+1);
  var ms = target - now;
  setTimeout(function() {
    var m = BRAIN.getMetrics();
    var body = m.due > 0 ? m.due+' repasos SRS pendientes — 10 min y listo' :
               '¡Estudia hoy para mantener la racha de '+m.streak+' días!';
    new Notification('🚗 Авто Изпит PRO', {
      body: body, icon: './icon192.png', badge: './icon192.png',
      tag: 'daily-reminder', renotify: true
    });
    scheduleDaily(hour); // reagendar para mañana
  }, ms);
}

function checkAndScheduleNotif() {
  var h = localStorage.getItem('notif_hour');
  if (h && Notification.permission === 'granted') scheduleDaily(parseInt(h));
}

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

// Los 56 clips son cientos de megas: van en un botón aparte para que sea
// una decisión, no una sorpresa en mitad de la tarifa de datos.
function preCacheVideos() {
  var btn = document.getElementById('cache-vid-btn');
  var info = document.getElementById('cache-info');
  var urls = (typeof VIDS !== 'undefined' ? VIDS : []).map(function(q){
    return 'https://avtoizpit.com/api/videos/video' + (q.v || q.rta_v) + '.mp4';
  });
  if (!urls.length) { toast('No hay vídeos que guardar'); return; }
  if (btn) { btn.textContent = '⏳ Descargando ' + urls.length + ' vídeos...'; btn.disabled = true; }
  _pedirCache(urls, btn, 'vídeos', function(n){
    if (btn) { btn.textContent = '✅ ' + n + ' vídeos guardados'; btn.disabled = false; }
    if (info) info.textContent = n + ' de ' + urls.length + ' vídeos guardados. Ocupan bastante: si necesitas espacio, se borran desde el navegador.';
    toast('Vídeos offline: ' + n);
  });
}
window.preCacheVideos = preCacheVideos;

// ── IMPORTAR LA CARPETA DEL TELÉFONO ──────────────────────────────
// La app NO puede leer /storage/... por su cuenta: desde https el
// navegador lo prohíbe. Pero sí puede recibir la carpeta si tú se la
// entregas con el selector de archivos, y eso solo hay que hacerlo una
// vez. Lo que llega se guarda en la misma caché donde el service worker
// busca las imágenes, con la URL remota como clave. A partir de ahí la
// app pide la imagen a internet, no la encuentra si no hay cobertura, y
// el worker la saca de ahí. Cero descargas: son los archivos que ya
// tienes en el teléfono.
var _cacheEstatica = null;

// ¿el nombre corresponde a un fotograma de vídeo? (12056.jpg)
function _esFotograma(nombre) {
  var m = /^(\d+)\.jpe?g$/i.exec(nombre);
  if (!m) return false;
  var id = parseInt(m[1], 10);
  return (typeof VIDS !== 'undefined' ? VIDS : []).some(function(q){ return q.id === id; });
}

// La caché de estáticos lleva el id de build en el nombre, así que se
// busca por prefijo en vez de inventárselo.
function _abrirCacheEstatica() {
  return caches.keys().then(function(ks){
    var k = ks.filter(function(x){ return x.indexOf('avtoizpit-static-') === 0; })[0];
    return k ? caches.open(k) : null;
  }).catch(function(){ return null; });
}

function _mapaLocal() {
  var mapa = {};
  var banco = (typeof ALL !== 'undefined' ? ALL : [])
    .concat(typeof VIDS !== 'undefined' ? VIDS : []);
  banco.forEach(function(q){
    function reg(v){
      if (!v) return;
      mapa[_nombreImg(v)] = _urlImg(v);
    }
    reg(q.i);
    (q.a || []).forEach(function(a){ reg(a.i); });
    var v = q.v || q.rta_v;
    if (v) mapa['av_' + v + '.mp4'] = 'https://avtoizpit.com/api/videos/video' + v + '.mp4';
  });
  return mapa;
}

function abrirImportador() {
  var inp = document.getElementById('imp-dir');
  if (!inp) { toast('No encuentro el selector'); return; }
  inp.value = '';
  inp.click();
}
window.abrirImportador = abrirImportador;

function importarCarpeta(inp) {
  var info = document.getElementById('cache-info');
  var files = Array.prototype.slice.call(inp.files || []);
  if (!files.length) { toast('No seleccionaste nada'); return; }
  // Pedir almacenamiento PERSISTENTE: sin esto el navegador puede borrar
  // lo importado cuando le falte espacio, y entonces el offline se
  // evapora justo el día que no hay cobertura.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  var mapa = _mapaLocal(), tipos = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', mp4:'video/mp4' };
  var guardados = 0, sinSitio = 0, fallos = 0, i = 0;
  if (info) info.textContent = 'Importando ' + files.length + ' archivos...';

  Promise.all([caches.open('avtoizpit-img'), _abrirCacheEstatica()]).then(function(cs){
    var cache = cs[0];
    _cacheEstatica = cs[1];
    function siguiente() {
      if (i >= files.length) {
        if (info) info.textContent = guardados + ' archivos guardados para usar sin conexión' +
          (sinSitio ? ' · ' + sinSitio + ' no corresponden a ninguna pregunta' : '') +
          (fallos ? ' · ' + fallos + ' no cupieron (memoria del navegador)' : '');
        toast('Importados ' + guardados + ' archivos');
        return;
      }
      var f = files[i++];
      var url = mapa[f.name];
      // Los fotogramas de vídeo son del propio sitio, no de un servidor
      // ajeno: se guardan bajo su ruta vidjpg/, en la caché de estáticos.
      var destino = cache;
      if (!url && _esFotograma(f.name)) {
        url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'vidjpg/' + f.name;
      }
      if (!url) { sinSitio++; return siguiente(); }
      var ext = (f.name.split('.').pop() || '').toLowerCase();
      destino.put(url, new Response(f, { headers: { 'Content-Type': tipos[ext] || 'application/octet-stream' } }))
        .then(function(){ guardados++; })
        .catch(function(){ fallos++; })
        .then(function(){
          if (i % 25 === 0 && info) info.textContent = 'Importando... ' + i + ' de ' + files.length;
          siguiente();
        });
    }
    siguiente();
  }).catch(function(){ toast('El navegador no dejó abrir la caché'); });
}
window.importarCarpeta = importarCarpeta;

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
function exportarProgreso() {
  try {
    var datos = {
      app: 'avtoizpit-pro',
      fecha: new Date().toISOString(),
      claves: {}
    };
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      datos.claves[k] = localStorage.getItem(k);
    }
    var blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'progreso-avtoizpit-' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
    toast('Progreso exportado a Descargas');
  } catch (e) { toast('No se pudo exportar: ' + e.message); }
}
window.exportarProgreso = exportarProgreso;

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
      Object.keys(datos.claves).forEach(function(k){ localStorage.setItem(k, datos.claves[k]); });
      toast('Progreso restaurado. Recargando...');
      setTimeout(function(){ location.reload(); }, 900);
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
      chartEl.innerHTML='<div style="color:#8b949e;font-size:0.68rem;text-align:center;padding:40px 0">Haz al menos 2 simulacros para ver el gráfico</div>';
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
      var html='<div style="margin-bottom:8px;font-size:0.68rem;color:var(--fg3)">Tu mejor hora: <span style="color:#f97316;font-weight:700">'+best.h+'h-'+(best.h+1)+'h ('+best.rate+'% acierto)</span></div>';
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
      hourEl.innerHTML='<div style="color:#8b949e;font-size:0.68rem;text-align:center;padding:12px 0">Estudia en distintas horas para ver cuándo rindes mejor</div>';
    }
  }

  // ── PROGRESO POR SETS ────────────────────────────────────────────
  var ps=document.getElementById('pp-sets');if(ps){ps.innerHTML='';
  for(var i=0;i<8;i++){
    var sp=s.sp['s'+i]||{seen:0};var pct=Math.round(sp.seen/45*100);
    ps.innerHTML+='<div class="pr"><div class="prl">Set '+(i+1)+'</div><div class="pm"><div class="pmf" style="width:'+pct+'%"></div></div><div class="prp">'+pct+'%</div></div>';
  }}

  // ── PROGRESO POR MÓDULO ──────────────────────────────────────────
  var pm=document.getElementById('pp-mods');if(pm){pm.innerHTML='';
  var mods=[];
  if(typeof RANKED!=='undefined') mods.push([RANKED,'Sets']);
  if(typeof TRAPS!=='undefined')  mods.push([TRAPS,'Trampas']);
  if(typeof PTS3!=='undefined')   mods.push([PTS3,'3 Pts']);
  if(typeof MULTI!=='undefined')  mods.push([MULTI,'Multi']);
  if(typeof VIDS!=='undefined')   mods.push([VIDS,'Videos']);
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
    }).join(''):'<div style="color:#8b949e;font-size:0.68rem;padding:5px 0">Sin simulacros aún. Haz uno ahora.</div>';
  }

  // ── LOGROS ───────────────────────────────────────────────────────
  var ag=document.getElementById('ach-grid');
  if(ag){ag.innerHTML='';
  BRAIN.getAchievements().forEach(function(ach){
    var d=document.createElement('div');d.className='ach'+(ach.earned?' earned':'');
    d.innerHTML='<div class="ach-icon" style="opacity:'+(ach.earned?'1':'.3')+'">'+ach.icon+'</div>'+
      '<div class="ach-lbl">'+ach.label+(ach.earned?'<br><span style="font-size:0.62rem;color:#f97316">'+ach.earned+'</span>':'')+'</div>';
    ag.appendChild(d);
  });}

  // ── MÉTRICAS RESUMEN ─────────────────────────────────────────────
  var msum=document.getElementById('m-summary');
  if(msum){
    msum.innerHTML=
      '<div class="msum-item"><div class="msum-n">'+m.totalHours+'h</div><div class="msum-l">Estudio total</div></div>'+
      '<div class="msum-item"><div class="msum-n">'+m.dominated+'</div><div class="msum-l">Dominadas</div></div>'+
      '<div class="msum-item"><div class="msum-n">'+m.freqCoverage+'%</div><div class="msum-l">Frecuentes</div></div>'+
      '<div class="msum-item"><div class="msum-n">'+(m.avgRealPts||m.avgScore)+'%</div><div class="msum-l">Nota media</div></div>';
  }
}

// ── INSTRUCTOR ────────────────────────────────
var TC=[];
function openTutor(){
  var q=S&&S.qs&&S.qs[S.idx];TC=[];
  var msgs=document.getElementById('tmsgs');msgs.innerHTML='';
  var key=getAPIKey();
  if(!key){
    addMsg('a','Necesitas configurar tu API key de Anthropic.\n\nVe a \u2699\uFE0F Ajustes \u2192 Instructor Claude \u2192 pega tu sk-ant-...');
    document.getElementById('tutor').classList.add('open');return;
  }
  if(q){
    var ctx='Examen teorico Bulgaria Cat.B.\nPregunta BG: "'+q.bg+'".\nES: "'+(q.es||'')+'"\n'+
      'Respuestas: '+(q.a||[]).map(function(a,i){return 'ABCD'[i]+'. '+a.t+(a.ok?' [CORRECTA]':'')+(a.es?' / ES:'+a.es:'');}).join(' | ')+
      '\nExplicacion: "'+(q.explain||'')+'"';
    TC=[{role:'user',content:ctx},{role:'assistant',content:'Listo.'}];
    addMsg('a','Listo para explicarte esta pregunta. Que quieres saber?');
  } else {
    addMsg('a','Hola! Soy tu instructor de conduccion bulgara. Preguntame en espanol.');
  }
  document.getElementById('tutor').classList.add('open');
}
function closeTutor(){document.getElementById('tutor').classList.remove('open');}
function addMsg(role,text){
  var msgs=document.getElementById('tmsgs');
  var d=document.createElement('div');d.className='tmsg '+role;d.textContent=text;
  msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;
}
function sendT(){
  var inp=document.getElementById('tinp');var txt=inp.value.trim();if(!txt)return;
  var key=getAPIKey();
  if(!key){toast('Configura tu API key en Ajustes');return;}
  inp.value='';addMsg('u',txt);TC.push({role:'user',content:txt});
  var ld=addMsg('a','Pensando...');ld.classList.add('ld');
  fetch('https://api.anthropic.com/v1/messages',{
    method:'POST',
    headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},
    body:JSON.stringify({model:'claude-sonnet-4-6',max_tokens:700,
      system:'Eres instructor del examen teorico de conduccion de Bulgaria (Categoria B). Explica en espanol claro y conciso. Marca las TRAMPAS explicitamente. Max 3 parrafos cortos.',
      messages:TC})
  }).then(function(r){return r.json();})
  .then(function(d){
    var rep=(d.content||[]).find(function(b){return b.type==='text';});
    if(rep){ld.textContent=rep.text;ld.classList.remove('ld');TC.push({role:'assistant',content:rep.text});}
    else{ld.textContent='Error: '+(d.error&&d.error.message||'Intenta de nuevo');ld.classList.remove('ld');}
  }).catch(function(e){ld.textContent='Error de conexion: '+e.message;ld.classList.remove('ld');});
}

// ── INIT ──────────────────────────────────────
function initApp(){
  applyTheme(localStorage.getItem('theme')||'dark');
  loadFontScale();
  if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function(){};
  }
  checkAndScheduleNotif();
}

function afterLogin(){
  setTimeout(function(){
    try{ doCoach(); }catch(e){}
  }, 300);
}
window.afterLogin = afterLogin;

// activar el guardian del modo guiado sobre mod()
_modOrig = mod;
mod = _modGuard;
window.mod = _modGuard;
