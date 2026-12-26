# Sin contraseña, copia de seguridad (guardar, enviar, restaurar), aviso semanal, pantalla de error y textos que se salen. Servidor: python3 -m http.server 8765
from playwright.sync_api import sync_playwright
import json
U='http://localhost:8765/index.html'
SALE="""()=>{const m=[];for(const s of document.querySelectorAll('.screen')){show(s.id,true);if(s.id==='s-leyes')verLeyes('leyes');if(s.id==='s-reglas')openReglas();if(s.id==='s-podcast')rendPodcastOptions();
  for(const e of s.querySelectorAll('*')){const r=e.getBoundingClientRect();if(!r.width||e.closest('#cal,.cal-grid,canvas,.jg-w'))continue;if(r.right>innerWidth+1||(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).display!=='inline'&&!e.children.length))m.push(s.id+' '+(e.className||e.tagName)+' «'+(e.textContent||'').trim().slice(0,28)+'» '+Math.round(r.right))}}return [...new Set(m)]}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def nueva(antes=''):
        c=b.new_context(viewport={'width':360,'height':780},accept_downloads=True); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200]))
        if antes: pg.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"+antes+"}")
        pg.goto(U); pg.wait_for_timeout(2000); return pg,er
    act="document.querySelector('.screen.active').id"
    pg,er=nueva("localStorage.setItem('app_pw','otra');localStorage.setItem('pw_session','1')"); ev=pg.evaluate
    print('abre sin contraseña:',ev(act),'| restos',ev("[localStorage.getItem('app_pw'),localStorage.getItem('pw_session'),!!document.getElementById('pw-screen')]"))
    print('aviso el primer día:',ev("!!document.getElementById('est-copia')"))
    ev("()=>{localStorage.setItem('ritmo','30');const e=EST.estado();e.nue.slice(0,25).forEach((i,k)=>{BRAIN.recordAnswer(i,k%5!=0,'sure',9,'bg');EST.hecha(i)});PAL.estado().ids.slice(0,4).forEach(k=>BRAIN.vocMarca(k,true));show('home')}")
    print('tras 25 respuestas:',pg.inner_text('#est-copia').replace('\n',' · ')); pg.screenshot(path='/tmp/k1.png',full_page=True)
    ev("BRAIN.recordAnswer(ALL[900].id,true,'sure',9,'bg')")          # aún sin escribir en disco
    with pg.expect_download() as d: pg.click('#est-copia >> text=Guardarla en el móvil')
    d.value.save_as('/tmp/copia.json'); j=json.load(open('/tmp/copia.json')); print('archivo',d.value.suggested_filename,sorted(j['claves']),'respuestas',len(json.loads(j['claves']['aipro9'])['seen']))
    print('aviso después:',ev("!!document.getElementById('est-copia')")); ev("openAjustes()"); print('ajustes:',pg.inner_text('#copia-info'),'| compartir visible',ev("document.getElementById('btn-compartir').style.display"))
    for dias in (6,7,30): print('  a los',dias,'días:',ev("d=>{localStorage.setItem('copia',Date.now()-d*864e5-1000);show('home');return document.getElementById('est-copia')?.innerText.split('\\n')[1]||'sin aviso'}",dias))
    # compartir: acepta json / solo txt / cancelado / falla
    for t,can,fin in (('json','f=>true','Promise.resolve()'),('solo txt','o=>o.files[0].name.endsWith(".txt")','Promise.resolve()'),('cancela','f=>true','Promise.reject(new DOMException("","AbortError"))'),('falla','f=>true','Promise.reject(new Error("x"))')):
        print('  compartir',t,ev("""([c,f])=>{localStorage.removeItem('copia');navigator.canShare=eval(c);let n='';navigator.share=o=>{n=o.files[0].name.slice(-5)+' '+o.files[0].size;return eval(f)};return compartirProgreso().then(()=>[n,!!localStorage.getItem('copia'),document.getElementById('toast').textContent])}""",[can,fin]))
    ev("show('home')"); pg.screenshot(path='/tmp/k2.png',full_page=True); A=ev("[localStorage.getItem('aipro9'),localStorage.getItem('estudio'),localStorage.getItem('ritmo')]")
    # restaurar en otro teléfono que ya tenía algo
    p2,e2=nueva(); p2.evaluate("()=>{EST.estado();JSON.parse('1');localStorage.setItem('juego','{\"1\":{}}');for(let i=0;i<5;i++)BRAIN.recordAnswer(ALL[i+700].id,true,null,9,'es')}")
    p2.on('dialog',lambda x:x.accept())
    with p2.expect_navigation(): p2.set_input_files('#imp-prog','/tmp/copia.json')
    p2.wait_for_timeout(2500); print('restaurado:',p2.evaluate("[Object.keys(BRAIN.get().seen).length,EST.ritmo(),EST.falta().hechas,Object.keys(BRAIN.voc()).length,localStorage.getItem('juego')]"),p2.evaluate(act),e2)
    # pantalla de error: no borra nada
    n=p2.evaluate("Object.keys(BRAIN.get().seen).length"); p2.evaluate("setTimeout(()=>{throw new Error('prueba')},0)"); p2.wait_for_timeout(200); p2.screenshot(path='/tmp/k3.png')
    with p2.expect_navigation(): p2.click('text=Volver a cargar')
    p2.wait_for_timeout(2000); print('tras un error:',n,'→',p2.evaluate("Object.keys(BRAIN.get().seen).length"))
    # borrar progreso
    with p2.expect_navigation(): p2.evaluate("resetProgreso()")
    p2.wait_for_timeout(2000); print('borrado:',p2.evaluate("[Object.keys(BRAIN.get().seen).length,EST.falta().hechas]"))
    for fs in (1,1.3,1.6):
        ev("v=>setFontScale(v)",fs); r=ev(SALE); print('letra',fs,'se salen',len(r),r[:14])
    ev("setFontScale(1)")
    for i,s in enumerate(('s-reglas','s-examen','s-sett')): ev("s=>show(s)",s); pg.wait_for_timeout(200); pg.screenshot(path=f'/tmp/k{i+4}.png')
    print('errores',er); b.close()
