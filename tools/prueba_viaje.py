# Prueba el viaje: abre las 1440 preguntas dentro del juego (acierto y fallo),
# todos los sucesos conduciendo y viajes completos.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); c=b.new_context(viewport={'width':390,'height':780}); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); pg.evaluate("localStorage.setItem('pw_session',Date.now());localStorage.setItem('juego_mudo','1')"); pg.reload(); pg.wait_for_timeout(4000); ev=pg.evaluate; ev("openJuego()"); pg.wait_for_timeout(200)
    pg.evaluate('(()=>{const P=JUEGO_TRES.preguntar;JUEGO_TRES.preguntar=G=>{P(G);const c=G.tres.cedo,k=c[0]?(c[1]?3:1):c[1]?2:0;window.tresN=(window.tresN||0)+1;document.querySelector(\'#jt-ops .ans[data-k="\'+(window.tresMal?(k+1)%4:k)+\'"]\').click();document.getElementById(\'jt-ok\').click();JUEGO_UI.parar();G.pausa=false;}})()')
    print('candado',ev("_puertaCerrada()"),'menú',pg.inner_text('#jg-panel .jg-b')); pg.screenshot(path='/tmp/v0.png')
    H="""window.conducir=(G,resp)=>{let n=0;while(!G.acabado&&n++<9000){
       const pn=document.getElementById('jg-panel');
       if(G.caido){JUEGO_UI.saltar();JUEGO_UI.parar();if(G.acabado)break;G.pausa=false;continue}
       if(G.e.k==='suceso'&&G.abierto&&!G.hecho){ const ok=document.getElementById('jq-ok');
         if(document.getElementById('jq-m')){ if(ok.textContent.includes('Siguiente'))ok.click(); else {for(let i=0;i<9;i++)document.getElementById('jq-ma').click(); ok.click();} }
         else if(pn.querySelector('.jq-apa')&&!pn.querySelector('.jq-bg')){ if(ok)ok.click(); else for(const x of pn.querySelectorAll('.ans'))x.click(); }
         else { const q=JUEGO_VIAJE.q(); if(!q.hecha){ (resp(q)?q.q.a.map((a,i)=>a.ok?i:-1):[q.q.a.findIndex(a=>!a.ok)]).filter(i=>i>=0).forEach(JUEGO_VIAJE.tocar); JUEGO_VIAJE.responder(); if(q.otra===false)window.vistas.add(q.q.id);} else ok.click(); }
         if(G.hecho){JUEGO_UI.parar();G.pausa=false} continue; }
       const e=G.e,y=G.yo.s-80; G.pausa=false; let g=G.yo.v<10,f=false;
       if(e.k==='elige'&&!G.elegida&&y>-40)JUEGO_UI.accion(['I','R','D'].findIndex(x=>e.ok.includes(x))); 
       const ln=G.lin.find(l=>!l.hecho),fa=ln?ln.s-G.yo.s:99,bl=ln&&(ln.para&&!ln.parado||ln.bloq&&ln.bloq()); if(bl&&fa>-0.3&&G.yo.v*G.yo.v/12>=fa-1.3){f=true;g=false}else if(bl&&fa<4.5&&!(fa>1.6&&G.yo.v<1.5))g=false;
       G.gas=g;G.freno=f;JUEGO_UI.paso(1/40);if(n%60===0)JUEGO_UI.dibujar(); } return n}; window.vistas=new Set();"""
    ev("()=>{"+H+"}")
    print('sucesos',ev("""()=>{const mal=[];for(const tp in JUEGO_SUCESO){const ids=TIPOS.find(t=>t.id===tp).ids.slice(0,2);JUEGO_UI.empezar([{k:'suceso',tp,qs:ids,ces:1}],{viaje:'todo'});JUEGO_UI.parar();const G=JUEGO_UI.estado();G.pausa=false;let n;try{n=conducir(G,q=>q.otra||Math.random()<.6)}catch(e){mal.push(tp+' '+e)};if(!G.acabado)mal.push(tp+' no acaba '+n+' y='+(G.yo.s-80)+' ab='+G.abierto+' he='+G.hecho)}return mal}"""))
    print('las 1440',ev("""()=>{const mal=[];let n=0;const G={e:{tp:'cruce'},pasos:[],bien:true};for(const q of ALL){try{for(const bien of [false,true]){G.e.tp=TIPO_DE[q.id].id;JUEGO_VIAJE.preguntar(G,q.id,true);const Q=JUEGO_VIAJE.q();const tx=document.getElementById('jg-panel').textContent;if(!tx.includes(q.bg.trim().slice(0,20)))mal.push(q.id+' sin texto');(bien?q.a.map((a,i)=>a.ok?i:-1):[q.a.findIndex(a=>!a.ok)]).filter(i=>i>=0).forEach(JUEGO_VIAJE.tocar);JUEGO_VIAJE.responder();const v=document.querySelector('#jq-fin .jg-t').textContent;if(v.includes('✅')!==bien)mal.push(q.id+' veredicto '+bien);}n++}catch(e){mal.push(q.id+' '+e)}}return [n,mal.length,mal.slice(0,8)]}"""))
    ev("BRAIN.resetProgress&&0")
    print('viajes',ev("""()=>{const R=[];vistas.clear();for(let i=0;i<12;i++){const r=i<10?i:'todo';JUEGO_VIAJE.salir(r);JUEGO_UI.parar();const G=JUEGO_UI.estado();G.pausa=false;conducir(G,q=>q.otra||Math.random()<.8);R.push([r,G.acabado,G.lista.length,G.buenas+'/'+G.total].join(' '))}return [R,vistas.size,JUEGO_VIAJE.avance('todo')]}"""))
    print('cobertura (220 viajes simulados)',ev("""()=>{const v=new Set();for(let i=0;i<220;i++){JUEGO_VIAJE.viaje('todo').forEach(p=>(p.qs||[]).forEach(q=>{v.add(q);BRAIN.recordAnswer(q,true,null,9,'es')}))}return v.size+' preguntas distintas de '+ALL.length}"""))
    c.set_offline(True); pg.reload(); pg.wait_for_timeout(2500); print('sin red',ev("[JUEGO_RUTAS.length,typeof JUEGO_VIAJE.salir]")); c.set_offline(False)
    print('errores',er); b.close()
