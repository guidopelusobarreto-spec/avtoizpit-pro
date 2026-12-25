# Reúne las imágenes que le faltan a la web y las deja en uno o varios .zip en Descargas.
# Primero las busca en el teléfono; las que no estén, las descarga. No borra ni cambia nada.
import os, sys, zipfile, urllib.request
BASE = 'https://guidopelusobarreto-spec.github.io/avtoizpit-pro/tools/faltan.txt'
DES = os.environ.get('DESCARGAS', '/storage/emulated/0/Download')
CAB = {'User-Agent': 'Mozilla/5.0'}
MAX = 20 * 1024 * 1024
def baja(u): return urllib.request.urlopen(urllib.request.Request(u, headers=CAB), timeout=30).read()
def vale(b): return b[:8] == b'\x89PNG\r\n\x1a\n' or b[:3] == b'\xff\xd8\xff'
if not os.path.isdir(DES) or not os.access(DES, os.W_OK):
    sys.exit('No puedo escribir en Descargas. Ejecuta: termux-setup-storage  y acepta el permiso.')
lista = [l.split('\t') for l in baja(os.environ.get('LISTA', BASE)).decode().split('\n') if '\t' in l]
aqui = {}
for d, _, fs in os.walk(os.path.join(DES, 'avtoizpit_offline')):
    for f in fs: aqui.setdefault(f, os.path.join(d, f))
print('Imágenes que faltan en la web:', len(lista))
z = None; num = 0; peso = MAX + 1; tel = red = 0; mal = []; hechos = []
for i, (n, u) in enumerate(lista, 1):
    b = b''
    if n in aqui:
        with open(aqui[n], 'rb') as f: b = f.read()
        if vale(b): tel += 1
        else: b = b''
    if not b:
        try:
            b = baja(u)
            if vale(b): red += 1
            else: b = b''
        except Exception: b = b''
    if not b: mal.append(n); continue
    if peso + len(b) > MAX:
        if z: z.close()
        num += 1; peso = 0; hechos.append('imagenes_%d.zip' % num)
        z = zipfile.ZipFile(os.path.join(DES, hechos[-1]), 'w', zipfile.ZIP_STORED)
    z.writestr(n, b); peso += len(b)
    if i % 50 == 0: print(i, 'de', len(lista))
if z: z.close()
print('Del teléfono:', tel, '| descargadas:', red, '| no conseguidas:', len(mal), ' '.join(mal[:15]))
print('LISTO. En Descargas:', ', '.join(hechos) or 'nada')
