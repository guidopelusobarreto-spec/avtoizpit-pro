# Ampliar varias imágenes completas: zoom.py salida.jpg id:img ... (2 por fila)
import sys,glob
from PIL import Image,ImageDraw
it=[x.split(':') for x in sys.argv[2:]];W=960;im=[]
for i,f in it:
    a=Image.open((glob.glob('img/'+f)+glob.glob('img/'+f+'.*'))[0]).convert('RGB');im.append(a.resize((W,int(a.height*W/a.width)),Image.LANCZOS))
H=max(a.height for a in im)+4;S=Image.new('RGB',(W*2,H*((len(im)+1)//2)),'white');d=ImageDraw.Draw(S)
for n,a in enumerate(im): S.paste(a,(n%2*W,n//2*H));d.text((n%2*W+8,n//2*H+8),it[n][0],fill='red')
S.save(sys.argv[1],quality=85)
