// Comprueba, sin pantalla: 1) que las reglas de los cruces dan lo mismo que el
// banco y ninguno se bloquea; 2) que cada id existe y no se repite; 3) que el
// búlgaro del juego sale en el banco. Uso: node tools/prueba_juego.js
const fs = require('fs'), path = require('path'); process.chdir(path.join(__dirname, '..'));
let src = 'var MREST=[];'; for (const f of ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']) src += fs.readFileSync('data-' + f + '.js', 'utf8') + '\n';
const M = new Function(src + ';var M={};[RANKED,TRAPS,PTS3,MULTI,MREST,VIDS].forEach(function(A){A.forEach(function(q){if(q&&q.id&&!M[q.id])M[q.id]=q})});return M')();
const code = fs.readFileSync('juego.js', 'utf8').replace(/if \(typeof module[^\n]*/, '') + fs.readFileSync('juego-tres.js', 'utf8') + fs.readFileSync('juego-niveles.js', 'utf8');
const [JUEGO, ESC, TRES] = new Function(code + ';return [JUEGO,JUEGO_ESC,JUEGO_TRES]')();
let mal = 0; const err = (...a) => { mal++; console.log('❌', ...a); };
const vis = new Set();
for (const e of ESC) {
  if (!M[e.id]) err(e.id, 'no está en el banco'); if (vis.has(e.id)) err(e.id, 'repetida'); vis.add(e.id);
  if (e.k !== 'cruce') continue;
  const {yo, otros} = JUEGO.montar(e), pp = e.luz === 'v' || e.ag ? 'SN' : e.pp, bu = JUEGO.bucle([yo, ...otros], pp);
  if (e.c) { const c = otros.map((o, i) => JUEGO.pasa(yo, o, pp, bu) ? i : -1).filter(i => i >= 0); if (JSON.stringify(c) !== JSON.stringify(e.c)) err(e.id, 'cedo a', c, 'y el banco dice', e.c); }
  let q = [yo, ...otros]; while (q.length) { const s = q.find(a => !q.some(b => b !== a && JUEGO.pasa(a, b, pp, bu))); if (!s) { err(e.id, 'bloqueo'); break; } q = q.filter(x => x !== s); }
}
// tres coches en vías iguales: las 81 combinaciones, 6 bucles y ninguno sin salida
const T3 = TRES.todas(), cl = b => ['nadie','uno','dos'].map(c => T3.filter(x => x.vale && x.bucle === b && x.clase === c).length).join('/');
if (T3.length !== 81 || T3.filter(x => x.bucle).length !== 6) err('bucles', T3.length, T3.filter(x => x.bucle).length);
if (JSON.stringify(ESC.filter(e => e.pre && TRES.mira(e).bu).map(e => e.id)) !== '[6546,6550,6543,6576]') err('los bucles del banco no son los 4 esperados');
console.log('tres coches: 81 combinaciones, 6 bucles (nadie/uno/dos ' + cl(true) + '), sin bucle ' + cl(false));
const banco = Object.values(M).map(q => q.bg + ' ' + q.a.map(a => a.bg || a.t || '').join(' ')).join(' ').toLowerCase();
const frases = new Set([...code.matchAll(/'([^'\n]*[а-яА-Я][^'\n]*)'/g)].map(m => m[1]).filter(t => !/чл\.|[a-záéíóúñ]{3}|ЗОНА|ПОЛИЦИЯ|ППЗДвП/.test(t)));
for (const f of frases) if (!banco.includes(f.toLowerCase())) err('búlgaro que no sale en el banco:', f);
console.log(mal ? mal + ' MAL' : 'Todo bien: ' + ESC.length + ' escenas, ' + frases.size + ' expresiones en búlgaro');
