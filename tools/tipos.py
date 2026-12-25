# -*- coding: utf-8 -*-
# Asigna a cada pregunta UN tipo (la regla que la resuelve). Genera data-tipos.js. Uso: python3 tools/tipos.py [--write]
import json,re,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); dec=json.JSONDecoder(); Q={}
for f in ['ranked','traps','pts3','multi','mrest1','mrest2','mrest3','vids']:
    s=open(f'data-{f}.js',encoding='utf8').read(); a,_=dec.raw_decode(s[re.search(r'\[\s*\{',s).start():])
    for q in a: Q.setdefault(q['id'],q)
# id: (título, ley que lo explica, regla corta, preguntas)
T={
'peligro':("Señales de peligro","sen","Triángulo con borde rojo: avisa de lo que viene. No prohíbe nada.","5222 5227 5242 5243 5245 5246 5248-5250 5252-5261 5263-5272 5278 5280 5282 5286 5288-5290 5291-5293 5285 5287 5166 5167 5169 5171 5194 5196-5198 5200 5207 5210 5213 5215 5217 5233 5936 5939 5941 5943 5946 5947 5953-5956 6033 6034 6282 9822 11604-11606 6073"),
'prohib':("Señales de prohibición","sen","Círculo con borde rojo: prohíbe. Mira el dibujo y la cifra.","5962-5967 5970-5991 6167-6183 6284 6285 11867 11868 12076-12078 6306 11869 6455 11863 5542 5543 5544 5546 5548 5549 11682 11680"),
'informa':("Señales de obligación e información","sen","Círculo azul: obliga. Cuadrado azul: informa.","5159 5164 5165 11601-11603 5235 5237 5239 5283 5284 5334 5617 5957 5958 5960 5961 6185-6199 6201 6202 6206 6208 6210 6211 6214-6216 6237 6485 8283 9841 9842 9848 11583 11609 11618 11681 11683 12079 6438 6449 6586 6587 6594 6675 6707 11821 11585 11870"),
'placas':("Placas y hasta dónde vale la señal","placas","La placa cambia la señal: a quién, cuándo, a qué distancia o hasta dónde.","6218 6220 6224 6225 6238 6239 6241 6244 6246 6248 6249 6253 6255 6257 6258 6260 6263 6272 6275 6276 6278 6280 6281 6287 6288 6291 6293 6295-6297 6300 6302 6303 6710 11885-11889 5294-5296 11590"),
'marcas':("Marcas viales y señales temporales","marcas","Línea continua entre carriles: no se cruza. Lo temporal gana a lo permanente.","6307-6317 6320-6326 6328 6330 6459 11610"),
'agente':("El agente regulador","kregulador","Pecho o espalda: parado. Costado: pasas.","5834 5837 5839 5841 5845 5847 5850 5853 5857 5859 5867 5869 5871 5873 5876 5882 5885 5888 5894 5896 5948 5949 6476 6479 6483 6612 6668 6673 6674 6065 9851"),
'semaforo':("El semáforo","sem","Solo el verde autoriza. Rojo con ámbar sigue siendo rojo.","5891 5895 5900 5902 5906 5908 5912 5914 5915 5918 5922 5923 5925 5928 5930 5932-5934 5878 5884 5890 6100 6404 6432 6435 6443 6581-6583 11584 5916"),
'jerarquia':("Quién manda: agente, semáforo o señal","jer","Agente > señal portátil > semáforo > señales fijas > marcas > regla de la derecha.","5924 5926 5927 5929 5931 5935 5938 5940 5942 5944 5945 5950 5952 6606-6608 11484"),
'cruce':("Prioridad en cruces","orden","Sin señales pasa el de la derecha. Con señales, la vía con prioridad. Quien gira a la izquierda cede al de frente.","6234 6266-6271 6273 6277 6279 6283 6286 6290 6292 6299 6301 6460 6506 6508 6511-6516 6518-6550 6552-6578 6588-6593 6595-6599 6679 6680 6702 7962-7967 5330 6602-6605 6465 6467 6469 6471 6716 12055 12057 6378"),
'tranvia':("Tranvía y paradas de bus","tranvia","El tranvía pasa primero. Si para sin isleta, tú paras detrás.","6334 5579 5583 5584 5586 5587 5588 5589 5593 5595-5598 5601 5603 5606 5615 11623 6335-6337 6340 6343-6346 6348 6350 6352 6356 6447 6448 6497 12011 12065 12066 12056 12064"),
'peatones':("Peatones","a119","En el paso de peatones se cede siempre. Al girar, también.","5277 5824 5848 6030 6031 6035 6066-6068 6252 6254 6259 6261 6327 6699 6701 9829 9852-9856 13509 5913"),
'ninos':("Niños cerca de la vía","a117","Con niños cerca: reduces y estás listo para parar. Con una sola cosa no basta.","5383 5851 6027-6029 6032 6693 5881 5883 5886 5889 5892 5893 5897 5904 5905 8262 12020 12023"),
'dosruedas':("Bicis, motos y carros","vuln","Más distancia lateral y listo para frenar.","5541 5552 5759 5765 5768 5775 5778 5782 5787 5799 5802 5899 5901 5907 12004 12021 12022 12025 5631 5633 5635 5672 5689 5691 5694 6458 6462 8214 11871 12005 12026 12035 12028 12038 12032 12061"),
'carril':("Por qué carril circular","a15","Lo más a la derecha. En población con 2 o más carriles marcados y hasta 80 km/h, eliges.","6070-6072 6075-6077 6084 6085 6087 6090 6091 6095-6099 6446 6468 6492 6495 9835 9837-9840 11684-11688"),
'autopista':("Autopista y vía rápida","autop","Nada de parar, dar la vuelta ni ir marcha atrás. El que entra cede.","5350 5365 5367-5370 6366 5374-5378 6069 5380 5385 5390 5391 5398 5399 5402 5403 5405-5407 5409 5411-5418 5426 7792 8263 8264 8274 8276 8277 11349 11351 11354 11443 11620 11718 11719 11730"),
'velocidad':("Límites de velocidad","veloc","50 en población, 90 fuera, 120 vía rápida, 140 autopista.","5219 5792 5794-5798 5806 5808 5810 5812 5817 5819 5821 5825 5827 5830 5832 5833 6694 11689 11691-11693 11696-11699 11701 11703 11704 11706 11709 11711 11712 13554 5877 5865 5868 5870 5875 6600 11587"),
'distancia':("Distancia, frenado y adherencia","dist","2 segundos en seco. Suelo malo o más velocidad: más metros.","5187-5189 5191-5193 5836 5838 5840 5842 5844 5846 5849 5852 5854-5856 5858 5860-5864 5866 6111 6695-6697 6700"),
'adelantar':("Adelantar","adel","Solo si ves, cabes y puedes volver. Al adelantado no se le molesta.","5451 6390 6393-6399 6401-6403 6405-6421 6425-6431 6433 6434 6436 6437 6439 6442 6601 6704 6705 9831 11872 5669 6002 11998 12008 12024 12030 12033 12039 12042-12044 12050 12051"),
'girar':("Girar","man","Te colocas pegado al lado hacia el que giras.","6240 6242 6243 6245 6247"),
'vuelta':("Cambio de sentido y marcha atrás","a39","Se gira a la izquierda. Nunca en túnel, puente, paso a nivel, paso de peatones o con menos de 50 m.","5887 6358 6360 6361 6365 6368-6377 6450-6452 6454 11890"),
'avisar':("Señalizar, incorporarse y cambiar de carril","avisar","Primero aviso, luego maniobro. Avisar no da prioridad.","6037 6038 6040-6047 6049-6058 6060-6064 6219 6221 6223 6226 6227 6229-6233 6235 6305 11372 5627"),
'estrecho':("Pasos estrechos y pendientes","estrecho","El obstáculo está en su lado: cede. En cuesta pasa el que sube.","6236 6379-6384 6386-6389 11997"),
'parar':("Parar y aparcar","parar","5 m del cruce y del paso, 3 m hasta la línea continua. Parada breve no es aparcar.","5220 5221 5223 5545 5547 5550 5551 5553-5556 5558 5559 5561-5564 5566 5568-5572 5574-5577 5580-5582 5585 5590 5592 5594 5599 5600 5602 5604 5605 5607 5610-5614 5616 5618-5622 5624 5625 5628 5630 5632 5634 5636 5639-5643 5646-5653 5656 5657 7809 8284 11621 11622 11624 11629 11731 11851 11852 11873 11892-11894"),
'tren':("Paso a nivel","tren","Rojo, sonido o barrera que se mueve: no entras. Sin barreras: paras siempre.","6331-6333 6338 6339 6341 6342 6347 6349 6351 6353 6355 6359 6364 6472 11891 12058"),
'tunel':("Túnel","tunel","Luces encendidas, sin marcha atrás ni cambio de sentido. Parada larga: motor apagado.","6200 6475 6477 6478 6481 6484 6487 6493 6498 6499 6502 11347 11588 12060"),
'luces':("Luces","luces","De día, diurnas o cortas. De noche, largas a cortas a 150 m.","5663-5668 5678-5680 5682 5684-5688 6684 6708 8285 8288 11632-11635"),
'visib':("Niebla, hielo y mala visibilidad","visib","Lo del aire «reduce»; lo sólido «limita». Bajo 50 m, nada lento ni raro.","5297-5299 5312-5317 5690 5692 5693 5699 5703-5705 5707 5911 6685 6686 11874 12070"),
'averia':("Avería y triángulo","averia","Triángulo: 30 m en vía normal, 100 m en vía de más de 90 km/h.","5427 5428 5467 5468 5658 5661 5662 8280 8282 11733 11734"),
'remolcar':("Remolcar un coche averiado","remolc","Barra 2-4 m, cable 4-6 m, 40 km/h. Sin dirección, no se remolca.","5419 5423 8279 5695-5697 5700-5702 5706 5709 5711 5730 5733 5742 5745 5747 5748 5752 5754 5756 5758 5760 5763 5766 5770 5771 5774 5776 5777 5780 5783 5785 6681-6683 11626 11727 11729 11732 12081"),
'carga':("Carga, pasajeros y remolque","carga","Sobresale más de 1 m delante o detrás, o 0,2 m al lado: se señaliza.","5532 5807 5814 5993-5999 6003-6005 6007-6014 11735 11822 11853"),
'especial':("Ambulancias, policía y bomberos","especial","Luces y sirena: les dejas pasar. Sin las dos, no tienen prioridad.","5800 5803-5805 5809 5811 5813 5818 5820 5822 5823 5828 11589 11627 11628 12009 12075 12048"),
'defin':("Qué es cada cosa","defin","Participan las personas, no las máquinas. Calzada = carriles.","5145-5147 5176-5178 5181 5182 5199 5201 5204 5228 5230-5232 5234 5236 5238 5241 5244 5247 5324 5326-5329 6706 8215 11575 11579 11580 11675 11676 11678 11848 11903 12072 12073"),
'permisos':("Permisos y categorías","permisos","B: hasta 3.500 kg y 8 plazas sin el conductor.","5184 7848 7879 8226 8227 8230 8231 8246 8247 8249 11807 11808 11810-11812 11865 11866"),
'distint':("Distintivos y medidas máximas","distint","Alto 4 m, ancho 2,55 m, largo 12 m.","5323 5381 5382 5404 5420 5513 5517 5518 5522 5523 5526 5537-5540 6690-6692 11813-11820 12074"),
'accid':("Accidentes","accid","Primero proteger el lugar, luego los heridos, luego avisar al 112.","5302 5304 5305 5308-5311 5318 5319 5321 5332 5333 5335 5336 5338-5341 5343 5344 5346 5348 5349 5351 5354 5355 5357 5358 11422 11425 11427 11429 11431 11433 11649 11650"),
'docs':("Documentos y equipo obligatorio","docs","Permiso, papeles del coche y seguro. Chaleco, triángulo, extintor y botiquín.","5536 5728 6000 6015-6021 11362 11639 11643 11736 11737"),
'multas':("Infracciones y sanciones","multas","Lo muy grave: multa y pérdida del permiso.","5429 5448 5453 5455 5456 5458 5459 5465 5466 5476 5478 5481 5485 5488 5491 5495-5499 5503 5506 8292 8294 8296 8297 8299 8300 11367 11376 11385 11387 11391 11400 11404 11407 11409 11411 11413 11415 11441 11448 11501 11503 11646 11690 11728 11738"),
'alcohol':("Alcohol, drogas y medicinas","alcohol","Contra el alcohol, solo tiempo. Empeora todo, nunca mejora nada.","5737-5741 5743 5744 5746 6112-6118 6121-6124 11638"),
'cansancio':("Cansancio, atención y vista","cansancio","Cansado: paras a descansar. De noche se ve peor.","5508 5708 5710 5712 5714-5716 6109 6110 6125-6154 11637 11641"),
'coche':("El coche: averías, testigos y ruedas","coche","Se mide en frío. Testigo rojo: paras.","5300 5431-5434 5436-5440 5442 5443 5445 5446 5450 5452 5454 5457 5462 5471 5472 5474 5477 5479 5480 5482-5484 5486 5509 5722-5727 5729 5731 5732 5734-5736 6101 6102 6155 6156 6158-6166 6687 11655-11657 11880 11881"),
'anticipar':("Vídeos: prever qué va a pasar","anticipar","Busca quién puede moverse y afloja antes.","12003 12007 12027 12029 12031 12034 12036 12037 12040 12041 12045-12047 12049 12052-12054 12059 12062 12067 12068"),
}
de={};err=[]
for k,(t,l,r,s) in T.items():
    for x in s.split():
        a,b=(x.split('-')+[x])[:2] if '-' in x else (x,x)
        for i in range(int(a),int(b)+1):
            if i not in Q:
                if a==b: err.append(('no existe',i,k))
                continue
            if i in de: err.append(('repetida',i,de[i],k)); continue
            de[i]=k
falta=[i for i in Q if i not in de]
print('asignadas',len(de),'de',len(Q)); print(err)
for i in sorted(falta): print('FALTA',i,Q[i]['es'][:110],'|',' / '.join((a['es'] or 'img')[:50] for a in Q[i]['a'] if a['ok']))
if '-l' in sys.argv:
    for k in T: print(k,sum(1 for i in de if de[i]==k))
if '--write' in sys.argv and not falta and not [e for e in err if e[0]!='x']:
    out=[{'id':k,'t':t,'ley':l,'r':r,'ids':sorted(i for i in de if de[i]==k)} for k,(t,l,r,s) in T.items()]
    open('data-tipos.js','w',encoding='utf8').write('// Tipo de cada pregunta: la regla que la resuelve. Generado por tools/tipos.py\nvar TIPOS='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\nvar TIPO_DE={};\nTIPOS.forEach(function(t){t.ids.forEach(function(i){TIPO_DE[i]=t;});});\n'); print('escrito')
