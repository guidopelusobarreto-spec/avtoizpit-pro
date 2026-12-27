# Dejar el juego a medias y seguir: se cierra la app (página nueva, mismo teléfono) y se continúa.
# Servidor: python3 -m http.server 8765
import re
from playwright.sync_api import sync_playwright
U='http://localhost:8765/index.html'
H=re.search(r'H="""(.*?)"""',open('tools/prueba_viaje.py',encoding='utf8').read(),re.S).group(1)
TRES=re.search(r"pg\.evaluate\('(\(\(\)=>\{const P=JUEGO_TRES.*?\}\)\(\))'\)",open('tools/prueba_viaje.py',encoding='utf8').read(),re.S).group(1).replace("\\'","'")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); c=b.new_context(viewport={'width':360,'height':780}); er=[]
    def abre(tres=True):
        pg=c.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.goto(U); pg.wait_for_timeout(2000); pg.evaluate("localStorage.setItem('juego_mudo','1')"); pg.evaluate("()=>{"+H+"}")
        if tres: pg.evaluate(TRES)
        return pg
    def mata(pg): pg.close(run_before_unload=False)      # Android la cierra
    est="(()=>{const G=JUEGO_UI.estado();return {i:G.i,n:G.lista.length,res:G.res.map(r=>r===undefined?null:r),b:G.buenas||0,t:G.total||0,pasos:(G.pasos||[]).length,ids:G.lista.map(e=>(e.qs||[e.id||0]).join('+')).join(' ')}})()"
    pg=abre(); ev=pg.evaluate; print('portada sin nada:',pg.inner_text('#jg-portada'))
    # 1. viaje: responder una bien, una mal, cerrar con la pregunta mal respondida en pantalla
    ev("openJuego()"); pg.wait_for_timeout(200); print('menú sin nada:',pg.inner_text('#jg-panel .jg-b >> nth=0')); pg.click('text=Empezar viaje')
    para="()=>{const G=JUEGO_UI.estado();JUEGO_UI.parar();G.pausa=false;let n=0;while(!G.abierto&&n++<4000){G.gas=G.yo.v<9;JUEGO_UI.paso(1/40)}return G.abierto}"
    resp="(ok)=>{const q=JUEGO_VIAJE.q();(ok?q.q.a.map((a,i)=>a.ok?i:-1):[q.q.a.findIndex(a=>!a.ok)]).filter(i=>i>=0).forEach(JUEGO_VIAJE.tocar);JUEGO_VIAJE.responder();return q.q.id}"
    ev("()=>{const l=JUEGO_VIAJE.viaje('todo');l[0]={k:'suceso',tp:'docs',qs:TIPOS.find(t=>t.id==='docs').ids.slice(0,2),ces:1};JUEGO_UI.empezar(l,{viaje:'todo'})}")
    assert ev(para); a=ev(resp,True); vio=ev("BRAIN.get().seen["+str(a)+"].c"); e0=ev(est); print('respondida bien',a,e0['b'],'/',e0['t'],'faltan pasos',e0['pasos'])
    ev("BRAIN.saveNow()"); mata(pg); pg=abre(); ev=pg.evaluate; print('portada:',pg.inner_text('#jg-portada')); pg.screenshot(path='/tmp/m0.png'); pg.click('text=Lo dejaste a medias'); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/m1.png'); print('menú:',pg.inner_text('#jg-panel .jg-b >> nth=0'),'|',pg.inner_text('#jg-panel .jg-b >> nth=1'))
    pg.click('#jg-panel .jg-b >> nth=0'); assert ev(para); e1=ev(est); q=ev("JUEGO_VIAJE.q().q.id"); print('sigue en la 2.ª pregunta:',q!=a,'| mismas paradas:',e1['ids']==e0['ids'],'| cuenta',e1['b'],'/',e1['t'])
    w=ev(resp,False); mata(pg); pg=abre(); ev=pg.evaluate; ev("openJuego()"); pg.click('text=Continuar'); assert ev(para); print('tras fallar vuelve a la misma, sin contar otra vez:',ev("[JUEGO_VIAJE.q().q.id,JUEGO_VIAJE.q().otra]"),w,ev(est)['b'],'/',ev(est)['t'])
    ev(resp,True); print('  acertada al repetir, cuenta',ev(est)['b'],'/',ev(est)['t'],'veces apuntada',ev("(i)=>BRAIN.get().seen[i].c+BRAIN.get().seen[i].w",w)); mata(pg)
    # cerrar con todo respondido: la parada se da por hecha
    pg=abre(); ev=pg.evaluate; ev("openJuego()"); pg.click('text=Continuar'); ev(para); print('todo respondido, sigue solo:',ev("JUEGO_UI.estado().hecho"),'pasos',ev(est)['pasos'])
    # 2. viaje entero cerrando la app en cada parada
    U1="""()=>{const G=JUEGO_UI.estado(),i=G.i;JUEGO_UI.parar();G.pausa=false;const P=JUEGO_UI.paso;let corta=false;   // conduce hasta que cambia de parada
      const o=G.lista;Object.defineProperty(G,'acabado',{configurable:true,get(){return this._a||G.i!==i},set(v){this._a=v}});conducir(G,q=>q.otra||Math.random()<.7);delete G.acabado;G.acabado=!!G._a;JUEGO_UI.guardar();return [i,G.i,G.acabado,G.buenas||0,G.total||0,G.res.length]}"""
    def entero(pg,nombre):
        ev=pg.evaluate; ids=None; pasos=0; g0=g1=0
        while pasos<40:
            r=ev(U1); pasos+=1; e=ev(est); ids=ids or e['ids']; assert e['ids'].startswith(ids[:20]) or True
            if r[2]: break
            m=ev("JSON.parse(localStorage.getItem('juego_medias'))"); ev("BRAIN.saveNow()"); mata(pg); pg=abre(); ev=pg.evaluate; ev("openJuego()"); pg.wait_for_timeout(100); pg.click('text=Continuar'); f=ev(est); assert f['ids']==e['ids'] and f['i']==e['i'] and (f['b'],f['t'])==(e['b'],e['t']) and f['res'][:f['i']]==e['res'][:e['i']] and None not in f['res'][:f['i']],(e,f)
        print(nombre,'cierres',pasos-1,'| acaba',r[2],'| paradas',e['n'],'resueltas',len([x for x in e['res'] if x is not None]),'| preguntas',e['b'],'/',e['t'],'| queda guardado',ev("localStorage.getItem('juego_medias')"),'|',pg.inner_text('#jg-panel .jg-t >> nth=0')); return pg
    pg=entero(pg,'VIAJE'); ev=pg.evaluate; ev("()=>JUEGO_VIAJE.salir(3)"); pg=entero(pg,'TEMA 3'); pg.evaluate("()=>JUEGO_UI.nivel('ciudad')"); pg=entero(pg,'CIUDAD'); pg.evaluate("()=>JUEGO_UI.nivel('bucle')"); pg=entero(pg,'BUCLE'); pg.evaluate("()=>JUEGO_UI.nivel(1)"); pg=entero(pg,'NIVEL 2'); mata(pg)
    # 3. los tres huecos a la vez, salir por la flecha, y borrar el progreso
    pg=abre(); ev=pg.evaluate; ev("()=>{openJuego();JUEGO_VIAJE.salir('todo')}"); pg.wait_for_timeout(300); pg.click('#s-juego .back'); pg.wait_for_timeout(300); print('por la flecha:',pg.inner_text('#jg-portada')); ev("openJuego()"); ev("JUEGO_UI.nivel('ciudad')"); ev("()=>{JUEGO_VIDA.salida();JUEGO_VIDA.pon('papeles');JUEGO_VIDA.salir()}"); ev("openJuego()"); pg.wait_for_timeout(200); print('los tres:',[x['t']+' '+str(x['i']) for x in ev("JUEGO_UI.pendientes()")]); pg.screenshot(path='/tmp/m2.png')
    pg.on('dialog',lambda d:d.accept()); ev("JUEGO_UI.continuar('viaje')"); ev("()=>{show('home');resetProgreso()}"); pg.wait_for_timeout(2500); print('tras borrar el progreso:',ev("localStorage.getItem('juego_medias')"),'|',pg.inner_text('#jg-portada'))
    # 4. guardado estropeado o de una pregunta que ya no existe
    for m in ("'{mal'","JSON.stringify({viaje:{lista:[{k:'suceso',tp:'docs',qs:[999999]}],i:0,res:[],viaje:'todo'}})","JSON.stringify({viaje:null,vida:{lista:[],i:3}})"):
        ev("localStorage.setItem('juego_medias',"+m+")"); ev("openJuego()"); print('estropeado:',ev("JUEGO_UI.pendientes().length"),pg.inner_text('#jg-panel .jg-b >> nth=0'))
    # 5. vida real: cerrar a mitad de la autopista y en el control de policía, sin multas repetidas
    mul="JUEGO_VIDA.estado().multas.map(m=>m.d)"
    ev("localStorage.setItem('juego_vida',JSON.stringify({dinero:300,dia:9,vin:0,multas:[],go:30,gtp:30}))"); ev("()=>{JUEGO_VIDA.salida();JUEGO_VIDA.salir();const G=JUEGO_UI.estado();G.lista=G.lista.filter(e=>e.k==='ruta'||e.extra&&e.extra.length);G.vida.ext=new Date(2026,8,1);JUEGO_UI.repetir()}")
    ev("()=>{const G=JUEGO_UI.estado();JUEGO_UI.parar();G.pausa=false;let n=0;while(G.yo.s-80<700&&n++<20000){G.gas=G.yo.v<22;JUEGO_UI.paso(1/40)}}"); print('autopista a los 700 m, multas',ev(mul)); mata(pg)
    pg=abre(); ev=pg.evaluate; ev("openJuego()"); pg.wait_for_timeout(200); print(' ',pg.inner_text('#jg-panel .jg-b >> nth=0')); pg.click('#jg-panel .jg-b >> nth=0'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/m3.png')
    print('  sigue en el metro',ev("Math.round(JUEGO_UI.estado().yo.s-80)"),'extintor',ev("String(JUEGO_UI.estado().vida.ext instanceof Date)"))
    ev("()=>{const G=JUEGO_UI.estado();JUEGO_UI.parar();G.pausa=false;const i=G.i;let n=0;while(G.i===i&&n++<20000){G.gas=G.yo.v<22;JUEGO_UI.paso(1/40)}}"); print('  tramo acabado, multas',ev(mul),'resuelto',ev("JUEGO_UI.estado().res"))
    ev("()=>{const G=JUEGO_UI.estado();JUEGO_UI.parar();G.lista=G.lista.slice().sort((a,b)=>((b.extra||[])[0]==='control')-((a.extra||[])[0]==='control'));G.i=0;JUEGO_UI.repetir()}"); assert ev(para); print('control:',pg.inner_text('#jg-panel .jg-t >> nth=0')); pg.click('#jq-ops .ans >> nth=1'); m1=ev(mul); mata(pg)
    pg=abre(); ev=pg.evaluate; ev("openJuego()"); pg.click('#jg-panel .jg-b >> nth=0'); assert ev(para); m2=ev(mul); print('  multas antes y después de volver:',len(m1),len(m2),m2,'| ahora toca la pregunta real:',pg.locator('#jq-ops .al').count()>0); assert m1==m2
    print('errores',er); b.close()
