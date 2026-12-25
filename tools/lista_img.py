# Regenera data-img.js con las imágenes que hay en img/. Ejecutar al añadir imágenes.
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
n=sorted(f for f in os.listdir('img') if f.endswith('.png'))
open('data-img.js','w').write("// Generado por tools/lista_img.py: imágenes que están en img/\nvar IMG_PROPIAS='"+' '.join(n)+"';\n"); print(len(n))
