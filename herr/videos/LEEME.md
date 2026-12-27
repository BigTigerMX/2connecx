# Nueve videos de marketing (1080×1920 y 1080×1350)

Todo se hizo con código y herramientas gratuitas. Cada página pinta el cuadro exacto de un instante con `dibujar(t)`, así que el resultado siempre es idéntico.

| # | Página | Estilo | Tema |
|---|---|---|---|
| 1 | `1-papel.html` | Papel recortado, 12 cuadros por segundo | Migraciones |
| 2 | `2-puerto.html` | Puerto en 3D (three.js) | Contenedores, Kubernetes y OpenShift |
| 3 | `3-plano.html` | Plano técnico | Migración de Oracle |
| 4 | `4-8bits.html` | Videojuego de 8 bits | Respaldos |
| 5 | `5-tipografia.html` | Cartel suizo en movimiento | Plataformas |
| 6 | `6-cine.html` + `cine.py` | Fotorrealista (Blender/Cycles) | Infraestructura |
| 7 | `7-ia.html` | Partículas | Inteligencia artificial |
| 8 | `8-libreta.html` | Plumón en libreta | Personas y procesos |
| 9 | `9-neon.html` | Neón ochentero en 3D (three.js) | De UNIX a Linux |

Las voces están en [`voz/`](voz/LEEME.md).

## Cómo se arman

1. `npm i three@0.170.0 playwright`. Para el 6 y la música: `pip install bpy contourpy shapely numpy scipy pillow` (Python 3.13), FluidSynth y el banco FluidR3 GM.
2. `./hoja.sh 5-tipografia.html 1,3,7` saca una hoja de muestra con esos segundos.
3. `node render.js 5-tipografia.html out/5-tipografia.mp4 30 4` genera el video sin audio.
4. `python3.13 musica.py papel puerto plano bits tipo cine ia libreta neon` genera la música en `audio/`. Los efectos de sonido son de Mixkit (licencia gratuita, uso comercial); van en la carpeta que diga `SFXD`, con diagonal al final.
5. `./final.sh 5-tipografia 5-tipografia "5 Tipografia"` junta audio y video y saca los dos tamaños. Todo lo importante va entre y = 285 y 1635 para que el recorte de LinkedIn no corte nada. Excepciones: el 1 usa recorte 365, el 8 usa 290 y el 3 usa `'285+33*clip((t-12.9)/0.6\,0\,1)'`.
6. El 6 necesita antes `./cine.sh`, que tarda alrededor de media hora con 4 núcleos.

Los renders, el audio y `node_modules` no van en el repo: se regeneran. Las tipografías de `f/` son de Google Fonts, con licencia abierta.
