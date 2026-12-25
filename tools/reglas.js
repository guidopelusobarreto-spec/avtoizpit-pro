// Comprueba que la regla clave de cada situación está en la explicación de TODAS sus preguntas.
// uso: node tools/reglas.js [nombre]   -> lista las que no la mencionan (hay que leerlas: no siempre hace falta)
const {Q}=require('./leer.js');const fs=require('fs'),vm=require('vm');const c={window:{}};vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname+'/../data-tipos.js','utf8'),c);const T=c.TIPO_DE;
const bg=q=>(q.bg+' '+q.a.map(a=>a.t).join(' ')).toLowerCase(),okbg=q=>q.a.filter(a=>a.ok).map(a=>a.t).join(' ').toLowerCase();
const tipo=(q,...t)=>T[q.id]&&t.includes(T[q.id].id), ex=q=>q.explain;
const C=[
['isleta tranvía',q=>/трамва/.test(bg(q))&&/спирк|спрел/.test(bg(q))&&tipo(q,'tranvia'),/isleta/i],
['aspa y barra',q=>/UNA (SOLA )?barra|DOS BARRAS|EN ASPA/i.test(ex(q)),/(UNA|una sola|un[ao] sola?) barra|una barra/i],
['prohibido adelantar = no parar',q=>/знак/.test(bg(q))&&/престо|паркир/.test(bg(q))&&/PROHIBIDO ADELANTAR/.test(ex(q)),/calzada/i],
['5 m',q=>tipo(q,'parar')&&/(кръстовищ|пешеходна пътека)/.test(bg(q)),/5 m|3 m/],
['agente',q=>tipo(q,'agente'),/pecho|espalda|costado|brazo/i],
['ámbar+rojo',q=>tipo(q,'semaforo')&&/ROJO (Y|CON|\+) (ÁMBAR|AMARILLO)/i.test(ex(q)),/sigue|prohib|no (entras|puedes|pasas|autoriza)|esper/i],
['derecha чл.48',q=>tipo(q,'cruce')&&/SIN SEÑAL|sin señal/i.test(ex(q)),/derecha/i],
['izquierda cede',q=>tipo(q,'cruce')&&/наляво/.test(bg(q)),/izquierda.*(ced|deja|pas)|(ced|deja).*izquierda/is],
['triángulo',q=>/триъгълник/.test(bg(q))&&tipo(q,'averia'),/30 m|100 m/],
['remolque',q=>tipo(q,'remolcar')&&/въже|щанга|връзка/.test(bg(q)),/barra|cable/i],
['velocidad',q=>tipo(q,'velocidad')&&/(населен|автомагистрал|скоростен)/.test(bg(q)),/\b(50|90|120|140)\b/],
['vuelta en U',q=>tipo(q,'vuelta')&&/обратна посока/.test(bg(q)),/50 m|túnel|puente|continua|visib|ced/i],
['cuesta',q=>/наклон/.test(bg(q))&&/разминав/.test(bg(q)),/sube|subida|baja/i],
['régimen especial',q=>tipo(q,'especial')&&/режим/.test(bg(q)),/luces|luminosa/i],
['ceda obstáculo',q=>tipo(q,'estrecho')&&/препятств|стеснен/.test(bg(q)),/obstáculo|señal|flecha/i],
['peatones al girar',q=>tipo(q,'peatones')&&/завива/.test(bg(q)),/gir/i],
['niebla 50 m',q=>/задн\S* .{0,12}мъгла/.test(bg(q)),/50 m/],
['autobús sale',q=>/автобус/.test(bg(q))&&/потегл/.test(bg(q)),/reduc|dejar|dejarl/i],
['paso a nivel',q=>tipo(q,'tren')&&/без бариер/.test(bg(q)),/par[ao]s?|detien|STOP/i],
['señal hasta dónde',q=>tipo(q,'placas')&&/ДО |до следващ|до кръстовищ/.test(bg(q)),/cruce|intersecc|placa|señal de fin/i],
['sin CLAVE',q=>true,/CLAVE|MÉTODO|EL CEBO/],
['sin razón de las falsas',q=>q.a.filter(a=>!a.ok).length>0,/«|CEBO|falsa|descart/i],
];
const un=[...new Map(Q.map(q=>[q.id,q])).values()];
for(const [n,f,r] of C){if(process.argv[2]&&n!==process.argv[2])continue;const g=un.filter(f),m=g.filter(q=>!r.test(ex(q)));console.log(n+': '+g.length+' preguntas, '+m.length+' sin mencionarla'+(m.length?' → '+m.slice(0,40).map(q=>q.id).join(' '):''));}
