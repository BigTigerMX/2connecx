"""Carrusel de plataformas (portada): cada tarjeta pasa a ser un átomo con electrones de colores que orbitan.
Pedido del cliente (audio 15-dic-2026): «que salgan como electrones, que se muevan y que sean de diferentes
colores», y que al dar clic no se despliegue abajo (la barra de desplazamiento nativa). Sólo cambia el marcado
decorativo y los botones; los textos, las listas y las claves de i18n se quedan como las dejó el cliente.
Uso: python3 parche_carrete.py <carpeta del sitio>"""
import re, sys
from pathlib import Path

R = Path(sys.argv[1])
p = R / 'index.html'
s = p.read_text()

VIEJO = '<div class="platform-orbit__rings" aria-hidden="true"><i></i><i></i><i></i></div>'
# Órbitas: dos elipses cruzadas y una vertical, como el átomo de la marca. Los electrones no van en el SVG:
# giran con transformaciones CSS (las resuelve la tarjeta gráfica, sin recalcular nada por cuadro).
ATOMO = ('<div class="atomo" aria-hidden="true">'
         '<svg class="atomo__orbitas" viewBox="-120 -70 240 140" focusable="false">'
         '<ellipse rx="104" ry="35" transform="rotate(-20)"/><ellipse rx="104" ry="35" transform="rotate(20)"/>'
         '<ellipse rx="66" ry="34" transform="rotate(90)"/></svg>'
         '<span class="atomo__nucleo"></span>'
         '<span class="atomo__orbita atomo__orbita--1"><i><b></b><b class="atomo__e2"></b></i></span>'
         '<span class="atomo__orbita atomo__orbita--2"><i><b></b></i></span>'
         '<span class="atomo__orbita atomo__orbita--3"><i><b></b></i></span></div>')
n = s.count(VIEJO)
assert n == 8, n
s = s.replace(VIEJO, ATOMO)

FLECHA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="{d}"/></svg>'
s = s.replace('data-i18n-aria-label="reelPrevious">←</button>', 'data-i18n-aria-label="reelPrevious">' + FLECHA.format(d='M15 5l-7 7 7 7') + '</button>', 1)
s = s.replace('data-i18n-aria-label="reelNext">→</button>', 'data-i18n-aria-label="reelNext">' + FLECHA.format(d='M9 5l7 7-7 7') + '</button>', 1)
s = s.replace('<span class="platform-reel__play" aria-hidden="true">▶</span><span class="platform-reel__pause" aria-hidden="true">Ⅱ</span>',
              '<svg class="platform-reel__play" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg>'
              '<svg class="platform-reel__pause" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>', 1)
assert s.count('platform-reel__play') == 1 and 'M15 5l-7 7 7 7' in s

s = re.sub(r'css/platform-reel\.css\?v=[\w-]+', 'css/platform-reel.css?v=atomo-20261215', s)
s = re.sub(r'js/platform-reel\.js\?v=[\w-]+', 'js/platform-reel.js?v=atomo-20261215', s)
p.write_text(s)
print('ok', n)
