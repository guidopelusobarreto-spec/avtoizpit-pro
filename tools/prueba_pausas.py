# Interrupciones al estudiar: cerrar la app, dejarla en segundo plano y el botón atrás. Servidor: python3 -m http.server 8765
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); c=b.new_context(viewport={'width':360,'height':780}); er=[]; dlg=[]; acepta=[True]
    def abre(pg=None):
        if pg: pg.wait_for_timeout(1700); pg.close(run_before_unload=False)      # Android la cierra
        pg=c.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.on('dialog',lambda d:(dlg.append(d.message.split('\n')[0]),d.accept() if acepta[0] else d.dismiss())); pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1800); return pg,pg.evaluate
    oculta="(v)=>{Object.defineProperty(document,'hidden',{configurable:true,value:v});Object.defineProperty(document,'visibilityState',{configurable:true,value:v?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))}"
    r="(ok)=>{const a=S.qs[S.idx].a;ok?a.forEach((x,i)=>x.ok&&selA(i)):selA(a.findIndex(x=>!x.ok));confA()}"
    pant="document.querySelector('.screen.active').id"; bot=lambda:pg.inner_text('.est-b').replace('\n',' | '); f="(f=>[f.pal,f.rep.length,f.nue.length,f.mal.length])(EST.falta())"
    pg,ev=abre()
    # palabras: fallar una y cerrar
    pg.click('.est-b')
    while ev("PAL._s().pasos[PAL._s().i].t")=='v': ev("PAL.sigue()")
    w=ev("()=>{const x=PAL._s().pasos[PAL._s().i];PAL.responde(x.ops.findIndex(o=>o.k!==x.k));return x.k}"); pg,ev=abre(pg); print('palabra fallada y app cerrada:',bot(),ev(f)); pg.click('.est-b'); x=ev("PAL._s().pasos[0]"); print('  vuelve la primera:',x['k']==w,'| no cuenta otra vez:',x.get('otra')); r0=ev("(k)=>JSON.stringify(BRAIN.voc()[k])",w)
    ev("()=>{const x=PAL._s().pasos[0];PAL.responde(x.ops.findIndex(o=>o.k===x.k))}"); print('  acertada, pendientes',ev("PAL.pendientes().malas.length"),'memoria igual',r0==ev("(k)=>JSON.stringify(BRAIN.voc()[k])",w))
    ev("()=>{const e=PAL.estado();e.h=e.ids.concat(e.rep);localStorage.setItem('palabras',JSON.stringify(e));show('home')}")
    # preguntas: fallar dos, cerrar
    pg.click('.est-b'); ids=[]
    for k in range(4): ids.append(ev("S.qs[S.idx].id")); ev(r,k not in(1,2)); ev("nextQ()")
    pg.go_back(); pg.wait_for_timeout(300); print('atrás en Estudiar:',ev(pant),'avisos',dlg,ev(f)); pg,ev=abre(pg); print('4 respondidas, 2 mal, cerrada:',bot(),ev(f)); pg.click('.est-b'); print('  tanda:',ev("S.qs.length"),'las falladas al final:',ev("S.qs.slice(-2).map(q=>q.id)")==ids[1:3])
    # fallar SIEMPRE la última de la tanda: antes no volvía
    n=0
    while ev(pant)=='s-q': ev(r,ev("S.idx<S.qs.length-1")); ev("nextQ()"); n+=1; assert n<30
    print('  tanda acabada en',n,'quedan',ev(f)); n=0
    while ev("EST.falta().nue.length+EST.falta().rep.length+EST.falta().mal.length") and n<12:
        ev("EST.seguir()"); n+=1; t=ev("S.title")
        while ev(pant)=='s-q': ev(r,True); ev("nextQ()")
    print('  día cerrado tras',n,'tandas más; la última:',t,ev(f)); ev("show('home')"); print('  portada:',bot())
    # tres repeticiones y basta
    ev("()=>{localStorage.removeItem('estudio');const s=BRAIN.get().seen;EST.poner(10)}"); 
    # segundo plano
    ev("()=>{const R=Date.now;window._mas=0;Date.now=()=>R()+window._mas}"); ev("EST.seguir()"); i=ev("S.qs[S.idx].id"); pg.wait_for_timeout(2000); ev(oculta,True); ev("window._mas+=600000"); ev(oculta,False); ev(r,True); print('10 min fuera, 2 s de verdad → apunta',ev("(i)=>BRAIN.get().seen[i].timeSpent",i),'s'); ev("show('home')")
    # simulacro
    ev("mod('realexam')"); e=ev("S.qs.map(q=>[q.id,q.a.map(a=>a.t+(a.i||''))])")
    for k in range(20): ev(r,k%4>0); assert pg.inner_text('#qsc2')==''; ev("nextQ()"); assert pg.inner_text('#qsc2')==''
    l=ev("S.left"); ev(oculta,True); pg.wait_for_timeout(2500); print('simulacro: reloj quieto en segundo plano',l-ev("S.left")<=1); ev(oculta,False); pg.wait_for_timeout(1300); print('  y sigue después',ev("S.left")<l)
    acepta[0]=False; pg.go_back(); pg.wait_for_timeout(300); print('  atrás y «Cancelar»:',dlg[-1:],ev(pant),'reloj',ev("!!TIMER")); ev("()=>{selA(0)}"); pg.go_back(); pg.wait_for_timeout(300); print('  otra vez atrás:',len(dlg),ev(pant))
    acepta[0]=True; pg.go_back(); pg.wait_for_timeout(300); print('  atrás y «Aceptar»:',ev(pant),'reloj',ev("!!TIMER")); s=ev("[S.score,S.ok,S.ko,S.left]"); pg.screenshot(path='/tmp/s1.png'); print('  portada:',pg.inner_text('#est-simu').replace('\n',' | '))
    pg,ev=abre(pg); pg.click('text=Continuar el simulacro'); pg.wait_for_timeout(200); print('  continúa en',ev("S.idx+1"),'mismas preguntas y orden:',e==ev("S.qs.map(q=>[q.id,q.a.map(a=>a.t+(a.i||''))])"),'cuentas',s[:3]==ev("[S.score,S.ok,S.ko]"),'tiempo',s[3],ev("S.left"),'log',ev("EXAM_LOG.length")); pg.screenshot(path='/tmp/s2.png')
    # cerrar tras responder y antes de «Siguiente», y en cada pregunta hasta la última
    for k in range(20,45):
        ev(r,True)
        if k in(20,30,44): pg,ev=abre(pg); ev("mod('realexam')"); pg.wait_for_timeout(150); print('  cerrada tras responder la',k+1,'→',ev(pant),ev("S.idx+1") if k<44 else '')
        else: ev("nextQ()")
    x=ev("BRAIN.get().realExams"); print('  terminado:',len(x),x[-1],'| esperado ok 40, ko 5:',pg.inner_text('#rok'),pg.inner_text('#rko'),'| tiempo',pg.inner_text('#rt'),'| guardado',ev("localStorage.getItem('simulacro')"),'| repaso',ev("document.querySelectorAll('#res-extra div div').length>=45")); ev("openReview()"); print('  revisión',ev(pant)); ev("show('home')"); print('  ya no sale:',pg.locator('#est-simu').count())
    k=len(dlg); pg.go_back(); pg.wait_for_timeout(200); print('  atrás tras acabar no pregunta:',len(dlg)==k)
    # descartar; ocultar después no lo resucita
    ev("mod('realexam')"); ev(r,True); ev("show('home')"); pg.click('text=Descartarlo'); ev(oculta,True); ev(oculta,False); print('descartado:',ev("localStorage.getItem('simulacro')"),pg.locator('#est-simu').count()); pg,ev=abre(pg); print('  tras cerrar:',ev("localStorage.getItem('simulacro')"))
    for m in ("'{mal'","'null'","JSON.stringify({left:9,qs:[[999999,[0]]],log:[],i:0})","'[]'"): ev("()=>{localStorage.setItem('simulacro',"+m+");show('home')}"); print('estropeado',pg.locator('#est-simu').count(),end=' '); 
    # se acaba el tiempo tras continuar
    ev("()=>{localStorage.removeItem('simulacro');mod('realexam');S.left=5;guardarSimulacro();show('home');clearInterval(TIMER)}"); d=ev("()=>{const d=JSON.parse(localStorage.simulacro);d.left=3;localStorage.simulacro=JSON.stringify(d);continuarSimulacro();return S.left}"); pg.wait_for_timeout(4500); print('\ntiempo agotado:',d,ev(pant),pg.inner_text('#rt'),ev("localStorage.getItem('simulacro')"))
    ev("()=>{mod('realexam')}"); ev(r,True); ev("resetProgreso()"); pg.wait_for_timeout(2500); print('borrar progreso con uno abierto:',ev("localStorage.getItem('simulacro')")); 
    # 30 simulacros: todos se pueden guardar y continuar
    print('30 simulacros guardables:',ev("()=>{let n=0;for(let i=0;i<30;i++){localStorage.removeItem('simulacro');mod('realexam');const J=()=>JSON.stringify(S.qs.map(q=>Object.keys(q).filter(k=>k!=='sim').sort().map(k=>[k,k==='a'?q.a.map(x=>Object.keys(x).sort().map(j=>[j,x[j]])):q[k]])));const a=J();if(continuarSimulacro()&&J()===a)n++}clearInterval(TIMER);return n}"))
    print('errores',er); b.close()
