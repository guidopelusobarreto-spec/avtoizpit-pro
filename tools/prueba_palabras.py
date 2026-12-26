# Palabras de hoy, búlgaro primero y ausencia de candado, en Chrome. Servidor: python3 -m http.server 8765
from playwright.sync_api import sync_playwright
import sys
D='/tmp/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':820}); pg=c.new_page(); er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.on('console',lambda m:er.append('C:'+m.text[:160]) if m.type in('error','warning') and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
    U='http://localhost:8765/index.html'; pg.goto(U); pg.wait_for_timeout(2500)
    pg.evaluate("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2500); ev=pg.evaluate
    print(ev("document.getElementById('hero-ver').textContent")); pg.screenshot(path=D+'p1.png')
    print('coach',pg.inner_text('#coach-msg')[:230]); print('bloqueados',ev("document.querySelectorAll('.bloq').length"))
    # palabras
    ids=ev("PAL.estado().ids"); print('palabras de hoy',ids)
    enq=ev("()=>{const s=new Set();_diezEstado().ids.forEach(i=>{const q=ALL_MAP[i];(q.bg+' '+q.a.map(a=>a.t).join(' ')).toLowerCase().match(/[а-я]+/g).forEach(w=>{const f=PAL.deForma(w);if(f)s.add(f.k)})});return PAL.estado().ids.every(k=>s.has(k))}"); print('todas salen en las 10 preguntas:',enq)
    pg.click('text=Palabras de hoy:'); pg.wait_for_timeout(400); pg.screenshot(path=D+'p2.png')
    n=0;mal=0;shot=0
    while ev("PAL._s().i<PAL._s().pasos.length"):
        x=ev("(s=>s.pasos[s.i])(PAL._s())"); n+=1; assert n<60
        if x['t']=='v': pg.click('#pal-body .rbtn')
        else:
            f=ev("(s=>{const x=s.pasos[s.i];return [x.ops.length,x.ops.findIndex(o=>o.k===x.k),new Set(x.ops.map(o=>o.es)).size]})(PAL._s())"); assert f[0]==4 and f[2]==4,f
            i=f[1]
            if mal<2 and not x.get('otra'): i=(i+1)%4; mal+=1
            if not shot: pg.screenshot(path=D+'p3.png')
            pg.click(f'#pal-{i}'); pg.wait_for_timeout(60)
            if not shot: pg.screenshot(path=D+'p4.png'); shot=1
            pg.click('#pal-res .rbtn')
    pg.wait_for_timeout(300); pg.screenshot(path=D+'p5.png'); print('pasos',n,'| fin:',pg.inner_text('#pal-body').replace('\n',' · ')[:260])
    print('voc',ev("Object.values(BRAIN.voc()).map(v=>v.r).join('')"),'pendientes',ev("(p=>[p.nuevas.length,p.repaso.length])(PAL.pendientes())"))
    # preguntas de hoy
    pg.click('text=Ahora, las preguntas de hoy'); pg.wait_for_timeout(900); pg.screenshot(path=D+'p6.png')
    vis="()=>[getComputedStyle(document.getElementById('qesbox')).display,(document.getElementById('aes-0')||{style:{display:'sin texto'}}).style.display,document.getElementById('btn-es').textContent]"
    print('modo',ev("[S.mode,S.qs.length]"),'antes',ev(vis))
    pg.click('#qbody .qtxt span >> nth=0'); pg.wait_for_timeout(200); print('tocar palabra:',pg.inner_text('#toast'))
    pg.click('#btn-es'); print('tocado',ev(vis)); pg.screenshot(path=D+'p7.png')
    R="()=>{S.qs[S.idx].a.forEach((a,k)=>{if(a.ok)selA(k)});confA();try{_verYa()}catch(e){}}"
    ev(R); pg.wait_for_timeout(300); print('modo guardado',ev("BRAIN.get().seen[S.qs[S.idx].id].modo")); pg.click('#btn-nx'); pg.wait_for_timeout(300)
    print('2.ª antes',ev(vis)); ev(R); pg.wait_for_timeout(300); print('tras responder',ev(vis),'modo',ev("BRAIN.get().seen[S.qs[S.idx].id].modo")); pg.screenshot(path=D+'p8.png')
    for k in range(8): pg.click('#btn-nx'); pg.wait_for_timeout(250); ev(R); pg.wait_for_timeout(200)
    pg.click('#btn-nx'); pg.wait_for_timeout(500); print('resultado:',pg.inner_text('#res-bg'),'|',ev("document.querySelector('.screen.active').id")); pg.screenshot(path=D+'p9.png')
    ev("show('home')"); pg.wait_for_timeout(400); pg.screenshot(path=D+'p10.png')
    # 70 días seguidos
    r=ev("""()=>{const D=Date,out=[];let off=0;const F=class extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}};window.Date=F;let rmax=0;
      for(let d=1;d<=75;d++){off=d*864e5;const p=PAL.pendientes();rmax=Math.max(rmax,p.repaso.length);const e=PAL.estado();p.repaso.concat(p.nuevas).forEach(k=>{BRAIN.vocMarca(k,Math.random()<.85);if(e.ids.includes(k)&&!e.h.includes(k))e.h.push(k)});localStorage.setItem('palabras',JSON.stringify(e));if([1,2,7,14,30,45,60,75].includes(d))out.push([d,PAL.lectura().pct,PAL.lectura().sabidas,PAL.lectura().curso,p.nuevas.length,p.repaso.length])}window.Date=D;return [out,rmax]}""")
    print('día, % leído, sabidas, en curso, nuevas, repaso:',r)
    # todo abierto
    print('modos',ev("()=>{const r=[];for(const m of ['quick','flash','realexam','examdry','prueba','multi','videocrit','pares','banco','ultimahora','adaptive']){S={mode:'nada',qs:[]};mod(m);r.push(m+':'+S.qs.length+(S.showES?' ES!':''))}openAfirm();openGaleria();openVerdades();openCuantas();openFlashVideos();return r}"))
    ev("openLex()"); print('leer deprisa',ev("document.querySelector('.screen.active').id"))
    ev("toggleGuiado();show('home')"); print('guiado: bloqueados',ev("document.querySelectorAll('.bloq').length"),ev("_guiadoOn()")); ev("toggleGuiado();show('home')"); print('sin guiado',ev("document.querySelectorAll('.bloq').length"))
    print('errores',er); b.close()
