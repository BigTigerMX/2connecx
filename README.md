# 2ConnecX — rediseño

Fuente del rediseño de Inicio y Tecnología. Vista previa en
https://bigtigermx.github.io/2connecx/

**Fuente de verdad: `sitio/`.** Desde el 12 de diciembre la base es la versión que el cliente publicó en
2connecx.com (con su sección de ecosistema, `integration.css` y `ecosystem.js`). Se edita `sitio/` directamente.

- `sitio/` es estático: se sube tal cual a cualquier hosting. Fotos: NASA, dominio público.
- `herr/parche_mig.py` — rehízo el mapa de migraciones: los iconos del cliente como nodos, sin cajas,
  unidos por rutas animadas. Ya está aplicado; se guarda como referencia.
- `herr/parche_secciones.py` — añadió 04 Inteligencia artificial y 05 Personas y procesos (propuestas).
  Ya está aplicado.
- `css/vivo.css` + `js/vivo.js` — capa «viva»: fondo de fibras ópticas (portada y Tecnología), Unbounded para
  titulares y Doto para numerales, títulos que suben palabra por palabra, etiquetas que se decodifican,
  numerales gigantes que se rellenan al centro de la pantalla, teletipo, haz de luz en los paneles, órbitas en
  los pilares de la portada y la cinta
  en marcha. También pausa todo lo animado que queda fuera de pantalla. `herr/parche_vivo.py` la conectó.
- `js/aurora.js` — fondo animado con WebGL (lo pinta la tarjeta gráfica): manchas de color y listones de luz que
  se mueven con el scroll y el cursor. Calidad automática: si un equipo no sostiene la fluidez, baja resolución
  y luego ritmo. Sin WebGL queda un degradado fijo.
- Animación de inicio en las dos páginas (cortina en franjas con flor que respira y barra de carga real); la
  decide un script en `<head>`; sin JS o con «reducir movimiento» no aparece. `herr/parche_v3.py` la conectó,
  junto con el encabezado de Tecnología a dos columnas y los círculos que respiran.
- Velocidad (v3.2): la cortina sólo sale la primera vez por visita y se va a ~1 s de empezar a cargar; si el
  navegador no usa la tarjeta gráfica, el fondo queda fijo y la página entra en «modo ligero» (sin animaciones
  decorativas continuas). Para ver el fondo animado en un equipo sin tarjeta gráfica: `?aurora=forzar`.
- `sitio/intranet/js/proyectos/` — «Proyectos», las tareas del equipo: tablero, backlog con sprints, lista,
  cronograma, calendario, reportes y CMDB (el inventario de componentes del cliente, en `cmdb*.js`). Sin librerías. Guarda con `functions/intranet/api/proyectos.js` y los archivos
  adjuntos con `archivos.js`; lo que hay que conectar en Cloudflare está en `functions/LEEME.md`. Las páginas de la intranet se arman con
  `python3 herr/armar_intranet.py && python3 herr/parche_seguridad.py sitio`.
- `herr/probar.mjs` — capturas con Playwright:
  `RAIZ=sitio/ node herr/probar.mjs technology.html 390 844 m "el:.flujo-mig" es|claro`.
- `herr/armar.mjs` e `iconos.mjs` generaron la primera versión del rediseño; ya no son la fuente.
- La vista previa (rama `gh-pages`) lleva `noindex` para no competir con 2connecx.com. `main` no lo lleva.
