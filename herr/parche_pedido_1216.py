"""Pedido de Cris, nota de voz del 16-dic-2026 10:35:
1. Al voltear una tarjeta de átomo los electrones y las plataformas se seguían viendo encima del reverso.
2. Linux: agregar SUSE (también en marcas).
3. Marcas: agregar Nutanix, Broadcom («el que absorbió VMware»), Microsoft y Google; Red Hat ya estaba.
4. Nube: «GCP, Azure y OCI».
5. Un átomo más: Middleware, con JBoss y WebLogic.
Uso: python3 parche_pedido_1216.py <carpeta del sitio>"""
import json, re, sys
from pathlib import Path

R = Path(sys.argv[1])
L = json.loads((Path(__file__).parent / 'marcas' / 'logos.json').read_text())
p = R / 'index.html'
s = p.read_text()
if 'reelMiddleware' in s:
    sys.exit('ya aplicado')


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:80], s.count(a))
    s = s.replace(a, b)


# ---------------------------------------------------------------- carrusel: Linux, nube y Middleware
rep('<ul class="platform-orbit__labels" role="list"><li>RHEL</li>\n            <li>Oracle Linux</li></ul>',
    '<ul class="platform-orbit__labels" role="list"><li>RHEL</li>\n            <li>Oracle Linux</li>\n            <li>SUSE</li></ul>')
rep('<li>GCP</li>\n            <li>AWS</li></ul>', '<li>GCP</li>\n            <li>Azure</li></ul>')

ini = s.index('<li class="platform-orbit" style="--k:3">')
fin = s.index('<li class="platform-orbit" style="--k:4">')
plantilla = s[ini:fin]
assert 'reelDatabases' in plantilla
mw = plantilla.replace('style="--k:3"', 'style="--k:4"')
mw = re.sub(r'<h3 data-i18n="reelDatabases">[^<]*</h3>', '<h3 data-i18n="reelMiddleware">Middleware</h3>', mw)
mw = re.sub(r'<ul class="platform-orbit__labels" role="list">.*?</ul>',
            '<ul class="platform-orbit__labels" role="list"><li>JBoss</li>\n            <li>WebLogic</li></ul>', mw, flags=re.S)
mw = re.sub(r'<p class="platform-orbit__tema"[^>]*>[^<]*</p>', '<p class="platform-orbit__tema" data-i18n="reelMiddleware">Middleware</p>', mw)
# reverso: el único servicio del sitio que corresponde a middleware es «Servidores web y aplicativos»
mw = re.sub(r'<dl class="platform-orbit__servicios">.*?</dl>',
            '<dl class="platform-orbit__servicios"><dt data-i18n="reelManage">We manage</dt><dd><a href="technology.html#managed-services" data-i18n="service0Item7">Web servers and applications</a></dd></dl>',
            mw, flags=re.S)
# las tarjetas que siguen se recorren un lugar
cola = s[fin:]
for k in range(12, 3, -1):
    cola = cola.replace(f'<li class="platform-orbit" style="--k:{k}">', f'<li class="platform-orbit" style="--k:{k + 1}">')
s = s[:fin] + mw + cola

# ---------------------------------------------------------------- marcas
def svg(clave, etiqueta, oculto=False):
    d = L[clave]
    formas = ''.join(f'<path d="{x}"/>' for x in d['paths']) + ''.join(
        '<rect ' + ' '.join(f'{k}="{v}"' for k, v in r.items()) + '/>' for r in d['rects']) + ''.join(
        f'<polygon points="{x}"/>' for x in d.get('polys', []))
    acc = 'aria-hidden="true"' if oculto else f'role="img" aria-label="{etiqueta}"'
    return f'<svg viewBox="{d["viewBox"]}" {acc} focusable="false" fill="currentColor">{formas}</svg>'


def con_nombre(clave, nombre):   # símbolo + nombre en texto (como Red Hat)
    return svg(clave, nombre, oculto=True) + f'<span>{nombre}</span>'


MARCAS = [
    ('oracle', '#C74634', svg('oracle', 'Oracle')),
    ('microsoft', '#00A4EF', con_nombre('microsoft', 'Microsoft')),
    ('google', '#4285F4', con_nombre('googlecloud', 'Google Cloud')),
    ('ibm', '#0F62FE', svg('ibm', 'IBM')),
    ('redhat', '#EE0000', con_nombre('redhat', 'Red Hat')),
    ('suse', '#30BA78', con_nombre('suse', 'SUSE')),
    ('broadcom', '#E31837', con_nombre('broadcom', 'Broadcom')),
    ('nutanix', '#7855FA', con_nombre('nutanix', 'Nutanix')),
]
lista = ''.join(f'<li class="marca marca--{c}" style="--marca:{col}">{logo}</li>' for c, col, logo in MARCAS)
s = re.sub(r'<ul class="marcas__lista" role="list">.*?</ul>', f'<ul class="marcas__lista" role="list">{lista}</ul>', s, count=1, flags=re.S)

s = s.replace('css/marcas.css?v=20261215', 'css/marcas.css?v=pedido1216')
s = s.replace('css/platform-reel.css?v=atomo2-20261215', 'css/platform-reel.css?v=pedido1216')
s = s.replace('js/platform-reel.js?v=atomo2-20261215', 'js/platform-reel.js?v=pedido1216')
s = re.sub(r'js/i18n\.js\?v=[^"]+', 'js/i18n.js?v=pedido1216', s)
p.write_text(s)

# ---------------------------------------------------------------- i18n
js = (R / 'js' / 'i18n.js').read_text()
if '"reelMiddleware"' not in js:
    cierre = js.index('\n};', js.index('const messages = {'))
    js = js[:cierre] + ',\n  "reelMiddleware": {"en": "Middleware", "es": "Middleware"}' + js[cierre:]
    (R / 'js' / 'i18n.js').write_text(js)

# ---------------------------------------------------------------- CSS
css = R / 'css' / 'platform-reel.css'
c = css.read_text()
if 'volteada .atomo' not in c:
    c += '''
/* Al voltear: los electrones y las plataformas tienen su propia capa de animación y el navegador no los esconde
   con backface-visibility de la cara (se veían encima del texto del reverso). Se apagan mientras la tarjeta gira y
   vuelven a aparecer ya que regresó de frente. */
.platform-reel--js .platform-orbit .atomo, .platform-reel--js .platform-orbit .platform-orbit__labels { transition: opacity .3s ease .35s, visibility 0s linear .35s; }
.platform-reel--js .platform-orbit.volteada .atomo, .platform-reel--js .platform-orbit.volteada .platform-orbit__labels { opacity: 0; visibility: hidden; transition: opacity .18s ease, visibility 0s linear .18s; }
.platform-reel--js .atomo__orbita b, .platform-reel--js .platform-orbit__labels li { -webkit-backface-visibility: hidden; backface-visibility: hidden; }
'''
    css.write_text(c)

mc = R / 'css' / 'marcas.css'
c = mc.read_text()
if 'marca--microsoft' not in c:
    c += '''
/* Ocho marcas (pedido del 16-dic): cuatro por fila en escritorio, dos en celular. Las que no son sólo texto llevan
   su símbolo y el nombre escrito, como Red Hat. */
.marcas__lista { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.marca span { font: 700 1.12rem/1 var(--f-titulo); letter-spacing: -.02em; white-space: nowrap; }
.marca--microsoft svg, .marca--google svg, .marca--suse svg, .marca--broadcom svg, .marca--nutanix svg { height: 26px; }
.marca--microsoft:hover rect:nth-child(1) { fill: #F25022; }
.marca--microsoft:hover rect:nth-child(2) { fill: #7FBA00; }
.marca--microsoft:hover rect:nth-child(3) { fill: #00A4EF; }
.marca--microsoft:hover rect:nth-child(4) { fill: #FFB900; }
.marca--microsoft rect { transition: fill .35s ease; }
@media (max-width: 1100px) and (min-width: 601px) { .marcas__fila { flex-direction: column; align-items: flex-start; } .marcas__lista { width: 100%; } }
@media (max-width: 600px) {
  .marcas__lista { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .marca span { font-size: .92rem; }
  .marca--microsoft svg, .marca--google svg, .marca--suse svg, .marca--broadcom svg, .marca--nutanix svg { height: 21px; }
}
'''
    mc.write_text(c)
print('listo')
