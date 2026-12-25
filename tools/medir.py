# Mide sobre el banco actual las cifras que citan las leyes «sema», «cuantas» y el caso «kpares»
import json,re,os
from collections import defaultdict,Counter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); D=json.JSONDecoder(); Q={}
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    t=open(f'data-{f}.js',encoding='utf8').read(); i=t.index('[',t.index('='))
    for q in D.raw_decode(t[i:])[0]: Q.setdefault(q['id'],q)
qs=list(Q.values()); n=lambda s:re.sub(r'\s+',' ',(s or '').lower()).strip(' .:;')
O=[(n(a['t']),bool(a['ok'])) for q in qs for a in q['a']]; txt=[o for o in O if o[0]]
pc=lambda l:f"{sum(o[1] for o in l)} de {len(l)} ({100*sum(o[1] for o in l)/max(1,len(l)):.0f}%)"
print('preguntas',len(qs),'opciones',len(O),'base',pc(O),'con texto',pc(txt))
for k in ['с готовност за спиране','управлявам с готовност','да намаля скоростта','да вземе мерки','само когато','да подам звуков сигнал','без ограничени','не съм длъжен','винаги','във всички случаи']:
    print(k,pc([o for o in txt if k in o[0]]))
print('само al inicio',pc([o for o in txt if re.match(r'(да, |да, но |не, )?само\b',o[0])]),'| estricto',pc([o for o in txt if o[0].startswith('само ')]))
print('или',pc([o for o in txt if re.search(r'\bили\b',o[0])]),'и',pc([o for o in txt if re.search(r'\bи\b',o[0])]))
c=defaultdict(list)
for t,k in txt: c[t].append(k)
nv=[(len(v),t) for t,v in c.items() if len(v)>=4 and not any(v)]; print('nunca correctas',len(nv),sorted(nv,reverse=True)[:25])
R=defaultdict(Counter)
for q in qs: R[len(q['a'])][sum(1 for a in q['a'] if a['ok'])]+=1
print({k:dict(v) for k,v in R.items()}); m=[q for q in qs if sum(1 for a in q['a'] if a['ok'])>1]; print('multi',len(m),100*len(m)/len(qs))
def s(nom,f):
    l=[q for q in qs if f(q)]; v=sum(1 for q in l if q in m); print(nom,'varias',v,'de',len(l))
s('Кои',lambda q:n(q['bg']).startswith('кои ')); s('ли',lambda q:re.search(r'\bли\b',n(q['bg']))); s('4+забранено',lambda q:len(q['a'])==4 and 'забранен' in n(q['bg'])); s('4+забранено exacto',lambda q:len(q['a'])==4 and re.search(r'\bзабранено\b',n(q['bg'])))
G=defaultdict(list)
for q in qs:
    if all(a['t'] for a in q['a']): G[(n(q['bg']),tuple(sorted(n(a['t']) for a in q['a'])))].append(q)
g=[v for v in G.values() if len(v)>1]; ok=lambda q:tuple(sorted(n(a['t']) for a in q['a'] if a['ok']))
d=[v for v in g if len({ok(q) for q in v})>1]; print('grupos',len(g),'con respuesta distinta',len(d),'preguntas',sum(map(len,d)),'mayor',max(map(len,g)))
print('duplicados reales',[[q['id'] for q in v] for v in g if len({(q.get('i'),q.get('v'),ok(q)) for q in v})==1])
