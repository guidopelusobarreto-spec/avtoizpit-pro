# Prueba el juego en Chrome: un conductor que cumple debe acertar los 24 cruces;
# uno que no frena debe fallar justo donde el banco dice que hay que ceder.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':780},has_touch=True); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2500)
    ev=pg.evaluate
    print('candado',ev("_puertaCerrada()"),'versión',ev("APP_VERSION"))
    pg.screenshot(path='/tmp/j0.png'); pg.click("text=Conducir (prueba)"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/j1.png')
    # simulación rápida, sin esperar al reloj
    r=ev("""()=>{const out={bueno:[],bruto:[],parado:[],t:[]};
    for(const modo of ['bueno','bruto','parado']) for(const e of JUEGO_ESC){
      JUEGO_UI.empezar([e]); JUEGO_UI.parar(); const G=JUEGO_UI.estado(); G.pausa=false; let n=0,min=99;
      while(!G.acabado&&!(G.pausa)&&n<6000){n++;
        const falta=JUEGO.L-JUEGO.LINEA-2.2-G.yo.s, d=G.otros.some(o=>o.razon&&o.s<o.libre), pare=(e.sen==='stop'&&!G.para)||d;
        if(modo==='bruto'){G.gas=true;G.freno=false}
        else if(modo==='parado'){G.freno=falta<16;G.gas=!G.freno}
        else {const frenar=pare&&falta>-0.3&&G.yo.v*G.yo.v/(2*6)>=falta-1.2; G.freno=frenar; G.gas=!frenar&&(!pare||falta>4||falta<-0.3)&&G.yo.v<11; if(pare&&falta<4&&falta>1.6&&G.yo.v<1.5&&!frenar)G.gas=true}
        JUEGO_UI.paso(1/60);
        // choque real entre coches (centros)
        for(const o of G.otros){const a=JUEGO.punto('S',G.yo.g,G.yo.s),q=JUEGO.punto(o.b,o.g,o.s);min=Math.min(min,Math.hypot(a.x-q.x,a.y-q.y))}
        for(const o of G.otros)for(const u of G.otros)if(o!==u){const a=JUEGO.punto(o.b,o.g,o.s),q=JUEGO.punto(u.b,u.g,u.s);if(Math.hypot(a.x-q.x,a.y-q.y)<2)G.choque=1}
        if(G.res[0]!==undefined&&G.fin&&modo!=='bueno')break;}
      out[modo].push([e.id,G.res[0],+(n/60).toFixed(1),+min.toFixed(1),G.choque||0]);}
    return out}""")
    esp=ev("JUEGO_ESC.map(e=>[e.id,e.c.length>0||e.sen==='stop',e.c.length>0])")
    print('BUENO mal',[x for x in r['bueno'] if x[1] is not True],'tiempo',min(x[2] for x in r['bueno']),max(x[2] for x in r['bueno']),'min dist',min(x[3] for x in r['bueno']),'choques otros',[x[0] for x in r['bueno'] if x[4]])
    print('BRUTO mal',[x for x,e in zip(r['bruto'],esp) if (x[1] is False)!=e[1]])
    print('PARADO mal',[(x,e) for x,e in zip(r['parado'],esp) if x[1] is not (None if (e[1]) else False)])
    ev("localStorage.removeItem('juego')")
    # con el reloj de verdad y los pedales
    def abre(i): ev(f"JUEGO_UI.empezar([JUEGO_ESC.find(e=>e.id=={i}),JUEGO_ESC[0]])")
    abre(6529); g=pg.locator('#jg-gas').bounding_box(); f=pg.locator('#jg-freno').bounding_box()
    pg.mouse.move(g['x']+50,g['y']+40); pg.mouse.down(); pg.wait_for_timeout(2500); print('gas',ev("[JUEGO_UI.estado().yo.v,JUEGO_UI.estado().yo.s]")); pg.mouse.up()
    pg.mouse.move(f['x']+50,f['y']+40); pg.mouse.down(); pg.wait_for_timeout(1300); print('freno',ev("[JUEGO_UI.estado().yo.v,JUEGO_UI.estado().yo.s]")); pg.mouse.up(); pg.screenshot(path='/tmp/j2.png')
    for i,n in ((6514,3),(6526,4)):
        abre(i); pg.mouse.move(g['x']+50,g['y']+40); pg.mouse.down(); pg.wait_for_function("JUEGO_UI.estado().pausa",timeout=15000); pg.mouse.up(); pg.wait_for_timeout(200); pg.screenshot(path=f'/tmp/j{n}.png')
    pg.click('text=Repetir este cruce'); pg.wait_for_timeout(300); print('repetir',ev("[JUEGO_UI.estado().i,JUEGO_UI.estado().pausa,JUEGO_UI.estado().res]"))
    ev("JUEGO_UI.empezar([JUEGO_ESC.find(e=>e.id==6596)])"); pg.mouse.move(g['x']+50,g['y']+40); pg.mouse.down(); pg.wait_for_function("JUEGO_UI.estado().fin",timeout=15000); pg.wait_for_timeout(150); pg.screenshot(path='/tmp/j5.png'); pg.wait_for_function("JUEGO_UI.estado().acabado",timeout=9000); pg.mouse.up(); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/j6.png')
    pg.click('text=Ver las preguntas reales'); pg.wait_for_timeout(700); print('preguntas',ev("[S.mode,S.qs.map(q=>q.id),document.querySelector('.screen.active').id]"))
    ev("history.back()"); pg.wait_for_timeout(300); print('guardado',ev("localStorage.juego")); print('errores',er); b.close()
