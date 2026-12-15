"""Doble hélice de ADN en «Lo que nos define» (pedido de Luis, 15-dic-2026: «una cadena de ADN que vaya girando y
bajando conforme cada parte»). Agrega el lienzo dentro de la rueda de valores, su estilo y js/adn.js.
Uso: python3 parche_adn.py <carpeta del sitio>"""
import sys
from pathlib import Path

R = Path(sys.argv[1])
p = R / 'index.html'
s = p.read_text()
if 'class="adn"' in s:
    sys.exit('ya aplicado')
a = '<div class="rueda__fija">'
assert s.count(a) == 1
s = s.replace(a, a + '\n    <canvas class="adn" aria-hidden="true"></canvas>', 1)
b = '<script src="js/sitio.js'
i = s.index(b); j = s.index('</script>', i) + len('</script>')
s = s[:j] + '\n<script src="js/adn.js?v=20261215" defer></script>' + s[j:]
p.write_text(s)
css = R / 'css' / 'vivo.css'
css.write_text(css.read_text() + '''
/* Doble hélice de ADN (js/adn.js): vive dentro del círculo de la rueda de valores, a la izquierda, donde no hay texto.
   Gira y baja con el mismo avance de scroll que la rueda; el valor activo se enciende a media altura. */
.adn{ position:absolute; z-index:0; top:7svh; height:86svh; left:calc(min(34vw, 480px) * .42 - 75px); width:150px; pointer-events:none; }
html:not(.js) .adn{ display:none; }
@media (max-width: 860px){ .adn{ left:auto; right:8px; top:6svh; height:44svh; width:96px; } }
''')
print('ok')
