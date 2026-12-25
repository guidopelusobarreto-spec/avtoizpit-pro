from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':820},service_workers='block'); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.on('console',lambda m:er.append('C '+m.text[:150]) if m.type in('error','warning') and 'ERR_' not in m.text else None); ev=pg.evaluate
    U='http://localhost:8765/index.html'
    pg.goto(U); pg.wait_for_timeout(2500); ev("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2500)
    print('vacío',ev("[AGENTS.cadena().focos.length,document.getElementById('coach-msg').textContent.slice(0,90)]"))
    ev("mod('foco')")
    # --- pantalla: las 4 combinaciones
    ev("diezHoy()"); pg.wait_for_timeout(500)
    for ok,k in ((0,'sure'),(1,'doubt'),(1,'unsure'),(1,'sure'),(1,None)):
        ev("ok=>{const A=S.qs[S.idx].a;ok?A.forEach((a,k)=>{if(a.ok)selA(k)}):selA(A.findIndex(a=>!a.ok))}",ok)
        if k: pg.click({'sure':'#cb-s','unsure':'#cb-u','doubt':'#cb-d'}[k])
        id_=ev("S.qs[S.idx].id"); 
        if ok and k=='doubt': pg.locator('#conf-row').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/c0.png')
        pg.click('#btn-ok'); pg.wait_for_timeout(400)
        print(ok,k,ev("i=>{const r=BRAIN.get().seen[i];return [r.sn,r.streak,r.cd||0,r.iv,document.getElementById('av-seg')?.textContent||'-']}",id_))
        if not ok: pg.screenshot(path='/tmp/c1.png')
        pg.click('#btn-nx'); pg.wait_for_timeout(300)
    ev("selA(0);setConf('sure');setConf('sure')"); print('desmarca',ev("S.confidence"))
    # --- cadena con puerta cerrada
    ev("()=>{const I=k=>TIPOS.find(t=>t.id===k).ids;I('tren').slice(0,4).forEach(i=>BRAIN.recordAnswer(i,false,'sure',9,'es'));I('parar').slice(0,3).forEach(i=>BRAIN.recordAnswer(i,true,'doubt',9,'es'));I('peligro').slice(0,1).forEach(i=>BRAIN.recordAnswer(i,false,null,9,'es'))}")
    print('focos',ev("AGENTS.cadena().focos.map(x=>[x.fam.id,x.causa,x.riesgo,x.ids.length])"),'suma',ev("AGENTS.cadena().sesion.length"))
    print('ley',ev("AGENTS.leyDeHoy().fam.id")); ev("show('home')"); pg.wait_for_timeout(500); print('coach',ev("document.getElementById('coach-msg').textContent")); pg.screenshot(path='/tmp/c2.png')
    ev("S={mode:'n',qs:[]};mod('foco')"); print('candado',ev("S.mode"))
    # --- puerta abierta: sesión entera
    ev("()=>{const a=AGENTS.etapaA().claves;for(const k of a)for(let i=0;i<3;i++)BRAIN.recordLex(k,true,900,'bg2es')}"); print('puerta',ev("_puertaCerrada()"))
    print('plan',ev("AGENTS.planDia(ALL,VIDS).bloques.map(b=>[b.id,b.t,b.detalle])"))
    ev("localStorage.setItem('guiado_off','1');mod('foco')"); pg.wait_for_timeout(400)
    n=ev("[S.mode,S.qs.length,S.qs.map(q=>TIPO_DE[q.id].id)]"); print(n); seg=0
    while ev("S.idx<S.qs.length") and seg<60:
        ev("()=>{S.qs[S.idx].a.forEach((a,k)=>{if(a.ok)selA(k)});setConf('sure');confA()}"); 
        if ev("S.idx===S.qs.length-1"):
            ev("nextQ()"); break
        ev("nextQ()"); seg+=1
    pg.wait_for_timeout(300); print('fin',ev("[document.getElementById('toast').textContent,BRAIN.bloquesHechos()]"))
    ev("()=>{for(let i=0;i<12;i++)BRAIN.recordAnswer(ALL[i+300].id,i!=3,'sure',9,'bg')}"); ev("()=>TIPOS.find(t=>t.id==='alcohol'||t.id==='veloc').ids.slice(0,4).forEach(i=>BRAIN.recordAnswer(i,false,'sure',9,'bg'))"); ev("openAnalytics()"); pg.wait_for_timeout(400); pg.locator("text=Tus puntos flojos").scroll_into_view_if_needed(); pg.screenshot(path='/tmp/c3.png'); print(ev("[...document.querySelectorAll('#an-body .an-sec')].slice(0,6).map(e=>e.textContent.slice(0,230))"))
    # --- dominio: sin marcar nada, tras una duda vieja
    print('duda vieja',ev("()=>{const i=ALL[500].id;BRAIN.recordAnswer(i,true,'unsure',9,'bg');const a=BRAIN.get().conf[i];BRAIN.recordAnswer(i,true,null,9,'bg');return [a,BRAIN.get().conf[i]||null,BRAIN.get().seen[i].iv]}"))
    for m in ('adaptive','quick','realexam','srs','errors'):
        ev("m=>{S={mode:'n',qs:[]};mod(m)}",m); print(m,ev("[S.mode,S.qs.length]"))
    # --- estado antiguo sin campos nuevos
    ev("()=>{const s=BRAIN.get();delete s.calib;Object.values(s.seen).forEach(r=>delete r.sn);BRAIN.saveNow()}"); pg.reload(); pg.wait_for_timeout(2500); print('estado viejo',ev("[AGENTS.cadena().focos.map(x=>x.fam.id),BRAIN.getCalib().sure.n]"))
    print('escala',ev("(()=>{BRAIN.resetProgress();const f=AGENTS.getFamilias();return f.length})()"),'errores',er); b.close()
