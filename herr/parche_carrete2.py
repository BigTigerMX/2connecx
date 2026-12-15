"""Carrusel de plataformas, versión 2 (audios del cliente, 15-dic-2026, 3:18 y 3:24 pm):
  - «que cada átomo asociado, por ejemplo VMware, sea lo que está dando vueltas»: las plataformas de cada tarjeta
    orbitan alrededor del núcleo (la categoría). Las mueve platform-reel.js; aquí sólo cambia el marcado.
  - «si te detienes y seleccionas Cloud, que aparezca una lista de servicios»: al tocar la tarjeta se voltea y
    atrás dice qué administramos, migramos e implementamos de esa tecnología, con ligas a la sección de Tecnología.
Los servicios del reverso NO son texto nuevo: reusan las claves de i18n de las listas de technology.html, así que
dicen exactamente lo mismo que la página de servicios en los dos idiomas.
Uso: python3 parche_carrete2.py <carpeta del sitio>"""
import json, re, sys
from pathlib import Path

R = Path(sys.argv[1])
p = R / 'index.html'
s = p.read_text()
js = (R / 'js' / 'i18n.js').read_text()
if 'platform-orbit__giro' in s:
    sys.exit('ya aplicado')


def en(clave):
    m = re.search(r'"' + re.escape(clave) + r'"\s*:\s*\{\s*"en"\s*:\s*("(?:[^"\\]|\\.)*")', js)
    assert m, clave
    return json.loads(m.group(1))


NUEVAS = {
    'reelServices': ('See services', 'Ver servicios'),
    'reelBack': ('Back', 'Volver'),
    'reelManage': ('We manage', 'Administramos'),
    'reelMigrate': ('We migrate', 'Migramos'),
    'reelImplement': ('We implement', 'Implementamos'),
}
ADM, MIG_C, MIG_D, IMP = 'technology.html#managed-services', 'technology.html#migrations-compute', 'technology.html#migrations-databases', 'technology.html#implementations'
# categoría (clave i18n del h3 o texto) → [(verbo, [(enlace, clave del servicio)])]
SERVICIOS = {
    'UNIX': [('reelManage', [(ADM, 'osTitle')]), ('reelMigrate', [(MIG_C, 'service1Item5')])],
    'Linux': [('reelManage', [(ADM, 'osTitle')]), ('reelMigrate', [(MIG_C, 'service1Item5')]), ('reelImplement', [(IMP, 'service2Item0')])],
    'reelCloud': [('reelManage', [(ADM, 'service0Item3')]), ('reelMigrate', [(MIG_C, 'service1Item3')])],
    'reelDatabases': [('reelManage', [(ADM, 'oracleTitle')]), ('reelMigrate', [(MIG_D, 'service1Item4'), (MIG_D, 'dbItemPg')])],
    'reelVirtualization': [('reelManage', [(ADM, 'service0Item1')]), ('reelMigrate', [(MIG_C, 'service1Item0'), (MIG_C, 'service1Item1')])],
    'reelContainers': [('reelManage', [(ADM, 'service0Item2')]), ('reelMigrate', [(MIG_C, 'service1Item6')])],
    'reelInfrastructure': [('reelManage', [(ADM, 'service0Item0'), (ADM, 'service0Item4'), (ADM, 'service0Item5')]), ('reelImplement', [(IMP, 'service2Item0')])],
    'reelCollaboration': [('reelImplement', [(IMP, 'service2Item1'), (IMP, 'service2Item2')])],
}

# órbita de las plataformas (la mueve el JS) + dos órbitas con electrones de colores (CSS)
ATOMO = ('<div class="atomo" aria-hidden="true">'
         '<svg class="atomo__orbitas" viewBox="-120 -70 240 140" focusable="false">'
         '<ellipse class="atomo__ruta" rx="86" ry="44" transform="rotate(-14)"/>'
         '<ellipse rx="106" ry="26" transform="rotate(22)"/><ellipse rx="52" ry="26" transform="rotate(90)"/></svg>'
         '<span class="atomo__nucleo"></span>'
         '<span class="atomo__orbita atomo__orbita--2"><i><b></b><b class="atomo__e2"></b></i></span>'
         '<span class="atomo__orbita atomo__orbita--3"><i><b></b><b class="atomo__e2"></b></i></span></div>')
MAS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>'

a = s.index('<ul class="platform-reel__group"'); b = s.index('</ul>\n    </div>\n  </div>\n</section>', a)
grupo = s[a:b]
tarjetas = re.findall(r'<li class="platform-orbit">(.*?)</ul>\s*</li>', grupo, re.S)
assert len(tarjetas) == 8, len(tarjetas)
nuevas = []
for k, t in enumerate(tarjetas):
    h3 = re.search(r'<h3( data-i18n="([^"]+)")?>([^<]+)</h3>', t)
    clave = h3.group(2) or h3.group(3)
    etiquetas = re.search(r'<ul class="platform-orbit__labels" role="list">(.*)$', t, re.S).group(1).strip()
    titulo_dorso = f'<p class="platform-orbit__tema"{h3.group(1) or ""}>{h3.group(3)}</p>'
    grupos = ''.join(
        f'<dt data-i18n="{v}">{NUEVAS[v][0]}</dt>' + ''.join(f'<dd><a href="{h}" data-i18n="{c}">{en(c)}</a></dd>' for h, c in items)
        for v, items in SERVICIOS[clave])
    nuevas.append(
        f'''<li class="platform-orbit" style="--k:{k}">
          <div class="platform-orbit__giro">
            <div class="platform-orbit__cara">
              {ATOMO}
              {h3.group(0)}
              <ul class="platform-orbit__labels" role="list">{etiquetas}</ul>
              <button class="platform-orbit__ver" type="button" aria-expanded="false">{MAS}<span data-i18n="reelServices">See services</span></button>
            </div>
            <div class="platform-orbit__dorso">
              {titulo_dorso}
              <dl class="platform-orbit__servicios">{grupos}</dl>
              <button class="platform-orbit__volver" type="button"><span aria-hidden="true">←</span> <span data-i18n="reelBack">Back</span></button>
            </div>
          </div>
        </li>''')
inicio = grupo[:grupo.index('<li class="platform-orbit">')]
s = s[:a] + inicio + '\n        '.join(nuevas) + '\n      ' + s[b:]
s = re.sub(r'css/platform-reel\.css\?v=[\w-]+', 'css/platform-reel.css?v=atomo2-20261215', s)
s = re.sub(r'js/platform-reel\.js\?v=[\w-]+', 'js/platform-reel.js?v=atomo2-20261215', s)
s = re.sub(r'js/i18n\.js\?v=[\w-]+', 'js/i18n.js?v=atomo2-20261215', s)
p.write_text(s)

cierre = js.index('\n};', js.index('const messages = {'))
js = js[:cierre] + ''.join(f',\n  {json.dumps(c)}: {{"en": {json.dumps(e)}, "es": {json.dumps(x, ensure_ascii=False)}}}'
                           for c, (e, x) in NUEVAS.items() if f'"{c}"' not in js) + js[cierre:]
(R / 'js' / 'i18n.js').write_text(js)
t = (R / 'technology.html').read_text()
(R / 'technology.html').write_text(re.sub(r'js/i18n\.js\?v=[\w-]+', 'js/i18n.js?v=atomo2-20261215', t))
print('ok', len(nuevas))
