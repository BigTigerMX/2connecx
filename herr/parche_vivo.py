"""Conecta la capa «viva» (css/vivo.css + js/vivo.js) en las dos páginas.
Uso: python3 parche_vivo.py <carpeta del sitio>"""
import re, sys
from pathlib import Path

R = Path(sys.argv[1])
V = 'vivo-1'


def una(html, viejo, nuevo):
    assert html.count(viejo) == 1, viejo[:70]
    return html.replace(viejo, nuevo)


for nombre in ('index.html', 'technology.html'):
    p = R / nombre
    h = p.read_text()
    assert 'vivo.css' not in h, 'ya estaba parchado'
    h = una(h, 'family=Sora:wght@500;600;700&', 'family=Unbounded:wght@500..800&family=Doto:wght@700..900&')
    m = re.search(r'<link rel="stylesheet" href="css/integration\.css[^"]*">', h)
    h = h[:m.end()] + f'\n<link rel="stylesheet" href="css/vivo.css?v={V}">' + h[m.end():]
    m = re.search(r'<script src="js/ecosystem\.js[^"]*"></script>', h)
    h = h[:m.end()] + f'\n<script src="js/vivo.js?v={V}"></script>' + h[m.end():]

    if nombre == 'technology.html':
        m = re.search(r'<body[^>]*>', h)
        h = h[:m.end()] + '\n<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>' + h[m.end():]
        for num, ident in enumerate(['managed-services', 'migrations', 'implementations', 'ai', 'people-process'], 1):
            m = re.search(rf'<section class="[^"]*\bsvc\b[^"]*" id="{ident}"[^>]*>', h)
            assert m, ident
            h = h[:m.end()] + f'\n  <span class="svc__gigante" aria-hidden="true">0{num}</span>' + h[m.end():]
        # teletipo bajo la bajada del encabezado
        m = re.search(r'(<p data-i18n="portfolioLead" class="bajada">.*?</p>)', h, re.S)
        h = h[:m.end()] + ('\n      <p class="teletipo" aria-hidden="true"><span class="teletipo__pre">&gt;_</span>'
                           '<span class="teletipo__txt">Managed services</span><i></i></p>') + h[m.end():]
        # brillo de los paquetes: un círculo con degradado en vez de filter:drop-shadow (que Safari recalcula
        # en cada cuadro). El segundo círculo de cada paquete era la estela; ahora es el halo.
        h = h.replace('<circle class="mig-paq estela" r="3.5">', '<circle class="mig-brillo" r="15">')
        h = h.replace('<circle class="mig-paq mig-paq--b estela" r="3.5">', '<circle class="mig-brillo mig-brillo--b" r="15">')
        h = h.replace('<circle class="mig-paq estela" r="4">', '<circle class="mig-brillo" r="19">')
        assert 'estela' not in h
        grad = ''.join(
            f'<radialGradient id="{i}"><stop offset="0" style="stop-color:var({c});stop-opacity:.75"/>'
            f'<stop offset=".38" style="stop-color:var({c});stop-opacity:.22"/><stop offset="1" style="stop-color:var({c});stop-opacity:0"/></radialGradient>'
            for i, c in (('mig-brillo', '--menta'), ('mig-brillo-b', '--cian')))
        h = una(h, '<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>',
                '<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>' + grad, ) if h.count('<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>') == 1 else \
            h.replace('<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>',
                      '<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>' + grad, 1)
    p.write_text(h)

# aparición más temprana: con 18 % de umbral, al bajar rápido en el celular las secciones se veían vacías
js = R / 'js' / 'sitio.js'
s = js.read_text()
s = una(s, "{ threshold: 0.18, rootMargin: '0px 0px -6% 0px' }", "{ threshold: 0.04, rootMargin: '0px 0px -2% 0px' }")
js.write_text(s)
print('ok')
