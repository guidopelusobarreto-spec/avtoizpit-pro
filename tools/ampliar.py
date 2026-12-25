# Amplía la imagen de varias preguntas: ampliar.py salida.jpg id id ...
import subprocess,json,sys,glob
from PIL import Image,ImageDraw
s="const {Q}=require('./tools/leer.js');console.log(JSON.stringify(Object.fromEntries(Q.map(q=>[q.id,(q.i||'').split('/').pop()]))))"
M=json.loads(subprocess.run(['node','-e',s],capture_output=True,text=True).stdout);ids=sys.argv[2:]
S=Image.new('RGB',(1560,(len(ids)+2)//3*320),'white');d=ImageDraw.Draw(S)
for n,i in enumerate(ids):
    im=Image.open(glob.glob('img/'+M[i]+'*')[0]).convert('RGB');im=im.resize((516,int(im.height*516/im.width)),3).crop((0,0,516,300));x,y=n%3*520,n//3*320;S.paste(im,(x,y+18));d.text((x+4,y+3),i,fill='red')
S.save(sys.argv[1],quality=90)
