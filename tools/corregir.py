# Correcciones puntuales. Uso: corregir.py loteN [--write]. El lote define R={id:[(viejo,nuevo)]}, ES={id:texto}, OP={(id,"búlgaro"):"español"}
import json,re,sys,os,importlib
A=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,A);L=importlib.import_module(sys.argv[1]);W='--write' in sys.argv;os.chdir(os.path.join(A,'..'))
D=json.JSONDecoder();mal=set();hechos=set();op=set();n1=lambda s:re.sub(r'\s+',' ',s or '').strip()
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    p=f'data-{f}.js';t=open(p,encoding='utf8',newline='').read();i=t.index('[',t.index('='));a,n=D.raw_decode(t[i:]);ch=0
    for q in a:
        k=q['id']
        for x,y in L.R.get(k,[]):
            if q['explain'].count(x)!=1: mal.add((k,x[:50],q['explain'].count(x)))
            q['explain']=q['explain'].replace(x,y);ch=1;hechos.add(k)
        for x,y in getattr(L,'P',{}).get(k,{}).items():  # P={id:{"principio del párrafo":"párrafo nuevo entero"}}
            g=q['explain'].split('\n\n');m=[n for n,z in enumerate(g) if z.startswith(x)]
            if len(m)!=1: mal.add((k,x,len(m)));continue
            g[m[0]]=y;q['explain']='\n\n'.join(g);ch=1;hechos.add(k)
        if k in L.ES: q['es']=L.ES[k];ch=1;hechos.add(k)
        for o in q['a']:
            z=(k,n1(o['t']))
            if z in L.OP: o['es']=L.OP[z];op.add(z);ch=1;hechos.add(k)
    if ch and W: open(p,'w',encoding='utf8',newline='').write(t[:i]+json.dumps(a,ensure_ascii=False,separators=(',',':'))+t[i+n:])
print('cambiadas',len(hechos),'REVISAR',mal,'sin encontrar',(set(L.R)|set(L.ES)|set(getattr(L,'P',{})))-hechos,set(L.OP)-op)
