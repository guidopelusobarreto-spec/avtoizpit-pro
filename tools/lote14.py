# 2 puntos con imagen, 5970 a 12079 (182 preguntas leídas con su imagen)
ES={6047:'Cuando arranca y se incorpora al tráfico desde la parte izquierda de la carretera y da señal con el brazo, el conductor del vehículo de dos ruedas señaliza con:',
6313:'En esta situación, al conductor del turismo le está permitido cruzar la línea discontinua para detenerse al otro lado de la vía. Esto es:',
9841:"¿En cuál de las señales el significado es 'Paso a la calzada del sentido contrario'?"}
OP={(6310,'забранено, освен за спиране от другата страна на пътя'):'prohibido salvo para parar al otro lado de la vía',
(6179,'разрешено влизането за ППС, на които товарът е с дължина по-голяма от означената'):'permitida la entrada de vehículos cuya carga tiene una longitud superior a la indicada',
(5983,'"Забранено е влизането на МПС с ремаркета, освен с полуремаркета или единични едноосни ремаркета"'):"'Prohibida la entrada de vehículos con remolques, excepto semirremolques o remolques simples de un eje'"}
P='la plataforma de la vía'
for i in (11575,11579,11580): OP[(i,'пътното платно')]=P
AC=[('incluye también las franjas oscuras de los lados.','incluye también las ACERAS de los lados.'),('la calzada más las franjas laterales (arcenes).','la calzada más las aceras (fuera de población, los arcenes).')]
R={i:AC for i in (11575,11579,11580)}
del P
R.update({
6409:[('la señal de FIN DE TODAS LAS PROHIBICIONES.','la señal de FIN DE LAS PROHIBICIONES puestas por señales.')],
5237:[('es el fin de todas las PROHIBICIONES, no de la prioridad','es el fin de las PROHIBICIONES puestas por señales, no de la prioridad')],
5973:[('(el coche en azul = vía rápida)','(el coche en azul = vía para automóviles)')],
5976:[('(prohibido adelantar a los camiones)','(los camiones no pueden adelantar)')],
6031:[('por delante de un taxi AMARILLO','por delante de un coche AMARILLO')],
6185:[('3) cuadrado azul con una T (calle sin salida);','3) cuadrado azul con una calle lateral, a la derecha, cortada en ROJO (esa calle no tiene salida);'),('«LA T» es una calle sin salida.','«EL CORTE ROJO» es una calle lateral sin salida.')],
6202:[('con dos carriles por sentido: en uno la flecha','con dos carriles separados por una línea discontinua: en el izquierdo la flecha'),('y en el otro hay','y en el derecho hay')],
6215:[('con un carril que se separa a la derecha y termina en una zona a CUADROS ROJOS Y BLANCOS.','en el que la calzada se curva a la IZQUIERDA y, si sigues RECTO, entras en una zona a CUADROS ROJOS Y BLANCOS.')],
6241:[('con un MARTILLO Y UNA LLAVE cruzados, TACHADOS','con DOS MARTILLOS cruzados, TACHADOS'),('EL MARTILLO Y LA LLAVE SIMBOLIZAN','LOS MARTILLOS SIMBOLIZAN')],
6278:[('un coche con las ruedas de un lado subidas a la ACERA','un coche con dos ruedas subidas a la ACERA')],
6297:[('una señal circular de PROHIBICIÓN.','la señal de DISTANCIA MÍNIMA: un círculo rojo con dos coches y una cifra en metros.'),('es el cebo: la señal no indica ninguna distancia.','es el cebo: esos metros son la separación que debes guardar con el coche de delante, no hasta dónde vale la señal (compárala con la 6182).')],
6303:[('Calle de varios carriles. Colgada de un pórtico sobre el carril IZQUIERDO,','Vía de tres carriles. Colgada sobre el carril CENTRAL,')],
6306:[('Calle de varios carriles. Sobre el carril IZQUIERDO, colgada de un pórtico,','Calle de tres carriles. Colgada sobre el carril CENTRAL,')],
6307:[('La señal de calzada resbaladiza está ahí','La señal de arcén peligroso está ahí')],
6311:[('ni para aparcar se cruza','ni para parar se cruza')],
6312:[('En la foto, el coche rojo se está cambiando de carril cruzándola, con el intermitente puesto.','En la imagen, el coche rojo, con el intermitente izquierdo, quiere cruzarla hacia el otro lado.')],
6322:[('La banda cruza toda la calle con triángulos blancos:','Una banda oscura cruza toda la calle y en tu lado lleva triángulos blancos:')],
6326:[('Los conos te cortan el paso hacia la izquierda.','Los conos cierran la parte derecha, delante de ti. Llevas el intermitente IZQUIERDO para rodearlos, porque la línea que forman no se cruza.'),('Aquí la fila es más corta y está más separada, pero no cambia nada.','Aquí la fila está delante de ti y no a un lado, pero no cambia nada.')],
9854:[('en este banco, «solo» y «siempre» suelen delatar la opción falsa.','en este banco, «solo» suele delatar la opción falsa.')],
11863:[('1) FIN DE TODAS LAS PROHIBICIONES: cancela cualquier prohibición, incluida esta;','1) FIN DE LAS PROHIBICIONES PUESTAS POR SEÑALES: cancela todas las que pusieron las señales, incluida esta (6183);')],
11869:[('Sobre un carril hay una señal','Sobre el carril CENTRAL hay una señal'),('A un lado hay una señal de velocidad máxima de 50.','En el poste de la derecha hay una señal de velocidad máxima de 50.')],
})
