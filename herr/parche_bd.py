"""Migraciones en dos subsecciones (pedido del cliente, 14-dic-2026):
  02.1 Capa de cómputo  — el mapa de siempre (servidor físico → hipervisor → nube → contenedores)
  02.2 Bases de datos Oracle — nueva: actualizar Oracle a una versión reciente o migrarla a PostgreSQL,
       con su propio mapa: Oracle actual → evaluación → (Oracle reciente | PostgreSQL).
El mapa nuevo reusa las clases .mig-* para heredar animación, modo claro, modo ligero y movimiento reducido.
Uso: python3 parche_bd.py <carpeta del sitio>"""
import json, re, sys
from pathlib import Path

R = Path(sys.argv[1])
tec = (R / 'technology.html').read_text()
if 'id="migrations-databases"' in tec:
    sys.exit('ya aplicado')

T = {
    'service1Description': (
        'Take the next step for your infrastructure. We migrate the compute layer to the platform your business needs, on site or in the cloud, and we upgrade or migrate your Oracle databases.',
        'Da el siguiente paso con tu infraestructura. Migramos la capa de cómputo a la plataforma que tu negocio necesita, en tu sitio o en la nube, y actualizamos o migramos tus bases de datos Oracle.'),
    'orbitTags1': ('Compute · Oracle DB', 'Cómputo · Oracle DB'),
    'migSubNav': ('In this section', 'En esta sección'),
    'migComputeTitle': ('Compute layer', 'Capa de cómputo'),
    'migComputeShort': ('Compute layer', 'Capa de cómputo'),
    'migComputeText': (
        'From physical servers to virtual servers and the cloud. We move your workloads to the platform your business needs, at your current site or in the cloud.',
        'De servidores físicos a servidores virtuales y a la nube. Llevamos tus cargas de trabajo a la plataforma que tu negocio necesita, en tu sitio actual o en la nube.'),
    'migComputeScope': ('Compute migration capabilities', 'Alcance de la migración de cómputo'),
    'service1Item6': ('Migration to containers (Kubernetes · OpenShift)', 'Migración a contenedores (Kubernetes · OpenShift)'),
    'migDbTitle': ('Oracle database migration', 'Migración de bases de datos Oracle'),
    'migDbShort': ('Oracle databases', 'Bases de datos Oracle'),
    'migDbText': (
        'We upgrade your Oracle databases to recent, supported versions, or migrate them to other technologies such as PostgreSQL, with a plan designed to minimize the impact on your operation.',
        'Actualizamos tus bases de datos Oracle a versiones recientes y con soporte, o las migramos a tecnologías distintas como PostgreSQL, con un plan pensado para minimizar el impacto en tu operación.'),
    'dbFlowKicker': ('TWO PATHS', 'DOS CAMINOS'),
    'dbFlowTitle': ('Upgrade it or move it: your business decides the path.', 'Actualizarla o migrarla: el camino lo decide tu negocio.'),
    'dbFlowSummary': (
        'Every project starts by assessing your current database and the applications that use it. From there, we upgrade it to a recent Oracle release or migrate it to PostgreSQL.',
        'Todo proyecto empieza evaluando tu base de datos actual y los aplicativos que la usan. De ahí la actualizamos a una versión reciente de Oracle o la migramos a PostgreSQL.'),
    'dbSource': ('Oracle database', 'Base de datos Oracle'),
    'dbSourceDetail': ('Your current version', 'Tu versión actual'),
    'dbAssess': ('Assessment', 'Evaluación'),
    'dbAssessDetail': ('Compatibility · Testing', 'Compatibilidad · Pruebas'),
    'dbOracle': ('Recent Oracle', 'Oracle reciente'),
    'dbOracleDetail': ('Supported version', 'Versión con soporte'),
    'dbPg': ('PostgreSQL', 'PostgreSQL'),
    'dbPgDetail': ('Open source', 'Código abierto'),
    'dbPathAssess': ('ASSESS', 'EVALUAR'),
    'dbPathUpgrade': ('UPGRADE', 'ACTUALIZAR'),
    'dbPathMigrate': ('MIGRATE', 'MIGRAR'),
    'dbScope': ('Database migration capabilities', 'Alcance de la migración de bases de datos'),
    'dbItemPg': ('Migration from Oracle to PostgreSQL', 'Migración de Oracle a PostgreSQL'),
    'dbItemApps': ('Compatibility assessment of the database code and the applications that use it',
                   'Evaluación de compatibilidad del código de la base de datos y de los aplicativos que la usan'),
    'dbItemBackup': ('Backups, recovery tests and a rollback plan before the cutover',
                     'Respaldos, pruebas de recuperación y plan de reversión antes del cambio'),
}
en = lambda k: T[k][0]

# ---------------------------------------------------------------- piezas de la sección actual
ini = tec.index('<section class="seccion seccion--alt svc" id="migrations"')
fin = tec.index('</section>', ini) + len('</section>')
sec = tec[ini:fin]

cabeza = re.search(r'<div class="svc__cabeza">.*?</p></div>', sec, re.S).group(0)
a = sec.index('<div class="flujo-mig revela"'); b = sec.index('<p class="svc__scope"')
mapa_comp = sec[a:b].rstrip()
# el encabezado del mapa baja un nivel: ahora vive dentro de la subsección (h2 → h3 → h4)
mapa_comp = mapa_comp.replace('<h3 class="titulo-3" id="migration-map-title" data-i18n="flowTitle">',
                              '<h4 class="titulo-3" id="migration-map-title" data-i18n="flowTitle">', 1)
mapa_comp = re.sub(r'(id="migration-map-title" data-i18n="flowTitle">[^<]*)</h3>', r'\1</h4>', mapa_comp, 1)
assert '</h4>' in mapa_comp
lista_vieja = re.search(r'<ul class="rejilla">(.*?)</ul>', sec, re.S).group(1)
items = {re.search(r'data-i18n="(service1Item\d)"', x).group(1): x
         for x in re.findall(r'<li class="con-ico revela".*?</li>', lista_vieja, re.S)}
assert len(items) == 6, items.keys()
nota = re.search(r'<p data-i18n="oracleMigrationNote" class="nota revela">.*?</p>', sec, re.S).group(0)
mitad = sec[sec.index('<div class="mitad"'):sec.rindex('</div>\n</section>')].rstrip()


def ico(ia, ib):
    return (f'<svg class="ico " viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g class="ia">{ia}</g>'
            f'<g class="ib">{ib}</g></svg>')


def li(clave, icono, d):
    return f'<li class="con-ico revela" style="--d:{d}ms">{icono}<span data-i18n="{clave}">{en(clave)}</span></li>'


def con_retraso(html, d):
    return re.sub(r'style="--d:\d+ms"', f'style="--d:{d}ms"', html, 1)


CILINDRO = '<ellipse cx="20" cy="11" rx="13" ry="5"/><path d="M7 11v24c0 3 6 5 13 5s13-2 13-5V11c0 3-6 5-13 5S7 14 7 11z"/>'
ITEM6 = li('service1Item6', ico('<path d="m24 4 10 6v12l-10 6-10-6V10z"/>',
                                '<path d="m13 22 10 6v12l-10 6-10-6V28z"/><path d="m35 22 10 6v12l-10 6-10-6V28z"/>'), 0)
# el sistema de iconos rellena .ia y .ib con degradado: todo va en formas sólidas, nada de trazos sueltos
ITEM_PG = li('dbItemPg', ico(CILINDRO, '<path d="M29 25h8v-6l10 10-10 10v-6h-8z"/>'), 70)
ITEM_APPS = li('dbItemApps', ico('<path d="M7 5h20l8 8v30H7z"/>',
                                 '<path d="M31 18a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm0 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12z"/>'
                                 '<path d="m37 37 3.5-3.5 7 7-3.5 3.5z"/>'), 0)
ITEM_BAK = li('dbItemBackup', ico(CILINDRO, '<path d="m36 21 11 4v8c0 7-5 11-11 13-6-2-11-6-11-13v-8z"/>'), 70)

comp_lista = ''.join(con_retraso(items[k], d) for k, d in
                     (('service1Item0', 0), ('service1Item1', 70), ('service1Item2', 140),
                      ('service1Item3', 0), ('service1Item5', 70))) + con_retraso(ITEM6, 140)
bd_lista = con_retraso(items['service1Item4'], 0) + ITEM_PG + ITEM_APPS + ITEM_BAK

# ---------------------------------------------------------------- mapa de bases de datos
# Iconos dibujados en el mismo lenguaje que los del cliente (metal azul, trazo cian, luces menta).
# Ni el logo de Oracle ni el elefante de PostgreSQL: son marcas registradas; el nombre va en texto.
DEFS = ('<linearGradient id="bd-metal" x1="20" y1="12" x2="100" y2="100" gradientUnits="userSpaceOnUse">'
        '<stop stop-color="#1f5878"/><stop offset="1" stop-color="#081d33"/></linearGradient>'
        '<linearGradient id="bd-metal-b" x1="20" y1="12" x2="100" y2="100" gradientUnits="userSpaceOnUse">'
        '<stop stop-color="#1b6a7e"/><stop offset="1" stop-color="#072a37"/></linearGradient>')


def cilindro(relleno, tapa):
    return (f'<path d="M24 24v58c0 6 13.4 11 30 11s30-5 30-11V24" fill="url(#{relleno})" stroke="#72dbf3" stroke-width="2.2"/>'
            '<path d="M24 43c0 6 13.4 11 30 11s30-5 30-11M24 62c0 6 13.4 11 30 11s30-5 30-11" fill="none" stroke="#4ca4c8" stroke-width="1.8"/>'
            f'<ellipse cx="54" cy="24" rx="30" ry="10" fill="#0a2b42" stroke="{tapa}" stroke-width="2.2"/>'
            '<g fill="#53f4c2"><circle cx="34" cy="50" r="2.6"/><circle cx="34" cy="69" r="2.6"/><circle cx="34" cy="88" r="2.6"/></g>'
            '<path d="M42 50h16M42 69h16M42 88h10" fill="none" stroke="#84cfe4" stroke-width="2" stroke-linecap="round"/>')


def insignia(trazo, dibujo):
    return (f'<circle cx="92" cy="82" r="16" fill="#0a263b" stroke="{trazo}" stroke-width="2.4"/>'
            f'<path d="{dibujo}" fill="none" stroke="{trazo}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>')


SIMBOLOS = [
    # 0 · Oracle actual: base de datos con reloj (la versión que ya tiene años)
    cilindro('bd-metal', '#86efef') + insignia('#65d8ee', 'M92 73v9l6 4'),
    # 1 · evaluación: lista con palomitas y lupa
    ('<rect x="22" y="16" width="56" height="82" rx="6" fill="url(#bd-metal)" stroke="#72dbf3" stroke-width="2.2"/>'
     '<rect x="38" y="9" width="24" height="13" rx="3" fill="#0a2b42" stroke="#86efef" stroke-width="2"/>'
     '<path d="M32 40l4 4 7-8M32 59l4 4 7-8M32 78l4 4 7-8" fill="none" stroke="#53f4c2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
     '<path d="M50 40h18M50 59h18M50 78h10" fill="none" stroke="#96c4e0" stroke-width="2" stroke-linecap="round"/>'
     '<circle cx="84" cy="72" r="15" fill="#0a2b42" fill-opacity=".88" stroke="#86efef" stroke-width="2.6"/>'
     '<path d="M80 66a7 7 0 0 1 9 0" fill="none" stroke="#53f4c2" stroke-width="2" stroke-linecap="round"/>'
     '<path d="M95 83l12 12" fill="none" stroke="#72dbf3" stroke-width="5.5" stroke-linecap="round"/>'),
    # 2 · Oracle reciente: la misma base, con flecha hacia arriba
    cilindro('bd-metal', '#53f4c2') + insignia('#53f4c2', 'M92 91V73m-7 7 7-7 7 7'),
    # 3 · PostgreSQL: otra base, con flechas de intercambio (cambio de motor)
    cilindro('bd-metal-b', '#86efef') + insignia('#7fe3f5', 'M83 77h17l-5-5M101 87H84l5 5'),
]
NODOS = [('dbSource', 'dbSourceDetail'), ('dbAssess', 'dbAssessDetail'), ('dbOracle', 'dbOracleDetail'), ('dbPg', 'dbPgDetail')]
W, H = 130, 119


def nodo(k, cx, top):
    cy = top + H / 2
    t, d = NODOS[k]
    return (f'<g class="mig-nodo" style="--k:{k}">'
            f'<circle class="mig-halo" cx="{cx}" cy="{cy:.1f}" r="74"/>'
            f'<circle class="mig-onda" cx="{cx}" cy="{cy:.1f}" r="70"/>'
            f'<use class="mig-ico" href="#bd-ico-{k}" x="{cx - W / 2:.1f}" y="{top}" width="{W}" height="{H}"/>'
            f'<text class="mig-t" x="{cx}" y="{top + H + 34}" text-anchor="middle" data-i18n="{t}">{en(t)}</text>'
            f'<text class="mig-d" x="{cx}" y="{top + H + 58}" text-anchor="middle" data-i18n="{d}">{en(d)}</text></g>')


def paquete(ruta, dur, inicio, b=False):
    # mismo paquete que el mapa de cómputo: punto sólido y, 0.14 s detrás, su resplandor
    c = ' mig-paq--b' if b else ''
    g = ' mig-brillo--b' if b else ''
    anim = ('<animateMotion dur="{d}s" begin="{i:.2f}s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" '
            'calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#{r}"/></animateMotion>')
    return (f'<circle class="mig-paq{c}" r="6">' + anim.format(d=dur, i=inicio - dur, r=ruta) + '</circle>'
            f'<circle class="mig-brillo{g}" r="15">' + anim.format(d=dur, i=inicio - dur + .14, r=ruta) + '</circle>')


def etiqueta(clave, x, y, ancla='middle', extra=''):
    return f'<text class="mig-l" x="{x}" y="{y}" text-anchor="{ancla}"{extra} data-i18n="{clave}">{en(clave)}</text>'


ARIA = 'Oracle → Assessment → Oracle / PostgreSQL'
# horizontal: A y B al centro, el camino se abre hacia Oracle reciente (arriba) y PostgreSQL (abajo)
A, B, C, D = (110, 135), (430, 135), (860, 20), (860, 250)
h = [f'<svg class="mig-mapa mig-mapa--h" viewBox="0 0 1000 440" role="img" aria-label="{ARIA}">',
     '<path id="bd-h0" class="mig-via" d="M182 182 C 230 112, 310 112, 358 182"/>', etiqueta('dbPathAssess', 270, 110),
     '<path id="bd-h1" class="mig-via" d="M490 146 C 580 80, 690 70, 784 82"/>', etiqueta('dbPathUpgrade', 636, 62),
     '<path id="bd-h2" class="mig-via" d="M490 243 C 580 309, 690 319, 784 307"/>', etiqueta('dbPathMigrate', 636, 348),
     # el paquete llega a la evaluación justo cuando salen los dos de los ramales: se ve que se reparte
     paquete('bd-h0', 2.4, 0), paquete('bd-h1', 2.4, 0), paquete('bd-h2', 2.4, 0, True)]
h += [nodo(k, cx, top) for k, (cx, top) in enumerate((A, B, C, D))]
h.append('</svg>')

# vertical (celular): A → B → Oracle reciente; PostgreSQL sale de B por un ramal a la derecha
v = [f'<svg class="mig-mapa mig-mapa--v" viewBox="0 0 340 1035" role="img" aria-label="{ARIA}">',
     '<path id="bd-v0" class="mig-via" d="M170 215 L 170 284"/>', etiqueta('dbPathAssess', 154, 254, 'end'),
     '<path id="bd-v1" class="mig-via" d="M170 487 L 170 556"/>', etiqueta('dbPathUpgrade', 154, 526, 'end'),
     '<path id="bd-v2" class="mig-via" d="M238 352 C 336 440, 336 800, 238 896"/>',
     etiqueta('dbPathMigrate', 322, 624, 'middle', ' transform="rotate(90 322 624)"'),
     paquete('bd-v0', 1.8, 0), paquete('bd-v1', 1.8, 0), paquete('bd-v2', 3.0, 0, True)]
v += [nodo(k, 170, 20 + 272 * k) for k in range(4)]
v.append('</svg>')

sprite = ('<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false">'
          f'<defs>{DEFS}</defs>' + ''.join(f'<symbol id="bd-ico-{k}" viewBox="0 0 120 110">{s}</symbol>'
                                         for k, s in enumerate(SIMBOLOS)) + '</svg>')
mapa_bd = (f'<div class="flujo-mig revela" role="group" aria-labelledby="db-map-title">\n'
           f'      <div class="migration-map-heading"><span class="migration-map-kicker" data-i18n="dbFlowKicker">{en("dbFlowKicker")}</span>'
           f'<h4 class="titulo-3" id="db-map-title" data-i18n="dbFlowTitle">{en("dbFlowTitle")}</h4>'
           f'<p class="migration-map-summary" data-i18n="dbFlowSummary">{en("dbFlowSummary")}</p></div>\n'
           f'      {sprite}\n      {"".join(h)}\n      {"".join(v)}\n    </div>')


def sub(id_, num, titulo, texto, mapa, scope, lista, extra='', cols=3):
    return (f'<div class="subsvc" id="{id_}">\n'
            f'    <div class="subsvc__cabeza"><div><p class="subsvc__num revela">{num}</p>'
            f'<h3 class="subsvc__titulo revela" id="{id_}-t" data-i18n="{titulo}">{en(titulo)}</h3></div>'
            f'<p class="bajada revela" data-i18n="{texto}">{en(texto)}</p></div>\n'
            f'    {mapa}\n'
            f'    <p class="svc__scope" data-i18n="{scope}">{en(scope)}</p>\n'
            f'    <ul class="rejilla rejilla--{cols}">{lista}</ul>{extra}\n'
            f'    </div>')


indice = ('<nav class="sub-indice revela" aria-label="In this section" data-i18n-aria-label="migSubNav">'
          f'<a href="#migrations-compute"><b>02.1</b><span data-i18n="migComputeShort">{en("migComputeShort")}</span></a>'
          f'<a href="#migrations-databases"><b>02.2</b><span data-i18n="migDbShort">{en("migDbShort")}</span></a></nav>')
cabeza = cabeza.replace(re.search(r'data-i18n="service1Description"[^>]*>([^<]*)<', cabeza).group(1), en('service1Description'))

nueva = f'''<section class="seccion seccion--alt svc" id="migrations" aria-labelledby="migrations-t">
  <div class="lienzo">
    {cabeza}
    {indice}
    {sub('migrations-compute', '02.1', 'migComputeTitle', 'migComputeText', mapa_comp, 'migComputeScope', comp_lista)}
    {sub('migrations-databases', '02.2', 'migDbTitle', 'migDbText', mapa_bd, 'dbScope', bd_lista, chr(10) + '    ' + nota, 2)}
    {mitad}
  </div>
</section>'''
tec = tec[:ini] + nueva + tec[fin:]
(R / 'technology.html').write_text(tec)

# la tarjeta de Migraciones de la portada comparte service1Description
ind = (R / 'index.html').read_text()
ind = re.sub(r'(<p data-i18n="service1Description">)[^<]*(</p>)', lambda m: m.group(1) + en('service1Description') + m.group(2), ind)
(R / 'index.html').write_text(ind)

# ---------------------------------------------------------------- i18n.js: actualiza y agrega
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

# ---------------------------------------------------------------- CSS
css = (R / 'css' / 'sitio.css').read_text()
css = css.replace('.flujo-mig h3{', '.flujo-mig :is(h3,h4){', 1)
css += '''
/* Migraciones en dos subsecciones (02.1 cómputo, 02.2 bases de datos Oracle) */
.sub-indice{display:flex;flex-wrap:wrap;gap:10px;margin:-14px 0 54px}
.sub-indice a{display:inline-flex;align-items:center;gap:12px;min-height:44px;padding:8px 18px 8px 14px;border-radius:999px;border:1px solid var(--borde-2);background:var(--fondo-2);color:var(--texto);font-weight:600;text-decoration:none;transition:border-color .3s,transform .3s}
.sub-indice a:hover{border-color:var(--cian);transform:translateY(-2px)}
.sub-indice b{font:700 .78rem var(--f-marca);letter-spacing:.14em;color:var(--cian)}
.subsvc{scroll-margin-top:96px}
.subsvc + .subsvc{margin-top:84px;padding-top:70px;border-top:1px solid var(--borde)}
.subsvc__cabeza{display:grid;gap:16px;margin-bottom:34px}
@media (min-width:940px){.subsvc__cabeza{grid-template-columns:1fr 1fr;align-items:end;gap:20px}}
.subsvc__cabeza .bajada{margin:0}
.subsvc__num{display:flex;align-items:center;gap:14px;font:700 .9rem var(--f-marca);letter-spacing:.24em;color:var(--cian)}
.subsvc__num::before{content:'';width:34px;height:1px;background:currentColor}
.subsvc__titulo{font-size:clamp(1.9rem,3.6vw,2.9rem);letter-spacing:-.03em;margin-top:12px}
.rejilla--3,.rejilla--2{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
@media (min-width:1000px){.rejilla--3{grid-template-columns:repeat(3,1fr)}.rejilla--2{grid-template-columns:repeat(2,1fr)}}
.subsvc .nota{margin-top:22px}
'''
(R / 'css' / 'sitio.css').write_text(css)

# los títulos nuevos suben palabra por palabra y el número se decodifica, como el resto
vj = (R / 'js' / 'vivo.js').read_text()
vj = vj.replace("$$('.svc__titulo, .fusion-intro h1, .flujo-mig h3,", "$$('.svc__titulo, .subsvc__titulo, .fusion-intro h1, .flujo-mig h3, .flujo-mig h4,", 1)
vj = vj.replace("$$('.svc__num, .etiqueta > span,", "$$('.svc__num, .subsvc__num, .etiqueta > span,", 1)
assert '.subsvc__titulo' in vj and '.subsvc__num' in vj
(R / 'js' / 'vivo.js').write_text(vj)

# caché: versión nueva de hojas y scripts compartidos
for p in [R / 'index.html', R / 'technology.html', *sorted((R / 'intranet').glob('*.html'))]:
    p.write_text(p.read_text().replace('?v=v3-3', '?v=v3-4'))
print('ok')
