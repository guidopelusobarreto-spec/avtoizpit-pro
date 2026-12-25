// Deja UNA sola traducción por pregunta en todas las copias. Elige la que menos choca con el búlgaro; en empate: vids, ranked, mrest, pts3, multi, traps.
const fs=require('fs'),vm=require('vm'),path=require('path');process.chdir(path.join(__dirname,'..'));const W=process.argv.includes('--write');
const V={ranked:'RANKED',traps:'TRAPS',pts3:'PTS3',multi:'MULTI',mrest1:'MREST',mrest2:'MREST',mrest3:'MREST',vids:'VIDS'},ORD=['vids','ranked','mrest1','mrest2','mrest3','pts3','multi','traps'];
const src={},D={},M={};
for(const f in V){src[f]=fs.readFileSync(`data-${f}.js`,'utf8');const c={};vm.createContext(c);vm.runInContext((/mrest/.test(f)?'var MREST=[];':'')+src[f],c);D[f]=JSON.parse(JSON.stringify(c[V[f]]));for(const q of D[f])(M[q.id]=M[q.id]||[]).push([f,q])}
const nb=s=>(s||'').replace(/\s+/g,' ').trim();
const num=t=>(t.replace(/\(\d+ (respuestas )?correctas?\)/g,'').replace(/(\d)[ .](\d{3})\b/g,'$1$2').replace(/(\d),(\d)/g,'$1.$2').match(/\d+(\.\d+)?/g)||[]).map(Number).sort().join(' ');
const P=[[/забран/i,/proh[ií]b|vedad/i],[/разреш/i,/permi|autoriz/i],[/(^|[^а-я])само([^а-я]|$)/i,/solo|únic/i],[/(^|[^а-я])преди([^а-я]|$)/i,/antes/i],[/(^|[^а-я])след([^а-я]|$)/i,/después|tras/i],[/ляв|наляво/i,/izquierd/i],[/(^|[^а-я])(десн|дясн|надясно|вдясно)/i,/derecha|derecho/i],[/червен/i,/roj/i],[/зелен/i,/verde/i],[/жълт/i,/amarill|ámbar/i],[/(^|[^а-я])над([^а-я]|$)/i,/más de|superior|mayor|encima|supera/i],[/по-малк/i,/menor|menos|inferior/i],[/тъмн/i,/oscur/i],[/светлата част/i,/luminos|día/i],[/намал/i,/reduc|dismin|menor|baj/i],[/увелич/i,/aument|mayor/i],[/подобр/i,/mejor/i],[/влош/i,/empeor/i],[/стимул/i,/estimul/i]];
const cy=/[а-яА-Я]{4,}/;
const pen=(b,e)=>{if(!nb(e))return 99;let p=0;if(cy.test(e.replace(/\([^)]*\)|«[^»]*»/g,'')))p+=20;if(num(b)!==num(e))p+=3;for(const[x,y]of P){if(x.test(b)!==y.test(e))p++}const r=e.replace(/\(\d+ correctas?\)/,'').length/b.length;if(r<.6)p+=1.5;if(/respuestas correctas\) \(/.test(e))p+=5;return p};
const caps=s=>(s.match(/\b[A-ZÁÉÍÓÚÑ]{4,}\b/g)||[]).length;
const best=(b,L)=>L.map(([f,e])=>[pen(b,e)+caps(e)*.2+ORD.indexOf(f)*.02,e]).sort((x,y)=>x[0]-y[0])[0][1];
const log=[];let n=0;
for(const id in M){const L=M[id];if(L.length<2)continue;
 const set=(b,L2,put)=>{const e=best(b,L2.map(x=>[x[0],x[1]]));for(const x of L2)if(nb(x[1])!==nb(e)){n++;const g=s=>nb(s).toLowerCase().replace(/[^a-záéíóúñü0-9]/g,'');if(g(x[1])!==g(e))log.push(`${id} ${x[0]} ${b}\n   antes: ${x[1]}\n   ahora: ${e}`);x[2](e)}};
 set(L[0][1].bg,L.map(([f,q])=>[f,q.es,v=>q.es=v]));
 L[0][1].a.forEach((a,k)=>{const R=[];for(const[f,q]of L){const b=a.t?q.a.find(x=>nb(x.t)===nb(a.t)):q.a[k];if(b)R.push([f,b.es||'',v=>b.es=v])}if(a.t&&R.some(x=>x[1]))set(a.t,R)});
 const im=new Set(L.map(([f,q])=>q.explain));if(im.size>1)log.push(id+' EXPLICACIÓN DISTINTA');}
console.log('textos unificados',n,'con cambio de palabras',log.length);fs.writeFileSync('/tmp/unif.txt',log.join('\n'));
if(W)for(const f in V){const s=src[f],i=s.search(/\[\s*\{/),j=s.lastIndexOf(']');fs.writeFileSync(`data-${f}.js`,s.slice(0,i)+JSON.stringify(D[f])+s.slice(j+1))}
