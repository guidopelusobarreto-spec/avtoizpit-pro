// Cotejo automático búlgaro ↔ español en todo el banco: cifras, prohibido/permitido, solo, antes/después, izquierda/derecha, colores.
const fs=require('fs'),vm=require('vm'),path=require('path');process.chdir(path.join(__dirname,'..'));const c={};vm.createContext(c);vm.runInContext('var MREST=[];',c);
for(const f of ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids'])vm.runInContext(fs.readFileSync(`data-${f}.js`,'utf8'),c);
const A={};for(const q of [].concat(c.RANKED,c.TRAPS,c.PTS3,c.MULTI,c.MREST,c.VIDS))A[q.id]=A[q.id]||q;
const LET={'една':1,'един':1,'две':2,'два':2,'три':3,'четири':4,'dos':2,'tres':3,'cuatro':4};
const num=t=>(t.replace(/\(\d+ correctas?\)/g,'').replace(/(\d)[ .](\d{3})\b/g,'$1$2').replace(/(\d),(\d)/g,'$1.$2').match(/\d+(\.\d+)?/g)||[]).map(x=>String(+x)).sort().join(' ');
const P=[['prohib',/забран/i,/prohib|vedad/i],['permit',/разреш|позволе|допуска/i,/permit|autoriz|admit|puede|admisib/i],['solo',/(^|[^а-я])само([^а-я]|$)/i,/solo|únic|sólo/i],['antes',/(^|[^а-я])преди([^а-я]|$)/i,/antes|delante|previ/i],['después',/(^|[^а-я])след([^а-я]|$)/i,/después|tras|detrás|desde|pasad|siguiente|dentro/i],
['izq',/(^|[^а-я])(ляв|наляво|отляво|вляво|най-ляв)/i,/izquierd/i],['der',/(^|[^а-я])(десн|дясн|надясно|отдясно|вдясно|най-десн|най-вдясно)/i,/derech/i],['rojo',/червен/i,/roj/i],['verde',/зелен/i,/verd/i],['azul',/(^|[^а-я])син/i,/azul/i],['amar',/жълт/i,/amarill|ámbar/i],['mayor',/(^|[^а-я])над([^а-я]|$)/i,/más|superior|mayor|sobre|encima|supera|por encima/i],['menor',/по-малк/i,/menor|menos|inferior|pequeñ/i],['nieve',/сняг|снеговал|заснеж/i,/niev/i],['noche',/нощ/i,/noch|noctur/i],['día',/(^|[^а-я])през деня|денем/i,/día|diurn/i],['neg',/(^|[^а-я])(не|няма|без)([^а-я]|$)/i,/(^|[^a-záéíóú])(no|sin|ni|nunca|ningún|excepto|salvo)([^a-záéíóú]|$)|INCORRECT|imped|indep|inadec|incumpl|sino/i]];
let n=0;const out=[];
for(const q of Object.values(A)){const it=[['P',q.bg,q.es],...q.a.map((a,i)=>[(a.ok?'+':'-')+(i+1),a.t||'',a.es||''])];
 for(const [k,b,e] of it){if(!b||!e)continue;const r=[];if(num(b)!==num(e))r.push('cifras');
  for(const [m,x,y] of P){const X=x.test(b),Y=y.test(e);if(X&&!Y)r.push('falta '+m);else if(!X&&Y&&/prohib|izq|der|rojo|verde|azul|amar|nieve|noche/.test(m))r.push('sobra '+m)}
  r.sort();if(r.length){n++;out.push(`${q.id} ${k} [${r}] ${b} = ${e}`)}}}
console.log(n);fs.writeFileSync('/tmp/cotejo.txt',out.join('\n'));
const cnt={};out.forEach(o=>o.match(/\[(.*?)\]/)[1].split(',').forEach(x=>cnt[x]=(cnt[x]||0)+1));console.log(cnt);
