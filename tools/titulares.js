// ¿El titular de cada explicación coincide con la respuesta oficial?
const fs=require('fs'),vm=require('vm'),path=require('path');process.chdir(path.join(__dirname,'..'));const c={};vm.createContext(c);vm.runInContext('var MREST=[];',c);
for(const f of ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids'])vm.runInContext(fs.readFileSync(`data-${f}.js`,'utf8'),c);
const A={};for(const q of [].concat(c.RANKED,c.TRAPS,c.PTS3,c.MULTI,c.MREST,c.VIDS))A[q.id]=A[q.id]||q;
const N={una:1,dos:2,tres:3,cuatro:4};let n=0,sin=0;
for(const q of Object.values(A)){const h=q.explain.split('\n')[0],ok=q.a.filter(a=>a.ok),r=[];
 const m=h.match(/\b(una|dos|tres|cuatro)( sola)?( respuestas?)? correctas?/i);if(m&&N[m[1].toLowerCase()]!==ok.length)r.push('número');
 const pe=(q.es||'').match(/\((\d) correctas?\)/);if(ok.length>1&&!pe)r.push('falta (N correctas) en el enunciado');if(pe&&+pe[1]!==ok.length)r.push('N del enunciado mal');
 if(ok.length===1){const t=(ok[0].t||'').toLowerCase().trim(),i=h.replace(/^[«"'¡¿ ]+/,'').toUpperCase();
  if(t==='правилно'&&/^INCORRECT/.test(i)||t==='неправилно'&&/^CORRECT/.test(i))r.push('correcto/incorrecto');
  if(/^да\b|^да$|^да,/.test(t)&&/^NO\b/.test(i)||/^не$|^не,/.test(t)&&/^S[IÍ][ ,.:]/.test(i))r.push('sí/no');
  if(/^забранено$/.test(t)&&/^(PERMITID|SE PUEDE)/.test(i)||/^разрешено$/.test(t)&&/^PROHIBID/.test(i))r.push('prohibido/permitido');}
 if(r.length){n++;console.log(q.id,r.join(', '),'|',h.slice(0,150),'|',ok.map(a=>a.t).join(' / ').slice(0,120))}}
console.log('avisos',n,'de',Object.keys(A).length);
