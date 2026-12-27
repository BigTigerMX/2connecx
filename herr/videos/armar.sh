#!/usr/bin/env bash
# armar.sh: junta las tomas de Blender a 24 cps (interpola los cuadros que faltan, toma por toma) → cine/f/0001.jpg…
cd "$(dirname "$0")"; rm -rf cine/f cine/tmp; mkdir -p cine/f cine/tmp
toma() { l=$1; n=$2; mkdir -p cine/tmp/$l; i=0; for ((k=0;k<n;k+=2)); do cp cine/$l$(printf %03d $k).jpg cine/tmp/$l/$(printf %04d $i).jpg; i=$((i+1)); done; cp cine/tmp/$l/$(printf %04d $((i-1))).jpg cine/tmp/$l/$(printf %04d $i).jpg
  ffmpeg -v error -y -framerate 12 -i cine/tmp/$l/%04d.jpg -vf "minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,scale=1080:1920:flags=lanczos,unsharp=5:5:.5" -frames:v $n -q:v 2 cine/tmp/$l/s%04d.jpg; }
for x in "A 80" "B 80" "C 80" "D 80" "E 98"; do toma $x & done; wait
j=1; for x in "A 80" "B 80" "C 80" "D 80" "E 98"; do set -- $x; for ((k=1;k<=$2;k++)); do o=cine/tmp/$1/s$(printf %04d $k).jpg; [ -e $o ] || o=$u; u=$o; cp $o cine/f/$(printf %04d $j).jpg; j=$((j+1)); done; done
# donde existe el cuadro real se usa ese, no el interpolado
b=1; for x in "A 80" "B 80" "C 80" "D 80" "E 98"; do set -- $x; for ((k=0;k<$2;k++)); do s=cine/$1$(printf %03d $k).jpg; [ -e $s ] && echo "$s cine/f/$(printf %04d $((b+k))).jpg"; done; b=$((b+$2)); done | xargs -P 4 -L 1 sh -c 'ffmpeg -v error -y -i "$0" -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:.5" -q:v 2 "$1"'
rm -rf cine/tmp; ls cine/f | wc -l
