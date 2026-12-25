# Lote 7: 46 de 3 puntos (5792-5891) leídas con su imagen. Correcciones puntuales. Uso: lote7.py [--write]
import json,re,sys,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));W='--write' in sys.argv;D=json.JSONDecoder()
R={
5861:[('Carretera con dos carriles en tu sentido. A la derecha,','Carretera de montaña con un carril por sentido y línea continua en el centro. A la derecha,'),('Delante circulan un camión, un coche rojo y un coche azul.','Delante de ti van un coche AZUL y un CAMIÓN. El coche ROJO viene de frente.')],
5857:[('tiene el brazo derecho extendido horizontalmente hacia delante — hacia el lado del coche amarillo.','tiene el brazo derecho extendido hacia delante, es decir, hacia ti. En el dibujo se ve corto y un poco girado a la izquierda, porque lo miras de frente.'),('El rojo le ve el PECHO: prohibido, aunque tenga el brazo apuntando a otro lado.','El rojo le ve el PECHO: prohibido, aunque el brazo apunte hacia él.'),('El amarillo está frente a su hombro DERECHO y además es hacia donde apunta el brazo: prohibido igual. Que el brazo te señale no significa que te dé paso.','El amarillo está frente a su hombro DERECHO: prohibido. Que el brazo te señale no significa que te dé paso.')],
5882:[('Que el agente extienda el brazo hacia un lado no es una invitación a girar hacia allí. El brazo define quién pasa (el del hombro izquierdo), no hacia dónde vas tú.','El brazo apunta hacia ti, pero no te invita a pasar ni a girar. Solo dice qué gesto es: con él pasa quien está frente al hombro izquierdo.')],
5876:[('tiene el brazo extendido. Ves la parte trasera del chaleco y la nuca; no se le ve la cara.','tiene el brazo derecho extendido hacia delante, así que casi no se ve. Ves la parte trasera del chaleco y la nuca.')],
5887:[('una hacia la izquierda y otra hacia la derecha','una hacia la izquierda, para el carril izquierdo, y otra de recto y derecha, para el derecho')],
}
ES={5841:'¿Para qué conductores esta posición del cuerpo y los brazos del agente es señal de que el paso está prohibido en todas las direcciones? (2 correctas)',
5839:'¿Para qué conductores esta posición del cuerpo y los brazos del agente es señal de que el paso está prohibido en todas las direcciones? (2 correctas)',
5869:'¿Para qué conductores esta posición del cuerpo y los brazos del agente es una señal cuyo significado es «El paso está prohibido»? (3 correctas)',
5867:'¿Para qué conductores esta posición del cuerpo y los brazos del agente es una señal cuyo significado es «El paso está prohibido»? (3 correctas)',
5857:'¿Para qué conductor esta posición del cuerpo y los brazos del agente es una señal cuyo significado es «El paso está permitido»?',
5859:'¿Para qué conductor esta posición del cuerpo y los brazos del agente es una señal cuyo significado es «El paso está permitido»?',
5850:'La señal del agente regulador significa que: (2 correctas)',5853:'La señal del agente regulador significa que: (2 correctas)',
5881:'En esta situación, para garantizar la seguridad de los niños basta con reducir la velocidad. Esto es:'}
OPT={'мога да премина направо':'puedo seguir recto','мога да завия надясно':'puedo girar a la derecha','мога да завия наляво':'puedo girar a la izquierda','мога да завия в обратна посока':'puedo dar la vuelta','преминаването ми е забранено':'me está prohibido pasar'}
AGE={5837,5839,5841,5845,5847,5850,5857,5859,5869,5871,5873,5876,5882,5885,5888}
MET='LOS 3 GESTOS. Brazo ARRIBA: paran todos. Brazos ABAJO o en cruz: pasan los dos costados, recto o a la derecha. Brazo derecho AL FRENTE: pasa solo quien ve su hombro izquierdo. Pecho y espalda no pasan nunca. Ver Leyes → «El agente regulador: los 3 gestos y el método».'
mal=[];hechos=set()
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    p=f'data-{f}.js';t=open(p,encoding='utf8',newline='').read();i=t.index('[',t.index('='));a,n=D.raw_decode(t[i:]);ch=0
    for q in a:
        k=q['id']
        for x,y in R.get(k,[]):
            if x not in q['explain']: mal.append((k,x[:40]))
            q['explain']=q['explain'].replace(x,y);ch=1;hechos.add(k)
        if k in AGE:
            ps=q['explain'].split('\n\n');m=[z for z in ps if z.startswith('EL GESTO, EN LA LEY') or z.startswith('MÉTODO: 1) ¿brazo vertical?')]
            if len(m)!=2: mal.append((k,'párrafos',len(m)));continue
            j=ps.index(m[1]);ps[j]=MET;ps.remove(m[0]);q['explain']='\n\n'.join(ps);ch=1;hechos.add(k)
        if k in ES: q['es']=ES[k];ch=1;hechos.add(k)
        if k in (5845,5847,5850,5853):
            for o in q['a']: o['es']=OPT[o['t'].strip()]
            ch=1
    if ch and W: open(p,'w',encoding='utf8',newline='').write(t[:i]+json.dumps(a,ensure_ascii=False,separators=(',',':'))+t[i+n:])
print('cambiadas',len(hochos) if 0 else len(hechos),sorted(hechos),'REVISAR',mal)
