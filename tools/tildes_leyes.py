# Tildes que faltaban en data-leyes.js. Cada cambio se busca con su contexto. Uso: tildes_leyes.py [--write]
import sys
p='data-leyes.js';t=open(p,encoding='utf8',newline='').read();n=0;falta=[]
L='''vías esta señalizada>vías está señalizada
que venia de frente>que venía de frente
respondes tu.>respondes tú.
el paso esta regulado>el paso está regulado
porque señalice primero>porque señalicé primero
porque llegue antes>porque llegué antes
verde esta a punto>verde está a punto
Solo continua quien>Solo continúa quien
solo continua quien>solo continúa quien
quien ya entro >quien ya entró 
ROJO MAS ÁMBAR>ROJO MÁS ÁMBAR
el grueso eres tu,>el grueso eres tú,
grueso, tu vas por el y>grueso, tú vas por él y
separacion física>separación física
gesto también esta parado>gesto también está parado
tras haberseles>tras habérseles
Si esta VERTICAL>Si está VERTICAL
se acabo el análisis>se acabó el análisis
derecho esta extendido>derecho está extendido
Si NO lo esta (>Si NO lo está (
brazo SI esta extendido>brazo SÍ está extendido
ENGAÑOS QUE MAS PUNTOS>ENGAÑOS QUE MÁS PUNTOS
hacia donde vas tu.>hacia dónde vas tú.
el escalon más alto>el escalón más alto
esa formula>esa fórmula
el contrario esta PROHIBIDO>el contrario está PROHIBIDO
el contrario SI se permite>el contrario SÍ se permite
Que este vacio>Que esté vacío
DOS O MAS carriles>DOS O MÁS carriles
ni tu porque este vacio>ni tú porque esté vacío
no eres tu.>no eres tú.
PRIMER escalon>PRIMER escalón
ambos debeis>ambos debéis
ese tercero no esta,>ese tercero no está,
una intencion,>una intención,
IR MAS ADELANTADO>IR MÁS ADELANTADO
no un titulo.>no un título.
último escalon>último escalón
mismo escalon>mismo escalón
como si lo esta con>como si lo está con
la respuesta es SI aunque>la respuesta es SÍ aunque
que tu quieres hacer>que tú quieres hacer
EL PAR QUE MAS PUNTOS>EL PAR QUE MÁS PUNTOS
la cifra esta TACHADA>la cifra está TACHADA
QUE HACER>QUÉ HACER
QUE SIGNIFICA CEDER>QUÉ SIGNIFICA CEDER
COMO LEER LAS SEÑALES>CÓMO LEER LAS SEÑALES
DONDE ME COLOCO>DÓNDE ME COLOCO
derecha que este libre>derecha que esté libre
el carril este LIBRE>el carril esté LIBRE
el cruce este desierto>el cruce esté desierto
el paso este pintado>el paso esté pintado
la acera, este marcada>la acera, esté marcada
el asfalto este liso>el asfalto esté liso
el peatón este cruzando>el peatón esté cruzando
Que este permitido>Que esté permitido
el semáforo este en verde>el semáforo esté en verde
el rojo este encendido>el rojo esté encendido
pregunta que parte>pregunta qué parte
Para saber que costado>Para saber qué costado
mira que focos>mira qué focos
no cual te llama>no cuál te llama
mira cual apunta>mira cuál apunta
«que reglas se aplican»>«qué reglas se aplican»
de que ventanilla>de qué ventanilla
agente decide quien pasa>agente decide quién pasa
brazo define quien pasa>brazo define quién pasa
decide QUIEN pasa>decide QUIÉN pasa
del trazo dice quien tiene>del trazo dice quién tiene
perpendiculares a el >perpendiculares a él 
puede circular por el.>puede circular por él.
Puede salir de el en>Puede salir de él en
y en el pueden>y en él pueden
para circular por el está>para circular por él está
Lo que si sigue>Lo que sí sigue
Actua a la vez>Actúa a la vez
rigen entre si por>rigen entre sí por
rigen entre si los>rigen entre sí los'''
for l in L.split('\n'):
    a,b=l.split('>');k=t.count(a)
    if k: t=t.replace(a,b);n+=k
    else: falta.append(a)
print('cambios',n,'no encontrados',falta)
if '--write' in sys.argv: open(p,'w',encoding='utf8',newline='').write(t)
