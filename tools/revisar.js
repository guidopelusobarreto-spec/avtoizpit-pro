// Prepara preguntas para leerlas con su imagen. Uso: node tools/revisar.js <puntos> <desde id> <cuántas> → /tmp/rN.txt y /tmp/rN.args
const fs=require('fs'),{Q}=require('./leer.js');const [p,d,n]=process.argv.slice(2).map(Number),b=i=>i?i.split('/').pop():'';
const L=Q.filter(q=>q.p==p&&!q.v&&q.id>=d&&(q.i||q.a.some(a=>a.i))).sort((x,y)=>x.id-y.id);console.log('quedan',L.length,L.slice(0,n).map(q=>q.id).join(' '));
const T=24;for(let h=0;h*T<Math.min(n,L.length);h++){const G=L.slice(h*T,Math.min(n,(h+1)*T));
fs.writeFileSync(`/tmp/r${h}.txt`,G.map(q=>`#${q.id} ${q.bg}\n= ${q.es}\n`+q.a.map(a=>(a.ok?'+':'-')+(a.t||'['+b(a.i)+']')+(a.es?' = '+a.es:'')).join('\n')+'\n> '+q.explain.split('\n\n').filter(x=>!/^(EN BÚLGARO|MÉTODO|LOS 3 GESTOS)/.test(x)).join('\n').replace(/\s*(Desarrollado en|Ver) Leyes →[^\n]*/g,'')).join('\n\n'));
fs.writeFileSync(`/tmp/r${h}.args`,G.flatMap(q=>[b(q.i),...q.a.map(a=>b(a.i))].filter(Boolean).map(x=>q.id+':'+x)).join(' '))}
