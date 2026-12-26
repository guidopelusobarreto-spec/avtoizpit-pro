# Prueba TODAS las escenas del juego en Chrome con cuatro conductores:
#  bueno  cumple la norma → tiene que acertar siempre
#  bruto  nunca frena / pulsa siempre → falla justo donde el banco dice que no se puede (ces:1)
#  parado se para en cada línea sin motivo → solo falla donde había que pasar (ces:0)
import sys
from playwright.sync_api import sync_playwright
JS="""(modo)=>{const out=[];
 for(const e of (modo.length>9?JUEGO_TRES.todas().map(x=>x.e):JUEGO_ESC)){ JUEGO_UI.empezar([e]); JUEGO_UI.parar(); const G=JUEGO_UI.estado(); G.pausa=false; let n=0,choque=0,err='',tit='';
  if(e.k==='vel')G.yo.v=20; if(e.k==='aparca')G.yo.v=8;
  const pf=document.getElementById('jg-panel');
  try{ while(!G.acabado&&!G.pausa&&n++<6000){
   const y=G.yo.s-JUEGO.L, ln=G.lin.find(l=>!l.hecho), falta=ln?ln.s-G.yo.s:99; let gas=true,fr=false;
   if(modo.startsWith('bueno')){
     const b=ln&&(ln.para&&!ln.parado||ln.bloq&&ln.bloq()); let vt=11;
     if(e.lento&&y>e.lento[0]-14&&y<e.lento[1]+1)vt=7;
     if(e.k==='vel'){vt=(e.min?Math.max(e.min+8,60):Math.min(e.max,100)-2)/3.6; if(e.pueblo)vt=10.5;}
     if(e.k==='adel')vt=19;
     fr=(b&&falta>-0.3&&G.yo.v*G.yo.v/12>=falta-1.3)||G.yo.v>vt+1; gas=!fr&&(!b||falta>4.5||(falta>1.6&&G.yo.v<1.5))&&G.yo.v<vt;
     if(e.k==='elige'&&!G.elegida&&y>-40)JUEGO_UI.accion(['I','R','D'].findIndex(x=>e.ok.includes(x)));
     if(e.k==='adel'&&!e.mal&&!G.fase&&G.o.y-y<14&&!G.fr.some(o=>o.y>y-8))JUEGO_UI.accion(0);
     if(e.k==='aparca'&&!G.hechoP&&G.botones.length){ const libre=!G.zonas.some(z=>y+3>z[0]&&y-3<z[1])&&!(e.fijos&&y<0); if(libre||G.yo.v<0.6&&!libre&&G.para1){fr=true;gas=false} if(libre&&G.yo.v<0.4)JUEGO_UI.accion(0); }
   } else if(modo.startsWith('bruto')){
     if(e.k==='elige'&&!G.elegida&&y>-40){G.elegida='x';JUEGO_UI.accion(['I','R','D'].findIndex(x=>!e.ok.includes(x)))}
     if(e.k==='adel'&&!G.fase&&(G.o.y-y<14))JUEGO_UI.accion(0);
     if(e.k==='aparca'&&!G.hechoP&&G.botones.length){const z=G.zonas[0]; if(y>(e.id===5592?-40:z[0]+3)){fr=true;gas=false; if(G.yo.v<0.4)JUEGO_UI.accion(0);}}
   } else { fr=falta<16||(e.k==='adel'&&false); gas=!fr; }
   if(G.pausa)break;
   G.gas=gas;G.freno=fr; JUEGO_UI.paso(1/60);
   if(!G.fin||y<44)for(const o of G.otros.concat(G.act)){if(o.nada||o.alfa===0)continue;const a=JUEGO_UI.sitio(G.yo),q=JUEGO_UI.sitio(o),dx=q.x-a.x,dy=q.y-a.y,f=-dx*Math.sin(a.h)+dy*Math.cos(a.h),l=dx*Math.cos(a.h)+dy*Math.sin(a.h),par=Math.abs(Math.sin(a.h-q.h))<0.5;if(par&&Math.abs(l)<1.5&&Math.abs(f)<2+JUEGO.LARGO[o.t]/2)choque=o.t}
   if(modo.startsWith('bueno'))for(const q of G.pea){if(q.est!==1)continue;const a=JUEGO_UI.sitio(G.yo),px=q.eje==='y'?q.fijo:q.c,py=q.eje==='y'?q.c:q.fijo,dx=px-a.x,dy=py-a.y;if(Math.abs(-dx*Math.sin(a.h)+dy*Math.cos(a.h))<2.2&&Math.abs(dx*Math.cos(a.h)+dy*Math.sin(a.h))<1.1)choque='peatón'}
  } JUEGO_UI.dibujar(); }catch(x){err=String(x)+(x.stack||'').slice(0,200)}
  if(G.caido)tit=pf.querySelector('.jg-t').textContent;
  out.push({id:e.id,k:e.k,ces:e.ces===undefined?(e.c?+(e.c.length>0||e.sen==='stop'):+JUEGO_TRES.mira(e).cedo.some(Boolean)):e.ces,r:G.res[0],t:+(n/60).toFixed(1),choque,tit,err}); }
 return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':780}).new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('http://localhost:8765/index.html'); pg.evaluate("localStorage.setItem('pw_session',Date.now());localStorage.setItem('juego_mudo','1')"); pg.reload(); pg.wait_for_timeout(2500)
    pg.evaluate("openJuego()")
    pg.evaluate('(()=>{const P=JUEGO_TRES.preguntar;JUEGO_TRES.preguntar=G=>{P(G);const c=G.tres.cedo,k=c[0]?(c[1]?3:1):c[1]?2:0;window.tresN=(window.tresN||0)+1;document.querySelector(\'#jt-ops .ans[data-k="\'+(window.tresMal?(k+1)%4:k)+\'"]\').click();document.getElementById(\'jt-ok\').click();JUEGO_UI.parar();G.pausa=false;}})()')
    for m in ('bueno','bruto','parado'):
        r=pg.evaluate(JS,m)
        if m=='bueno': mal=[x for x in r if x['r'] is not True or x['t']>40 or x['choque'] or x['err']]
        elif m=='bruto': mal=[x for x in r if x['k'] not in('elige',) and (x['r'] is False)!=bool(x['ces'] or x['id'] in (6693,6032,5889,9839)) or x['err'] or (x['k']=='elige' and x['r'] is not False)]
        else: mal=[x for x in r if x['k'] in('cruce','calle','tren','estrecho') and x['id'] not in(6543,6546,6550,6567,6583,6699,5892,5583) and x['r'] is not (None if x['ces'] else False)]
        print(m,len(r),'tiempo máx',max(x['t'] for x in r),'MAL',len(mal))
        for x in mal: print('   ',x)
    for m in ('bueno-tres-81','bruto-tres-81'):
        r=pg.evaluate(JS,m); mal=[x for x in r if x['err'] or (x['r'] is not True or x['choque'] or x['t']>40 if m[1]=='u' else (x['r'] is False)!=bool(x['ces']))]
        print(m,len(r),'tiempo máx',max(x['t'] for x in r),'MAL',len(mal)); [print('   ',x) for x in mal[:12]]
    # vueltas enteras por niveles, con las escenas encadenadas y dibujando
    print('vueltas',pg.evaluate('''()=>{const R=[];const JS=1;for(const n of [0,1,2,3,4,5,6,'bucle','bucle','ciudad','ciudad','ciudad','ciudad']){JUEGO_UI.nivel(n);JUEGO_UI.parar();const G=JUEGO_UI.estado();G.pausa=false;let k=0,salto=0;const N=G.lista.length;
      while(!G.acabado&&k++<60000){ if(G.pausa){JUEGO_UI.saltar();JUEGO_UI.parar();if(G.acabado)break;G.pausa=false;}
        const e=G.e,y=G.yo.s-80; G.gas=G.yo.v<10;G.freno=false; if(e.k==='elige'&&!G.elegida&&y>-40)JUEGO_UI.accion(['I','R','D'].findIndex(x=>e.ok.includes(x)));
        const ln=G.lin.find(l=>!l.hecho),f=ln?ln.s-G.yo.s:99,b=ln&&(ln.para&&!ln.parado||ln.bloq&&ln.bloq()); if(b&&f>-0.3&&G.yo.v*G.yo.v/12>=f-1.3){G.freno=true;G.gas=false} else if(b&&f<4.5&&!(f>1.6&&G.yo.v<1.5))G.gas=false;
        JUEGO_UI.paso(1/40); if(k%40===0)JUEGO_UI.dibujar(); }
      R.push([n,G.acabado,G.res.length===N,N,G.res.filter(Boolean).length,Math.round(k/40)+'s'].join(' '));} return R}'''))
    pg.click('#jg-panel >> text=Niveles'); print('menú',pg.inner_text('#jg-num')); pg.screenshot(path='/tmp/menu.png')
    pg.evaluate("JUEGO_UI.nivel('fallos')"); pg.wait_for_timeout(300); print('fallos',pg.evaluate("[JUEGO_UI.estado().lista.length,JUEGO_UI.falladas().length]"))
    pg.click('#s-juego .back'); pg.wait_for_timeout(200); print('10 de hoy con fallos del juego:',pg.evaluate("(()=>{localStorage.removeItem('diez');const f=JUEGO_UI.falladas().map(e=>e.id);return _diezEstado().ids.filter(i=>f.includes(i)).length})()"))
    pg.context.set_offline(True); pg.reload(); pg.wait_for_timeout(2500); print('sin red',pg.evaluate("[JUEGO_ESC.length,JUEGO_NIVELES.length]"))
    print('errores',er); b.close()
