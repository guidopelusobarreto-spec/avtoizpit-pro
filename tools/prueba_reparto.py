# 400 exámenes de cada clase: 45 preguntas, 97 puntos, 2 vídeos y el reparto oficial por secciones
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':780}).new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); ev=pg.evaluate; ev("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2500)
    print(ev('''()=>{const R=[];for(const f of ['buildExamFrom','buildRealExam']){const d={},m=[],vistas=new Set();let mal=0;for(let k=0;k<400;k++){const e=AGENTS[f](ALL,VIDS),c={};let p=0,v=0;e.forEach(q=>{const s=q.s.match(/[0-9]/)[0];c[s]=(c[s]||0)+1;p+=q.p;if(q.v)v++;vistas.add(q.id)});const t=JSON.stringify(c);d[t]=(d[t]||0)+1;if(e.length!==45||p!==97||v!==2||new Set(e.map(q=>q.id)).size!==45){mal++;m.push([e.length,p,v])}}R.push(f+' '+JSON.stringify(d)+' mal '+mal+' '+JSON.stringify(m.slice(0,4))+' distintas '+vistas.size)}
      let s=0,l=ALL.map(q=>[q.id,AGENTS.prob(q)]);l.forEach(x=>s+=x[1]);const o=l.map(x=>x[1]).sort((a,b)=>a-b);R.push('suma de probabilidades '+s.toFixed(2)+' mín '+(100*o[0]).toFixed(1)+'% máx '+(100*o[o.length-1]).toFixed(1)+'%');return R.join('\\n')}'''))
    for m in ('realexam','exam','examdry','sec_3','sec_1'):
        ev("m=>mod(m)",m); pg.wait_for_timeout(200); print(m,ev("[document.querySelector('.screen.active').id,document.getElementById('toast').textContent]"))
        ev("show('home')")
    print('errores',er); b.close()
