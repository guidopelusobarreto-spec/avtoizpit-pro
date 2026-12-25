# Reglamento (ППЗДвП, mvr.bg), señales (РД-02-21-1 de 2023), semáforos (РД-02-21-2 de 2024) y marcas (Наредба 2 de 2001). uso: leyes2.py [--write]
import sys
W='--write' in sys.argv
N='Наредба № РД-02-21-1 от 2023 г. · ППЗДвП чл. 41 a 50'
F={'data-leyes.js':[
('art:"Наредба № 18"','art:"'+N+'"'),
('FIN de la limitación. Las barras cancelan; nunca significan prohibición.','FIN de la limitación. Las barras NEGRAS sobre fondo blanco cancelan lo que la señal decía.'),
('art:"ЗДвП чл. 12 · ППЗДвП чл. 31 y 33"','art:"ППЗДвП чл. 31 a 37 · Наредба № РД-02-21-2 от 2024 г."'),
('art:"ЗДвП чл. 12 / ППЗДвП чл. 31 y 33"','art:"ППЗДвП чл. 31 a 37 · Наредба № РД-02-21-2 от 2024 г."'),
('Una flecha verde abre ÚNICAMENTE la dirección que dibuja.','Una flecha verde abre ÚNICAMENTE la dirección que dibuja; si es la flecha añadida junto a un rojo o un ámbar, además pasas cediendo.'),
('manda la señal Д1.",\ncl:"Rojo+ámbar','manda la señal Д1, y si tampoco hay Д1, no se entra en ese carril.",\ncl:"Rojo+ámbar'),
('ÁMBAR INTERMITENTE (мигащ): cruce no regulado','VERDE INTERMITENTE: todavía puedes pasar, pero avisa de que el verde se acaba. ÁMBAR INTERMITENTE (мигащ): cruce no regulado'),
('Непрекъсната, continua: no se cruza ni se pisa.','Непрекъсната, continua: no se cruza ni se pisa, salvo la del BORDE de la calzada, que sí se puede cruzar.'),
],'data-leyes2.js':[
('art:"Наредба № 18"','art:"ППЗДвП чл. 44, 50 y 59 · Наредба № РД-02-21-1 от 2023 г."'),
('art:"Наредба № 2"','art:"ППЗДвП чл. 62 a 65 · Наредба № 2 от 2001 г."'),
('Una prohibición vale hasta el cruce siguiente o hasta la señal que la anula.','Una prohibición de adelantar, parar, aparcar o pasar de una velocidad vale hasta el cruce siguiente, hasta la señal que la anula o hasta donde diga la placa de longitud.'),
('La línea amarilla en zigzag marca una parada: allí solo se permite la parada breve. Las marcas temporales son de otro color y ganan a las permanentes.','La línea amarilla en zigzag marca una zona donde está prohibido aparcar; suele estar en las paradas de autobús, y allí solo se puede parar para que baje un pasajero, sin estorbar. Las marcas temporales de obra son NARANJAS y ganan a las permanentes.'),
],'data-glos.js':[
('["Наредба № 18","Наредба № 18 за сигнализация на пътищата с пътни знаци","Orden 18: señalización con señales verticales","Define','["Наредба № РД-02-21-1","Наредба № РД-02-21-1 от 2023 г. за сигнализация на пътищата с пътни знаци","Orden de 2023: señalización con señales verticales","En vigor desde el 7 de agosto de 2024; antes se citaba la Наредба № 18 de 2001. Define'),
('["Наредба № 17","Наредба № 17 за регулиране на движението със светлинни сигнали","Orden 17: regulación con semáforos","Define','["Наредба № РД-02-21-2","Наредба № РД-02-21-2 от 2024 г. за организиране на движението по пътищата с пътни светофари","Orden de 2024: regulación con semáforos","Antes se citaba la Наредба № 17 de 2001. Define'),
]}
for f,L in F.items():
    s=open(f,encoding='utf8').read()
    for a,b in L:
        if b is None: continue
        n=s.count(a); print(f,n,a[:60]) if n!=1 else None
        s=s.replace(a,b)
    if W: open(f,'w',encoding='utf8').write(s)
