// Vuelve a medir data-lex.js sobre el banco actual y corrige ejemplos. Uso: node tools/lexico2.js [--write]
const fs=require('fs'),path=require('path');process.chdir(path.join(__dirname,'..'));
const {c,T}=require('./leer.js'),W=process.argv.includes('--write');
const L=T.map(t=>' '+t.toLowerCase()+' '),esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const n=w=>{const r=new RegExp('(?<=[^а-яё])'+esc(w.toLowerCase())+'(?=[^а-яё])','g');return L.reduce((a,t)=>a+(t.match(r)||[]).length,0)};
const preg=w=>{const r=new RegExp('(?<=[^а-яё])('+w+')(?=[^а-яё])');return L.filter(t=>r.test(t)).length};
const N={'забранено':`Las dos acaban en -но y aparecen en la misma posición de la frase. Son las dos palabras más caras del examen: están en ${preg('забранено|разрешено')} preguntas, y confundirlas convierte un acierto en un fallo. Truco: заБРАНено lleva «бран», que suena a «barrera»: barrera = prohibido.`,
'не':`Aparece en ${preg('не')} preguntas. Es una sola sílaba y se pierde al leer rápido, sobre todo pegada al verbo: «не трябва» es «no debo», lo contrario de «трябва» (debo). Antes de responder, busca si hay un «не» escondido en la frase.`,
'винаги':'Es una palabra absoluta. En este banco una opción con «винаги» (siempre) es correcta el 28 % de las veces: sospecha de ella, pero léela entera.',
'задължително':'El círculo azul es «задължително» = obligatorio: se cumple. «не е задължително» = no es obligatorio. Busca el «не» delante, porque cambia la respuesta.',
'да намаля скоростта':'VERDE. Como opción es correcta en 25 de 26. Cuando una opción propone reducir la velocidad, casi siempre es la buena.',
'с готовност за спиране':'VERDE MÁXIMO. 23 opciones, 23 correctas. Es la señal más segura del banco.',
'да вземе мерки':'VERDE. Correcta en 10 de 11 opciones.',
'само когато':'ROJA. 34 opciones y solo 2 correctas: un 6 %. La fórmula «да, но само когато…» = sí, pero solo cuando… es un cebo muy repetido.',
'да подам звуков сигнал':'ROJA. 9 opciones, ninguna correcta. El claxon no resuelve la situación.',
'без ограничения':'ROJA ABSOLUTA. «без ограничения» y «без ограничение» = sin restricciones: 22 opciones, ninguna correcta.',
'във всички случаи':'AMARILLA. Correcta el 41 % de las veces: sale mucho y NO se puede descartar sin leer.',
'при':`Introduce la circunstancia: «ПРИ тази ситуация» = EN esta situación. Así empiezan ${T.filter(t=>/^при /i.test(t)).length} preguntas del banco.`};
const EJ={'При тази ситуация трябва да':'En esta situación debo','Временната пътна маркировка се разпознава по:':'Las marcas viales temporales se reconocen por:','пътен възел':'nudo de carreteras','мога да премина направо':'puedo pasar recto','хлъзгав участък от пътя':'tramo resbaladizo de la vía','опасност от хлъзгане':'peligro de patinar','при движение през нощта':'al circular de noche','да е укрепен':'que esté sujeto','с предимство':'con prioridad','без предимство':'sin prioridad','че пътят навлиза в тунел':'que la vía entra en un túnel','е спрял за престой':'se ha detenido para una parada breve','преминаването ми е забранено':'me está prohibido pasar','намалява дължината на спирачния път':'reduce la distancia de frenado','на червения автомобил':'al coche rojo','на синия автомобил':'al coche azul','при снеговалеж':'con nieve','има видимост на достатъчно разстояние':'hay visibilidad a una distancia suficiente'};
let cam=0;const f=x=>{const v=n(x.bg);if(x.freq!==v){x.freq=v;cam++}if(x.ej){let e=EJ[x.ej.bg]||x.ej.es.replace(/\s*\(\d correctas?\)/,'');if(e!==x.ej.es){x.ej.es=e;cam++}}if(N[x.bg]&&x.nota){x.nota=N[x.bg];cam++}};
let out='';for(const k of ['LEX_PARES','LEX_BLOQUES','LEX_GRAM','LEX_PALABRAS']){c[k].forEach(x=>{f(x);if(x.op){f(x.op);if(!x.op.freq){console.log('fuera, no sale en el banco:',x.op.bg);delete x.op}}});const z=c[k].filter(x=>!x.freq);if(z.length)console.log('sin apariciones',z.map(x=>x.bg));out+='var '+k+'=[\n'+c[k].map(x=>JSON.stringify(x)).join(',\n')+'\n];\n'}
console.log('cambios',cam,'preguntas con забранено o разрешено',preg('забранено|разрешено'));if(W)fs.writeFileSync('data-lex.js',out);
