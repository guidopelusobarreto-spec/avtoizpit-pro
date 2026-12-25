# uso: aplicar_lote.py loteN [--write]
import re,json,sys,os,importlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); L=importlib.import_module(sys.argv[1]); W='--write' in sys.argv
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); dec=json.JSONDecoder(); J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
nor=lambda s:re.sub(r'\s+',' ',s or '').strip(); hechos=set();opv=set();mal=[]
def monta(t): return f"{t[0]}\n\nPOR QUÉ. {t[1]}\n\nEL CEBO. {t[2]}\n\nEN BÚLGARO. {t[3]}\n\nCLAVE: {t[4]}"
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    p=f'data-{f}.js'; t=open(p,encoding='utf8',newline='').read(); i=t.index('[',t.index('=')); a,n=dec.raw_decode(t[i:]); ch=0
    for q in a:
        k=q['id']; todo=nor(q['bg']+' '+' '.join(x['t'] or '' for x in q['a'])).lower()
        if k in L.T:
            for w in re.findall(r'«([^»]*[а-яА-Я][^»]*)»',L.T[k][3]):
                if w.lower() not in todo: mal.append((k,w))
            nc=sum(1 for x in q['a'] if x['ok']); d={'Dos':2,'Tres':3}.get((re.search(r'(Dos|Tres) correctas',L.T[k][0]) or [0,0])[1],1)
            if nc!=d: mal.append((k,'n.º correctas',nc,d))
            q['explain']=monta(L.T[k]); hechos.add(k); ch=1
        if k in L.ES: q['es']=L.ES[k]; ch=1
        for x in q['a']:
            if (k,nor(x['t'])) in L.OP: x['es']=L.OP[(k,nor(x['t']))]; opv.add((k,nor(x['t']))); ch=1
    if ch and W: open(p,'w',encoding='utf8',newline='').write(t[:i]+J(a)+t[i+n:])
print('explicaciones',len(hechos),'de',len(L.T),'traducciones',len(L.ES),'opciones',len(opv),'de',len(L.OP)); print('REVISAR',sorted(set(mal)))
