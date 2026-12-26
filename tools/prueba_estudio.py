# El botón «Estudiar» de principio a fin, en Chrome. Servidor: python3 -m http.server 8765
from playwright.sync_api import sync_playwright
D='/tmp/'
MES="""([dias,acc,ritmo])=>{localStorage.removeItem('palabras'); // simula días de estudio llamando a las mismas funciones que usa la pantalla
  const R=Date;let off=0;const F=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.Date=F;
  localStorage.setItem('ritmo',ritmo);const out=[];let min=0,rmax=0,visto=0,ex=0;
  for(let d=0;d<dias;d++){off=d*864e5;const f=EST.falta();min+=EST.minutos(f);rmax=Math.max(rmax,f.rep.length);
    const p=PAL.pendientes(),e=PAL.estado();p.repaso.concat(p.nuevas).forEach(k=>{BRAIN.vocMarca(k,Math.random()<acc);e.h.push(k)});localStorage.setItem('palabras',JSON.stringify(e));
    f.rep.concat(f.nue).forEach(id=>{const v=BRAIN.get().seen[id],ok=Math.random()<(v?acc:.6);BRAIN.recordAnswer(id,ok,null,20,v&&v.c>1?'bg':'es');if(!ok)BRAIN.recordAnswer(id,true,null,20,'es');EST.hecha(id)});
    const q=EST.falta();if(q.rep.length+q.nue.length+q.pal)out.push('día '+d+' no se cierra');if(q.examen){BRAIN.recordCheckpoint({pts:80});ex++}
    const n=Object.keys(BRAIN.get().seen).length;if(n>=1440&&!visto)visto=d+1;
    if([7,30,60,90,120,150].includes(d+1)){const l=BRAIN.listo(ALL,PAL.lectura().pct).c.map(x=>x.v);out.push('día '+(d+1)+': '+l.join(' / ')+' · min/día '+Math.round(min/(d+1)))}}
  window.Date=R;return [out,'todas vistas el día '+visto,'repasos máx '+rmax,'simulacros '+ex]}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def nueva():
        c=b.new_context(viewport={'width':390,'height':820}); pg=c.new_page(); er=[]
        pg.on('pageerror',lambda e:er.append(str(e)[:220])); pg.on('console',lambda m:er.append('C:'+m.text[:200]) if m.type in('error','warning') and 'ERR_' not in m.text and 'Failed to load' not in m.text and 'local resource' not in m.text else None)
        pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500); pg.evaluate("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2200); return pg,er
    pg,er=nueva(); ev=pg.evaluate
    print(ev("[document.getElementById('hero-ver').textContent,document.getElementById('hero-sub').textContent]")); pg.screenshot(path=D+'e1.png'); pg.screenshot(path=D+'e1f.png',full_page=True)
    print('portada:',pg.inner_text('#diario').replace('\n',' · ')[:520])
    f=lambda:ev("(f=>[f.pal,f.rep.length,f.nue.length,f.hechas,f.total,f.examen])(EST.falta())"); print('falta',f())
    pg.click('.est-b'); pg.wait_for_timeout(300); print('abre',ev("document.querySelector('.screen.active').id"))
    while ev("PAL._s().i<PAL._s().pasos.length"):
        if ev("(s=>s.pasos[s.i].t)(PAL._s())")=='v': pg.click('#pal-body .rbtn')
        else: pg.click('#pal-%d'%ev("(s=>s.pasos[s.i].ops.findIndex(o=>o.k===s.pasos[s.i].k))(PAL._s())")); pg.click('#pal-res .rbtn')
    pg.click('text=Seguir con las preguntas'); pg.wait_for_timeout(500); pg.screenshot(path=D+'e2.png'); print('tanda',ev("[S.mode,S.qs.length,document.getElementById('qtit').textContent]"))
    # falla la 1.ª dos veces: tiene que volver hasta acertarla
    prim=ev("S.qs[0].id"); vio=[];n=0
    def resp(ok):
        ev("ok=>{const a=S.qs[S.idx].a;if(ok)a.forEach((x,k)=>{if(x.ok)selA(k)});else selA(a.findIndex(x=>!x.ok));confA();try{_verYa()}catch(e){}}",ok); pg.wait_for_timeout(70)
    while ev("document.querySelector('.screen.active').id")=='s-q':
        i=ev("S.qs[S.idx].id"); vio.append(i); resp(not(i==prim and vio.count(prim)<3)); pg.click('#btn-nx'); pg.wait_for_timeout(120); n+=1; assert n<40
    print('la fallada salió',vio.count(prim),'veces de',n,'| guardado',ev("i=>{const r=BRAIN.get().seen[i];return [r.niv,r.streak,r.iv]}",prim)); pg.wait_for_timeout(300); pg.screenshot(path=D+'e3.png')
    print('resultado',pg.inner_text('#res-siguiente').replace('\n',' · ')[:200],'| falta',f())
    pg.click('#res-siguiente .est-b'); pg.wait_for_timeout(300); print('segunda tanda',ev("[S.mode,S.qs.length]"),'sin repetidas',ev("v=>S.qs.every(q=>!v.includes(q.id))",vio))
    while ev("document.querySelector('.screen.active').id")=='s-q': resp(True); pg.click('#btn-nx'); pg.wait_for_timeout(90)
    print('falta',f()); ev("show('home')"); pg.wait_for_timeout(300); pg.screenshot(path=D+'e4.png'); print('fin:',pg.inner_text('.est-b, .est-fin').replace('\n',' '))
    ev("EST.poner(30)"); print('a 30 el mismo día',f()); ev("EST.poner(10)"); print('a 10',f()); ev("EST.poner(20)")
    ev("BRAIN.saveNow()"); pg.reload(); pg.wait_for_timeout(2200); print('tras recargar',f(),ev("Object.keys(BRAIN.get().seen).length"))
    # simulacro entero sin español y con español
    for esp in(False,True):
        ev("mod('realexam')"); pg.wait_for_timeout(200)
        if not esp: pg.screenshot(path=D+'e5.png'); print('simulacro',ev("[S.qs.length,S.maxS,S.dryRun,S.showES]"))
        else: pg.click('#btn-es')
        while ev("document.querySelector('.screen.active').id")=='s-q': resp(True); pg.click('#btn-nx'); pg.wait_for_timeout(15)
        print('español' if esp else 'búlgaro',ev("(x=>[x.pts,x.pass,x.bg])(BRAIN.get().realExams.slice(-1)[0])"),pg.inner_text('#res-bg'),'seguidos',ev("BRAIN.listo(ALL,0).c[3].v")); pg.wait_for_timeout(150)
        if not esp: pg.screenshot(path=D+'e6.png')
    # todos los botones de todas las pantallas
    mal=[];cuantos=0
    for s in ev("[...document.querySelectorAll('.screen')].map(x=>x.id)"):
        for k in range(ev("s=>document.querySelectorAll('#'+s+' button[onclick]').length",s)):
            o=ev("([s,k])=>document.querySelectorAll('#'+s+' button[onclick]')[k]?.getAttribute('onclick')||''",[s,k])
            if not o or any(x in o for x in('cerrarSesion','resetProgreso','elegirVideos','preCache','exportar','abrirImport','changePassword','installPWA')): continue
            a=len(er); ev("o=>{try{(0,eval)(o)}catch(e){window._mal=o+' → '+e.message}}",o); cuantos+=1
            m=ev("(()=>{const m=window._mal;window._mal=0;return m})()"); pg.wait_for_timeout(15)
            if m: mal.append(s+': '+m)
            if len(er)>a: mal.append(s+': '+o+' '+er[-1])
    print('botones probados',cuantos,'mal',mal[:12]); ev("show('home')")
    ev("openAnalytics()"); pg.wait_for_timeout(300); pg.screenshot(path=D+'e7.png')
    print('ERRORES',er)
    for r,acc,n in((20,.88,150),(30,.88,90),(10,.88,90)):
        pg,er=nueva(); print('ritmo',r,pg.evaluate(MES,[n,acc,r]),er); 
        if r==20: pg.evaluate("show('home')"); pg.wait_for_timeout(200); pg.screenshot(path=D+'e8.png')
    b.close()
