const fs=require("fs"),vm=require("vm"),c={};vm.createContext(c);const F=["ranked","traps","pts3","multi","mrest1","mrest2","mrest3","vids"];
for(const f of F.concat(["glos","vocab","lex","cifras"]))vm.runInContext(fs.readFileSync("data-"+f+".js","utf8"),c);
const all={};for(const k of ["RANKED","TRAPS","PTS3","MULTI","MREST","VIDS"])(c[k]||[]).forEach(q=>all[q.id]=all[q.id]||q);
const Q=Object.values(all),T=Q.map(q=>[q.bg,...q.a.map(a=>a.t||"")].join(" | "));
module.exports={c,Q,T};
if(require.main===module){
console.log(Q.length,Object.keys(c).filter(k=>c[k]&&c[k].length).map(k=>k+":"+c[k].length).join(" "));
for(const w of ["ППС","МПС","ПТП","АМ","МВР","КАТ","ЗДвП","km/h","лв","Ткт","Ттм","автомагистрала","психологическ","ДАИ","Автомобилна администрация","тол","винет"]) {const r=new RegExp("(^|[^а-яА-Я])"+w,"g");console.log(w,"preguntas",T.filter(t=>t.match(r)).length,"apariciones",T.join(" ").match(r)?.length||0)}
Q.filter(q=>/Ткт|Ттм|психологическ|категория C|категория С/.test(T[Q.indexOf(q)])).forEach(q=>console.log(q.id,q.bg,"\n   ",q.a.map(a=>(a.ok?"+":"-")+a.t).join(" / ")));
console.log(JSON.stringify(c.VOCAB||c.VOCABULARIO||"").slice(0,300))}
