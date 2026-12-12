"""La portada recibe el mismo tratamiento que Tecnología: fondo de fibras, numerales gigantes (sólo donde la
cifra es cierta: 04 conexiones, 03 servicios), anillos orbitando las fotos de los pilares y haz de luz en las
tarjetas. Uso: python3 parche_inicio.py <carpeta del sitio>"""
import re, sys
from pathlib import Path

R = Path(sys.argv[1])


def una(t, a, b):
    assert t.count(a) == 1, a[:70]
    return t.replace(a, b)


p = R / 'index.html'
h = p.read_text()
assert 'fondo-vivo' not in h, 'ya estaba parchado'
m = re.search(r'<body[^>]*>', h)
h = h[:m.end()] + '\n<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>' + h[m.end():]
for ident, num in (('pillars', '04'), ('services', '03')):
    a = f'<section class="seccion" id="{ident}"'
    h = una(h, a, f'<section class="seccion con-gigante" id="{ident}"')
    m = re.search(rf'<section class="seccion con-gigante" id="{ident}"[^>]*>', h)
    h = h[:m.end()] + f'\n  <span class="svc__gigante" aria-hidden="true">{num}</span>' + h[m.end():]
n = len(re.findall(r'<li class="pilar ', h))
h = re.sub(r'(<li class="pilar [^>]*>)', r'\1\n        <span class="pilar__anillo" aria-hidden="true"><i></i></span>', h)
assert n == 4, n
h = h.replace('css/vivo.css?v=vivo-1', 'css/vivo.css?v=vivo-2').replace('js/vivo.js?v=vivo-1', 'js/vivo.js?v=vivo-2')
p.write_text(h)

t = R / 'technology.html'
th = t.read_text().replace('css/vivo.css?v=vivo-1', 'css/vivo.css?v=vivo-2').replace('js/vivo.js?v=vivo-1', 'js/vivo.js?v=vivo-2')
t.write_text(th)

c = R / 'css' / 'vivo.css'
s = c.read_text()
# el fondo vivo ahora vale para cualquier página que lo tenga, no sólo Tecnología
s = una(s, 'body[data-page="technology"] .tec-heroe, body[data-page="technology"] .seccion{ background:transparent; }',
        '.fondo-vivo ~ main .tec-heroe, .fondo-vivo ~ main .seccion, .fondo-vivo ~ main .rueda{ background:transparent; }')
s = una(s, 'body[data-page="technology"] .seccion--alt{', '.fondo-vivo ~ main .seccion--alt{')
s = una(s, 'body[data-page="technology"] .seccion--alt .franjas i{', '.fondo-vivo ~ main .seccion--alt .franjas i{')
# haz de luz al pasar el cursor: va en ::after (el ::before de .luz es el reflector que sigue al mouse)
s = una(s, '.detalle{ position:relative; isolation:isolate; }\n.detalle::before{', '.detalle, .pilar, .servicio{ position:relative; isolation:isolate; }\n.detalle::after, .pilar::after, .servicio::after{')
s = una(s, '.detalle:hover::before{ opacity:1; animation:borde-gira 2.6s linear infinite; }',
        '.detalle:hover::after, .pilar:hover::after, .servicio:hover::after{ opacity:1; animation:borde-gira 2.6s linear infinite; }\n.pilar::after, .servicio::after{ inset:0; z-index:3; }')
s += '''
/* ---------- portada: numerales en secciones que no son de servicio */
.con-gigante{ overflow-x:clip; }
.con-gigante > .lienzo{ position:relative; z-index:1; }

/* ---------- pilares: cada foto es un nodo con su órbita (gira con transform, lo resuelve la tarjeta gráfica) */
.pilar__anillo{ position:absolute; top:12px; left:50%; width:178px; height:178px; margin-left:-89px; border-radius:50%; pointer-events:none; z-index:0;
  border:1px dashed color-mix(in srgb, var(--cian) 45%, transparent); animation:anillo-gira 22s linear infinite; }
.pilar:nth-child(even) .pilar__anillo{ animation-direction:reverse; animation-duration:26s; }
.pilar__anillo i{ position:absolute; inset:-1px; border-radius:50%; animation:anillo-gira 5s linear infinite; }
.pilar__anillo i::before{ content:''; position:absolute; top:-5px; left:50%; width:10px; height:10px; margin-left:-5px; border-radius:50%; background:var(--menta); box-shadow:0 0 14px var(--menta); }
.pilar:nth-child(2) .pilar__anillo i{ animation-duration:6.5s; } .pilar:nth-child(3) .pilar__anillo i{ animation-duration:4.4s; } .pilar:nth-child(4) .pilar__anillo i{ animation-duration:7.2s; }
.pilar__foto{ z-index:1; }
@keyframes anillo-gira{ to{ transform:rotate(360deg); } }
@media (prefers-reduced-motion: reduce){ .pilar__anillo, .pilar__anillo i{ animation:none; } }
'''
c.write_text(s)
print('ok')
