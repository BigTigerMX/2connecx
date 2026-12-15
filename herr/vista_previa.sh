#!/usr/bin/env bash
# Copia sitio/ a la rama gh-pages (la vista previa pública en bigtigermx.github.io/2connecx) SIN la intranet.
# La intranet tiene nombres, fotos y correos del equipo: vive con contraseña en el Cloudflare del cliente y no se
# publica aquí (lo pidió Luis el 15-dic-2026). El generador de firmas público está en firma/ sin datos del equipo.
# Uso: herr/vista_previa.sh <carpeta de la rama gh-pages>
set -euo pipefail
ORIGEN="$(cd "$(dirname "$0")/.." && pwd)/sitio"
DESTINO="${1:?falta la carpeta de la rama gh-pages}"
cd "$DESTINO"
git rm -r -q --ignore-unmatch intranet
rm -rf intranet
( cd "$ORIGEN" && tar --exclude=./intranet -cf - . ) | tar -xf -
# la vista previa no debe aparecer en buscadores
python3 - <<'PY'
for n in ('index.html', 'technology.html'):
    s = open(n).read()
    if '<meta name="robots"' in s: continue
    a = s.index('<meta name="viewport"'); b = s.index('>', a) + 1
    open(n, 'w').write(s[:b] + '\n<meta name="robots" content="noindex, nofollow">' + s[b:])
PY
test ! -e intranet
echo "vista previa lista en $DESTINO (sin intranet)"
