"""Franja «Marcas con las que trabajamos» en la portada, debajo del carrusel de plataformas.
Pedido del cliente (audio 15-dic-2026, 3:18 pm): «agregar las marcas que trabajamos, que son Oracle, IBM, Red Hat,
y quisiera ya tener logos». La lista completa se confirma con Maurice; por ahora van sólo esas tres.
Logos: Oracle e IBM de Wikimedia Commons (archivos oficiales), Red Hat de Simple Icons (CC0). De los archivos
descargados sólo se tomaron las formas (herr/marcas/logos.json), nada de su código.
Van en línea para que tomen el color del tema (gris) y su color oficial al pasar el mouse.
Uso: python3 parche_marcas.py <carpeta del sitio>"""
import json, sys
from pathlib import Path

R = Path(sys.argv[1])
L = json.loads((Path(__file__).parent / 'marcas' / 'logos.json').read_text())
p = R / 'index.html'
s = p.read_text()
if 'class="marcas"' in s:
    sys.exit('ya aplicado')


def svg(clave, etiqueta, oculto=False):
    d = L[clave]
    formas = ''.join(f'<path d="{x}"/>' for x in d['paths']) + ''.join(
        '<rect ' + ' '.join(f'{k}="{v}"' for k, v in r.items()) + '/>' for r in d['rects']) + ''.join(
        f'<polygon points="{x}"/>' for x in d.get('polys', []))
    acc = 'aria-hidden="true"' if oculto else f'role="img" aria-label="{etiqueta}"'
    return f'<svg viewBox="{d["viewBox"]}" {acc} focusable="false" fill="currentColor">{formas}</svg>'


MARCAS = [
    ('oracle', '#C74634', svg('oracle', 'Oracle')),
    ('ibm', '#0F62FE', svg('ibm', 'IBM')),
    # el logo completo de Red Hat es el sombrero más el nombre: el nombre va como texto
    ('redhat', '#EE0000', svg('redhat', 'Red Hat', oculto=True) + '<span>Red Hat</span>'),
]
lista = ''.join(f'<li class="marca marca--{c}" style="--marca:{col}">{logo}</li>' for c, col, logo in MARCAS)
SECCION = f'''<section class="marcas" aria-labelledby="marcas-t">
  <div class="lienzo marcas__fila">
    <h2 class="marcas__titulo" id="marcas-t" data-i18n="brandsTitle">Brands we work with</h2>
    <ul class="marcas__lista" role="list">{lista}</ul>
  </div>
</section>
'''
ancla = s.index('</section>', s.index('<section class="platform-reel"')) + len('</section>\n')
s = s[:ancla] + SECCION + s[ancla:]
s = s.replace('<link rel="stylesheet" href="css/platform-reel.css', '<link rel="stylesheet" href="css/marcas.css?v=20261215">\n<link rel="stylesheet" href="css/platform-reel.css', 1)
p.write_text(s)

js = (R / 'js' / 'i18n.js').read_text()
if '"brandsTitle"' not in js:
    cierre = js.index('\n};', js.index('const messages = {'))
    js = js[:cierre] + ',\n  "brandsTitle": {"en": "Brands we work with", "es": "Marcas con las que trabajamos"}' + js[cierre:]
    (R / 'js' / 'i18n.js').write_text(js)

(R / 'css' / 'marcas.css').write_text('''/* Marcas con las que trabajamos: logos en el gris del tema que toman su color oficial al pasar el mouse.
   Con tres marcas es una fila; si se agregan más, la rejilla se reparte sola en varias filas. */
.marcas { padding-block: clamp(26px, 4vw, 40px); border-bottom: 1px solid var(--borde); background: color-mix(in srgb, var(--fondo-2) 60%, transparent); }
.marcas__fila { display: flex; align-items: center; gap: clamp(18px, 4vw, 56px); flex-wrap: wrap; }
.marcas__titulo {
  flex: none; display: flex; align-items: center; gap: 14px; margin: 0;
  font: 700 clamp(.8rem, 1.2vw, .95rem)/1.2 var(--f-marca); letter-spacing: .22em; text-transform: uppercase; color: var(--suave);
}
.marcas__titulo::before { content: ''; width: 30px; height: 1px; background: var(--cian); }
.marcas__lista {
  flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); align-items: center; gap: 12px;
  margin: 0; padding: 0; list-style: none;
}
.marca {
  position: relative; display: flex; align-items: center; justify-content: center; gap: 9px; height: 64px; padding: 0 18px;
  border-radius: 14px; color: var(--suave); transition: color .35s ease, background .35s ease;
}
.marca::after {   /* brillo que cruza el logo al pasar el mouse */
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0;
  background: linear-gradient(105deg, transparent 35%, color-mix(in srgb, var(--marca) 22%, transparent) 50%, transparent 65%);
  transform: translateX(-30%); transition: transform .8s cubic-bezier(.2, .8, .2, 1), opacity .3s;
}
.marca:hover { color: var(--marca); background: color-mix(in srgb, var(--marca) 7%, transparent); }
.marca:hover::after { opacity: 1; transform: translateX(30%); }
.marca svg { display: block; width: auto; }
.marca--oracle svg { height: 19px; }
.marca--ibm svg { height: 30px; }
.marca--redhat svg { height: 30px; }
.marca--redhat span { font: 700 1.28rem/1 var(--f-titulo); letter-spacing: -.02em; white-space: nowrap; }
@media (max-width: 600px) {
  .marcas__fila { flex-direction: column; align-items: flex-start; gap: 14px; }
  .marcas__lista { width: 100%; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .marca { height: 52px; padding: 0 6px; }
  .marca--oracle svg { height: 14px; }
  .marca--ibm svg, .marca--redhat svg { height: 24px; }
  .marca--redhat svg { height: 20px; }
  .marca--redhat span { font-size: .9rem; }
}
@media (prefers-reduced-motion: reduce) { .marca, .marca::after { transition: none; } }
''')
print('ok')
