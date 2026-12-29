/* API de «Proyectos» (intranet 2ConnecX) — función de Cloudflare Pages con base D1.
   Ruta: /intranet/api/proyectos

   CANDADO: esta función NO pide contraseña por su cuenta. Vive bajo /intranet/ para que la cubra el mismo candado que
   ya protege la intranet (functions/intranet/_middleware.js o como se llame). Antes de publicar hay que comprobar que
   sin contraseña responda 401:   curl -i https://…/intranet/api/proyectos

   Lo único que hay que configurar es una base D1 conectada al proyecto con el nombre PROYECTOS_DB. Las tablas se crean
   solas la primera vez. Sin la base, responde 503 «sin-base» y la página trabaja en modo local avisándolo.

   GET  ?desde=N         → { ok, rev, docs:[{c,i,d}|{c,i,x:1}], mas }     lo que cambió después de N
   POST { ops:[…] }      → { ok, rev }      o:'p' guardar · 'm' cambiar sólo esos campos · 'b' borrar
   POST { numero:{…} }   → { ok, n }        folio siguiente (INT-12) sin que dos personas saquen el mismo */
const COLS = new Set(['proyectos', 'tareas', 'sprints', 'personas', 'comentarios', 'filtros', 'adjuntos', 'componentes']);
const LISTAS = new Set(['historial', 'registros']);
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const PAGINA = 3000;

const TABLAS = [
  'CREATE TABLE IF NOT EXISTS px_docs (col TEXT NOT NULL, id TEXT NOT NULL, datos TEXT NOT NULL, borrado INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL, actualizado TEXT NOT NULL, PRIMARY KEY (col, id))',
  'CREATE INDEX IF NOT EXISTS px_docs_rev ON px_docs (rev)',
  'CREATE TABLE IF NOT EXISTS px_contadores (nombre TEXT PRIMARY KEY, n INTEGER NOT NULL)',
];
const REV = "(SELECT n FROM px_contadores WHERE nombre = 'rev')";

const responder = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow, noarchive' },
});
const mal = (mensaje, status = 400) => responder({ ok: false, error: 'invalido', mensaje }, status);

async function conBase(env, hacer){
  const db = env.PROYECTOS_DB;
  if(!db) return responder({ ok: false, error: 'sin-base', mensaje: 'Falta conectar la base D1 con el nombre PROYECTOS_DB.' }, 503);
  try { return await hacer(db); }
  catch (e) {
    if(/no such table/i.test(String(e && e.message))){ await db.batch(TABLAS.map((t) => db.prepare(t))); return hacer(db); }
    console.error('proyectos', e && e.message);   // el detalle se queda en los registros de Cloudflare, no se le enseña a nadie
    return responder({ ok: false, error: 'base', mensaje: 'La base no respondió. Se reintenta solo.' }, 500);
  }
}

export async function onRequestGet({ request, env }){
  const desde = Math.max(0, parseInt(new URL(request.url).searchParams.get('desde'), 10) || 0);
  return conBase(env, async (db) => {
    const { results } = await db.prepare(`SELECT col, id, datos, borrado, rev FROM px_docs WHERE rev > ?1 ${desde ? '' : 'AND borrado = 0'} ORDER BY rev LIMIT ${PAGINA + 1}`).bind(desde).all();
    const max = await db.prepare(`SELECT COALESCE(${REV}, 0) AS n`).first('n');
    let filas = results, mas = false, rev = Math.max(max, desde);
    if(results.length > PAGINA){   // se corta entre un cambio y otro, nunca a la mitad de un mismo lote
      const ultima = results[results.length - 1].rev;
      const antes = results.filter((r) => r.rev < ultima);
      if(antes.length){ filas = antes; rev = antes[antes.length - 1].rev; mas = true; }
    }
    // los datos ya vienen en JSON: se arma la respuesta sin volver a interpretarlos
    const docs = filas.map((r) => (r.borrado ? `{"c":"${r.col}","i":"${r.id}","x":1}` : `{"c":"${r.col}","i":"${r.id}","d":${r.datos}}`)).join(',');
    const res = responder({}); return new Response(`{"ok":true,"rev":${rev},"mas":${mas},"docs":[${docs}]}`, { status: 200, headers: res.headers });
  });
}

export async function onRequestPost({ request, env }){
  // La sesión de la intranet va en una cookie: sólo se aceptan cambios que salgan de la propia página.
  const origen = request.headers.get('origin'), sitio = request.headers.get('sec-fetch-site');
  if((origen && origen !== new URL(request.url).origin) || (sitio && sitio !== 'same-origin')) return mal('Origen no permitido.', 403);
  if(!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return mal('Se espera JSON.', 415);
  const texto = await request.text();
  if(texto.length > 1500000) return mal('El cambio es demasiado grande.', 413);
  let j; try { j = JSON.parse(texto); } catch (_) { return mal('JSON mal formado.'); }

  if(j && j.numero){
    const { p, min, k } = j.numero;
    if(!ID.test(p || '') || !Number.isInteger(min) || !Number.isInteger(k) || min < 0 || k < 1 || k > 5000) return mal('Folio inválido.');
    return conBase(env, async (db) => {
      const n = await db.prepare('INSERT INTO px_contadores (nombre, n) VALUES (?1, ?2 + ?3) ON CONFLICT (nombre) DO UPDATE SET n = MAX(n, ?2) + ?3 RETURNING n').bind(`num:${p}`, min, k).first('n');
      return responder({ ok: true, n: n - k + 1 });
    });
  }

  const ops = j && j.ops;
  if(!Array.isArray(ops) || !ops.length || ops.length > 200) return mal('Se esperan de 1 a 200 cambios.');
  if(ops.filter((o) => o && o.o !== 'p').length > 40) return mal('Demasiadas modificaciones en un solo envío.', 413);
  for(const o of ops){
    if(!o || !COLS.has(o.c) || !ID.test(o.i || '') || !['p', 'm', 'b'].includes(o.o)) return mal('Cambio inválido.');
    if(o.o !== 'b' && (!o.d || typeof o.d !== 'object' || Array.isArray(o.d))) return mal('Faltan los datos del cambio.');
    if(o.o === 'p' && o.d.id !== o.i) return mal('El identificador no coincide.');
    if(o.o === 'm' && 'id' in o.d) return mal('El identificador no se cambia.');
    if(o.a) for(const [k, l] of Object.entries(o.a)) if(!LISTAS.has(k) || !Array.isArray(l) || l.length > 30) return mal('Lista inválida.');
  }
  const cuando = new Date().toISOString();
  return conBase(env, async (db) => {
    const l = [db.prepare("INSERT INTO px_contadores (nombre, n) VALUES ('rev', 1) ON CONFLICT (nombre) DO UPDATE SET n = n + 1")];
    // Todo va con parámetros, nada se pega al SQL. Se respeta el orden en que llegaron los cambios.
    let nuevos = [];
    const soltar = () => {   // los «guardar» seguidos salen en una sola instrucción (el plan gratis limita cuántas caben)
      if(!nuevos.length) return;
      l.push(db.prepare(`INSERT INTO px_docs (col, id, datos, borrado, rev, actualizado) SELECT json_extract(value, '$.c'), json_extract(value, '$.i'), json_extract(value, '$.d'), 0, ${REV}, ?2 FROM json_each(?1) WHERE true
        ON CONFLICT (col, id) DO UPDATE SET datos = excluded.datos, borrado = 0, rev = excluded.rev, actualizado = excluded.actualizado`).bind(JSON.stringify(nuevos), cuando));
      nuevos = [];
    };
    for(const o of ops){
      if(o.o === 'p'){ if(nuevos.some((x) => x.c === o.c && x.i === o.i)) soltar(); nuevos.push({ c: o.c, i: o.i, d: o.d }); continue; }
      soltar();
      if(o.o === 'b'){ l.push(db.prepare(`UPDATE px_docs SET borrado = 1, rev = ${REV}, actualizado = ?3 WHERE col = ?1 AND id = ?2`).bind(o.c, o.i, cuando)); continue; }
      const extra = Object.entries(o.a || {}).flatMap(([k, li]) => li.map((x) => [k, JSON.stringify(x)]));
      const sql = `json_patch(datos, ?3)`;
      const conListas = extra.length ? `json_insert(${sql}, ${extra.map(([k], n) => `'$.${k}[#]', json(?${n + 5})`).join(', ')})` : sql;   // $.historial[#] = al final de la lista
      l.push(db.prepare(`UPDATE px_docs SET datos = ${conListas}, rev = ${REV}, actualizado = ?4 WHERE col = ?1 AND id = ?2 AND borrado = 0`).bind(o.c, o.i, JSON.stringify(o.d), cuando, ...extra.map((x) => x[1])));
    }
    soltar();
    l.push(db.prepare(`SELECT ${REV} AS n`));
    const r = await db.batch(l);   // el lote entra completo o no entra
    return responder({ ok: true, rev: r[r.length - 1].results[0].n });
  });
}

export const onRequest = () => mal('Método no permitido.', 405);
