#!/usr/bin/env bash
# Las cinco tomas del video 6 (todo completo menos el logo, que va uno de cada dos cuadros; armar.sh interpola el resto). Retoma donde se quedó.
cd "$(dirname "$0")"; mkdir -p cine; export ANCHO=${ANCHO:-540} MUE=${MUE:-15}
for x in "E 0 98" "D 0 80" "D 1 80" "A 0 80" "A 1 80" "B 0 80" "B 1 80" "C 0 80" "C 1 80"; do set -- $x; python3.13 cine.py $1 $2 $3 2 2>&1 | grep --line-buffered -E 'LISTO|Error'; done
./armar.sh
