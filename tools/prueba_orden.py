# Orden de estudio por puntos (8.9): valores, las 10 de hoy durante 40 días, última hora y modos
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':780}).new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); ev=pg.evaluate; ev("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2500)
    print(ev('''()=>{const g={};ALL.forEach(q=>{const k='F'+q.fase+' p'+q.p+' s'+q.s.match(/[0-9]/)[0];(g[k]=g[k]||[]).push(q.val)});return Object.entries(g).map(([k,v])=>[k,v.length,Math.max(...v).toFixed(2),Math.min(...v).toFixed(2)].join(' ')).sort().join('\\n')}'''))
    print('copias iguales',ev('''()=>[RANKED,TRAPS,PTS3,MULTI,MREST,VIDS].every(l=>l.every(q=>ALL_MAP[q.id].val===q.val&&ALL_MAP[q.id].f===q.f&&ALL_MAP[q.id].fase===q.fase))'''),'ms',ev("()=>{const t=performance.now();AGENTS.valorar(ALL,[RANKED,TRAPS,PTS3,MULTI,MREST,VIDS]);return Math.round(performance.now()-t)}"))
    # 40 días de «Las 10 de hoy», sabiendo todas
    print('10 de hoy',ev('''()=>{const R=[],vis=new Set();let rep=0;const s=BRAIN.get();for(let d=0;d<40;d++){const l=_diezElegir();if(l.length!==10||new Set(l).size!==10)R.push('MAL '+d);const nu=l.filter(i=>!vis.has(i));rep+=nu.length<10?0:0;l.forEach(i=>{if(vis.has(i))rep++;vis.add(i);s.seen[i]={c:1,w:0,due:new Date(2099,1,1).toDateString(),streak:1,timeSpent:[]}});
        if([0,1,4,9,19,39].includes(d))R.push('día '+(d+1)+': '+l.map(i=>ALL_MAP[i].p+'p '+TIPO_DE[i].id+(ALL_MAP[i].i||ALL_MAP[i].v?'*':'')).join(', '))}
        return R.join('\\n')+'\\nrepetidas '+rep+' distintas '+vis.size}'''))
    ev("()=>{const s=BRAIN.get();Object.keys(s.seen).forEach(k=>delete s.seen[k])}")
    print('última hora',ev('''()=>{const s=BRAIN.get();s.seen[5300]={c:0,w:3,due:'x',streak:0,timeSpent:[]};s.err[5300]=3;const l=AGENTS.buildUltimaHora(ALL,VIDS,60),t={};l.forEach(q=>{const k=q.p+'p'+(q.v?' vídeo':'');t[k]=(t[k]||0)+1});return [l.length,JSON.stringify(t),'la fallada entra',l.some(q=>q.id===5300)].join(' ')}'''))
    print('fase1',ev('''()=>{const l=AGENTS.buildFase1(ALL);return l.length+' '+[...new Set(l.map(q=>TIPO_DE[q.id].id))]+' F1 total '+AGENTS.IDS_FASE1.length}'''),'| flash',ev("AGENTS.buildFlash(ALL).map(q=>q.p).join()"),'| vídeos',ev("AGENTS.buildVideoCrit(VIDS).length"))
    # abrir de verdad todos los modos, sin el candado de lectura
    ev("()=>{const a=AGENTS.etapaA().claves;for(const k of a)for(let i=0;i<3;i++)BRAIN.recordLex(k,true,900,'bg2es')}"); ev("()=>{if(_guiadoOn())toggleGuiado()}"); print('candado',ev("[_puertaCerrada(),_guiadoOn()]"))
    ms=('ultimahora','videocrit','fase1','fase2','fase3','fase4','flash','signals','sec_3','sec_4','quick','adaptive','srs','realexam','examdry','exam')
    for m in ms+('nocturno','velocidad','visual'):
        ev("show('home')"); ev("m=>({nocturno:modoNocturno,velocidad:modoVelocidad,visual:window['modoSeñalesVisual']}[m]||(()=>mod(m)))()",m); pg.wait_for_timeout(120)
        print('  ',m,ev("[document.querySelector('.screen.active').id,S&&S.qs?S.qs.length:0,document.getElementById('qtit').textContent,document.getElementById('qsub').textContent,document.getElementById('bdg').textContent]"))
        if m=='fase1': pg.screenshot(path='/tmp/o1.png')
    print('análisis',ev("()=>{const s=BRAIN.get();ALL.slice(0,9).forEach(q=>s.seen[q.id]={c:1,w:0,due:'x',streak:1,timeSpent:[5]});return AGENTS.getFullAnalysis(ALL).insights.slice(0,4).map(x=>x.t+' — '+x.b).join('\\n')}"))
    print('cobertura',ev("""()=>{const s=BRAIN.get(),t=ALL.filter(q=>q.p===3);t.slice(0,t.length/2).forEach(q=>s.seen[q.id]={c:1,w:0,due:new Date(2099,1,1).toDateString(),streak:1,cd:1,timeSpent:[5]});s.cal[new Date().toDateString()]=30;const m=BRAIN.getMetrics(),p=BRAIN.predictReadyDate();return [m.freqTotal,m.freqCoverage+'%',p.days,p.blockers.join(' / '),BRAIN.getAchievements().filter(a=>/3 puntos/.test(a.label)).map(a=>a.label).join(' / ')].join(' | ')}"""))
    ev("rendPodcastOptions()"); print('podcast',ev("document.getElementById('pod-options').innerText.replace(/\\n+/g,' | ')"))
    ev("show('home')"); pg.wait_for_timeout(300)
    print('errores',er); b.close()
