# Busca en la biblioteca de imágenes de la NASA (dominio público) y baja miniaturas para elegir.
import json, sys, urllib.request, urllib.parse, os
out = sys.argv[1]; consultas = sys.argv[2:]
res = []
for q in consultas:
    u = 'https://images-api.nasa.gov/search?' + urllib.parse.urlencode({'q': q, 'media_type': 'image'})
    d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'SiteImageResearch/1.0'}), timeout=30))
    for it in d['collection']['items'][:14]:
        m = it['data'][0]; th = (it.get('links') or [{}])[0].get('href', '')
        res.append({'q': q, 'id': m['nasa_id'], 'titulo': m.get('title', '')[:70], 'centro': m.get('center', ''), 'thumb': th})
json.dump(res, open(out, 'w'), indent=1, ensure_ascii=False)
print(len(res))
