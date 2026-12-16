"""Pedido del 16-dic-2026 (Luis): «agrega de servidores Dell, HP». Logos de Simple Icons (sólo las formas).
Son logos que ya traen el nombre adentro, así que van solos, como IBM. Con diez marcas la rejilla es de 5×2.
Uso: python3 parche_marcas_servidores.py <carpeta del sitio>"""
import json, re, sys
from pathlib import Path

R = Path(sys.argv[1])
datos = Path(__file__).parent / 'marcas' / 'logos.json'
L = json.loads(datos.read_text())
SI = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if SI:
    for slug in ('dell', 'hp'):
        t = (SI / f'{slug}.svg').read_text()
        L[slug] = {'viewBox': re.search(r'viewBox="([^"]+)"', t).group(1), 'paths': re.findall(r'<path d="([^"]+)"', t), 'rects': [], 'polys': []}
    datos.write_text(json.dumps(L))

p = R / 'index.html'
s = p.read_text()
if 'marca--dell' in s:
    sys.exit('ya aplicado')


def svg(clave, etiqueta):
    d = L[clave]
    formas = ''.join(f'<path d="{x}"/>' for x in d['paths'])
    return f'<svg viewBox="{d["viewBox"]}" role="img" aria-label="{etiqueta}" focusable="false" fill="currentColor">{formas}</svg>'


nuevas = ''.join(f'<li class="marca marca--{c}" style="--marca:{col}">{svg(c, n)}</li>' for c, col, n in (('dell', '#007DB8', 'Dell'), ('hp', '#0096D6', 'HP')))
fin = s.index('</ul>', s.index('<ul class="marcas__lista"'))
s = s[:fin] + nuevas + s[fin:]
s = re.sub(r'css/marcas\.css\?v=[^"]+', 'css/marcas.css?v=servidores1216', s)
p.write_text(s)

mc = R / 'css' / 'marcas.css'
c = mc.read_text()
c += '''
/* diez marcas (se agregaron Dell y HP): cinco por fila en escritorio, dos en celular */
.marcas__lista { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.marca--dell svg, .marca--hp svg { height: 38px; }
@media (max-width: 900px) and (min-width: 601px) { .marcas__lista { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 600px) {
  .marcas__lista { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .marca--dell svg, .marca--hp svg { height: 30px; }
}
'''
mc.write_text(c)
print('listo')
