/* Proyectos 2ConnecX — estado de la pantalla y operaciones. Todo cambio a una tarea pasa por cambiar(): ahí se arma el
   historial, la fecha en que se terminó, las reglas automáticas y el «Deshacer». */
import { nuevoId, ahora, hoy, deDia, catDe, columnaDe, columnasBase, estaHecha, porOrden, ordenEntre, claveDe, PRIORIDADES, COLORES, plural, cuadrarFechas } from './modelo.js';
import { avisar, sinAcentos } from './util.js';
import { TOPE, nombreDe, tipoDe } from './adjuntos.js';
import { CLASES, grafo, textoDe } from './cmdb-modelo.js';

const LL_UI = '2cx.proyectos.ui';
export const filtroVacio = () => ({ texto: '', quien: new Set(), tipo: '', prioridad: '', epica: '', etiqueta: '' });
export const cmdbVacio = () => ({ texto: '', clase: '', ambiente: '', estado: '', atajo: '', foco: null, solo: false, orden: null });
export const S = {
  alm: null, ix: null, yo: null, proy: null, vista: 'tablero', cajon: false,
  f: filtroVacio(), grupo: '', subs: false, plegados: new Set(),
  lista: { orden: [], consulta: '', sel: new Set(), avanzada: false },
  crono: { escala: 'semana', plegadas: new Set() }, cal: { mes: hoy().slice(0, 8) + '01' },
  rep: { medida: 'puntos', sprint: '', dias: 30, mes: '' },
  arch: null, subiendo: new Map(),
  comp: null, cmdb: { modo: 'lista', ...cmdbVacio() },   // comp: el componente abierto en la ficha (o una tarea, o un componente; nunca los dos)
  ficha: null, pest: 'comentarios', editaDesc: false, editaCom: null, ancho: 1000, arrastrando: false,
};
export const guardarUi = () => { try { localStorage.setItem(LL_UI, JSON.stringify({ yo: S.yo, proy: S.proy, vista: S.vista, grupo: S.grupo, subs: S.subs, escala: S.crono.escala, visto: S.visto, cmdb: S.cmdb.modo })); } catch (_) {} };
export function leerUi(){ try { const u = JSON.parse(localStorage.getItem(LL_UI) || '{}'); Object.assign(S, { yo: u.yo || null, proy: u.proy || null, vista: u.vista || 'tablero', grupo: u.grupo || '', subs: !!u.subs, visto: u.visto || null }); if(u.escala) S.crono.escala = u.escala; if(u.cmdb === 'mapa') S.cmdb.modo = 'mapa'; } catch (_) {} }

/* ---------- índices: se arman una vez por repintado y de ahí leen todas las vistas */
const meter = (m, k, v) => { const l = m.get(k); if(l) l.push(v); else m.set(k, [v]); };
export function indexar(){
  const m = S.alm.mem, ix = { proy: new Map(), hijos: new Map(), com: new Map(), adj: new Map(), inversos: new Map(), clave: new Map(), comps: new Map(), claveC: new Map(), relInv: new Map(), tareasC: new Map(), grafos: new Map() };
  for(const t of m.tareas.values()){
    const p = m.proyectos.get(t.proyecto); if(!p) continue;
    meter(ix.proy, t.proyecto, t); ix.clave.set(claveDe(p, t), t.id);
    const mama = t.tipo === 'subtarea' ? t.padre : t.epica; if(mama) meter(ix.hijos, mama, t);
    for(const e of t.enlaces || []) meter(ix.inversos, e.a, { t: e.t, de: t });
    for(const c of t.componentes || []) meter(ix.tareasC, c, t);
  }
  for(const c of m.componentes.values()){
    const p = m.proyectos.get(c.proyecto); if(!p) continue;
    meter(ix.comps, c.proyecto, c); ix.claveC.set(`${p.clave}-C${c.num}`, c.id);
    for(const r of c.relaciones || []) meter(ix.relInv, r.a, { t: r.t, de: c });
  }
  for(const c of m.comentarios.values()) meter(ix.com, c.tarea, c);
  for(const a of m.adjuntos.values()) meter(ix.adj, a.tarea, a);
  for(const l of ix.hijos.values()) l.sort(porOrden);
  for(const l of [...ix.com.values(), ...ix.adj.values()]) l.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  S.ix = ix;
}

/* ---------- lecturas */
export const proy = (id = S.proy) => S.alm.mem.proyectos.get(id);
export const tarea = (id) => S.alm.mem.tareas.get(id);
export const sprint = (id) => S.alm.mem.sprints.get(id);
export const proyectos = () => [...S.alm.mem.proyectos.values()].filter((p) => !p.archivado).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.nombre.localeCompare(b.nombre, 'es'));
export const tareasDe = (pid = S.proy) => S.ix.proy.get(pid) || [];
export const hijosDe = (id) => S.ix.hijos.get(id) || [];
export const comDe = (id) => S.ix.com.get(id) || [];
export const adjDe = (id) => S.ix.adj.get(id) || [];
export const claveT = (t) => claveDe(proy(t.proyecto), t);
export const hecha = (t) => estaHecha(proy(t.proyecto), t);
export const colDe = (t) => columnaDe(proy(t.proyecto), t.estado);
export const sprintsDe = (pid = S.proy) => [...S.alm.mem.sprints.values()].filter((s) => s.proyecto === pid);
export const activo = (pid = S.proy) => sprintsDe(pid).find((s) => s.estado === 'activo');
export const futuros = (pid = S.proy) => sprintsDe(pid).filter((s) => s.estado === 'futuro').sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
export const cerrados = (pid = S.proy) => sprintsDe(pid).filter((s) => s.estado === 'cerrado').sort((a, b) => (a.cerrado < b.cerrado ? 1 : -1));
export const epicasDe = (pid = S.proy) => tareasDe(pid).filter((t) => t.tipo === 'epica').sort(porOrden);
export const etiquetasDe = (pid = S.proy) => [...new Set(tareasDe(pid).flatMap((t) => t.etiquetas || []))].sort((a, b) => a.localeCompare(b, 'es'));
export const usaSprints = (p = proy()) => !!p?.sprints;
/* quién la tiene detenida: tareas sin terminar que dicen «bloquea a» ésta */
export const bloqueadaPor = (t) => (S.ix.inversos.get(t.id) || []).filter((x) => x.t === 'bloquea' && !hecha(x.de)).map((x) => x.de);
export const buscable = (t) => sinAcentos([claveT(t), t.titulo, t.desc, (t.etiquetas || []).join(' '), ...adjDe(t.id).map((a) => a.nombre), ...compsT(t).map((c) => `${claveC(c)} ${c.nombre}`)].join(' '));

/* ---------- componentes (CMDB). Son de un proyecto, y otros proyectos del mismo cliente pueden usar los de ése (p.cmdb) */
export const comp = (id) => S.alm.mem.componentes.get(id);
export function casa(p = proy()){ const ya = new Set(); while(p?.cmdb && proy(p.cmdb) && !ya.has(p.id)){ ya.add(p.id); p = proy(p.cmdb); } return p; }
export const compsDe = (p = proy()) => S.ix.comps.get(casa(p)?.id) || [];
export const claveC = (c) => `${proy(c.proyecto)?.clave || '?'}-C${c.num}`;
export const compsT = (t) => (t.componentes || []).map(comp).filter(Boolean);
export const tareasC = (id) => (S.ix.tareasC.get(id) || []).slice().sort((a, b) => hecha(a) - hecha(b) || (a.actualizada < b.actualizada ? 1 : -1));
export const relDe = (c) => [...(c.relaciones || []).map((r) => ({ t: r.t, d: 0, o: comp(r.a), de: c, a: r.a })), ...(S.ix.relInv.get(c.id) || []).map((r) => ({ t: r.t, d: 1, o: r.de, de: r.de, a: c.id }))].filter((x) => x.o && x.o.id !== c.id);
export function grafoDe(pid){ let g = S.ix.grafos.get(pid); if(!g){ g = grafo(S.ix.comps.get(pid) || []); S.ix.grafos.set(pid, g); } return g; }
export const buscableC = (c) => sinAcentos(`${claveC(c)} ${textoDe(c)} ${persona(c.dueno)?.nombre || ''}`);
/* lo que se abre en la ficha y lleva archivos: una tarea o un componente */
export const cosa = (id) => tarea(id) || comp(id);
export const claveX = (x) => (tarea(x.id) ? claveT(x) : claveC(x));

/* ---------- personas: el equipo del organigrama más quien se agregue aquí */
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export function persona(id){
  if(!id) return null;
  const b = (window.EQUIPO || []).find((p) => p.id === id), x = S.alm.mem.personas.get(id);
  if(!b && !x) return { id, nombre: 'Alguien que ya no está', baja: true, color: 'azul' };
  return { id, nombre: x?.nombre || b.nombre, correo: x?.correo || b?.correo || '', puesto: x?.puesto || b?.puesto || '', foto: b?.foto || '', baja: !!x?.baja, propia: !b, color: COLORES[hash(id) % COLORES.length] };
}
export function personas(todas = false){
  const ids = new Set([...(window.EQUIPO || []).map((p) => p.id), ...S.alm.mem.personas.keys()]);
  return [...ids].map(persona).filter((p) => todas || !p.baja).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
export const primerNombre = (p) => (p ? p.nombre.split(' ')[0] : 'Nadie');

/* ---------- filtros de la barra */
export const hayFiltro = () => { const f = S.f; return !!(f.texto || f.quien.size || f.tipo || f.prioridad || f.epica || f.etiqueta); };
export const cuantosFiltros = () => { const f = S.f; return [f.texto, f.quien.size, f.tipo, f.prioridad, f.epica, f.etiqueta].filter(Boolean).length; };
export function pasa(t){
  const f = S.f;
  if(f.quien.size && !f.quien.has(t.asignado || 'nadie')) return false;
  if(f.tipo && t.tipo !== f.tipo) return false;
  if(f.prioridad && t.prioridad !== f.prioridad) return false;
  if(f.epica && (f.epica === 'ninguna' ? t.epica || t.tipo === 'epica' : t.epica !== f.epica && t.id !== f.epica)) return false;
  if(f.etiqueta && !(t.etiquetas || []).includes(f.etiqueta)) return false;
  return !f.texto || sinAcentos(f.texto).split(/\s+/).every((p) => buscable(t).includes(p));
}
/* lo que necesita la búsqueda avanzada para entender nombres, claves y sprints */
export const ctx = () => ({ yo: S.yo, clave: claveT, estado: colDe, persona, proyecto: (t) => proy(t.proyecto), sprint, tarea, comentarios: (t) => comDe(t.id).map((c) => c.texto).join(' '), comps: (t) => compsT(t).flatMap((c) => [c.nombre, claveC(c)]) });

/* ---------- operaciones */
const CON_HISTORIA = new Set(['estado', 'asignado', 'prioridad', 'tipo', 'titulo', 'epica', 'padre', 'sprint', 'puntos', 'vence', 'inicio', 'venceHora', 'inicioHora', 'etiquetas', 'informador', 'estimado', 'desc', 'proyecto', 'componentes']);
const igual = (a, b) => (a ?? null) === (b ?? null) || JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const TOPE_HISTORIA = 300;

export function cambiar(t, parche, { sinReglas } = {}){
  t = tarea(t.id); if(!t) return null;
  parche = cuadrarFechas(t, parche);
  const p = proy(parche.proyecto || t.proyecto), f = ahora(), h = [], d = {}, antes = {};
  for(const [c, v] of Object.entries(parche)){
    if(igual(t[c], v)) continue;
    d[c] = v ?? null; antes[c] = t[c] ?? null;
    if(CON_HISTORIA.has(c)) h.push(c === 'desc' ? { f, q: S.yo, c } : { f, q: S.yo, c, de: t[c] ?? null, a: v ?? null });
  }
  if(!Object.keys(d).length) return null;
  if('estado' in d){
    const era = catDe(p, t), es = columnaDe(p, d.estado).cat;
    if(es === 'hecho' && era !== 'hecho') d.terminada = f;
    if(es !== 'hecho' && t.terminada) d.terminada = null;
    if(es === 'curso' && !t.empezada) d.empezada = f;
    if(!sinReglas && p.auto?.tomar && es === 'curso' && !t.asignado && !('asignado' in d) && S.yo){ d.asignado = S.yo; antes.asignado = null; h.push({ f, q: S.yo, c: 'asignado', de: null, a: S.yo, auto: 1 }); }
  }
  if(Object.keys(d).some((c) => c !== 'orden')) d.actualizada = f;   // acomodar una tarjeta no cuenta como actualizarla
  const l = t.historial || [];
  if(l.length + h.length > TOPE_HISTORIA) S.alm.parchar('tareas', t.id, { ...d, historial: [...l, ...h].slice(-TOPE_HISTORIA + 50) });
  else S.alm.parchar('tareas', t.id, d, h.length ? { historial: h } : null);
  if(!sinReglas && 'estado' in d && p.auto?.cerrar && t.tipo === 'subtarea' && t.padre) cerrarPadre(t.padre);
  return antes;
}
function cerrarPadre(id){
  indexar(); const m = tarea(id), p = m && proy(m.proyecto); if(!m || hecha(m)) return;
  const l = hijosDe(id); if(!l.length || !l.every(hecha)) return;
  const c = p.columnas.find((x) => x.cat === 'hecho'); if(!c) return;
  const antes = cambiar(m, { estado: c.id }); cerroSola = { nota: `${claveT(m)} se cerró sola: ya terminaron sus subtareas`, regresar: () => cambiar(m, antes, { sinReglas: true }) };
}
let cerroSola = null;
/* igual que cambiar, pero avisa y deja deshacer */
export function cambiarConAviso(t, parche, texto){
  cerroSola = null;
  const antes = cambiar(t, parche), x = cerroSola;
  if(antes) avisar(x ? `${texto} y ${x.nota}` : texto, { deshacer: () => { cambiar(t, antes, { sinReglas: true }); x?.regresar(); } });
  return antes;
}

export async function crearTarea(d){
  const p = proy(d.proyecto), l = tareasDe(p.id), f = ahora();
  const num = await S.alm.numero(p.id, l.reduce((m, t) => Math.max(m, t.num || 0), 0));
  const estado = d.estado || p.columnas[0].id, cat = columnaDe(p, estado).cat;
  const t = {
    id: nuevoId('t'), proyecto: p.id, num, tipo: d.tipo || 'tarea', titulo: d.titulo.trim(), desc: d.desc || '', estado, prioridad: d.prioridad || 'media',
    asignado: d.asignado || null, informador: d.informador || S.yo, etiquetas: d.etiquetas || [], componentes: d.componentes?.length ? d.componentes : null, epica: d.tipo === 'epica' || d.tipo === 'subtarea' ? null : d.epica || null, padre: d.tipo === 'subtarea' ? d.padre : null,
    sprint: d.tipo === 'epica' || d.tipo === 'subtarea' ? null : d.sprint || null, puntos: d.puntos ?? null, ...cuadrarFechas({}, { inicio: d.inicio, inicioHora: d.inicioHora, vence: d.vence, venceHora: d.venceHora }), color: d.color || (d.tipo === 'epica' ? COLORES[epicasDe(p.id).length % COLORES.length] : null),
    orden: d.orden ?? ordenEntre(l.length ? Math.max(...l.map((x) => x.orden ?? 0)) : null, null), creada: d.creada || f, actualizada: f, empezada: cat === 'pendiente' ? null : f, terminada: cat === 'hecho' ? f : null,
    historial: [{ f, q: S.yo, c: 'creada' }],
  };
  return S.alm.poner('tareas', Object.fromEntries(Object.entries(t).filter(([, v]) => v != null)));
}

export function borrarTarea(t){
  const dentro = t.tipo === 'epica' ? [] : hijosDe(t.id), van = [t, ...dentro], coms = van.flatMap((x) => comDe(x.id)), sueltas = t.tipo === 'epica' ? hijosDe(t.id) : [], k = claveT(t);
  const regresan = quitarAdjuntos(van.flatMap((x) => adjDe(x.id)));
  coms.forEach((c) => S.alm.borrar('comentarios', c.id)); van.forEach((x) => S.alm.borrar('tareas', x.id)); sueltas.forEach((x) => S.alm.parchar('tareas', x.id, { epica: null }));
  avisar(`${k} se borró${dentro.length ? ` con ${plural(dentro.length, 'subtarea', 'subtareas')}` : ''}`, { deshacer: () => { van.forEach((x) => S.alm.poner('tareas', x)); coms.forEach((c) => S.alm.poner('comentarios', c)); regresan(); sueltas.forEach((x) => S.alm.parchar('tareas', x.id, { epica: t.id })); } });
}

/* deja t entre «antes» y «despues» dentro de una lista. Si ya no hay espacio entre los dos números, reparte de nuevo. */
export function ordenPara(lista, i, id){
  const l = lista.filter((x) => x.id !== id), a = l[i - 1]?.orden ?? null, b = l[i]?.orden ?? null, o = ordenEntre(a, b);
  if(a != null && b != null && (b - a < 1e-3 || o <= a || o >= b)){
    const todos = tareasDe(l[0].proyecto).slice().sort(porOrden);
    todos.forEach((x, k) => S.alm.parchar('tareas', x.id, { orden: (k + 1) * 1024 }));
    const na = tarea(l[i - 1].id).orden, nb = tarea(l[i].id).orden; return ordenEntre(na, nb);
  }
  return o;
}

/* ---------- proyectos */
export function crearProyecto(d){
  const p = { id: nuevoId('p'), nombre: d.nombre.trim(), clave: d.clave, desc: d.desc || '', color: d.color || 'azul', lider: d.lider || null, sprints: !!d.sprints, columnas: columnasBase(), auto: { tomar: true, cerrar: true }, orden: proyectos().length, creado: ahora() };
  return S.alm.poner('proyectos', p);
}
export function borrarProyecto(p){
  const m = S.alm.mem, ts = [...m.tareas.values()].filter((t) => t.proyecto === p.id), ids = new Set(ts.map((t) => t.id));
  for(const c of [...m.comentarios.values()]) if(ids.has(c.tarea)) S.alm.borrar('comentarios', c.id);
  quitarAdjuntos([...m.adjuntos.values()].filter((a) => ids.has(a.tarea)));
  ts.forEach((t) => S.alm.borrar('tareas', t.id)); [...m.sprints.values()].filter((s) => s.proyecto === p.id).forEach((s) => S.alm.borrar('sprints', s.id));
  [...m.filtros.values()].filter((s) => s.proyecto === p.id).forEach((s) => S.alm.borrar('filtros', s.id));
  const cs = [...m.componentes.values()].filter((c) => c.proyecto === p.id), ic = new Set(cs.map((c) => c.id)); quitarAdjuntos([...m.adjuntos.values()].filter((a) => ic.has(a.tarea))); cs.forEach((c) => S.alm.borrar('componentes', c.id));
  [...m.proyectos.values()].filter((x) => x.cmdb === p.id).forEach((x) => S.alm.parchar('proyectos', x.id, { cmdb: null }));
  S.alm.borrar('proyectos', p.id);
}

/* ---------- sprints */
export function crearSprint(pid = S.proy){
  const n = sprintsDe(pid).length + 1;
  return S.alm.poner('sprints', { id: nuevoId('s'), proyecto: pid, nombre: `Sprint ${n}`, meta: '', estado: 'futuro', orden: Math.max(0, ...sprintsDe(pid).map((s) => s.orden ?? 0)) + 1 });
}
export const enSprint = (id) => tareasDe(sprint(id)?.proyecto).filter((t) => t.sprint === id && t.tipo !== 'epica').sort(porOrden);
export const sumaPuntos = (l) => l.reduce((a, t) => a + (+t.puntos || 0), 0);
export function iniciarSprint(s, d){
  const l = enSprint(s.id);
  S.alm.parchar('sprints', s.id, { ...d, estado: 'activo', iniciado: ahora(), inicial: { puntos: sumaPuntos(l), tareas: l.length } });
}
/* al cerrar se guarda la foto (lo comprometido y lo terminado) y lo que quedó se va a donde se diga */
export function cerrarSprint(s, destino){
  const l = enSprint(s.id), si = l.filter(hecha), no = l.filter((t) => !hecha(t));
  S.alm.parchar('sprints', s.id, { estado: 'cerrado', cerrado: ahora(), final: { puntos: sumaPuntos(si), tareas: si.length, quedaron: no.length } });
  let a = destino === 'nuevo' ? crearSprint(s.proyecto).id : destino || null;
  no.forEach((t) => cambiar(t, { sprint: a }, { sinReglas: true }));
  return { si: si.length, no: no.length, a };
}

/* ---------- comentarios y tiempo */
export const comentar = (t, texto) => { S.alm.poner('comentarios', { id: nuevoId('c'), tarea: t.id, proyecto: t.proyecto, quien: S.yo, fecha: ahora(), texto: texto.trim() }); S.alm.parchar('tareas', t.id, { actualizada: ahora() }); };
/* el día y la persona se pueden elegir: casi siempre las horas se anotan después, y a veces las captura quien lleva el reporte */
export const registrarTiempo = (t, min, nota, dia = hoy(), quien = S.yo) => { let f = ahora(); if(dia !== hoy()){ const d = deDia(dia); d.setHours(12); f = d.toISOString(); } S.alm.parchar('tareas', t.id, { actualizada: ahora() }, { registros: [{ q: quien, f, min, nota: nota || '' }] }); };
export const quitarTiempo = (t, i) => S.alm.parchar('tareas', t.id, { registros: (t.registros || []).filter((_, k) => k !== i), actualizada: ahora() });
export const tiempoDe = (t) => (t.registros || []).reduce((a, r) => a + r.min, 0);

/* ---------- operaciones con componentes */
export function cambiarC(c, parche){
  c = comp(c.id); if(!c) return null;
  const f = ahora(), d = {}, antes = {}, h = [];
  for(const [k, v] of Object.entries(parche)){
    if(igual(c[k] === '' ? null : c[k], v === '' ? null : v)) continue;
    d[k] = v === '' ? null : v ?? null; antes[k] = c[k] ?? null;
    h.push(['desc', 'extras', 'relaciones'].includes(k) ? { f, q: S.yo, c: k } : { f, q: S.yo, c: k, de: c[k] ?? null, a: d[k] });
  }
  if(!Object.keys(d).length) return null;
  const l = c.historial || []; d.actualizada = f;
  if(l.length + h.length > TOPE_HISTORIA) S.alm.parchar('componentes', c.id, { ...d, historial: [...l, ...h].slice(-TOPE_HISTORIA + 50) }); else S.alm.parchar('componentes', c.id, d, { historial: h });
  return antes;
}
export function cambiarCConAviso(c, parche, texto){ const antes = cambiarC(c, parche); if(antes) avisar(texto, { deshacer: () => cambiarC(c, antes) }); return antes; }
/* uno o varios de un jalón: el folio (IFR-C12) se aparta para todos en una sola petición */
export async function crearComps(l, p = casa()){
  if(!l.length) return [];
  const num = await S.alm.numero(`${p.id}-c`, (S.ix.comps.get(p.id) || []).reduce((m, c) => Math.max(m, c.num || 0), 0), l.length), f = ahora();
  return l.map((d, i) => S.alm.poner('componentes', Object.fromEntries(Object.entries({ estado: 'operacion', ...d, id: nuevoId('k') + i.toString(36), proyecto: p.id, num: num + i, nombre: d.nombre.trim(), clase: CLASES[d.clase] ? d.clase : 'otro', creada: f, actualizada: f, historial: [{ f, q: S.yo, c: 'creada' }] }).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)))));
}
export function borrarComp(c){
  const n = tareasC(c.id).length, k = claveC(c), regresan = quitarAdjuntos(adjDe(c.id)); S.alm.borrar('componentes', c.id);
  avisar(`${k} se borró${n ? `. ${n === 1 ? 'La tarea que lo mencionaba sigue' : `Las ${n} tareas que lo mencionaban siguen`} igual` : ''}`, { deshacer: () => { S.alm.poner('componentes', c); regresan(); } });
}
/* d: 0 = «c … a cada uno»; 1 = al revés. Se guarda siempre en quien lo dice de ida. Regresa cómo deshacerlo. */
export function relacionar(c, t, d, ids){
  const antes = new Map(), pone = (de, a) => { const x = comp(de), l = x?.relaciones || []; if(!x || de === a || l.some((r) => r.t === t && r.a === a) || t === 'conecta' && (comp(a)?.relaciones || []).some((r) => r.t === t && r.a === de)) return; if(!antes.has(de)) antes.set(de, l); cambiarC(x, { relaciones: [...l, { t, a }] }); };
  ids.forEach((i) => (d ? pone(i, c.id) : pone(c.id, i)));
  return { n: antes.size, regresa: () => antes.forEach((l, id) => { const x = comp(id); if(x) cambiarC(x, { relaciones: l.length ? l : null }); }) };
}
export function desligar(de, t, a){ const x = comp(de); if(!x) return; const l = (x.relaciones || []).filter((r) => !(r.t === t && r.a === a)), antes = x.relaciones; cambiarC(x, { relaciones: l.length ? l : null }); avisar('Relación quitada', { deshacer: () => cambiarC(x, { relaciones: antes }) }); }
/* pasar los componentes de un proyecto a otro (cuando dos proyectos son del mismo cliente) */
export async function mudarComps(de, a){
  const l = S.ix.comps.get(de.id) || []; if(!l.length) return 0;
  const num = await S.alm.numero(`${a.id}-c`, (S.ix.comps.get(a.id) || []).reduce((m, c) => Math.max(m, c.num || 0), 0), l.length);
  l.slice().sort((x, y) => x.num - y.num).forEach((c, i) => S.alm.parchar('componentes', c.id, { proyecto: a.id, num: num + i, origen: claveC(c) }));
  return l.length;
}

/* ---------- archivos adjuntos */
const conHistoria = (id, c, a) => S.alm.parchar(tarea(id) ? 'tareas' : 'componentes', id, { actualizada: ahora() }, { historial: [{ f: ahora(), q: S.yo, c, a }] });
/* suben uno tras otro; la ficha va enseñando cuánto lleva cada uno. Sólo se apuntan en la tarea cuando ya llegaron. */
export async function adjuntar(t, archivos, { pegado = false } = {}){
  const l = [...archivos], van = [], mal = [];
  for(const f of l){ const nombre = nombreDe(f, pegado); if(f.size > TOPE) mal.push(`«${nombre}» pesa más de 25 MB`); else if(!f.size) mal.push(`«${nombre}» está vacío o es una carpeta`); else { const x = { id: nuevoId('a'), tarea: t.id, nombre, tipo: tipoDe(f), peso: f.size, f, pct: 0 }; S.subiendo.set(x.id, x); van.push(x); } }
  S.alCambiarAdj();
  let si = 0;
  for(const x of van){
    const { id, tarea: de, nombre, tipo, peso } = x, a = { id, tarea: de, nombre, tipo, peso, quien: S.yo, fecha: ahora() };
    try {
      const mas = await S.arch.subir(id, x.f, a, (p) => { x.pct = p; S.alCambiarAdj(); });
      if(!cosa(de)) S.arch.borrar({ ...a, ...mas })?.catch?.(() => {});   // borraron la tarea mientras subía
      else { S.alm.poner('adjuntos', { ...a, ...mas }); conHistoria(de, 'adjunto', nombre); si++; }
    } catch (e) { mal.push(`«${nombre}»: ${e?.message || 'no se pudo subir'}`); }
    S.subiendo.delete(id); S.alCambiarAdj();
  }
  if(mal.length) avisar(`${mal.slice(0, 2).join('. ')}${mal.length > 2 ? ` y ${mal.length - 2} más` : ''}`.replace(/\.?$/, '.'), { malo: true });
  else if(si) avisar(si === 1 ? `«${van[0].nombre}» quedó en ${claveX(t)}` : `${si} archivos quedaron en ${claveX(t)}`);
}
/* El archivo se borra de verdad cuando ya pasó el momento de «Deshacer», o al cerrar la página. Regresa cómo deshacerlo. */
const porTirar = new Map();
const tirar = (a) => { if(porTirar.delete(a.id)) S.arch?.borrar(a)?.catch?.(() => {}); };
addEventListener('pagehide', () => [...porTirar.values()].forEach(tirar));
export function quitarAdjuntos(l){
  l.forEach((a) => { S.alm.borrar('adjuntos', a.id); porTirar.set(a.id, a); });
  const reloj = l.length ? setTimeout(() => l.forEach(tirar), 15000) : 0;
  return () => { clearTimeout(reloj); l.forEach((a) => { if(porTirar.delete(a.id)) S.alm.poner('adjuntos', a); }); };
}
export function quitarAdjunto(a){
  const regresa = quitarAdjuntos([a]); conHistoria(a.tarea, 'desadjunto', a.nombre);
  avisar(`Se quitó «${a.nombre}»`, { deshacer: () => { regresa(); conHistoria(a.tarea, 'adjunto', a.nombre); } });
}

export const valorPrioridad = (t) => PRIORIDADES[t.prioridad]?.v ?? 0;
