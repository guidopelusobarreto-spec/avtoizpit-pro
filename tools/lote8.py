# 72 de 3 puntos (5892-6237) leídas con su imagen
SEC='un semáforo de carril con dos secciones, aspa y flecha'
R={
5896:[('El costado del agente te permitiría seguir recto o girar a la derecha, y la señal te prohíbe girar a la derecha: puedes seguir recto, no girar.','El agente tiene el brazo al frente y ves su hombro izquierdo: ese gesto abre todas las direcciones. Pero la señal te prohíbe girar a la derecha: puedes seguir recto, no girar a ese lado.')],
5897:[('De frente viene un coche rojo.','Más adelante, a la derecha, hay un coche rojo de espaldas a ti.'),('es el cebo: por ahí viene un coche y los niños pueden moverse hacia ese lado.','es el cebo: invades el sentido contrario y los niños pueden moverse justo hacia ese lado.')],
5904:[('una mujer y una NIÑA cruzan la calzada de izquierda a derecha.','una mujer y una NIÑA están en mitad de la calzada, cruzando.')],
5925:[('Un paso a nivel con las barreras bajadas, el aspa de San Andrés y un semáforo del prelez.','Un paso a nivel con las barreras LEVANTADAS, el aspa de San Andrés y un semáforo de tres luces: las dos rojas apagadas y, debajo, la BLANCA encendida.')],
5929:[('LA OPCIÓN DEL GIRO A LA IZQUIERDA enuncia una regla verdadera que aquí no tiene a quién aplicarse: ningún vehículo de la preferente realiza ese giro en la escena.','LA OPCIÓN DEL GIRO A LA IZQUIERDA enuncia una regla verdadera que aquí no tiene a quién aplicarse. El azul gira a la izquierda siguiendo la preferente, pero tú le llegas de lado, no de frente. El rojo sí viene de frente a ti, pero por el ramal fino: cede él.')],
5930:[('Un pórtico sobre la calzada con semáforos de carril. Sobre uno de los carriles se ve una FLECHA VERDE hacia ABAJO.','Un pórtico sobre la calzada con '+SEC+'. El aspa está apagada y luce la FLECHA VERDE hacia ABAJO.')],
5933:[('Un pórtico sobre la calzada con semáforos de carril. Sobre el carril izquierdo se ve un ASPA ROJA (X); sobre el otro, la luz está apagada.','Un pórtico sobre una calzada de tres carriles, con '+SEC+'. Luce el ASPA ROJA (X) y la flecha está apagada. Está colocado sobre el carril CENTRAL.'),('«PROHIBIDO EL CARRIL IZQUIERDO» parece correcto en esta imagen, pero la señal no significa «el izquierdo», sino «el carril sobre el que está», sea cual sea.','«PROHIBIDO EL CARRIL IZQUIERDO» es el cebo de quien ve el aspa a la izquierda de la flecha. Son dos luces del mismo semáforo: las dos hablan del carril que tienen debajo.')],
5934:[('Un pórtico con dos paneles sobre la calzada, los dos apagados. Son «светофари за регулиране на движението по пътните ленти» — semáforos de carril (чл. 33 ППЗДвП). El rojo de estos semáforos tiene forma de dos bandas inclinadas que se cruzan (un aspa) y el verde forma de flecha hacia abajo.','Un pórtico con '+SEC+' (чл. 33 ППЗДвП). Las dos están apagadas: ni prohíbe ni permite.'),(' — ese detalle es el que decide la pregunta y por eso lo he corregido en la traducción, faltaba.',', y ese detalle decide la pregunta.')],
5935:[('tu coche girando a la izquierda con el intermitente puesto y tráfico en verde de frente.','un coche AMARILLO que gira a la izquierda con el intermitente puesto y uno AZUL que viene de frente, también con verde. El ROJO, a la izquierda, espera.')],
5948:[('EL AGENTE ESTÁ CON LOS BRAZOS BAJADOS y lo ves de frente, no de costado.','EL AGENTE ESTÁ CON LOS BRAZOS BAJADOS y te da la ESPALDA.')],
6070:[('Carretera FUERA DE POBLACIÓN con dos carriles en tu sentido. Vas por el IZQUIERDO. En el retrovisor se ve un coche ROJO detrás de ti que te hace ráfagas con las luces: quiere adelantar.','Carretera FUERA DE POBLACIÓN con dos carriles separados por una línea discontinua. Vas por el DERECHO (flecha). En los retrovisores se ve un coche ROJO con el intermitente izquierdo: te va a adelantar.'),('Si no estás adelantando a nadie, vuelves a la derecha.','Si no adelantas a nadie, te quedas a la derecha.'),('El coche del retrovisor solo hace evidente el problema.','El coche del retrovisor solo lo hace más claro.'),('«EN EL CARRIL IZQUIERDO» es la infracción que la pregunta quiere que reconozcas.','«EN EL CARRIL IZQUIERDO» le cerraría el paso al rojo, y sin adelantar a nadie es una infracción.')],
6084:[('Una carretera fuera de poblado con dos carriles en el mismo sentido, declarados por la señal de la derecha. El azul circula por el carril derecho; el rojo va por el izquierdo con el derecho libre.','Una carretera fuera de poblado con tres carriles. La señal muestra una flecha hacia abajo (sentido contrario) y dos hacia arriba (tu sentido). El azul va por el carril derecho; el rojo, por el central, con el derecho libre.')],
6090:[('y aquí la hay, a tu izquierda o a tu derecha.','y aquí la hay: el otro carril de tu sentido.')],
}
ES={
6095:'En esta situación, ¿está obligado a pasar al carril del extremo derecho si no consigue adelantar a los dos automóviles?',
6230:'En esta situación tiene prioridad el conductor:',
6072:'En una vía de doble sentido, con un carril para cada sentido, los vehículos deben circular:',
6073:'En esta situación: (2 correctas)',
}
OP={
(6230,'на червения автомобил'):'del coche rojo',(6230,'на синия автомобил'):'del coche azul',
(6072,'в средната част на пътя'):'por la parte central de la vía',
(6073,'лявата част на пътното платно е за автомобилите от насрещното движение'):'la parte izquierda de la plataforma es para los automóviles que vienen de frente',
(6073,'навлизаме в участък от пътя, в който е забранено разминаването'):'entramos en un tramo en el que está prohibido cruzarse con otros',
(5925,'светофарната уредба е в изправност'):'la instalación del semáforo funciona correctamente',
(5925,'е забранено преминаването през прелеза'):'está prohibido cruzar el paso a nivel',
(5925,'че към прелеза се приближава влак'):'que se acerca un tren al paso a nivel',
}
