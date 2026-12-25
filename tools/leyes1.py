# Leyes antiguas y casos contrastados con la ЗДвП vigente (kik-info, 25.12.2026). uso: leyes1.py [--write]
import sys,re
W='--write' in sys.argv
F={'data-leyes.js':[
# jerarquía: чл. 6 y 7 (ал. 4 cambió el 07.09.2025)
('Después el SEMÁFORO, que anula las señales de prioridad. Después las SEÑALES VERTICALES, que anulan las marcas viales.','Después la SEÑAL PORTÁTIL puesta sobre la calzada y el panel de mensajes que cambian: desde septiembre de 2025 mandan también sobre el semáforo (чл. 7, ал. 4). Después el SEMÁFORO, que anula las señales de prioridad. Después las SEÑALES VERTICALES fijas, que anulan las marcas viales.'),
('agente regulador, semáforo, SEÑAL PORTÁTIL o temporal, señal fija, marcas viales, reglas generales.','agente regulador, SEÑAL PORTÁTIL sobre la calzada o panel de mensajes que cambian, semáforo, señal fija, marcas viales, reglas generales.'),
('La portátil sobre trípode gana a la instalada en el poste (11610):','La portátil gana a la del poste (11610) y, desde septiembre de 2025, también al semáforo (чл. 7, ал. 4):'),
# tranvía
('Y el tranvía tiene preferencia siempre, incluso viniendo por tu izquierda.','Y el tranvía pasa antes que tú aunque venga por tu izquierda, aunque lleves el rombo amarillo (6336) y aunque tu semáforo esté en verde (6337). El agente y el semáforo en rojo mandan también sobre él.'),
# чл. 38
('Al hacerlo, cedes el paso a los vehículos que circulan en sentido contrario.','Al hacerlo, cedes el paso a los vehículos que circulan en sentido contrario. Si la calzada no es bastante ancha, puedes empezar desde otra parte, pero entonces cedes también a los que van en tu mismo sentido por tu izquierda. En un cruce no se permite dar marcha atrás para completar la vuelta.'),
# чл. 37
('cedes el paso a los vehículos que circulan en sentido contrario. En concreto a los que siguen de frente y a los que giran a la derecha.','cedes el paso a los vehículos que circulan en sentido contrario. La ley dice «насрещно движещите се» (los que vienen de frente), sin distinguir si siguen recto o giran. Al entrar en un patio, un garaje o una gasolinera cedes a los vehículos y peatones de la vía que dejas; al salir de ellos, también a los de la vía en la que entras (apartados 2 y 3).'),
# чл. 119
('el conductor de un vehículo sin raíles cede el paso a los peatones que lo están utilizando.','el conductor de un vehículo sin raíles cede el paso, reduciendo o parando, a los peatones que ya han pisado el paso, a los que están cruzando y a los que hacen señal de que van a cruzar. Si otro vehículo está parado delante del paso, pasas a una velocidad que te permita detenerte. Y al girar cedes a los peatones de la calle en la que entras.'),
# чл. 117
('debes reducir la velocidad y, si hace falta, detenerte.','debes reducir la velocidad y, si hace falta, frenar de emergencia. Lo mismo con las personas ciegas, que llevan un bastón blanco, y con las sordociegas, con un bastón blanco y rojo.'),
# чл. 15
('dos o más carriles en el mismo sentido, el número de carriles y sus direcciones señalizados, y velocidad permitida','dos o más carriles en el mismo sentido, carriles marcados con líneas o con una señal, y velocidad permitida'),
('Y recuerda que el carril izquierdo se ocupa para adelantar y se abandona al terminar: nunca es un carril de viaje.','Fuera de población y en autopista, el carril izquierdo se ocupa para adelantar y se abandona al terminar. En población, con las tres condiciones, puedes ir por él.'),
# чл. 55, 57, 58, 60
('sean tractores o camiones.','sean tractores o camiones. También cuenta como lento el que no puede pasar de treinta por la carga que lleva (§ 6 de la ley).'),
('los vehículos de más de TRES COMA CINCO toneladas y los conjuntos de más de SIETE metros de longitud total solo pueden usar el carril derecho y el contiguo. El carril de emergencia sirve únicamente para detenerse por avería.','los CAMIONES de más de TRES COMA CINCO toneladas y los conjuntos de más de SIETE metros de longitud total solo pueden usar el carril derecho y el contiguo, también para adelantar. El carril de emergencia sirve únicamente para detenerse por avería o por un problema de salud del conductor o de un pasajero. Estas reglas valen igual en vía rápida, y casi todas también en vía para automóviles.'),
('Tercera: con tres o más carriles, los vehículos de más de tres coma cinco toneladas','Tercera: con tres o más carriles, los camiones de más de tres coma cinco toneladas'),
('el carril de emergencia sirve solo para detenerse por avería, nunca para circular.','el carril de emergencia sirve solo para detenerse por avería o por un problema de salud, nunca para circular.'),
# barras
('Las barras diagonales sobre una cifra o un símbolo significan siempre «край», fin de: cancelan lo que la señal decía, no prohíben nada.','Las barras diagonales NEGRAS sobre un círculo blanco significan «край», fin de: cancelan lo que la señal decía. La barra ROJA depende de la forma: dentro de un círculo de borde rojo PROHÍBE (no girar, no aparcar); sobre un rectángulo o un círculo azul que obliga, es el fin de lo que indica.'),
('LAS BARRAS DIAGONALES sobre una cifra o un símbolo significan siempre «край», fin de: cancelan lo que la señal decía y devuelven el límite general del tramo. No significan prohibición.','LAS BARRAS DIAGONALES NEGRAS sobre una cifra o un símbolo significan «край», fin de: cancelan lo que la señal decía y devuelven el límite general del tramo. Ojo con la barra ROJA dentro de un círculo de borde rojo: esa sí prohíbe (girar, aparcar).'),
('Uno: si la cifra está TACHADA, la respuesta es «fin de», nunca «prohibido».','Uno: si una CIFRA está tachada, la respuesta es «fin de», nunca «prohibido».'),
# adelantar: чл. 43
('NO se aplica a las motocicletas de dos ruedas sin sidecar: si delante hay una moto, se puede adelantar aunque la señal esté ahí.','NO se aplica a las motos sin sidecar ni a los ciclomotores, y tampoco a los vehículos sin motor (bicis, carros): si delante va uno de ellos, se puede adelantar aunque la señal esté ahí.'),
('LA PROHIBICIÓN DE ADELANTAR y su única excepción:','LA PROHIBICIÓN DE ADELANTAR y sus excepciones:'),
('PERO no se aplica a las motocicletas de DOS RUEDAS SIN SIDECAR.','PERO no se aplica a las MOTOS SIN SIDECAR ni a los CICLOMOTORES (6396). Bicis y carros tampoco cuentan, porque no tienen motor.'),
('la prohibición NO se le aplica. Es la única excepción.','la prohibición NO se le aplica. Con un ciclomotor, igual.'),
# bucle
('LAS DOS REGLAS QUE ACTÚAN A LA VEZ, las dos literales y las dos vigentes.','LAS DOS REGLAS QUE ACTÚAN A LA VEZ, las dos vigentes.'),
('cedes a los vehículos que circulan en sentido CONTRARIO y que continúan recto o giran a la derecha.','cedes a los vehículos que circulan en sentido CONTRARIO. La ley no distingue si siguen recto o giran.'),
# carril en población
('Dentro de población, con dos o más carriles en el mismo sentido, el conductor elige el carril que le resulte más cómodo.','Dentro de población, con dos o más carriles marcados en el mismo sentido y un límite de hasta 80 kilómetros por hora, el conductor elige el carril que le resulte más cómodo.'),
('Un autocar privado no entra, y los taxis tampoco salvo que una señal lo autorice.','Un autocar privado no entra, y los taxis tampoco salvo que una señal lo autorice. (La ley añade el transporte de niños y escolares, чл. 15, ал. 6; el examen no lo pregunta).'),
# peatones
('en cuanto veas «solo» o «siempre» en una opción sobre peatones, desconfía.','en cuanto veas «solo» en una opción sobre peatones, desconfía.'),
('Si tiene que apurar por ti, no le has cedido.','Si tiene que apurar por ti, no le has cedido. Y se cede también al que acaba de pisar el paso y al que hace señal de que va a cruzar (чл. 119).'),
# pares
('5544 y 5549: mismo texto, misma señal, distinta escena. En una la parada breve está prohibida y en la otra permitida.','5544 y 5549: mismo texto y las mismas opciones, pero OTRA señal. En la 5544 hay dos barras en aspa: ni parar ni aparcar. En la 5549 hay una sola barra: se puede parar, no aparcar.'),
],
'data-tipos.js':[('Agente > semáforo > señales > marcas > regla de la derecha.','Agente > señal portátil > semáforo > señales fijas > marcas > regla de la derecha.')],
'data-leyes2.js':[('y la señal portátil puesta por obras gana a la fija.','y la señal portátil puesta sobre la calzada gana a la fija y, desde septiembre de 2025, también al semáforo.')],
'tools/tipos.py':[('Agente > semáforo > señales > marcas > regla de la derecha.','Agente > señal portátil > semáforo > señales fijas > marcas > regla de la derecha.')]}
mal=0
for f,L in F.items():
    s=open(f,encoding='utf8').read()
    for a,b in L:
        n=s.count(a)
        if n!=1: print('!!',f,n,a[:90]);mal=1
        s=s.replace(a,b)
    if f=='data-leyes.js':
        i,j=s.find('LA LECTURA QUE PODRÍA RESOLVERLO'),s.find('PARA EL EXAMEN: marca lo que dice el banco')
        if i<0 or j<i: print('!! bucle');mal=1
        s=s[:i]+'CÓMO SE ENTIENDE, y es interpretación mía, no texto de la ley: el rojo no puede salir, porque tiene al azul por su derecha; el azul tampoco, porque te tiene a ti por la suya. TÚ ERES EL ÚNICO QUE NO TIENE A NADIE POR LA DERECHA: sales tú, después el azul y después el rojo. Esa misma idea explica las cuatro preguntas del banco con este bucle, también la 6576. No he encontrado ningún texto oficial que lo diga, y el чл. 37 leído solo te haría ceder al rojo. '+s[j:]
        a='(es una observación sobre el banco, no una regla de la ley).'
        if s.count(a)!=1: print('!! obs');mal=1
        s=s.replace(a,'y, en las cuatro, ese es el que no tiene a nadie por su derecha (es una observación sobre el banco, no una regla de la ley).')
    if W and not mal: open(f,'w',encoding='utf8').write(s)
print('CON FALLOS' if mal else 'bien','escrito' if W and not mal else 'ensayo')
