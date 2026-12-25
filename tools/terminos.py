# Correcciones generales: ortografía y «автомобилен път» = vía para automóviles (≠ скоростен път, vía rápida)
import re,json,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); W='--write' in sys.argv; dec=json.JSONDecoder()
PAL={'tranvia':'tranvía','vacio':'vacío','normás':'normas','arcen':'arcén','cuantas correctas':'cuántas correctas','asíentos':'asientos','mercancias':'mercancías','rigida':'rígida','simultaneo':'simultáneo','Tranvia':'Tranvía'}
n={}
def orto(t):
    for a,b in PAL.items():
        t,k=re.subn(r'(?<![\wáéíóúñ])%s(?![\wáéíóúñ])'%a,b,t)
        if k:n[a]=n.get(a,0)+k
    t,k=re.subn(r'\b([Ee])sta (permitid[oa]|prohibid[oa]|limitad[oa]|obligad[oa])',r'\1stá \2',t)
    if k:n['esta permitido…']=n.get('esta permitido…',0)+k
    return t
def via(t):
    for a,b in (('Vía rápida','Vía para automóviles'),('vía rápida','vía para automóviles'),('VÍA RÁPIDA','VÍA PARA AUTOMÓVILES'),('vías rápidas','vías para automóviles'),('carretera de automóviles','vía para automóviles'),('autopista o autovía','autopista o vía para automóviles')):
        k=t.count(a); n[a]=n.get(a,0)+k; t=t.replace(a,b)
    return t
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    p=f'data-{f}.js'; s=open(p,encoding='utf8',newline='').read(); i=s.index('[',s.index('=')); a,m=dec.raw_decode(s[i:])
    for q in a:
        bg=q['bg']+' '.join(x['t'] or '' for x in q['a']); v=re.search(r'автомобил(ен|ния|ни) път',bg) and 'скоростен' not in bg
        g=(lambda t:via(orto(t))) if v else orto
        q['es']=g(q['es'] or ''); q['explain']=g(q['explain'] or '')
        for x in q['a']: x['es']=g(x['es'] or '')
    if W: open(p,'w',encoding='utf8',newline='').write(s[:i]+json.dumps(a,ensure_ascii=False,separators=(',',':'))+s[i+m:])
print(n)
