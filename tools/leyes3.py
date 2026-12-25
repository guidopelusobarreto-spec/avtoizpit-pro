# 8 temas que salían solo del banco, contrastados con ЗДвП (kik-info) y ППЗДвП (mvr.bg). uso: leyes3.py [--write]
import sys
f='data-leyes2.js';s=open(f,encoding='utf8').read()
def art(i,a):
    global s
    k=s.index('{id:"%s",'%i); j=s.index('art:"Banco oficial"',k); assert j-k<120,i
    s=s[:j]+'art:"%s"'%a+s[j+len('art:"Banco oficial"'):]
for i,a in [('vuln','чл. 5, 15 y 81'),('visib','чл. 39, 70, 73, 87 y 131'),('permisos','чл. 150а y 155'),('distint','ППЗДвП чл. 18 y Наредба № 11 от 2001 г.'),
 ('multas','чл. 157, 171, 172, 175а, 182, 183, 186 y 189'),('alcohol','чл. 5, 171 y 174'),('cansancio','Banco oficial · чл. 104а (teléfono)'),('coche','Banco oficial · чл. 139 y ППЗДвП чл. 10 (neumáticos)')]: art(i,a)
L=[
('ni llevar objetos que estorben. El ciclomotor','ni llevar objetos que estorben, ni ir por zonas solo de peatones, ni soltar el manillar. El ciclomotor'),
('A incluye A1 y AM. A1 incluye AM.','A incluye A2, A1 y AM. A1 incluye AM.'),
('BE: remolque de hasta 3.500 kilos.','Con B a secas, remolque de hasta 750 kilos; uno más pesado solo si el conjunto no pasa de 4.250, y si pasa de 3.500 hace falta un examen aparte. BE: remolque de hasta 3.500 kilos.'),
('pasar de más de 50 el límite en población, y dos sanciones en un año por no ceder a peatones.','pasar de más de 50 el límite en población, y dos sanciones en un año por no ceder a peatones. Pasar de más de 50 FUERA de población: el banco dice que el permiso se pierde solo si se repite (11738); la ley actual lo quita ya la primera vez. En el examen, lo del banco.'),
('Sin puntos se pierde el derecho a conducir y se devuelve el permiso. Con alcohol, drogas, sin permiso o si te niegas al control: no sigues conduciendo, y se retiran las placas y la parte 2 de los papeles. El coche va al depósito en un máximo de 12 horas.',
 'Sin puntos se pierde el derecho a conducir y se devuelve el permiso. TRES MEDIDAS QUE EL EXAMEN MEZCLA. Una, te retiran el PERMISO por un tiempo: alcohol, drogas, negarte al control, no cumplir los requisitos médicos o psicológicos, infracción seria por desconocimiento, o conducir sin seguro. Dos, INMOVILIZAN el coche: averías, gases por encima de la norma, silenciador quitado o sin seguro. Tres, dan de BAJA la matrícula («прекратяват регистрацията»): si el dueño conduce sin permiso, bebido, drogado o se niega al control, o si deja el coche a alguien así. Entonces se retiran las placas y la parte 2 de los papeles, y el coche va al depósito en un máximo de 12 horas. Correr mucho, hacer carreras o deber una multa NO da de baja la matrícula. LA GRÚA se lleva un coche aparcado si corta el paso, crea peligro, no tiene placas, está donde una señal avisa de la grúa, o si hace falta moverlo aunque esté bien aparcado; no por cualquier mal aparcamiento. Si un agente te para: frenas con suavidad y te detienes lo más a la derecha posible.'),
('14 días: 70 por ciento."','14 días: 70 por ciento. Matrícula de baja = permiso, alcohol, drogas o negarse."'),
('Con carga en el techo se gasta más.','Con carga en el techo, ruedas flojas o acelerones se gasta más. Volante con demasiado juego: el coche no va recto. Averías con las que SÍ se puede ir hasta el taller: velocímetro, intermitentes de día y una fuga del refrigerante. Testigo de ASR siempre encendido: avería del sistema. En un local cerrado, lo peligroso son los gases de escape.'),
]
for a,b in L:
    assert s.count(a)==1,(s.count(a),a[:50]); s=s.replace(a,b)
if '--write' in sys.argv: open(f,'w',encoding='utf8').write(s)
print('ok')
