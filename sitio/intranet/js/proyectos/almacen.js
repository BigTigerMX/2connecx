/* Proyectos 2ConnecX — datos. Una copia en memoria que se ve al instante y un motor que la guarda:
   · servidor  la base compartida de la intranet (functions/intranet/api/proyectos.js, Cloudflare D1)
   · claude    la vista privada en claude.ai, con su propia base compartida
   · local     este navegador; sólo cuando la intranet todavía no tiene la base conectada (y se avisa)
   Cada cambio se aplica aquí de inmediato y entra a una fila; si no hay red, espera y se reintenta. Se mandan sólo los
   campos que cambiaron: si dos personas editan la misma tarea a la vez, se conservan los dos cambios. */
import { nuevoId } from './modelo.js';
export const COLECCIONES = ['proyectos', 'tareas', 'sprints', 'personas', 'comentarios', 'filtros', 'adjuntos', 'componentes'];
const LL = '2cx.proyectos.v1', LL_COLA = '2cx.proyectos.cola';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const objeto = (v) => v && typeof v === 'object' && !Array.isArray(v);
const mezclar = (a, b) => { const r = { ...a }; for(const [k, v] of Object.entries(b)){ if(v === null) delete r[k]; else r[k] = objeto(v) && objeto(r[k]) ? mezclar(r[k], v) : v; } return r; };
/* agregar: listas que crecen (historial, tiempos). Se suman sin repetir, por si el eco del servidor ya las trae. */
export function fusionar(doc, parche, agregar){
  const r = mezclar(doc, parche || {});
  for(const [k, l] of Object.entries(agregar || {})){ const hay = r[k] || [], ya = new Set(hay.map((x) => JSON.stringify(x))); r[k] = [...hay, ...l.filter((x) => !ya.has(JSON.stringify(x)))]; }
  return r;
}

export function crearAlmacen({ alCambiar, alEstado }){
  const mem = Object.fromEntries(COLECCIONES.map((c) => [c, new Map()]));
  let cola = [], volando = [], motor = null, intentos = 0, reloj = 0, reintento = 0;
  const A = { mem, modo: '', motivo: '', estado: 'cargando', detalle: '', poner, parchar, borrar, numero, iniciar, todo, esperar, hayPendientes: () => cola.length + volando.length > 0, subirLocal, hayLocal };
  const estado = (e, d = '') => { if(A.estado === e && A.detalle === d) return; A.estado = e; A.detalle = d; alEstado(); };

  function aplicar(op){
    const m = mem[op.c];
    if(op.o === 'b') m.delete(op.i);
    else if(op.o === 'p') m.set(op.i, op.d);
    else { const d = m.get(op.i); if(d) m.set(op.i, fusionar(d, op.d, op.a)); }
  }
  /* llega algo de fuera: se toma, y encima se vuelve a poner lo mío que todavía no se guarda */
  function recibir(l){
    let toco = false;
    for(const k of l){
      const m = mem[k.c]; if(!m) continue;
      let d = k.x ? null : k.d;
      for(const o of [...volando, ...cola]) if(o.c === k.c && o.i === k.i) d = o.o === 'b' ? null : o.o === 'p' ? o.d : d && fusionar(d, o.d, o.a);
      if(d) m.set(k.i, d); else m.delete(k.i);
      toco = true;
    }
    if(toco) alCambiar();
  }
  function mandar(op){
    aplicar(op);
    const u = cola.findLast((o) => o.c === op.c && o.i === op.i);
    if(u && op.o === 'm' && u.o !== 'b'){
      if(u.o === 'p') u.d = fusionar(u.d, op.d, op.a);
      else { u.d = { ...u.d, ...op.d }; for(const [k, l] of Object.entries(op.a || {})) (u.a ??= {})[k] = [...(u.a[k] || []), ...l]; }
    } else cola.push(op);
    guardarCola(); alCambiar();
    clearTimeout(reloj); reloj = setTimeout(vaciar, 40);
  }
  function poner(c, d){ mandar({ o: 'p', c, i: d.id, d }); return d; }
  function parchar(c, i, d, a){ if(mem[c].has(i)) mandar({ o: 'm', c, i, d, a: a && Object.keys(a).length ? a : undefined }); }
  function borrar(c, i){ if(mem[c].has(i)) mandar({ o: 'b', c, i }); }

  async function vaciar(){
    if(volando.length || !motor) return;
    if(!cola.length){ if(A.estado === 'guardando') estado('listo'); return; }
    volando = cola.splice(0, motor.lote); estado('guardando');
    try {
      await motor.enviar(volando, mem);
      volando = []; intentos = 0; guardarCola();
      if(cola.length) return vaciar();
      estado('listo');
    } catch (e) {
      const l = volando; volando = [];
      if(e?.fatal){ guardarCola(); estado('error', e.message || 'No se pudo guardar el último cambio.'); motor.recargar?.(); if(cola.length) setTimeout(vaciar, 50); return; }
      cola = [...l, ...cola]; guardarCola();
      estado(e?.sesion ? 'sesion' : 'sin-conexion');
      clearTimeout(reintento); reintento = setTimeout(vaciar, Math.min(30000, 1500 * 2 ** intentos++));
    }
  }
  /* la fila también se guarda en el navegador: si se cierra la pestaña sin red, los cambios salen la próxima vez */
  function guardarCola(){
    if(motor?.modo !== 'servidor') return;
    try { const l = [...volando, ...cola]; if(l.length) localStorage.setItem(LL_COLA, JSON.stringify(l)); else localStorage.removeItem(LL_COLA); } catch (_) {}
  }
  async function esperar(ms = 8000){ const f = Date.now() + ms; while(cola.length + volando.length && Date.now() < f) await dormir(40); return !(cola.length + volando.length); }
  async function numero(proyecto, minimo, cuantos = 1){ return motor.numero(proyecto, minimo, cuantos); }
  function todo(){ return Object.fromEntries(COLECCIONES.map((c) => [c, [...mem[c].values()]])); }

  async function iniciar({ api }){
    const usar = async (m) => { motor = m; A.modo = m.modo; await m.iniciar(); if(A.estado === 'cargando') estado('listo'); alCambiar(); };
    const C = window.claude;
    if(C && typeof C.use === 'function'){
      const db = await Promise.race([C.use('db'), dormir(20000)]).catch(() => null);
      if(db) return usar(motorClaude(db, recibir, estado));
      A.motivo = 'claude';
      return usar(motorLocal(recibir));
    }
    for(let k = 0; ; k++){
      const m = motorServidor(api, recibir, estado, vaciar);
      const r = await m.tocar();
      if(r === 'si'){
        try { cola = JSON.parse(localStorage.getItem(LL_COLA) || '[]'); } catch (_) { cola = []; }
        await usar(m); if(cola.length) vaciar();
        return;
      }
      if(r === 'no-hay' || r === 'sin-base'){ A.motivo = r; return usar(motorLocal(recibir)); }
      // sin red o sin sesión no se abre una copia local: alguien podría llenarla creyendo que es la del equipo
      estado(r); alCambiar(); await dormir(Math.min(15000, 2000 * (k + 1)));
    }
  }
  function hayLocal(){ try { const d = JSON.parse(localStorage.getItem(LL) || 'null'); return d && Object.keys(d.proyectos || {}).length ? { proyectos: Object.keys(d.proyectos).length, tareas: Object.keys(d.tareas || {}).length } : null; } catch (_) { return null; } }
  /* pasar(adjunto): sube el archivo y regresa su ficha, o null si no se pudo; así no queda apuntado un archivo que no llegó */
  async function subirLocal(pasar){
    const d = JSON.parse(localStorage.getItem(LL) || '{}');
    for(const c of COLECCIONES) for(const x of Object.values(d[c] || {})) if(!mem[c].has(x.id)){ const y = c === 'adjuntos' ? await pasar(x) : x; if(y) poner(c, y); }
    if(await esperar(60000)) { localStorage.setItem(LL + '.subido', localStorage.getItem(LL)); localStorage.removeItem(LL); return true; }
    return false;
  }
  return A;
}

/* ---------------------------------------------------------------- este navegador */
function motorLocal(recibir){
  const leer = () => { try { return JSON.parse(localStorage.getItem(LL) || '{}') || {}; } catch (_) { return {}; } };
  let vistos = {};
  const cargar = () => {
    const d = leer(), l = [];
    for(const c of COLECCIONES){
      for(const [i, x] of Object.entries(d[c] || {})) l.push({ c, i, d: x });
      for(const i of Object.keys(vistos[c] || {})) if(!(d[c] || {})[i]) l.push({ c, i, x: 1 });
    }
    vistos = d; recibir(l);
  };
  return {
    modo: 'local', lote: 1e6,
    async iniciar(){ cargar(); addEventListener('storage', (e) => { if(e.key === LL) cargar(); }); },
    async enviar(ops){
      const d = leer();   // se relee antes de escribir: puede haber otra pestaña abierta
      for(const o of ops){ const m = (d[o.c] ??= {}); if(o.o === 'b') delete m[o.i]; else if(o.o === 'p') m[o.i] = o.d; else if(m[o.i]) m[o.i] = fusionar(m[o.i], o.d, o.a); }
      try { localStorage.setItem(LL, JSON.stringify(d)); vistos = d; } catch (_) { throw { fatal: true, message: 'Este navegador ya no tiene espacio o no deja guardar. Descarga un respaldo.' }; }
    },
    async numero(p, min, k){ const d = leer(), n = Math.max(d.contadores?.[p] || 0, min) + k; (d.contadores ??= {})[p] = n; try { localStorage.setItem(LL, JSON.stringify(d)); } catch (_) {} return n - k + 1; },
  };
}

/* ---------------------------------------------------------------- la base de la intranet */
function motorServidor(url, recibir, estado, vaciar){
  let rev = 0, ocupado = false, escritos = 0;
  async function pedir(q, cuerpo){
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), 15000);
    let r;
    try { r = await fetch(url + q, { method: cuerpo ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', signal: corte.signal, headers: cuerpo ? { 'content-type': 'application/json' } : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); }
    catch (_) { throw { red: true }; } finally { clearTimeout(t); }
    const esJson = (r.headers.get('content-type') || '').includes('json');
    if(r.status === 401 || r.status === 403 && !esJson) throw { sesion: true };
    if(!esJson) throw { noHay: r.status === 404 || r.ok, red: true };
    const j = await r.json().catch(() => { throw { red: true }; });
    if(r.ok) return j;
    if(j.error === 'sin-base') throw { sinBase: true, red: true };
    throw r.status >= 500 || r.status === 429 ? { red: true } : { fatal: true, message: j.mensaje || 'El servidor no aceptó el cambio.' };
  }
  const tomar = (j) => { rev = j.rev; if(j.docs.length) recibir(j.docs); };
  async function sondear(){
    if(ocupado) return; ocupado = true;
    /* si mientras contestaba se guardó algo mío, esa respuesta ya es vieja: aplicarla regresaría el cambio. Se tira y se pide otra vez. */
    try { let j, e; do { e = escritos; j = await pedir(`?desde=${rev}`); if(e === escritos) tomar(j); } while(j.mas || e !== escritos); if(M.caido){ M.caido = false; estado('listo'); vaciar(); } }
    catch (e) { M.caido = true; estado(e.sesion ? 'sesion' : 'sin-conexion'); }
    finally { ocupado = false; }
  }
  const M = {
    modo: 'servidor', lote: 40, caido: false,
    /* «si» · «no-hay» (este servidor no tiene la función) · «sin-base» (falta conectar D1) · «sesion» · «sin-conexion» */
    async tocar(){ try { M.primero = await pedir('?desde=0'); return 'si'; } catch (e) { return e.sinBase ? 'sin-base' : e.sesion ? 'sesion' : e.noHay ? 'no-hay' : 'sin-conexion'; } },
    async iniciar(){
      tomar(M.primero); if(M.primero.mas) await sondear(); M.primero = null;
      setInterval(() => { if(!document.hidden) sondear(); }, 6000);
      document.addEventListener('visibilitychange', () => { if(!document.hidden) sondear(); });
      addEventListener('online', sondear);
    },
    async enviar(ops){ await pedir('', { ops }); escritos++; sondear(); },
    async numero(p, min, k){ const j = await pedir('', { numero: { p, min, k } }); return j.n; },
    async recargar(){ rev = 0; await sondear(); },
  };
  return M;
}

/* ---------------------------------------------------------------- vista privada en claude.ai */
function motorClaude(db, recibir, estado){
  const yo = nuevoId('v');
  const copia = (d) => Object.fromEntries(Object.entries(structuredClone(d)).filter(([, v]) => v !== null));   // llega congelado, y un campo vacío llega como null
  const limpio = (d) => JSON.parse(JSON.stringify(d));   // sin «undefined»: la base sólo acepta JSON
  const traducir = (e) => {
    const c = e?.code;
    if(c === 'quota_exceeded') return { fatal: true, message: 'La base de esta vista se llenó. Borra tareas viejas o pásalas a la intranet.' };
    if(c === 'invalid_argument' || c === 'transform_error') return { fatal: true, message: 'No se guardó: no tienes permiso de editar o alguien ya borró esa tarea.' };
    if(c === 'revoked' || c === 'not_granted' || c === 'capability_disabled') return { sesion: true };
    return { red: true };
  };
  return {
    modo: 'claude', lote: 200,
    async iniciar(){
      let faltan = COLECCIONES.length;
      await Promise.race([dormir(10000), new Promise((ok) => {
        for(const c of COLECCIONES){
          let ya = false;
          db.collection(c).onSnapshot((s) => {
            recibir(s.docChanges().map((k) => (k.type === 'removed' ? { c, i: k.doc.id, x: 1 } : { c, i: k.doc.id, d: copia(k.doc.data()) })));
            if(ya || s.metadata.fromCache) return;
            ya = true; if(!--faltan){ estado('listo'); ok(); }
          }, (e) => { estado(traducir(e).sesion ? 'sesion' : 'sin-conexion'); ok(); });
        }
      })]);
      if(faltan) estado('sin-conexion');   // si contesta después, el último «listo» lo quita
    },
    async enviar(ops, mem){
      const por = new Map();
      for(const o of ops){ const k = `${o.c}/${o.i}`; if(!por.has(k)) por.set(k, []); por.get(k).push(o); }
      const l = [...por.entries()]; let falla = null;
      // una escritura a la vez por documento; varios documentos en paralelo, sin pasarse
      await Promise.all(Array.from({ length: Math.min(6, l.length) }, async () => {
        while(l.length && !falla){
          const [ruta, os] = l.shift(), ref = db.doc(ruta);
          for(const o of os){
            const listas = Object.fromEntries(Object.keys(o.a || {}).map((k) => [k, mem[o.c].get(o.i)?.[k] || o.a[k]]));
            try { if(o.o === 'b') await ref.delete(); else if(o.o === 'p') await ref.set(limpio(o.d)); else await ref.update(limpio({ ...o.d, ...listas })); }
            catch (e) { falla = traducir(e); break; }
          }
        }
      }));
      if(falla) throw falla;
    },
    async numero(p, min, k){
      const ref = db.doc(`contadores/${p}`);
      for(let i = 0; i < 8; i++){
        const r = await ref.acquire({ holder: yo, ttlMs: 2000 }).catch(() => null);
        if(r?.acquired){ const s = await ref.get(), n = Math.max(s.exists ? +s.data().n || 0 : 0, min) + k; await ref.set({ n }); return n - k + 1; }
        await dormir(250 + Math.random() * 400);
      }
      return min + 1;
    },
  };
}
