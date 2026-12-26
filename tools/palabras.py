# Genera data-palabras.js con las familias de tools/palabras.txt. Uso: python3 tools/palabras.py [--ver] [--write]
# Cada palabra del banco va a la familia con la palabra exacta o, si no, con el prefijo más largo.
import json,re,collections,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));D=json.JSONDecoder();Q={}
for f in 'ranked traps pts3 multi mrest1 mrest2 mrest3 vids'.split():
    t=open(f'data-{f}.js',encoding='utf8').read();i=t.index('[',t.index('='));a,_=D.raw_decode(t[i:])
    for q in a:Q.setdefault(q['id'],q)
tok=lambda s:re.findall('[а-я]+',(s or '').lower())
C=collections.Counter()
for q in Q.values():
    C.update(tok(q['bg']))
    for x in q['a']:C.update(tok(x.get('t')))
F=[];EX={};PR=[]
for l in open('tools/palabras.txt',encoding='utf8'):
    l=l.rstrip('\n')
    if not l or l[0]=='#':continue
    k,es,r,m=l.split('|');n=len(F);assert all(k!=x['k'] for x in F),('repetida',k)
    F.append(dict(k=k,es=es,m=m,w=[]))
    for p in r.split():
        if re.search('[a-z]',p):print('LETRA LATINA',k,p)
        if p[0]=='=':
            if p[1:] in EX and EX[p[1:]]!=n:print('EXACTA REPETIDA',p,k,F[EX[p[1:]]]['k'])
            EX.setdefault(p[1:],n)
        else:PR.append((p,n))
PR.sort(key=lambda x:-len(x[0]));W={};fuera=[]
for w,c in C.most_common():
    n=EX.get(w)
    if n is None:n=next((n for p,n in PR if w.startswith(p)),None)
    if n is None:fuera.append((w,c));continue
    W[w]=n;F[n]['w'].append(w)
N=sum(C.values());cub=sum(C[w] for w in W)
print('familias',len(F),'formas',len(W),'cobertura',round(100*cub/N,1),'% · vacías',[f['k'] for f in F if not f['w']])
F2=sorted([f for f in F if f['w']],key=lambda f:-sum(C[w] for w in f['w']));ac=0
for i,f in enumerate(F2):
    f['n']=sum(C[w] for w in f['w']);ac+=f['n']
    if i+1 in(50,100,200,300):print(i+1,'familias:',round(100*ac/N,1),'%')
# ejemplo: la opción más corta (2 a 9 palabras) con la palabra y su traducción; si no hay, el enunciado más corto
op=[(x['t'].strip(),x['es'].strip()) for q in Q.values() for x in q['a'] if x.get('t') and x.get('es')]
op=sorted({(a,b) for a,b in op if 2<=len(tok(a))<=9},key=lambda x:(abs(len(tok(x[0]))-4),len(x[0]),x[0]))
en=sorted({(q['bg'].strip(),re.sub(r'\s*\(\d+ correctas?\)|\s*\(VIDEO\)','',q['es']).strip()) for q in Q.values()},key=lambda x:(len(x[0]),x[0]))
sin=[]
for f in F2:
    s=set(f['w'][:3]);e=next((x for x in op if s&set(tok(x[0]))),None) or next((x for x in en if s&set(tok(x[0]))),None) or next((x for x in op+en if set(f['w'])&set(tok(x[0]))),None)
    f['ej']=e or ['',''];
    if not e:sin.append(f['k'])
print('sin ejemplo',sin)
if '--ver' in sys.argv:
    for f in F2:print(f['n'],f['k'],'=',f['es'],'|',f['m'],'|',' '.join(f['w']),'| EJ:',f['ej'][0],'=>',f['ej'][1])
    print('FUERA',' '.join(f'{w}:{c}' for w,c in fuera if c>2))
if '--write' in sys.argv:
    out=[dict(k=f['k'],es=f['es'],n=f['n'],g=int('g' in f['m']),d=int('d' in f['m']),w=f['w'],ej=list(f['ej'])) for f in F2]
    open('data-palabras.js','w',encoding='utf8').write('// Generado por tools/palabras.py. n = veces que sale en el banco\nvar PALABRAS_N=%d;\nvar PALABRAS=[\n'%N+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in out)+'\n];\n');print('escrito',os.path.getsize('data-palabras.js'))
