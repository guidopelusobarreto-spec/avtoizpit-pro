// Prepara los vídeos para leerlos con su fotograma. Uso: node tools/revisar_vid.js <puntos> → /tmp/vN.txt y /tmp/vids.args (id:id.jpg)
const fs=require('fs'),{Q}=require('./leer.js');const p=+process.argv[2],T=15;
const L=Q.filter(q=>q.p==p&&q.v).sort((a,b)=>a.id-b.id);console.log(L.length,L.map(q=>q.id+'/'+q.v).join(' '));
for(let h=0;h*T<L.length;h++)fs.writeFileSync(`/tmp/v${h}.txt`,L.slice(h*T,(h+1)*T).map(q=>`#${q.id} v${q.v} ${q.bg}\n= ${q.es}\n`+q.a.map(a=>(a.ok?'+':'-')+a.t+' = '+a.es).join('\n')+'\n> '+q.explain.split('\n\n').filter(x=>!/^(EN BÚLGARO|MÉTODO)/.test(x)).join('\n').replace(/\s*(Desarrollado en|Ver) Leyes →[^\n]*/g,'')).join('\n\n'));
fs.writeFileSync('/tmp/vids.args',L.map(q=>q.id).join(' '));
