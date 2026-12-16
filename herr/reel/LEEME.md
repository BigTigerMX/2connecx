# Reel 2ConnecX (16 s, 1080×1920)

Todo hecho con herramientas gratuitas:

- `tierra.py` — Blender/Cycles: la Tierra con texturas de la NASA (dominio público: Blue Marble y luces DMSP), atmósfera,
  nubes procedurales, luz de luna y arcos entre ciudades. Modos `orbita`, `orbita_arcos` y `globo`.
- `pasillo.py` — Blender/Cycles: pasillo de centro de datos procedural (racks, LEDs que parpadean, piso reflejante, neblina).
- `reel.html` — compone las tomas 3D con textos, logo y transiciones; `dibujar(t)` pinta el cuadro exacto.
- `render.js` — Playwright toma cada cuadro y lo manda a ffmpeg.
- `mezcla.sh` — mezcla de sonido (efectos de Epidemic Sound bajados por Higgsfield; la licencia es por video, no se versionan).

Las texturas (`tex/`), los renders (`r3d/`) y el audio no van en el repo: se regeneran o se vuelven a bajar.
Blender: `pip install bpy` (Python 3.13). Para Cycles en CPU no hace falta nada más.
