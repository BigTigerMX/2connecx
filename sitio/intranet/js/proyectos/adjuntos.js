/* Proyectos 2ConnecX — archivos de las tareas. La lista (nombre, tamaño, quién lo subió) es una colección más del almacén,
   «adjuntos»; el archivo en sí va aparte, en donde se esté guardando todo:
   · servidor  un depósito R2 de Cloudflare (functions/intranet/api/archivos.js)
   · claude    los archivos de la vista privada en claude.ai
   · local     este navegador (IndexedDB)
   Aquí no se pinta nada: se sube, se abre, se baja y se borra. */
export const TOPE = 25 * 1024 * 1024;
/* lo que se puede abrir en el navegador sin riesgo; un HTML o un SVG podrían traer código, así que ésos sólo se descargan */
const SE_VE = /^(image\/(png|jpeg|gif|webp|avif)|application\/pdf|text\/plain|video\/(mp4|webm)|audio\/(mpeg|mp4|wav|ogg))$/;
export const esImagen = (a) => /^image\/(png|jpeg|gif|webp|avif)$/.test(a.tipo);
export const seVe = (a) => SE_VE.test(a.tipo);
export const peso = (n) => (n < 1024 ? `${n} bytes` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toLocaleString('es-MX', { maximumFractionDigits: 1 })} MB`);
/* «contrato final.PDF» → «PDF», para el cuadrito de los que no son imagen */
export const extension = (n) => { const m = /\.([A-Za-z0-9]{1,5})$/.exec(n); return m ? m[1].toUpperCase() : ''; };
const POR_EXT = { PNG: 'image/png', JPG: 'image/jpeg', JPEG: 'image/jpeg', GIF: 'image/gif', WEBP: 'image/webp', AVIF: 'image/avif', SVG: 'image/svg+xml', PDF: 'application/pdf', MP4: 'video/mp4', WEBM: 'video/webm', MP3: 'audio/mpeg', CSV: 'text/csv', MD: 'text/markdown', JSON: 'application/json', TXT: 'text/plain', LOG: 'text/plain' };
/* algunos equipos no dicen de qué tipo es, o lo dicen a su manera (un .csv en Windows sale como de Excel) */
export const tipoDe = (f) => POR_EXT[extension(f.name || '')] || (f.type || '').split(';')[0].toLowerCase() || 'application/octet-stream';
/* una captura pegada siempre se llama «image.png»: con la fecha se distinguen */
export function nombreDe(f, pegado){
  const n = String(f.name || '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e]/g, '').trim() || 'archivo';
  if(pegado && /^image\.\w+$/i.test(n)){ const d = new Date(), p = (x) => String(x).padStart(2, '0'); return `captura ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}${n.slice(5)}`; }
  if(n.length <= 160) return n;
  const e = extension(n); return `${n.slice(0, 150)}…${e ? `.${e.toLowerCase()}` : ''}`;
}

/* «falta» dice por qué no se puede subir. Se averigua por detrás: la página no se queda esperando a que conteste nadie. */
export const abrirArchivos = (modo, { api, alCambiar }) => (modo === 'servidor' ? enServidor(api, alCambiar) : modo === 'claude' ? enClaude(alCambiar) : enNavegador(alCambiar));
/* al conectar la base, lo que se había guardado en este navegador se sube junto con sus tareas */
export async function pasarDeLocal(destino, a){
  const b = await cajon.leer(a.id).catch(() => null); if(!b || destino.falta) return null;
  try { return { ...a, ...(await destino.subir(a.id, b, a)) }; } catch (_) { return null; }
}

/* ---------------------------------------------------------------- la intranet */
function enServidor(api, alCambiar){
  const url = (a, mas = '') => `${api}?id=${encodeURIComponent(a.id)}${mas}`;
  const M = {
    falta: '', url: (a) => url(a), bajada: (a) => url(a, '&bajar=1'),
    subir: (id, blob, a, alAvanzar) => new Promise((ok, no) => {
      const x = new XMLHttpRequest();   // fetch no dice cuánto lleva subido
      x.open('PUT', url({ id })); x.setRequestHeader('content-type', a.tipo); x.setRequestHeader('x-nombre', encodeURIComponent(a.nombre.toWellFormed?.() ?? a.nombre));
      x.upload.onprogress = (e) => { if(e.lengthComputable) alAvanzar?.(e.loaded / e.total); };
      x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch (_) {} if(x.status < 300 && j.ok) return ok({}); if(j.error === 'sin-almacen') M.falta = 'almacen'; no(new Error(x.status === 401 ? 'Tu sesión venció. Vuelve a entrar.' : j.mensaje || 'No se pudo subir.')); };
      x.onerror = x.ontimeout = () => no(new Error('Se cortó la conexión. Inténtalo otra vez.'));
      x.send(blob);
    }),
    borrar: (a) => fetch(url(a), { method: 'DELETE', credentials: 'same-origin', keepalive: true }),
    existe: async (a) => (await fetch(url(a), { method: 'HEAD', credentials: 'same-origin' })).ok,
  };
  // sin red no se da por perdido: el botón se queda y, si de veras falta algo, lo dice al subir
  fetch(`${api}?estado`, { credentials: 'same-origin', cache: 'no-store' }).then((r) => { if(r.status === 503 || r.status === 404){ M.falta = 'almacen'; alCambiar(); } }, () => {});
  return M;
}

/* ---------------------------------------------------------------- vista privada en claude.ai */
function enClaude(alCambiar){
  let assets = null; const listo = window.claude.use('assets').catch(() => null).then((a) => { assets = a; if(!a){ M.falta = 'permiso'; alCambiar(); } });
  const url = (a) => (a.ref ? `/_blob/${a.ref}` : ''), QUE = { too_large: 'El archivo es demasiado grande.', unsupported_type: 'Aquí sólo se aceptan imágenes, PDF, video y texto.', quota_or_state: 'Ya no hay espacio para más archivos.', rate_limited: 'Van muchos seguidos. Espera un momento.' };
  const M = {
    falta: '', url, bajada: url,
    async subir(id, blob, a){ await listo; if(!assets) throw new Error('Con tu acceso no se pueden subir archivos.'); try { return { ref: (await assets.upload(blob, { type: a.tipo })).id }; } catch (e) { throw new Error(QUE[e?.code] || 'No se pudo subir.'); } },
    async borrar(a){ if(assets && a.ref) await assets.delete(a.ref); },
    existe: async (a) => !!a.ref && (await fetch(url(a))).ok,
  };
  return M;
}

/* ---------------------------------------------------------------- este navegador */
const cajon = (() => {
  let db = null; const memoria = new Map();   // si el navegador no deja guardar, duran lo que dure la página abierta
  const abrir = () => (db ??= new Promise((ok, no) => { const r = indexedDB.open('2cx.proyectos', 1); r.onupgradeneeded = () => r.result.createObjectStore('archivos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const hacer = async (modo, f) => { const t = (await abrir()).transaction('archivos', modo), r = f(t.objectStore('archivos')); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || r.error); }); };
  return {
    async poner(id, b){ try { await hacer('readwrite', (s) => s.put(b, id)); } catch (e) { if(e?.name === 'QuotaExceededError') throw new Error('Este navegador ya no tiene espacio.'); memoria.set(id, b); } },
    async leer(id){ return memoria.get(id) || hacer('readonly', (s) => s.get(id)); },
    async quitar(id){ memoria.delete(id); await hacer('readwrite', (s) => s.delete(id)); },
  };
})();
function enNavegador(alCambiar){
  const urls = new Map();   // id → dirección temporal; '' mientras se lee o si ya no está
  const url = (a) => {
    if(!urls.has(a.id)){ urls.set(a.id, ''); cajon.leer(a.id).then((b) => { if(b){ urls.set(a.id, URL.createObjectURL(b)); alCambiar(); } }, () => {}); }
    return urls.get(a.id);
  };
  return {
    falta: '', url, bajada: url,
    async subir(id, blob, a){ const b = blob.slice(0, blob.size, a.tipo); await cajon.poner(id, b); urls.set(id, URL.createObjectURL(b)); return {}; },
    async borrar(a){ const u = urls.get(a.id); if(u) URL.revokeObjectURL(u); urls.delete(a.id); await cajon.quitar(a.id); },
    existe: async (a) => !!(await cajon.leer(a.id).catch(() => null)),
  };
}
