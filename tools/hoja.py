# Hojas de imágenes para revisar: hoja.py salida.jpg id:img.png ...
import sys,glob
from PIL import Image,ImageDraw
it=[x.split(':') for x in sys.argv[2:]];W,H=480,330;c=4;S=Image.new('RGB',(W*c,H*((len(it)+c-1)//c)),'white');d=ImageDraw.Draw(S)
for n,(i,f) in enumerate(it):
    im=Image.open((glob.glob('img/'+f)+glob.glob('img/'+f+'.*'))[0]).convert('RGBA');b=Image.new('RGBA',im.size,'white');b.alpha_composite(im);im=b.convert('RGB');k=min((W-8)/im.width,(H-26)/im.height,3);im=im.resize((int(im.width*k),int(im.height*k)));x,y=n%c*W,n//c*H;S.paste(im,(x+4,y+22));d.text((x+6,y+4),i,fill='red')
S.save(sys.argv[1],quality=85)
