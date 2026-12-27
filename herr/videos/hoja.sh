#!/usr/bin/env bash
# hoja.sh pagina t1,t2,…  → out/<pagina>-hoja.jpg
cd "$(dirname "$0")"; n=${1%.html}; rm -f out/$n-q-*.jpg; timeout 280 node render.js $1 out/$n-q.jpg $2 || exit 1
python3.13 - $n $2 <<'P'
import sys; from PIL import Image
n,ts=sys.argv[1],sys.argv[2].split(','); f=[Image.open(f'out/{n}-q-{float(t):g}.jpg') for t in ts]; k=min(6,len(f)); w=330;h=int(w*1920/1080); r=(len(f)+k-1)//k; o=Image.new('RGB',(k*(w+6),r*(h+6)),'#888')
for i,x in enumerate(f): o.paste(x.resize((w,h),Image.LANCZOS),((i%k)*(w+6),(i//k)*(h+6)))
o.save(f'out/{n}-hoja.jpg',quality=88)
P
