// Comprueba, sin pantalla: 1) que las reglas de los cruces dan lo mismo que el
// banco y ninguno se bloquea; 2) que cada id existe y no se repite; 3) que el
// búlgaro del juego sale en el banco. Uso: node tools/prueba_juego.js
const fs = require('fs'), path = require('path'); process.chdir(path.join(__dirname, '..'));
let src = 'var MREST=[];'; for (const f of ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']) src += fs.readFileSync('data-' + f + '.js', 'utf8') + '\n';
const M = new Function(src + ';var M={};[RANKED,TRAPS,PTS3,MULTI,MREST,VIDS].forEach(function(A){A.forEach(function(q){if(q&&q.id&&!M[q.id])M[q.id]=q})});return M')();
const code = fs.readFileSync('juego.js', 'utf8').replace(/if \(typeof module[^\n]*/, '') + fs.readFileSync('juego-niveles.js', 'utf8');
const [JUEGO, ESC] = new Function(code + ';return [JUEGO,JUEGO_ESC]')();
let mal = 0; const err = (...a) => { mal++; console.log('❌', ...a); };
const vis = new Set();
for (const e of ESC) {
  if (!M[e.id]) err(e.id, 'no está en el banco'); if (vis.has(e.id)) err(e.id, 'repetida'); vis.add(e.id);
  if (e.k !== 'cruce') continue;
  const {yo, otros} = JUEGO.montar(e), pp = e.luz === 'v' || e.ag ? 'SN' : e.pp;
  if (e.c) { const c = otros.map((o, i) => JUEGO.cede(yo, o, pp) ? i : -1).filter(i => i >= 0); if (JSON.stringify(c) !== JSON.stringify(e.c)) err(e.id, 'cedo a', c, 'y el banco dice', e.c); }
  let q = [yo, ...otros]; while (q.length) { const s = q.find(a => !q.some(b => b !== a && JUEGO.cede(a, b, pp))); if (!s) { err(e.id, 'bloqueo'); break; } q = q.filter(x => x !== s); }
}
const banco = Object.values(M).map(q => q.bg + ' ' + q.a.map(a => a.bg || a.t || '').join(' ')).join(' ').toLowerCase();
const frases = new Set([...code.matchAll(/'([^'\n]*[а-яА-Я][^'\n]*)'/g)].map(m => m[1]).filter(t => !/чл\.|[a-záéíóúñ]{3}|ЗОНА|ПОЛИЦИЯ|ППЗДвП/.test(t)));
for (const f of frases) if (!banco.includes(f.toLowerCase())) err('búlgaro que no sale en el banco:', f);
console.log(mal ? mal + ' MAL' : 'Todo bien: ' + ESC.length + ' escenas, ' + frases.size + ' expresiones en búlgaro');
