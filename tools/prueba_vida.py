# Prueba «Vida real»: un conductor en regla llega sin multas; uno que no cumple las recibe todas.
from playwright.sync_api import sync_playwright
from PIL import Image
import io
H="""window.pasa=(G,mal)=>{ const pn=document.getElementById('jg-panel'), ok=document.getElementById('jq-ok');
   if(document.getElementById('jq-m')){ if(ok.textContent.includes('Siguiente'))ok.click(); else {for(let i=0;i<10;i++)document.getElementById('jq-ma').click(); ok.click();} return }
   if(pn.querySelector('#jq-ops .ans .al')){ const q=JUEGO_VIAJE.q(); if(!q.hecha){ q.q.a.forEach((a,i)=>a.ok&&JUEGO_VIAJE.tocar(i)); JUEGO_VIAJE.responder(); } else ok.click(); return }
   if(ok&&!ok.disabled){ok.click();return}
   const a=[...pn.querySelectorAll('#jq-ops .ans')]; const t=pn.textContent;
   if(t.includes('Control de policía')){ window.ext=t.includes('extintor'); a[(G.vida.ext<new Date())?1:0].click(); }
   else if(t.includes('zona azul')){ const libre=/domingo|21:00/.test(t); a[mal?2:(libre?2:0)].click(); } else a.forEach(x=>x.click()); };
 window.dia=(mal)=>{const G=JUEGO_UI.estado();let n=0,vm=0,reg=[],otras=0;JUEGO_UI.parar();G.pausa=false; while(!G.acabado&&n++<60000){
   if(G.caido){otras++;reg.push('fallo '+G.e.k+' '+G.e.id+' '+document.querySelector('#jg-panel .jg-t').textContent);JUEGO_UI.saltar();JUEGO_UI.parar();if(G.acabado)break;G.pausa=false;continue}
   if(G.e.k==='suceso'&&G.abierto&&!G.hecho){pasa(G,mal);if(G.hecho){JUEGO_UI.parar();G.pausa=false}continue}
   const e=G.e,y=G.yo.s-80;G.pausa=false;let g=G.yo.v<10,f=false;
   if(e.k==='ruta'){ let l=JUEGO_VIDA.limite(e,y+45).lim; l=Math.min(l,JUEGO_VIDA.limite(e,y).lim); const vt=mal===1?(l+14)/3.6:mal?1e3:(l-3)/3.6; g=G.yo.v<vt;f=G.yo.v>vt+.6; if(f)g=false; vm=Math.max(vm,G.yo.v*3.6);
     const m=G.botones.findIndex(b=>b.t.includes(mal?'Contestar':'No contestar')&&(mal?!b.t.includes('No'):true)); if(m>=0)JUEGO_UI.accion(m);
     if(G.auto){const del=G.act.some(o=>o.x>0&&o.y>y&&o.y<y+45&&o.v<G.yo.v+2); const libre=!G.act.some(o=>o.y>y-10&&o.y<y+50); if(del&&!G.carril||G.carril&&libre)JUEGO_UI.accion(0);} }
   if(e.k==='aparca'&&!G.hechoP&&G.botones.length){const lb=!G.zonas.some(z=>y+3>z[0]&&y-3<z[1])&&!(e.fijos&&y<0); if(mal?y>G.zonas[0][0]+3:lb){f=true;g=false;if(G.yo.v<.4)JUEGO_UI.accion(0)}}
   const ln=G.lin.find(l=>!l.hecho),fa=ln?ln.s-G.yo.s:99,bl=ln&&(ln.para&&!ln.parado||ln.bloq&&ln.bloq()); if(bl&&fa>-0.3&&G.yo.v*G.yo.v/12>=fa-1.3){f=true;g=false}else if(bl&&fa<4.5&&!(fa>1.6&&G.yo.v<1.5))g=false;
   G.gas=g;G.freno=f;JUEGO_UI.paso(1/40);if(n%50===0)JUEGO_UI.dibujar(); } return {acaba:G.acabado,seg:Math.round(n/40),vmax:Math.round(vm),reg,panel:document.getElementById('jg-panel').innerText.slice(0,900)}};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':390,'height':780}).new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); pg.evaluate("localStorage.setItem('pw_session',Date.now());localStorage.setItem('juego_mudo','1')"); pg.reload(); pg.wait_for_timeout(3000); ev=pg.evaluate; ev("()=>{"+H+"}"); ev("openJuego()")
    print('tramos',ev("[[8,1],[15,0],[35,1],[35,0],[45,1],[45,0],[63,0],[52,1]].map(x=>JSON.stringify(JUEGO_VIDA.porVelocidad(x[0],x[1]))).join(' ')"))
    pg.click('text=Vida real'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/w0.png')
    for i in range(6):
        ev("()=>{JUEGO_VIDA.salida();JUEGO_VIDA.pon('cinturon');JUEGO_VIDA.pon('papeles');if(!document.getElementById('jg-panel').textContent.includes('válida hasta el'))JUEGO_VIDA.vineta(1,5.3);JUEGO_VIDA.extintor();JUEGO_VIDA.salir()}")
        r=ev("dia(false)"); v=ev("JUEGO_VIDA.estado()"); print('EN REGLA',r['acaba'],r['seg'],'s vmax',r['vmax'],'multas',[(m['d'],m['e']) for m in v['multas']],'€',v['dinero'],r['reg']); ev("JUEGO_VIDA.otro()")
    ev("localStorage.setItem('juego_vida',JSON.stringify({dinero:400,dia:3,vin:0,multas:[]}))")
    for i in range(3):
        ev("JUEGO_VIDA.salida()"); 
        if 'retirado' in pg.inner_text('#jg-panel'):
            print('RETIRADO ->',pg.inner_text('#jg-panel .jg-t')); ev("JUEGO_VIDA.recuperar()"); r=ev("dia(false)"); print('  examen',r['acaba'],r['panel'][:60].replace('\n',' '),ev("JUEGO_VIDA.estado().retirado")); continue
        ev("JUEGO_VIDA.salir()"); r=ev("dia(true)"); v=ev("JUEGO_VIDA.estado()"); print('SIN CUMPLIR',r['seg'],'s vmax',r['vmax'],[(m['d'],m['e'],m['tipo']) for m in v['multas']],v['dinero'],v['retirado'],r['reg']); pg.screenshot(path=f'/tmp/w{i+1}.png'); ev("JUEGO_VIDA.paga(0)"); ev("JUEGO_VIDA.pregunta()"); ev("pasa(JUEGO_UI.estado())"); ev("pasa(JUEGO_UI.estado())"); print('  tras la pregunta:',pg.inner_text('#jg-panel .jg-t >> nth=0')); ev("JUEGO_VIDA.otro()")
    for i in range(4):
        ev("localStorage.setItem('juego_vida',JSON.stringify({dinero:200,dia:9,vin:0,multas:[]}))"); ev("()=>{JUEGO_VIDA.salida();JUEGO_VIDA.salir();const G=JUEGO_UI.estado();G.vida.ext=new Date(2026,8,1)}"); r=ev("dia(1)"); v=ev("JUEGO_VIDA.estado()"); print('DESPISTADO',r['acaba'],r['seg'],[(m['d'],m['e'],m['tipo']) for m in v['multas']],v['dinero'],r['reg'])
    pg.screenshot(path='/tmp/w2.png')
    ev("()=>{JUEGO_UI.empezar([{k:'suceso',tp:'docs',qs:[6019],ces:1}],{vida:{ext:new Date(2026,8,1)},viaje:'vida'});JUEGO_UI.parar();JUEGO_VIDA.control(JUEGO_UI.estado(),()=>{})}"); pg.wait_for_timeout(100); pg.click('#jq-ops .ans >> nth=1'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/w3.png'); pg.click('#jq-ok'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/w4.png')
    # fotos de la ruta
    I=[]
    for via,y in(('autopista',70),('autopista',190),('autopista',560),('carretera',270),('carretera',420),('carretera',640)):
        ev("""([v,y])=>{Math.random0=Math.random;const l=JUEGO_VIDA.dia().find(e=>e.via===v);l.movil=y===560?540:0;if(v==='autopista'){l.radares=[215,600]}else l.radares=[430];JUEGO_UI.empezar([l],{vida:{ext:new Date()},viaje:'vida'});JUEGO_UI.parar();const G=JUEGO_UI.estado();G.pausa=false;let n=0;while(G.yo.s-80<y&&n++<9000){const li=JUEGO_VIDA.limite(l,G.yo.s-80+45).lim/3.6-1;G.gas=G.yo.v<li;G.freno=G.yo.v>li+1;JUEGO_UI.paso(1/60)}JUEGO_UI.dibujar();JUEGO_UI.pintar()}""",[via,y]); pg.wait_for_timeout(80); I.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((312,624)))
    W=Image.new('RGB',(316*6,628)); [W.paste(m,(316*k,0)) for k,m in enumerate(I)]; W.save('/tmp/ruta.png')
    print('errores',er); b.close()
