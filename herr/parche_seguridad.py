"""Seguridad del sitio (pedido de Luis, 19-dic-2026: «poner seguridad que no sea fácilmente hackeable»).
El sitio es estático: no hay servidor, base de datos ni formularios que procesen datos, así que el riesgo real es que
alguien logre meter código en la página (XSS), la incruste en otra para engañar (clickjacking) o fugue datos a otros
sitios. Esto lo cierra:
- Content-Security-Policy estricta: sólo corren los scripts del propio sitio y los dos scripts en línea que ya existen,
  identificados por su huella (sha256). Cualquier script inyectado o externo se bloquea. Estilos y fuentes sólo de aquí
  y de Google Fonts; nada de objetos, marcos ni envío de formularios a otros sitios.
- _headers (Cloudflare Pages): la misma política como cabecera, más HSTS, prohibición de incrustar el sitio
  (frame-ancestors / X-Frame-Options), nosniff, Referrer-Policy, Permissions-Policy (sin cámara, micrófono, ubicación
  ni pagos) y aislamiento de ventana. La intranet además no se indexa ni se guarda en caché.
- La misma política va en <meta> dentro de cada página para que también aplique donde no hay cabeceras (GitHub Pages).
OJO: si se cambia el texto de un script en línea, su huella cambia y el navegador lo bloquea: hay que volver a correr
este script (recalcula las huellas). Uso: python3 parche_seguridad.py <carpeta del sitio>"""
import base64, hashlib, re, sys
from pathlib import Path

R = Path(sys.argv[1])
PAGINAS = [R / 'index.html', R / 'technology.html', R / 'firma' / 'index.html', *sorted((R / 'intranet').glob('*.html'))]
PAGINAS = [p for p in PAGINAS if p.exists()]


def sin_csp(s):
    # también se quita el de referrer: se vuelve a poner junto a la política y así correrlo dos veces no cambia nada
    return re.sub(r'\n?<meta (http-equiv="Content-Security-Policy"|name="referrer")[^>]*>', '', s)


huellas = set()
for p in PAGINAS:
    s = sin_csp(p.read_text())
    for m in re.finditer(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>', s, re.S):
        if 'ld+json' in m.group(1):
            continue
        huellas.add("'sha256-" + base64.b64encode(hashlib.sha256(m.group(2).encode()).digest()).decode() + "'")

FUENTES = {
    'default-src': "'self'",
    'script-src': "'self' " + ' '.join(sorted(huellas)),
    'style-src': "'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src': "'self' https://fonts.gstatic.com",
    'img-src': "'self' data: blob: https://www.2connecx.com https://2connecx.com",
    'media-src': "'self'",
    'connect-src': "'self'",
    'worker-src': "'self' blob:",
    'manifest-src': "'self'",
    'frame-src': "'none'",
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
}
csp_meta = '; '.join(f'{k} {v}' for k, v in FUENTES.items()) + '; upgrade-insecure-requests'
csp_cabecera = csp_meta + "; frame-ancestors 'none'"     # frame-ancestors sólo funciona como cabecera

for p in PAGINAS:
    s = sin_csp(p.read_text())
    m = re.search(r'<meta charset="[^"]*">', s, re.I)
    assert m, p
    # va pegado al charset: tiene que llegar antes que cualquier script en línea
    s = s[:m.end()] + f'\n<meta http-equiv="Content-Security-Policy" content="{csp_meta}">' + s[m.end():]
    if '<meta name="referrer"' not in s:
        s = s.replace('<meta http-equiv="Content-Security-Policy"', '<meta name="referrer" content="strict-origin-when-cross-origin">\n<meta http-equiv="Content-Security-Policy"', 1)
    p.write_text(s)

(R / '_headers').write_text(f'''# Cabeceras de seguridad para Cloudflare Pages (las genera herr/parche_seguridad.py; no editar a mano).
# Si el repo ya tiene un _headers (por ejemplo para la contraseña de la intranet), se combinan: no se reemplaza.
/*
  Content-Security-Policy: {csp_cabecera}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  X-Permitted-Cross-Domain-Policies: none
# Sin Cross-Origin-Resource-Policy: las firmas de correo cargan el logo desde este sitio dentro de Outlook y otros
# clientes web, y con «same-origin» el navegador se los bloquearía.

/intranet/*
  X-Robots-Tag: noindex, nofollow, noarchive
  Cache-Control: no-store
''')
print(len(PAGINAS), 'páginas ·', len(huellas), 'huellas')
