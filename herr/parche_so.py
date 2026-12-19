"""Migraciones completas (pedido de Luis, 19-dic-2026: «falta englobar todo migraciones Oracle más sistema operativo»).
La sección queda en el orden de la pila: 02.1 Capa de cómputo → 02.2 Sistemas operativos (nueva) → 02.3 Bases de
datos Oracle. La migración de Solaris a Oracle Linux, que estaba perdida en la lista de cómputo, pasa a su propia
subsección con su mapa: servidor Solaris → evaluación → Oracle Linux.
Sólo se publica lo confirmado en el sitio: Solaris → Oracle Linux «sujeta a evaluación de compatibilidad» y la
misma práctica de respaldos y plan de reversión que ya se publicó para bases de datos.
Uso: python3 parche_so.py <carpeta del sitio>"""
import json, re, sys
from pathlib import Path

R = Path(sys.argv[1])
tec = (R / 'technology.html').read_text()
if 'id="migrations-os"' in tec:
    sys.exit('ya aplicado')

T = {
    'service1Description': (
        'Take the next step for your infrastructure. We migrate your compute layer and operating systems to the platform your business needs, on site or in the cloud, and we upgrade or migrate your Oracle databases.',
        'Da el siguiente paso con tu infraestructura. Migramos tu capa de cómputo y tus sistemas operativos a la plataforma que tu negocio necesita, en tu sitio o en la nube, y actualizamos o migramos tus bases de datos Oracle.'),
    'orbitTags1': ('Compute · OS · Oracle DB', 'Cómputo · SO · Oracle DB'),
    'migOsTitle': ('Operating system migration', 'Migración de sistemas operativos'),
    'migOsShort': ('Operating systems', 'Sistemas operativos'),
    'migOsText': (
        'We move your Solaris servers to Oracle Linux. We assess your applications first, test the migration and plan the cutover so your operation keeps running.',
        'Llevamos tus servidores Solaris a Oracle Linux. Primero evaluamos tus aplicativos, probamos la migración y planeamos el cambio para que tu operación siga corriendo.'),
    'osFlowKicker': ('ONE CLEAR PATH', 'UN CAMINO CLARO'),
    'osFlowTitle': ('From UNIX to a supported Linux.', 'De UNIX a un Linux con soporte.'),
    'osFlowSummary': (
        'Each migration starts by assessing the server and the applications that run on it. Only then do we move it to Oracle Linux.',
        'Cada migración empieza evaluando el servidor y los aplicativos que corren en él. Sólo entonces lo pasamos a Oracle Linux.'),
    'osSource': ('Solaris', 'Solaris'),
    'osSourceDetail': ('Your current server', 'Tu servidor actual'),
    'osTarget': ('Oracle Linux', 'Oracle Linux'),
    'osTargetDetail': ('Supported platform', 'Plataforma con soporte'),
    'osScope': ('Operating system migration capabilities', 'Alcance de la migración de sistemas operativos'),
    'osItemApps': ('Compatibility assessment of the applications that run on the server',
                   'Evaluación de compatibilidad de los aplicativos que corren en el servidor'),
}
en = lambda k: T[k][0]

ini = tec.index('<section class="seccion seccion--alt svc" id="migrations"')
fin = tec.index('</section>', ini) + len('</section>')
sec = tec[ini:fin]

# ---------------------------------------------------------------- Solaris → Oracle Linux sale de la lista de cómputo
item5 = re.search(r'<li class="con-ico revela"[^>]*>(?:(?!</li>).)*data-i18n="service1Item5".*?</li>', sec, re.S).group(0)
sec = sec.replace(item5, '', 1)
backup = re.search(r'<li class="con-ico revela"[^>]*>(?:(?!</li>).)*data-i18n="dbItemBackup".*?</li>', sec, re.S).group(0)
apps = re.search(r'<li class="con-ico revela"[^>]*>(?:(?!</li>).)*data-i18n="dbItemApps".*?</li>', sec, re.S).group(0)
d = lambda html, ms: re.sub(r'style="--d:\d+ms"', f'style="--d:{ms}ms"', html, 1)
lista_os = (d(item5, 0) + d(apps.replace('data-i18n="dbItemApps">', 'data-i18n="osItemApps">', 1)
                             .replace(re.search(r'data-i18n="dbItemApps">([^<]*)<', apps).group(1), en('osItemApps'), 1), 70)
            + d(backup, 140))
# la lista de cómputo se queda con 5: reacomoda los retrasos de la animación
comp = re.search(r'(<div class="subsvc" id="migrations-compute">.*?<ul class="rejilla rejilla--3">)(.*?)(</ul>)', sec, re.S)
lis = re.findall(r'<li class="con-ico revela".*?</li>', comp.group(2), re.S)
sec = sec.replace(comp.group(2), ''.join(d(x, (k % 3) * 70) for k, x in enumerate(lis)), 1)

# ---------------------------------------------------------------- mapa: Solaris → evaluación → Oracle Linux
DEFS = ('<linearGradient id="so-metal" x1="20" y1="10" x2="100" y2="104" gradientUnits="userSpaceOnUse">'
        '<stop stop-color="#245674"/><stop offset="1" stop-color="#071b31"/></linearGradient>')


def servidor(tapa, insignia_trazo, insignia):
    return (f'<rect x="24" y="9" width="62" height="93" rx="6" fill="url(#so-metal)" stroke="{tapa}" stroke-width="2.2"/>'
            '<g fill="#0a263b" stroke="#65d8ee" stroke-width="1.8"><rect x="32" y="19" width="46" height="18" rx="3"/>'
            '<rect x="32" y="44" width="46" height="18" rx="3"/><rect x="32" y="69" width="46" height="18" rx="3"/></g>'
            '<g fill="#53f4c2"><circle cx="40" cy="28" r="2.8"/><circle cx="40" cy="53" r="2.8"/><circle cx="40" cy="78" r="2.8"/></g>'
            '<path d="M49 25h20m-20 6h20M49 50h20m-20 6h20M49 75h20m-20 6h20" fill="none" stroke="#84cfe4" stroke-width="2" stroke-linecap="round"/>'
            f'<circle cx="92" cy="82" r="16" fill="#0a263b" stroke="{insignia_trazo}" stroke-width="2.4"/>'
            f'<path d="{insignia}" fill="none" stroke="{insignia_trazo}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>')


SIMBOLOS = {
    'so-ico-0': servidor('#72dbf3', '#65d8ee', 'M92 73v9l6 4'),                 # el servidor de hoy (reloj)
    'so-ico-2': servidor('#53f4c2', '#53f4c2', 'M92 91V73m-7 7 7-7 7 7'),       # el mismo, ya en Linux (flecha)
}
# la evaluación reusa el ícono del mapa de bases de datos (#bd-ico-1): es el mismo paso
NODOS = [('so-ico-0', 'osSource', 'osSourceDetail'), ('bd-ico-1', 'dbAssess', 'dbAssessDetail'), ('so-ico-2', 'osTarget', 'osTargetDetail')]
W, H = 130, 119
ESP = {'dbAssess': 'Assessment', 'dbAssessDetail': 'Compatibility · Testing', 'dbPathAssess': 'ASSESS', 'dbPathMigrate': 'MIGRATE'}
txt = lambda k: T[k][0] if k in T else ESP[k]


def nodo(k, cx, top):
    cy = top + H / 2
    s, t, dd = NODOS[k]
    return (f'<g class="mig-nodo" style="--k:{k}">'
            f'<circle class="mig-halo" cx="{cx}" cy="{cy:.1f}" r="74"/>'
            f'<circle class="mig-onda" cx="{cx}" cy="{cy:.1f}" r="70"/>'
            f'<use class="mig-ico" href="#{s}" x="{cx - W / 2:.1f}" y="{top}" width="{W}" height="{H}"/>'
            f'<text class="mig-t" x="{cx}" y="{top + H + 34}" text-anchor="middle" data-i18n="{t}">{txt(t)}</text>'
            f'<text class="mig-d" x="{cx}" y="{top + H + 58}" text-anchor="middle" data-i18n="{dd}">{txt(dd)}</text></g>')


def paquete(ruta, dur, inicio):
    anim = ('<animateMotion dur="{d}s" begin="{i:.2f}s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" '
            'calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#{r}"/></animateMotion>')
    return (f'<circle class="mig-paq" r="6">' + anim.format(d=dur, i=inicio - dur, r=ruta) + '</circle>'
            f'<circle class="mig-brillo" r="15">' + anim.format(d=dur, i=inicio - dur + .14, r=ruta) + '</circle>')


def etiqueta(clave, x, y, ancla='middle'):
    return f'<text class="mig-l" x="{x}" y="{y}" text-anchor="{ancla}" data-i18n="{clave}">{txt(clave)}</text>'


ARIA = 'Solaris → Assessment → Oracle Linux'
h = [f'<svg class="mig-mapa mig-mapa--h" viewBox="0 0 1000 270" role="img" aria-label="{ARIA}">',
     '<path id="so-h0" class="mig-via" d="M222 82 C 290 22, 360 22, 428 82"/>', etiqueta('dbPathAssess', 325, 26),
     '<path id="so-h1" class="mig-via" d="M572 82 C 640 22, 710 22, 778 82"/>', etiqueta('dbPathMigrate', 675, 26),
     paquete('so-h0', 2.4, 0), paquete('so-h1', 2.4, 1.2)]
h += [nodo(k, cx, 40) for k, cx in enumerate((150, 500, 850))]
h.append('</svg>')
v = [f'<svg class="mig-mapa mig-mapa--v" viewBox="0 0 340 770" role="img" aria-label="{ARIA}">',
     '<path id="so-v0" class="mig-via" d="M170 215 L 170 284"/>', etiqueta('dbPathAssess', 154, 254, 'end'),
     '<path id="so-v1" class="mig-via" d="M170 487 L 170 556"/>', etiqueta('dbPathMigrate', 154, 526, 'end'),
     paquete('so-v0', 1.8, 0), paquete('so-v1', 1.8, .9)]
v += [nodo(k, 170, 20 + 272 * k) for k in range(3)]
v.append('</svg>')
sprite = ('<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false">'
          f'<defs>{DEFS}</defs>' + ''.join(f'<symbol id="{i}" viewBox="0 0 120 110">{s}</symbol>' for i, s in SIMBOLOS.items()) + '</svg>')
mapa = (f'<div class="flujo-mig revela" role="group" aria-labelledby="os-map-title">\n'
        f'      <div class="migration-map-heading"><span class="migration-map-kicker" data-i18n="osFlowKicker">{en("osFlowKicker")}</span>'
        f'<h4 class="titulo-3" id="os-map-title" data-i18n="osFlowTitle">{en("osFlowTitle")}</h4>'
        f'<p class="migration-map-summary" data-i18n="osFlowSummary">{en("osFlowSummary")}</p></div>\n'
        f'      {sprite}\n      {"".join(h)}\n      {"".join(v)}\n    </div>')

sub_os = (f'<div class="subsvc" id="migrations-os">\n'
          f'    <div class="subsvc__cabeza"><div><p class="subsvc__num revela">02.2</p>'
          f'<h3 class="subsvc__titulo revela" id="migrations-os-t" data-i18n="migOsTitle">{en("migOsTitle")}</h3></div>'
          f'<p class="bajada revela" data-i18n="migOsText">{en("migOsText")}</p></div>\n'
          f'    {mapa}\n'
          f'    <p class="svc__scope" data-i18n="osScope">{en("osScope")}</p>\n'
          f'    <ul class="rejilla rejilla--3">{lista_os}</ul>\n'
          f'    </div>\n    ')
sec = sec.replace('<div class="subsvc" id="migrations-databases">', sub_os + '<div class="subsvc" id="migrations-databases">', 1)
# bases de datos pasa a 02.3, y el índice de la sección suma la nueva
sec = re.sub(r'(<div class="subsvc" id="migrations-databases">\s*<div class="subsvc__cabeza"><div><p class="subsvc__num revela">)02\.2<',
             r'\g<1>02.3<', sec, 1)
sec = sec.replace('<a href="#migrations-databases"><b>02.2</b>',
                  f'<a href="#migrations-os"><b>02.2</b><span data-i18n="migOsShort">{en("migOsShort")}</span></a>'
                  '<a href="#migrations-databases"><b>02.3</b>', 1)
sec = re.sub(r'(data-i18n="service1Description"[^>]*>)[^<]*<', lambda m: m.group(1) + en('service1Description') + '<', sec, 1)
assert sec.count('subsvc__num revela">02.3<') == 1 and 'href="#migrations-os"' in sec
tec = tec[:ini] + sec + tec[fin:]
(R / 'technology.html').write_text(tec)

ind = (R / 'index.html').read_text()
ind = re.sub(r'(<p data-i18n="service1Description">)[^<]*(</p>)', lambda m: m.group(1) + en('service1Description') + m.group(2), ind)
(R / 'index.html').write_text(ind)

js = (R / 'js' / 'i18n.js').read_text()
for k, (a_, b_) in T.items():
    bloque = f'  {json.dumps(k)}: {{\n    "en": {json.dumps(a_, ensure_ascii=False)},\n    "es": {json.dumps(b_, ensure_ascii=False)}\n  }}'
    m = re.search(rf'  "{re.escape(k)}": \{{\n    "en": .*?\n    "es": .*?\n  \}}', js)
    if m:
        js = js[:m.start()] + bloque + js[m.end():]
    else:
        cierre = js.index('\n};', js.index('const messages = {'))
        js = js[:cierre] + ',\n' + bloque + js[cierre:]
(R / 'js' / 'i18n.js').write_text(js)
print('ok')
