"""Mapa de migraciones: vuelve la animación de rutas con paquetes, pero los nodos son los iconos
que puso el cliente (servidor, hipervisor, nube, contenedores), sin cajas.
Uso: python3 parche_mig.py <carpeta del sitio>"""
import re, sys
from pathlib import Path

R = Path(sys.argv[1])


def sin_relleno_negro(frag):
    """Los iconos traían trazos de línea sin fill: el navegador los rellena de negro (la barra negra de
    la nube, los techos negros de los cubos). A cada <path> sin relleno propio ni heredado de su <g>
    se le pone fill="none"."""
    salida, pila = [], []
    for m in re.finditer(r'<(/?)(g|path)\b([^>]*?)(/?)>|[^<]+|<[^>]*>', frag):
        cierre, tag, attrs, auto = m.group(1), m.group(2), m.group(3) or '', m.group(4)
        if tag == 'g' and not cierre:
            pila.append('fill=' in attrs)
            if auto: pila.pop()
        elif tag == 'g' and cierre:
            pila.pop()
        elif tag == 'path' and not cierre and 'fill=' not in attrs and not any(pila):
            salida.append(m.group(0).replace('<path', '<path fill="none"', 1)); continue
        salida.append(m.group(0))
    return ''.join(salida)
tec = (R / 'technology.html').read_text()

ini = tec.index('<div class="flujo-mig revela"')
fin = tec.index('<p class="svc__scope"', ini)
viejo = tec[ini:fin]

# los cuatro iconos del cliente, en orden: rack, hipervisor, nube, contenedores
svgs = re.findall(r'<svg class="migration-icon[^"]*" viewBox="0 0 120 110"[^>]*>(.*?)</svg>', viejo, re.S)
assert len(svgs) == 4, len(svgs)
defs, simbolos = [], []
for k, interior in enumerate(svgs):
    for d in re.findall(r'<defs>(.*?)</defs>', interior, re.S):
        defs.append(d)
    cuerpo = re.sub(r'<defs>.*?</defs>', '', interior, flags=re.S).strip()
    cuerpo = sin_relleno_negro(cuerpo)
    simbolos.append(f'<symbol id="mig-ico-{k}" viewBox="0 0 120 110">{cuerpo}</symbol>')

# el encabezado del cliente se queda tal cual
cabeza = re.search(r'<div class="migration-map-heading">.*?</div>', viejo, re.S).group(0)

NODOS = [('flowPhysical', 'flowPhysicalDetail'), ('flowVirtual', 'flowVirtualDetail'),
         ('flowCloud', 'flowCloudDetail'), ('flowContainers', 'flowContainersDetail')]
EN = {'flowPhysical': 'Physical server', 'flowPhysicalDetail': 'Hardware · Compute', 'flowVirtual': 'Hypervisor',
      'flowVirtualDetail': 'Virtual machines · V2V', 'flowCloud': 'Cloud', 'flowCloudDetail': 'Connected infrastructure',
      'flowContainers': 'Containers', 'flowContainersDetail': 'Kubernetes · OpenShift',
      'flowCloudPath': 'TO CLOUD', 'flowNativePath': 'TO CONTAINERS'}
W, H = 130, 119  # proporción 120:110 de los iconos


def nodo(k, cx, top):
    cy = top + H / 2
    t, d = NODOS[k]
    return (f'<g class="mig-nodo" style="--k:{k}">'
            f'<circle class="mig-halo" cx="{cx}" cy="{cy:.1f}" r="74"/>'
            f'<circle class="mig-onda" cx="{cx}" cy="{cy:.1f}" r="70"/>'
            f'<use class="mig-ico" href="#mig-ico-{k}" x="{cx - W / 2:.1f}" y="{top}" width="{W}" height="{H}"/>'
            f'<text class="mig-t" x="{cx}" y="{top + H + 34}" text-anchor="middle" data-i18n="{t}">{EN[t]}</text>'
            f'<text class="mig-d" x="{cx}" y="{top + H + 58}" text-anchor="middle" data-i18n="{d}">{EN[d]}</text></g>')


def paquetes(ruta, dur, inicio, clase='mig-paq'):
    # un paquete con su estela: dos puntos sobre la misma ruta, el segundo un pelo atrás
    return ''.join(
        f'<circle class="{c}" r="{r}"><animateMotion dur="{dur}s" begin="{inicio + atraso:.2f}s" repeatCount="indefinite" '
        f'keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#{ruta}"/></animateMotion></circle>'
        for c, r, atraso in ((clase, 6, 0), (clase + ' estela', 3.5, .14)))


# --- horizontal (compu y tableta)
cxs, top = [110, 370, 630, 890], 70
h = [f'<svg class="mig-mapa mig-mapa--h" viewBox="0 0 1000 372" role="img" aria-label="P2V · V2V · Cloud · Kubernetes">']
rutas = [('mig-h1', 'P2V', None), ('mig-h2', None, 'flowCloudPath'), ('mig-h3', None, 'flowNativePath')]
for i, (rid, fijo, clave) in enumerate(rutas):
    a, b = cxs[i] + 68, cxs[i + 1] - 68
    m = (a + b) / 2
    h.append(f'<path id="{rid}" class="mig-via" d="M{a} 112 C {a + 38} 34, {b - 38} 34, {b} 112"/>')
    txt = fijo if fijo else EN[clave]
    attr = f' data-i18n="{clave}"' if clave else ''
    h.append(f'<text class="mig-l" x="{m}" y="36" text-anchor="middle"{attr}>{txt}</text>')
h.append(f'<path id="mig-h4" class="mig-via mig-via--larga" d="M{cxs[0]} 284 C 250 366, 490 366, {cxs[2]} 284"/>')
h += [paquetes('mig-h1', 2.4, 0), paquetes('mig-h2', 2.4, .8, 'mig-paq mig-paq--b'), paquetes('mig-h3', 2.4, 1.6),
      paquetes('mig-h4', 4.2, .4, 'mig-paq mig-paq--b')]
h += [nodo(k, cx, top) for k, cx in enumerate(cxs)]
h.append('</svg>')

# --- vertical (celular): a 390 px el horizontal queda con letra de 6 px
paso, cx = 272, 170
v = [f'<svg class="mig-mapa mig-mapa--v" viewBox="0 0 340 1035" role="img" aria-label="P2V · V2V · Cloud · Kubernetes">']
for i, (rid, fijo, clave) in enumerate(rutas):
    y0 = 20 + paso * i + H + 76
    y1 = 20 + paso * (i + 1) - 8
    v.append(f'<path id="{rid}v" class="mig-via" d="M{cx} {y0} L {cx} {y1}"/>')
    txt = fijo if fijo else EN[clave]
    attr = f' data-i18n="{clave}"' if clave else ''
    v.append(f'<text class="mig-l" x="{cx + 16}" y="{(y0 + y1) / 2 + 5:.0f}"{attr}>{txt}</text>')
v.append(f'<path id="mig-v4" class="mig-via mig-via--larga" d="M{cx + 68} 80 C 336 170, 336 540, {cx + 68} {20 + paso * 2 + 60}"/>')
v += [paquetes('mig-h1v', 1.8, 0), paquetes('mig-h2v', 1.8, .6, 'mig-paq mig-paq--b'), paquetes('mig-h3v', 1.8, 1.2),
      paquetes('mig-v4', 3.6, .3, 'mig-paq mig-paq--b')]
v += [nodo(k, cx, 20 + paso * k) for k in range(4)]
v.append('</svg>')

# los degradados de los iconos viven fuera de <symbol> y en un svg que sí se pinta (con display:none
# los navegadores no resuelven los degradados y los iconos salen vacíos)
sprite = ('<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false">'
          f'<defs>{"".join(defs)}</defs>{"".join(simbolos)}</svg>')

nuevo = (f'<div class="flujo-mig revela" role="group" aria-labelledby="migration-map-title">\n      {cabeza}\n      '
         f'{sprite}\n      ' + ''.join(h) + '\n      ' + ''.join(v) + '\n    </div>\n    ')
tec = tec[:ini] + nuevo + tec[fin:]
(R / 'technology.html').write_text(tec)

# --- CSS: se queda lo del encabezado del cliente, sale lo de las cajas
css = (R / 'css' / 'sitio.css').read_text()
a = css.index('/* Migration map:')
b = css.index('\n', css.index('@media(prefers-reduced-motion:reduce){.migration-connection'))
CSS = '''/* Mapa de migraciones: los iconos del cliente como nodos, sin cajas, unidos por rutas animadas
   con paquetes que viajan. Horizontal en compu; en celular se apila. */
.flujo-mig{margin:10px 0 50px;padding:32px;border-radius:var(--radio-2);border:1px solid var(--borde-2);background:radial-gradient(ellipse at 90% 0%,color-mix(in srgb,var(--cian) 8%,transparent),transparent 55%),var(--fondo-2)}
.migration-map-kicker{display:block;color:var(--cian);font:700 .75rem var(--f-marca);letter-spacing:.2em;margin-bottom:12px}
.flujo-mig h3{max-width:670px;margin-bottom:14px}
.migration-map-summary{max-width:66ch;color:var(--suave);font-size:.94rem;line-height:1.7;margin-bottom:18px}
.mig-sprite{position:absolute;width:0;height:0;overflow:hidden}
.mig-mapa{display:block;width:100%;height:auto;overflow:visible}
.mig-mapa--v{display:none}
.mig-via{fill:none;stroke:color-mix(in srgb,var(--cian) 45%,var(--borde-2));stroke-width:2;stroke-dasharray:6 8;animation:hormigas 1.2s linear infinite}
.mig-via--larga{stroke:var(--borde-2);animation-duration:2s}
.mig-paq{fill:var(--menta);filter:drop-shadow(0 0 6px var(--menta))}
.mig-paq--b{fill:var(--cian);filter:drop-shadow(0 0 6px var(--cian))}
.mig-paq.estela{opacity:.45;filter:none}
.mig-l{fill:var(--cian);font:700 13px var(--f-marca);letter-spacing:.16em}
.mig-l--suave{fill:var(--tenue);font-size:11px}
.mig-t{fill:var(--texto);font:700 21px var(--f-marca);letter-spacing:.01em}
.mig-d{fill:var(--suave);font:500 13px var(--f-texto)}
.mig-halo{fill:color-mix(in srgb,var(--cian) 7%,transparent)}
.mig-onda{fill:none;stroke:var(--cian);stroke-width:1.5;opacity:0;transform-box:fill-box;transform-origin:center;animation:mig-onda 2.4s ease-out infinite;animation-delay:calc(var(--k) * .8s)}
.mig-ico{transform-box:fill-box;transform-origin:center;animation:mig-flota 3.6s ease-in-out infinite alternate;animation-delay:calc(var(--k) * -.9s);filter:drop-shadow(0 6px 14px color-mix(in srgb,var(--cian) 22%,transparent))}
.mig-nodo:hover .mig-ico{animation-play-state:paused;transform:scale(1.06)}
@keyframes mig-onda{0%{transform:scale(.72);opacity:.6}100%{transform:scale(1.22);opacity:0}}
@keyframes mig-flota{from{transform:translateY(3px)}to{transform:translateY(-5px)}}
@media(max-width:640px){
  .flujo-mig{padding:25px 18px}
  .migration-map-kicker{font-size:.67rem}
  .migration-map-summary{font-size:.86rem}
  .mig-mapa--h{display:none}
  .mig-mapa--v{display:block;max-width:330px;margin:0 auto}
  .mig-t{font-size:22px}.mig-d{font-size:14px}
}
@media(prefers-reduced-motion:reduce){.mig-via,.mig-onda,.mig-ico{animation:none}.mig-onda{opacity:0}}'''
css = css[:a] + CSS + css[b:]
(R / 'css' / 'sitio.css').write_text(css)
print('ok', len(viejo), '->', len(nuevo))
