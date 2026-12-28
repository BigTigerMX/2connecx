/* Archivos de «Proyectos» (intranet 2ConnecX) — función de Cloudflare Pages con un depósito R2.
   Ruta: /intranet/api/archivos

   CANDADO: igual que proyectos.js, no pide contraseña por su cuenta; la cubre el candado de /intranet/. Antes de publicar
   hay que comprobar que sin contraseña responda 401:   curl -i 'https://…/intranet/api/archivos?estado'

   Lo único que hay que configurar es un depósito R2 conectado al proyecto con el nombre PROYECTOS_ARCHIVOS. Sin él responde
   503 «sin-almacen» y la página lo avisa en lugar del botón. Aquí sólo viven los archivos; qué tarea los tiene, cómo se
   llaman y quién los subió está en la base, en la colección «adjuntos» de proyectos.js.

   GET    ?estado            → { ok }
   GET    ?id=X              → el archivo, para verlo (imágenes, PDF, video, audio y texto; lo demás siempre se descarga)
   GET    ?id=X&bajar=1      → el archivo, para guardarlo
   HEAD   ?id=X              → si todavía existe
   PUT    ?id=X  (el cuerpo es el archivo; x-nombre trae su nombre)  → { ok }      nunca reemplaza uno que ya está
   DELETE ?id=X              → { ok } */
const ID = /^[A-Za-z0-9_-]{8,64}$/;
const TOPE = 25 * 1024 * 1024;
/* Lo que el navegador puede abrir sin correr nada. Un HTML o un SVG abiertos desde aquí correrían como si fueran la
   intranet: esos nunca se abren, se descargan. */
const SE_VE = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'application/pdf', 'text/plain', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg']);

const CABECERAS = { 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow, noarchive', 'referrer-policy': 'no-referrer' };
const responder = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { ...CABECERAS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' } });
const mal = (mensaje, status = 400, error = 'invalido') => responder({ ok: false, error, mensaje }, status);
const llave = (id) => `adjuntos/${id}`;

/* La sesión de la intranet va en una cookie: sólo se aceptan cambios que salgan de la propia página. */
function ajeno(request){
  const origen = request.headers.get('origin'), sitio = request.headers.get('sec-fetch-site');
  return !!(origen && origen !== new URL(request.url).origin) || !!(sitio && sitio !== 'same-origin');
}
async function conAlmacen({ request, env }, hacer){
  const r2 = env.PROYECTOS_ARCHIVOS, q = new URL(request.url).searchParams, id = q.get('id') || '';
  if(!r2) return mal('Falta conectar el depósito R2 con el nombre PROYECTOS_ARCHIVOS.', 503, 'sin-almacen');
  if(q.has('estado')) return responder({ ok: true });
  if(!ID.test(id)) return mal('Identificador inválido.');
  try { return await hacer(r2, id, q); }
  catch (e) { console.error('archivos', e && e.message); return mal('El almacén no respondió. Inténtalo otra vez.', 500, 'almacen'); }
}

function cabecerasDe(o, bajar){
  const tipo = (o.httpMetadata?.contentType || '').toLowerCase(), ver = !bajar && SE_VE.has(tipo), nombre = o.customMetadata?.nombre || 'archivo';
  const h = new Headers({ ...CABECERAS, etag: o.httpEtag, 'accept-ranges': 'bytes', 'cache-control': 'private, no-cache', 'cross-origin-resource-policy': 'same-origin' });
  h.set('content-type', ver ? (tipo === 'text/plain' ? 'text/plain; charset=utf-8' : tipo) : 'application/octet-stream');
  h.set('content-disposition', `${ver ? 'inline' : 'attachment'}; filename*=UTF-8''${nombre}`);
  // el visor de PDF del navegador no abre dentro de «sandbox»; los PDF ya traen su propio encierro
  h.set('content-security-policy', tipo === 'application/pdf' ? "frame-ancestors 'none'" : "default-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'");
  return h;
}

export const onRequestGet = (ctx) => conAlmacen(ctx, async (r2, id, q) => {
  const p = ctx.request.headers, o = await r2.get(llave(id), { onlyIf: p, range: p });
  if(!o) return mal('Ese archivo ya no está.', 404, 'no-esta');
  const h = cabecerasDe(o, q.has('bajar'));
  if(!o.body) return new Response(null, { status: 304, headers: h });
  if(p.has('range') && o.range){   // los videos se piden por pedazos
    const ini = o.range.suffix != null ? Math.max(0, o.size - o.range.suffix) : o.range.offset || 0, largo = o.range.suffix != null ? o.size - ini : o.range.length ?? o.size - ini;
    h.set('content-range', `bytes ${ini}-${ini + largo - 1}/${o.size}`); h.set('content-length', String(largo));
    return new Response(o.body, { status: 206, headers: h });
  }
  h.set('content-length', String(o.size));
  return new Response(o.body, { headers: h });
});

export const onRequestHead = (ctx) => conAlmacen(ctx, async (r2, id) => new Response(null, { status: (await r2.head(llave(id))) ? 200 : 404, headers: { ...CABECERAS, 'cache-control': 'private, no-store' } }));

export const onRequestPut = (ctx) => {
  const { request } = ctx, p = request.headers;
  if(ajeno(request)) return mal('Origen no permitido.', 403);
  return conAlmacen(ctx, async (r2, id) => {
    const peso = +(p.get('content-length') || NaN);
    if(!(peso > 0)) return mal('El archivo está vacío.', Number.isNaN(peso) ? 411 : 400);
    if(peso > TOPE) return mal('El archivo pesa más de 25 MB.', 413);
    // el nombre viene codificado y así se guarda: sirve tal cual en content-disposition y no puede meter cabeceras
    const nombre = p.get('x-nombre') || 'archivo';
    if(nombre.length > 1800 || !/^[A-Za-z0-9\-._~!*'()%]+$/.test(nombre)) return mal('Nombre inválido.');
    const tipo = (p.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const o = await r2.put(llave(id), request.body, { onlyIf: { etagDoesNotMatch: '*' }, httpMetadata: { contentType: /^[\w.+-]+\/[\w.+-]+$/.test(tipo) ? tipo : 'application/octet-stream' }, customMetadata: { nombre: nombre.replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`) } });
    if(o) return responder({ ok: true });
    const ya = await r2.head(llave(id));   // un reintento de algo que sí había llegado
    return ya && ya.size === peso ? responder({ ok: true }) : mal('Ya hay un archivo con ese identificador.', 409);
  });
};

export const onRequestDelete = (ctx) => (ajeno(ctx.request) ? mal('Origen no permitido.', 403) : conAlmacen(ctx, async (r2, id) => { await r2.delete(llave(id)); return responder({ ok: true }); }));

export const onRequest = () => mal('Método no permitido.', 405);
