# «Marca N»: cuándo se dice, cuándo se retira y que el simulacro no dé pistas. Servidor: python3 -m http.server 8765
from playwright.sync_api import sync_playwright
Q="ALL.find(q=>q.a.filter(a=>a.ok).length===n&&q.a.length===4&&!q.i&&!q.v&&(q.sim||0)<=.5)"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':360,'height':780}).new_page(); ev=pg.evaluate; er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200]))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2000)
    av="document.getElementById('cuantas')?.textContent||'(nada)'"; abre="([n,m])=>begin({mode:m,title:m,sub:'',qs:["+Q+"],explain:true,sinFiltro:true,exam:m==='realexam',dryRun:m==='realexam'})"
    def dos(): pg.click('#ans-box .ans >> nth=0'); a=ev(av); pg.click('#ans-box .ans >> nth=1'); pg.wait_for_timeout(200); return a,ev(av),ev("S.sel.length")
    for n in (1,2,3):
        ev(abre,[n,'estudio']); print(n,'aprendiendo:',ev(av),'| tras tocar dos:',dos())
        assert ev("document.querySelector('.qes-txt').textContent.includes('correcta')") is False
        if n==2: pg.screenshot(path='/tmp/q1.png')
    # fallar por marcar de menos
    ev(abre,[2,'estudio']); ev("selA(S.qs[0].a.findIndex(a=>a.ok))"); pg.click('#btn-ok'); pg.wait_for_timeout(200); ev("_verYa()"); print('de menos:',pg.inner_text('#expbox').split('\n')[1]); pg.screenshot(path='/tmp/q2.png')
    # acertada dos días → se retira; si se falla, vuelve
    for n in (1,2):
        ev("n=>{const q="+Q+";BRAIN.get().seen[q.id]={c:2,w:0,streak:2,cd:2,iv:7,due:new Date().toDateString(),timeSpent:[9]}}",n); ev(abre,[n,'estudio']); print(n,'ya acertada dos días:',ev(av),'| tocar dos:',dos()[2])
        if n==1: pg.screenshot(path='/tmp/q3.png')
        ev("n=>BRAIN.recordAnswer("+Q+".id,false,null,9,'bg')",n); ev(abre,[n,'estudio']); print('   tras fallarla:',ev(av))
    # simulacro: nada, y se pueden marcar dos aunque sea una
    for n in (1,2,3): ev(abre,[n,'realexam']); print(n,'simulacro:',ev(av),'| insignias',pg.inner_text('#bdg').replace('\n',' '),'| tocar dos:',dos()[2])
    ev("mod('realexam')"); mal=0
    for k in range(45):
        q=ev("[S.qs[S.idx].a.filter(a=>a.ok).length,document.getElementById('bdg').innerText.replace(/\\n/g,' '),"+av+"]"); mal+=('Trampa' in q[1] or 'correcta' in q[1] or q[2]!='(nada)')
        if k%2: ev("S.qs[S.idx].a.forEach((a,i)=>a.ok&&selA(i))")
        else: ev("()=>{selA(0);selA(1)}"); assert ev("S.sel.length")==2
        ev("()=>{confA();nextQ()}")
    print('simulacro entero con pistas:',mal,'| puntos',ev("BRAIN.get().realExams.slice(-1)[0].pts"),ev("document.querySelector('.screen.active').id"))
    # el juego, justo después de un simulacro (S se queda en realexam)
    for n in (1,2):
        ev("n=>{const s=BRAIN.get().seen,q="+Q+";delete s[q.id];show('s-juego');JUEGO_VIAJE.preguntar({e:{tp:'multas'},pasos:[],bien:true,alFin(){}},q.id)}",n); a=pg.inner_text('#jq-cu'); pg.click('#jq-ops .ans >> nth=0'); pg.click('#jq-ops .ans >> nth=1'); print('juego',n,a,'→',pg.inner_text('#jq-cu'),pg.locator('#jq-ops .sel').count())
        if n==2: pg.screenshot(path='/tmp/q4.png')
    ev("()=>{const n=2;show('s-juego');JUEGO_VIAJE.preguntar({e:{tp:'multas'},pasos:[],bien:true,alFin(){}},"+Q+".id);JUEGO_VIAJE.tocar("+Q+".a.findIndex(a=>a.ok));JUEGO_VIAJE.responder()}"); print('juego, de menos:',pg.inner_text('#jq-fin').split('\n')[1:3]); pg.click('#jq-ok'); print('juego, al repetir:',pg.inner_text('#jq-cu'))
    ev("n=>{const q="+Q+";BRAIN.get().seen[q.id]={c:2,w:0,streak:2,cd:2,iv:7,due:'x',timeSpent:[9]};show('s-juego');JUEGO_VIAJE.preguntar({e:{tp:'multas'},pasos:[],bien:true,alFin(){}},q.id)}",1); print('juego, ya sabida:',pg.inner_text('#jq-cu'))
    print('errores',er); b.close()
