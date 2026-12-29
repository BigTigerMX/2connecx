# Proyectos: qué hay que conectar en Cloudflare

La herramienta «Proyectos» de la intranet son tres cosas:

| Qué | Dónde |
|---|---|
| La página | `sitio/intranet/proyectos.html`, `proyectos.css` y `js/proyectos/` |
| Lo que guarda y comparte los datos | `functions/intranet/api/proyectos.js` (función de Cloudflare Pages con una base D1) |
| Lo que guarda los archivos adjuntos | `functions/intranet/api/archivos.js` (función de Cloudflare Pages con un depósito R2) |

## Puesta en marcha

1. Copiar los archivos de la tabla y los demás de `sitio/intranet/` que cambiaron. `functions/` va en la raíz del
   proyecto de Pages, junto al candado que ya existe. **El candado no se toca.**
2. Crear una base D1 (por ejemplo `2connecx-proyectos`) y conectarla al proyecto de Pages con el nombre
   **`PROYECTOS_DB`**, en Producción y en Vista previa. Las tablas se crean solas.
3. Crear un depósito R2 (por ejemplo `2connecx-archivos`), **sin acceso público**, y conectarlo al proyecto de Pages con
   el nombre **`PROYECTOS_ARCHIVOS`**, en Producción y en Vista previa.
4. Volver a desplegar.
5. Comprobar, sin haber entrado, que las tres direcciones respondan **401**:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://EL-SITIO/intranet/proyectos
   curl -s -o /dev/null -w '%{http_code}\n' https://EL-SITIO/intranet/api/proyectos
   curl -s -o /dev/null -w '%{http_code}\n' 'https://EL-SITIO/intranet/api/archivos?estado'
   ```

   Si la segunda o la tercera no dan 401, el candado no la está cubriendo: no se debe publicar así.
6. Entrar con la contraseña, abrir Proyectos y ver abajo a la izquierda «Guardado en la intranet».

Si falta la base, la página lo avisa con una franja y guarda sólo en el navegador de cada quien. Si sólo falta el depósito
R2, todo lo demás funciona y en lugar del botón «Adjuntar archivos» sale un aviso.

## CMDB: los componentes del cliente

La pestaña «CMDB» de cada proyecto guarda servidores, bases de datos, equipo de red, licencias y contratos, cómo dependen
unos de otros y cuándo vence su soporte. **No necesita nada nuevo en Cloudflare**: usa la misma base D1, y los archivos de
cada componente van al mismo depósito R2. Lo que ya estaba guardado no cambia.

- Un inventario trae direcciones IP, números de serie y versiones del cliente. Antes de cargar uno de verdad hay que haber
  comprobado los tres **401** del paso 5.
- Aquí no se guardan contraseñas. Al importar de Excel, las columnas que parecen de contraseñas se quitan, y no se puede
  agregar un dato con ese nombre. Nada impide escribirlas en las notas, así que hay que avisarle al equipo.
- El inventario se puede compartir entre proyectos del mismo cliente (ajustes del proyecto, «Inventario»).
- «Excel» lo descarga en CSV, y ese mismo archivo se puede volver a importar: actualiza por folio, serie o nombre y no
  borra lo que falte.

## Qué tan segura es

- La contraseña de la intranet es una sola para todos. Cada persona dice quién es al entrar y así se firman sus
  cambios, pero nadie lo comprueba. Para trabajo interno alcanza; no sirve como prueba de quién hizo algo.
- Sólo acepta peticiones del mismo sitio, valida cada dato y nunca arma consultas con texto de los usuarios.
- Los archivos pesan hasta 25 MB cada uno. En el navegador sólo se abren imágenes, PDF, video, audio y texto; lo demás (también HTML y
  SVG, que podrían traer código) únicamente se descarga.
- Respaldo: en Proyectos, «Descargar respaldo» baja todo en un archivo, y «Importar» lo restaura. Los archivos adjuntos no
  van en ese respaldo: ésos se respaldan desde R2.

## Probarla en una computadora

```bash
npx wrangler pages dev sitio --d1 PROYECTOS_DB=prueba --r2 PROYECTOS_ARCHIVOS
```

Se abre en `http://127.0.0.1:8788/intranet/proyectos` (así, sin candado: es sólo para probar).
