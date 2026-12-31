#!/usr/bin/env python3
"""Baja fotos de referencia de Wikimedia Commons para mirar cómo es un lugar de verdad. No van al juego ni al repositorio: son para mirar.
Uso (carpeta de salida FUERA del proyecto):
  python3 -I herramientas/referencias.py buscar "hipodromo palermo"          lista las categorías que hay
  python3 -I herramientas/referencias.py bajar <carpeta> 16 "Nombre exacto de la categoría"
Después: montage <carpeta>/*.jpg -geometry 640x+4+4 -tile 4x hoja.jpg  y mirarlas todas juntas."""
import json, os, sys, time, urllib.parse, urllib.request
API = 'https://commons.wikimedia.org/w/api.php?'
def pedir(u):
    for i in range(4):  # si se pide muy seguido contesta 429
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'reference-image-fetch/1.0'}), timeout=25).read()
        except Exception as e: err = e; time.sleep(2 + 2 * i)
    print('ERROR', err); return None
def api(**k): return json.loads(pedir(API + urllib.parse.urlencode({'action': 'query', 'format': 'json', **k})) or '{}').get('query', {})
if len(sys.argv) >= 3 and sys.argv[1] == 'buscar':
    for c in api(list='search', srsearch=sys.argv[2], srnamespace=14, srlimit=15).get('search', []): print(c['title'])
elif len(sys.argv) == 5 and sys.argv[1] == 'bajar':
    out, n, cat = sys.argv[2], int(sys.argv[3]), sys.argv[4].removeprefix('Category:'); os.makedirs(out, exist_ok=True)
    for i, p in enumerate(api(generator='categorymembers', gcmtitle='Category:' + cat, gcmtype='file', gcmlimit=n, prop='imageinfo', iiprop='url', iiurlwidth=640).get('pages', {}).values()):
        b = pedir(p['imageinfo'][0]['thumburl']); time.sleep(.4)
        if b: open(f'{out}/{i:02d}.jpg', 'wb').write(b); print(i, p['title'][:80])
else: print(__doc__)
