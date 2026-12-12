# 2ConnecX — rediseño

Fuente del rediseño de Inicio y Tecnología. Vista previa en
https://bigtigermx.github.io/2connecx/

- `herr/armar.mjs` genera `sitio/index.html` y `sitio/technology.html` a partir de `herr/textos.json` (EN/ES).
  `node herr/armar.mjs` — variables: `URL_SITIO` (canónica, por defecto https://www.2connecx.com/),
  `VERSION` (rompe caché de css/js), `PREVIA=1` (añade noindex, sólo para la vista previa).
- `herr/iconos.mjs` — los 27 iconos duotono, en línea para poder animar cada capa.
- `herr/probar.mjs` — capturas con Playwright: `node herr/probar.mjs index.html 390 844 m "y=0,#values" es|claro`.
- `sitio/` es estático: se sube tal cual a cualquier hosting. Fotos: NASA, dominio público.
