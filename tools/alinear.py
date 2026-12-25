# Detecta traducciones que no corresponden: IBM modelo 1 entrenado con el propio banco (bg→es)
import json,re,math,os,sys
from collections import defaultdict
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); dec=json.JSONDecoder(); Q={}
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    s=open(f'data-{f}.js',encoding='utf8').read(); i=re.search(r'\[\s*\{',s).start(); a,_=dec.raw_decode(s[i:])
    for q in a: Q.setdefault(q['id'],q)
def tb(t): return [w[:6] for w in re.findall(r'[а-яa-z0-9]+',t.lower()) if len(w)>2 or w.isdigit() or w=='не']
def te(t): return [w[:6] for w in re.findall(r'[a-záéíóúñü0-9]+',re.sub(r'\(\d+ correctas?\)|Esto es:','',t).lower()) if len(w)>2 or w.isdigit() or w=='no']
P=[]
for q in Q.values():
    P.append((q['id'],'P',q['bg'],q['es'] or ''))
    for k,a in enumerate(q['a']):
        if a['t'] and a['es']: P.append((q['id'],('+' if a['ok'] else '-')+str(k+1),a['t'],a['es']))
U=list({(b,e) for _,_,b,e in P}); T=[(set(tb(b)),set(te(e))) for b,e in U]; T=[x for x in T if x[0] and x[1]]; N=len(T)
cb=defaultdict(int);ce=defaultdict(int);co=defaultdict(int)
for x,y in T:
    for w in x: cb[w]+=1
    for v in y: ce[v]+=1
    for w in x:
        for v in y: co[(w,v)]+=1
# apoyo de la palabra w en la frase contraria, quitando la propia pareja
def apoyo(w,ys,c1,c2,key):
    n=c1[w]-1
    if n<3: return None
    m=0
    for v in ys:
        k=co[key(w,v)]-1
        if k<2 or c2[v]<2: continue
        if (k/n)/(c2[v]/N)>=3: m=max(m,k/n,k/(c2[v]-1))
    return m
R=[]
for id,k,b,e in P:
    x,y=set(tb(b)),set(te(e))
    if not x or not y: continue
    A=[apoyo(w,y,cb,ce,lambda w,v:(w,v)) for w in x]; B=[apoyo(v,x,ce,cb,lambda v,w:(w,v)) for v in y]
    A=[z for z in A if z is not None]; B=[z for z in B if z is not None]
    if not A or not B: continue
    mal=lambda L: sum(1 for z in L if z<.12)/len(L)
    R.append((mal(A)+mal(B),id,k,b,e))
R.sort(reverse=True)
if __name__=='__main__':
    lim=float(sys.argv[1]) if len(sys.argv)>1 else .6
    s=[r for r in R if r[0]>=lim]; print(len(P),'textos;',len(s),'sospechosos')
    open('/tmp/alin.txt','w').write('\n'.join(f'{r[1]} {r[2]} {r[0]:.2f} {r[3]} = {r[4]}' for r in s))
