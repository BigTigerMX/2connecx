"""v3: animación de inicio en las dos páginas, encabezado de Tecnología a dos columnas con la órbita a la
derecha, círculos que respiran (órbita y pilares) y fuera lo que ensuciaba (teletipo y numerales gigantes).
Uso: python3 parche_v3.py <carpeta del sitio>"""
import re, sys
from pathlib import Path

R = Path(sys.argv[1])
V = 'v3-1'


def una(t, a, b):
    assert t.count(a) == 1, (t.count(a), a[:80])
    return t.replace(a, b)


# en <head>: decide antes de pintar si hay cortina (y si es la larga o la corta). Sin JS o con «reducir
# movimiento» no hay cortina; si algo falla, la CSS la quita sola a los 6 s.
CABEZA = ('<script>(function(){var d=document.documentElement;if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;'
          'd.classList.add("intro-on");try{var k="2cx-intro:"+location.pathname;if(sessionStorage.getItem(k))d.classList.add("intro-corta");'
          'sessionStorage.setItem(k,"1")}catch(e){}})();</script>')
FRANJAS = ''.join(f'<i style="--k:{k}"></i>' for k in range(14))
PETALOS = ''.join(f'<i style="--a:{a}deg"></i>' for a in range(0, 360, 60))
CORTINA = (f'<div class="intro" aria-hidden="true"><div class="intro__franjas">{FRANJAS}</div>'
           f'<div class="intro__centro"><div class="flor">{PETALOS}</div>'
           '<img class="intro__logo" src="marca/emblema-m.webp" width="736" height="512" alt="" decoding="async">'
           '<div class="intro__barra"><i></i></div></div></div>')
RESPIRA = '<span class="respira" aria-hidden="true"><i></i><i></i><i></i></span>'

for nombre in ('index.html', 'technology.html'):
    p = R / nombre
    h = p.read_text()
    assert 'intro__franjas' not in h, 'ya estaba parchado'
    h = una(h, '<meta name="theme-color" content="#050A14">', '<meta name="theme-color" content="#050A14">\n' + CABEZA)
    h = una(h, '<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>',
            '<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>\n' + CORTINA)
    # fuera los numerales gigantes (se encimaban con los títulos)
    h = re.sub(r'\n\s*<span class="svc__gigante" aria-hidden="true">\d+</span>', '', h)
    h = h.replace(' con-gigante"', '"')
    h = re.sub(r'(css/vivo\.css|js/vivo\.js|js/aurora\.js)\?v=[a-z0-9-]+', rf'\1?v={V}', h)

    if nombre == 'index.html':
        # pilares: la órbita punteada se vuelve un círculo que respira
        n = h.count('<span class="pilar__anillo" aria-hidden="true"><i></i></span>')
        assert n == 4, n
        h = h.replace('<span class="pilar__anillo" aria-hidden="true"><i></i></span>', RESPIRA.replace('class="respira"', 'class="respira pilar__respira"'))
        # entrada del héroe coordinada con la cortina
        for sel, d in (('class="etiqueta"', 0), ('class="heroe__bajada"', 900), ('class="heroe__acciones"', 1050), ('class="heroe__emblema"', 250)):
            assert sel in h, sel
            h = h.replace(sel, sel[:-1] + f' entra" style="--d:{d}ms"', 1)

    if nombre == 'technology.html':
        h = re.sub(r'\n\s*<p class="teletipo" aria-hidden="true">.*?</p>', '', h, flags=re.S)
        # encabezado a dos columnas: texto y botones a la izquierda, la órbita del cliente a la derecha
        i = h.index('<section class="tec-heroe fusion-intro"')
        j = h.index('</section>', i) + len('</section>')
        k = h.index('<section class="ecosystem lienzo" id="services"', j)
        l = h.index('</section>', k) + len('</section>')
        heroe, orbita = h[i:j], h[k:l]
        assert h[j:k].strip() == '', repr(h[j:k][:80])
        m = re.search(r'<div class="lienzo">\s*(<nav class="migas".*?</nav>)\s*(<div class="ecosystem-heading">.*?</div>)\s*</div>\s*</section>$', heroe, re.S)
        assert m, 'héroe'
        migas, cabeza = m.group(1), m.group(2)
        cabeza = cabeza.replace('<p class="etiqueta">', '<p class="etiqueta entra" style="--d:0ms">', 1)
        cabeza = cabeza.replace('class="bajada">', 'class="bajada entra" style="--d:260ms">', 1)
        botones = ('<div class="heroe__acciones entra" style="--d:380ms">'
                   '<a class="boton boton--lleno" href="https://wa.me/525583303525" target="_blank" rel="noopener" aria-label="Contact us on WhatsApp at +52 55 8330 3525 (opens in a new tab)" data-i18n-aria-label="whatsappLabel">'
                   '<span data-i18n="portfolioCta">Let’s talk technology <span aria-hidden="true">↗</span></span></a>'
                   '<a class="boton boton--linea" href="#managed-services"><span data-i18n="viewServices">Explore our services <span aria-hidden="true">↓</span></span></a></div>')
        cabeza = cabeza[:-len('</div>')] + botones + '</div>'
        orbita = orbita.replace('<section class="ecosystem lienzo" id="services"', '<section class="ecosystem entra" style="--d:200ms" id="services"', 1)
        # cada círculo de la órbita respira
        orbita = re.sub(r'(<div class="ecosystem-node node-\d"[^>]*>)', r'\1' + RESPIRA, orbita)
        orbita = orbita.replace('<div class="ecosystem-core">', '<div class="ecosystem-core">' + RESPIRA, 1)
        assert orbita.count('class="respira"') == 4, orbita.count('class="respira"')
        nuevo = (heroe[:heroe.index('<div class="lienzo">')] + '<div class="lienzo tec-portada">\n    <div class="tec-portada__texto">\n      '
                 + migas + '\n      ' + cabeza + '\n    </div>\n    ' + orbita + '\n  </div>\n</section>')
        h = h[:i] + nuevo + h[l:]
    p.write_text(h)
print('ok')
