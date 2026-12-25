# Añade «EN BÚLGARO» antes de CLAVE en las explicaciones que no lo tienen, con el diccionario tools/dic_bg.txt.
# Cada expresión se busca como palabra completa en el enunciado o en las opciones. Uso: bulgaro.py [--write]
import json,re,sys,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); W='--write' in sys.argv; D=json.JSONDecoder()
dic={}
for l in open('tools/dic_bg.txt',encoding='utf8'):
    if '=' in l:
        a,b=l.rstrip('\n').split('=',1)
        if a in dic and dic[a]!=b: print('REPETIDA',a)
        dic[a]=b
F=['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']; T={};Q={}
for f in F:
    t=open(f'data-{f}.js',encoding='utf8',newline='').read(); i=t.index('[',t.index('=')); a,n=D.raw_decode(t[i:]); T[f]=(t,i,a,n)
    for q in a: Q.setdefault(q['id'],q)
low=lambda s:re.sub(r'\s+',' ',(s or '').lower())
rx={k:re.compile(r'(?<![а-я-])'+re.escape(k)+r'(?![а-я-])') for k in dic}
P=[q for q in Q.values() if 'EN BÚLGARO' not in q['explain']]
txt={q['id']:low(q['bg'])+' | '+' | '.join(low(x['t']) for x in q['a']) for q in P}
df={k:sum(1 for t in txt.values() if rx[k].search(t)) for k in dic}
FLOJAS={'тази ситуация','водачът','превозни средства','червения автомобил','червеният автомобил','синия автомобил','синият автомобил','зеления автомобил','жълтия автомобил','жълтият автомобил','двата автомобила','значението','преди','след','пред','между','само','защото','правилно','неправилно','покрай','разрешено','забранено','сигнализира','указва','двете'}
R={};pocas=[]
for q in P:
    t=txt[q['id']]; c=[]
    for k in dic:
        for m in rx[k].finditer(t): c.append((len(k.split()),k,m.start(),m.end())); break
    c=[(k,s,e) for _,k,s,e in c if not any(k!=k2 and s2<=s and e<=e2 for _,k2,s2,e2 in c)]
    pts=lambda x:(x[0] in FLOJAS, df[x[0]]>150, df[x[0]]//12, -len(x[0].split()), x[1])
    el=sorted(c,key=pts); s=[];raiz=set();es=set()
    for k,a0,b0 in el:
        r=k.split()[0][:6]
        if r in raiz or dic[k] in es: continue
        raiz.add(r);es.add(dic[k]);s.append((a0,k))
        if len(s)==4: break
    if len(s)<2: pocas.append((q['id'],t[:170],[x[1] for x in s]))
    s.sort(); R[q['id']]='EN BÚLGARO. '+'; '.join(f'«{k}» = {dic[k]}' for _,k in s)+'.' if s else ''
print('preguntas',len(P),'con 2 o más',len(P)-len(pocas),'sin usar',[k for k in dic if not df[k]][:400])
for p in pocas: print(p)
if W:
    for f in F:
        t,i,a,n=T[f]; ch=0
        for q in a:
            b=R.get(q['id'])
            if b and 'EN BÚLGARO' not in q['explain']:
                e=q['explain']; j=e.rfind('\n\nCLAVE'); assert j>0,q['id']; q['explain']=e[:j]+'\n\n'+b+e[j:]; ch=1
        if ch: open(f'data-{f}.js','w',encoding='utf8',newline='').write(t[:i]+json.dumps(a,ensure_ascii=False,separators=(',',':'))+t[i+n:])
else: json.dump(R,open('/tmp/R.json','w'),ensure_ascii=False)
