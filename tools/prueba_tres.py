# Entrenador del bucle: respuestas buenas y malas, fotos y que las 3 respuestas salgan por igual
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':780}).new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); ev=pg.evaluate; ev("localStorage.setItem('pw_session',Date.now());localStorage.setItem('juego_mudo','1')"); pg.reload(); pg.wait_for_timeout(2500); ev("openJuego()"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/t0.png')
    def foto(e,k,n):
        ev("(e)=>{const x=typeof e==='number'?JUEGO_ESC.find(q=>q.id===e):e;JUEGO_UI.empezar([x,x]);JUEGO_UI.parar();const G=JUEGO_UI.estado();G.pausa=false;G.gas=true;let n=0;while(!G.pausa&&n++<2000)JUEGO_UI.paso(1/60)}",e); pg.wait_for_timeout(120); pg.screenshot(path=f'/tmp/t{n}a.png')
        pg.click(f'#jt-ops .ans[data-k="{k}"]'); pg.wait_for_timeout(120); pg.screenshot(path=f'/tmp/t{n}b.png'); r=ev("[JUEGO_UI.estado().res[0],document.querySelector('.jg-caja').scrollHeight-document.querySelector('.jg-caja').clientHeight,document.getElementById('jt-fin').innerText]"); print(n,r)
        pg.click('#jt-ok'); pg.wait_for_timeout(500); pg.screenshot(path=f'/tmp/t{n}c.png'); print('  sigue sola:',ev("!JUEGO_UI.estado().pausa"))
    foto(6546,0,1); foto(6576,1,2); foto(6567,0,3)
    foto({'k':'cruce','n':-1,'pre':1,'g':'R','pp':None,'v':[['E','I','furgo','rojo'],['O','R','coche','azul']]},1,4)
    print('reparto',ev('''()=>{const c={};let u=0;for(let i=0;i<3000;i++){const e=JUEGO_TRES.una(),m=JUEGO_TRES.mira(e),n=m.cedo.filter(Boolean).length+(m.bu?' bucle':'');c[n]=(c[n]||0)+1}return JSON.stringify(c)}'''))
    print('vuelta',ev('''()=>JUEGO_TRES.vuelta().map(e=>(e.id||'-')+(JUEGO_TRES.mira(e).bu?'B':'')).join(' ')'''), 'marca',ev("JUEGO_TRES.marca()"))
    # vuelta entera con botones de verdad, y al final las preguntas reales
    ev("JUEGO_UI.menu()"); pg.click('text=Entrenar el bucle'); pg.wait_for_timeout(300); print('empieza',ev("JUEGO_UI.estado().lista.length"))
    ev('''()=>{const G=JUEGO_UI.estado();G.lista=G.lista.filter(e=>e.id);G.lista.forEach((e,i)=>G.res[i]=i!==1);G.i=G.lista.length-1;JUEGO_UI.saltar()}'''); pg.wait_for_timeout(200); print(pg.inner_text('#jg-panel')[:160].replace('\n',' | ')); pg.click('text=Ver las preguntas reales'); pg.wait_for_timeout(500); print('examen',ev("document.querySelector('.screen.active').id"))
    print('errores',er); b.close()
