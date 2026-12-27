#!/usr/bin/env bash
# cola.sh "pagina fps procesos" … → renderiza uno tras otro; se puede ir agregando a cola.txt mientras corre
cd "$(dirname "$0")"; touch cola.txt
while :; do l=$(head -1 cola.txt); if [ -z "$l" ]; then sleep 3; [ -e parar ] && exit; continue; fi; sed -i 1d cola.txt; set -- $l; while pgrep -f "render.js [0-9]" >/dev/null; do sleep 1; done; echo "== $l $(date +%T)" >> cola.log; node render.js $1.html out/$1.mp4 $2 $3 >> cola.log 2>&1; done
