from playwright.sync_api import sync_playwright
import glob
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context('/tmp/v/perfil',executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],viewport={'width':500,'height':900}); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200])); ev=pg.evaluate
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2500); ev("localStorage.setItem('pw_session',Date.now())"); pg.reload(); pg.wait_for_timeout(2500)
    T="document.getElementById('vid-info').textContent"
    ev("openAjustes()"); pg.wait_for_timeout(500); print('antes',ev(T))
    pg.set_input_files('#vid-files',['/tmp/v/mal/1000037871.mp4']); pg.wait_for_timeout(500); print('nombre malo',ev(T))
    with pg.expect_file_chooser() as fc: pg.click("text=Elegir la carpeta vid")
    print('abre selector de carpeta',fc.value.is_multiple(),fc.value.element.get_attribute('id'))
    pg.set_input_files('#vid-dir','/tmp/v/vid',timeout=20000); pg.wait_for_function(T+".includes('guardados en la app')",timeout=120000); print('carpeta',ev(T))
    pg.locator('#vid-info').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/v1.png')
    pg.set_input_files('#vid-files',['/tmp/v/mal/av_35 (1).mp4','/tmp/v/mal/a.txt']); pg.wait_for_function(T+".includes('✅')"); print('suelto',ev(T))
    print('MB',ev("navigator.storage.estimate().then(e=>Math.round(e.usage/1e6))"))
    c.set_offline(True); pg.reload(); pg.wait_for_timeout(2500)
    ev("window._puertaCerrada=()=>false;_puertaCerrada=window._puertaCerrada;localStorage.setItem('guiado_off','1')")
    r=ev("""async()=>{const out=[];for(const q of VIDS){begin({mode:'t',title:'t',sub:'',qs:[q],explain:true});const v=document.querySelector('#qbody video');
      await new Promise(r=>{v.onloadeddata=r;setTimeout(r,4000)});v.muted=true;let ok=1;try{await v.play();v.currentTime=13;await new Promise(r=>{v.onseeked=r;setTimeout(r,3000)})}catch(e){ok=String(e)}
      out.push([q.id,q.v||q.rta_v,v.src.slice(0,5),v.videoWidth,Math.round(v.currentTime),ok])}return out}""")
    mal=[x for x in r if x[2]!='blob:' or not x[3] or x[4]<12 or x[5]!=1]; print('SIN RED vistos',len(r),'mal',mal); pg.screenshot(path='/tmp/v2.png')
    ev("caches.open('avtoizpit-vid').then(c=>c.delete(_claveVid(5)))"); ev("begin({mode:'t',title:'t',sub:'',qs:[VIDS.find(q=>q.v==5)],explain:true})"); pg.wait_for_timeout(3000)
    print('sin guardar y sin red -> foto',ev("[...document.querySelectorAll('#qbody .frm-sust')].map(i=>[i.src.split('/').pop(),i.naturalWidth])")); 
    print('errores',er); c.close()
