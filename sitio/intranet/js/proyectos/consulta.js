/* Proyectos 2ConnecX — búsqueda avanzada.
   Se escribe casi como se dice:  asignado = yo y estado != Hecho y vence <= +7d ordenar por prioridad desc
   También entiende las palabras en inglés que se usan en otras herramientas (assignee = currentUser() AND status != Done),
   para quien ya viene con sus filtros hechos. analizar(texto) regresa { filtro(t, ctx), orden } o lanza un error en
   español que dice en dónde se atoró. */
import { sinAcentos } from './util.js';
import { PRIORIDADES, TIPOS, CATEGORIAS, hoy, masDias, lunes, diaDe, esDia, aDia, esHora, instante, momento } from './modelo.js';

const ALIAS = {
  proyecto: 'proyecto', project: 'proyecto', clave: 'clave', key: 'clave', issuekey: 'clave', issue: 'clave', id: 'clave',
  tipo: 'tipo', type: 'tipo', issuetype: 'tipo', estado: 'estado', status: 'estado', columna: 'estado', categoria: 'categoria', statuscategory: 'categoria',
  prioridad: 'prioridad', priority: 'prioridad', asignado: 'asignado', asignada: 'asignado', responsable: 'asignado', assignee: 'asignado',
  informador: 'informador', reporter: 'informador', creador: 'informador', creator: 'informador', pidio: 'informador',
  sprint: 'sprint', epica: 'epica', epic: 'epica', 'epic link': 'epica', epiclink: 'epica', parent: 'epica',
  etiqueta: 'etiquetas', etiquetas: 'etiquetas', label: 'etiquetas', labels: 'etiquetas', puntos: 'puntos', points: 'puntos', 'story points': 'puntos', storypoints: 'puntos',
  vence: 'vence', vencimiento: 'vence', due: 'vence', duedate: 'vence', inicio: 'inicio', start: 'inicio', startdate: 'inicio',
  creada: 'creada', creado: 'creada', created: 'creada', actualizada: 'actualizada', actualizado: 'actualizada', updated: 'actualizada',
  terminada: 'terminada', resuelta: 'terminada', resolved: 'terminada', resolutiondate: 'terminada',
  texto: 'texto', text: 'texto', titulo: 'titulo', summary: 'titulo', resumen: 'titulo', descripcion: 'desc', description: 'desc', componente: 'componentes', componentes: 'componentes', component: 'componentes', ci: 'componentes', afecta: 'componentes', orden: 'orden', rank: 'orden',
};
const FECHAS = new Set(['vence', 'inicio', 'creada', 'actualizada', 'terminada']);
const CAMPO_N = { proyecto: 'proyecto', clave: 'clave', tipo: 'tipo', estado: 'estado', categoria: 'categoría', prioridad: 'prioridad', asignado: 'asignado', informador: 'informador', sprint: 'sprint', epica: 'épica', etiquetas: 'etiqueta', puntos: 'puntos', vence: 'vence', inicio: 'inicio', creada: 'creada', actualizada: 'actualizada', terminada: 'terminada', texto: 'texto', titulo: 'título', desc: 'descripción', componentes: 'componente', orden: 'orden' };
export const CAMPOS = [...new Set(Object.values(ALIAS))].map((c) => CAMPO_N[c]);

class ErrorConsulta extends Error { constructor(m, p){ super(m); this.pos = p; } }

function partir(s){
  const l = []; let i = 0;
  while(i < s.length){
    const c = s[i];
    if(/\s/.test(c)){ i++; continue; }
    if(c === '"' || c === "'" || c === '«' || c === '“'){
      const f = c === '«' ? '»' : c === '“' ? '”' : c, j = s.indexOf(f, i + 1);
      if(j < 0) throw new ErrorConsulta('Falta cerrar las comillas', i);
      l.push({ t: 'texto', v: s.slice(i + 1, j), p: i, cita: true }); i = j + 1; continue;
    }
    const op = /^(!=|<>|>=|<=|!~|=|>|<|~)/.exec(s.slice(i));
    if(op){ l.push({ t: 'op', v: op[0] === '<>' ? '!=' : op[0], p: i }); i += op[0].length; continue; }
    if(c === '(' || c === ')' || c === ','){ l.push({ t: c, v: c, p: i }); i++; continue; }
    const m = /^[^\s()=!<>~,"'«»“”]+(\(\))?/.exec(s.slice(i));
    if(!m) throw new ErrorConsulta(`No entiendo «${c}»`, i);
    l.push({ t: 'texto', v: m[0], p: i }); i += m[0].length;
  }
  return l;
}

export function analizar(texto){
  const l = partir(texto); let i = 0;
  const N = (k = 0) => (l[i + k] && !l[i + k].cita && l[i + k].t === 'texto' ? sinAcentos(l[i + k].v) : '');
  const es = (...p) => p.includes(N());
  const falla = (m) => { throw new ErrorConsulta(m, l[i] ? l[i].p : texto.length); };

  const oDe = () => { let a = yDe(); while(es('o', 'or', '||')){ i++; const x = a, b = yDe(); a = (t, c) => x(t, c) || b(t, c); } return a; };
  const yDe = () => { let a = noDe(); while(es('y', 'e', 'and', '&&')){ i++; const x = a, b = noDe(); a = (t, c) => x(t, c) && b(t, c); } return a; };
  const noDe = () => {
    if(es('no', 'not')){ i++; const a = noDe(); return (t, c) => !a(t, c); }
    if(l[i]?.t === '('){ i++; const a = oDe(); if(l[i]?.t !== ')') falla('Falta cerrar el paréntesis'); i++; return a; }
    return condicion();
  };
  const campoDe = () => {
    if(!l[i]) falla('Falta el campo');
    const dos = N() && N(1) ? `${N()} ${N(1)}` : '';
    if(ALIAS[dos]){ i += 2; return ALIAS[dos]; }
    const c = ALIAS[sinAcentos(l[i].v)];
    if(!c) falla(`No conozco el campo «${l[i].v}». Usa: ${['estado', 'asignado', 'prioridad', 'tipo', 'etiqueta', 'sprint', 'épica', 'vence', 'creada', 'texto'].join(', ')}`);
    i++; return c;
  };
  const valorDe = () => { if(!l[i] || l[i].t !== 'texto') falla('Falta el valor'); return l[i++].v; };
  function condicion(){
    const campo = campoDe();
    if(es('es', 'is', 'esta')){
      i++; let no = false; if(es('no', 'not')){ i++; no = true; }
      if(!es('vacio', 'vacia', 'empty', 'null', 'nulo')) falla('Después de «es» va «vacío» o «no vacío»');
      i++; return (t, c) => vacio(leer(t, campo, c)) !== no;
    }
    let neg = false;
    if(es('no', 'not') && ['en', 'in'].includes(N(1))){ neg = true; i++; }
    if(es('en', 'in')){
      i++; const vs = [];
      if(l[i]?.t === '('){ i++; do { vs.push(valorDe()); } while(l[i]?.t === ',' && ++i); if(l[i]?.t !== ')') falla('Falta cerrar el paréntesis de la lista'); i++; }
      else vs.push(valorDe());
      return (t, c) => vs.some((v) => igual(t, campo, v, c)) !== neg;
    }
    if(l[i]?.t !== 'op') falla(`Después de «${CAMPO_N[campo]}» va =, !=, >, <, ~, «en (…)» o «es vacío»`);
    const op = l[i++].v, v = valorDe();
    if(['vacio', 'empty', 'null'].includes(sinAcentos(v)) && (op === '=' || op === '!=')) return (t, c) => vacio(leer(t, campo, c)) === (op === '=');
    if(op === '=') return (t, c) => igual(t, campo, v, c);
    if(op === '!=') return (t, c) => !igual(t, campo, v, c);
    if(op === '~' || op === '!~') return (t, c) => contiene(t, campo, v, c) === (op === '~');
    if(FECHAS.has(campo)) fecha(v, falla);   // que avise de una fecha mal escrita desde ahora, no al filtrar
    else if(campo !== 'puntos' && campo !== 'prioridad' && campo !== 'clave') falla(`«${CAMPO_N[campo]}» no se compara con ${op}`);
    return (t, c) => { const b = medir(t, campo, v, c), a = medir(t, campo, null, c, b); return a == null || b == null ? false : op === '>' ? a > b : op === '<' ? a < b : op === '>=' ? a >= b : a <= b; };
  }

  let filtro = () => true; const orden = [];
  const empiezaOrden = () => (es('ordenar', 'orden', 'order') && ['por', 'by'].includes(N(1)));
  if(l.length && !empiezaOrden()) filtro = oDe();
  if(empiezaOrden()){
    i += 2;
    do { const c = campoDe(); let d = 1; if(es('asc', 'ascendente')) i++; else if(es('desc', 'descendente')){ d = -1; i++; } orden.push({ c, d }); } while(l[i]?.t === ',' && ++i);
  }
  if(i < l.length) falla(`Sobra «${l[i].v}». Para unir condiciones usa «y» u «o»`);
  return { filtro, orden };
}

const vacio = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
function leer(t, campo, c){
  if(campo === 'clave') return c.clave(t);
  if(campo === 'estado') return c.estado(t).n;
  if(campo === 'categoria') return c.estado(t).cat;
  if(campo === 'epica') return t.epica || t.padre;
  if(campo === 'componentes') return c.comps(t);
  if(campo === 'texto') return [t.titulo, t.desc, c.clave(t), (t.etiquetas || []).join(' '), c.comentarios(t)].join(' ');
  return t[campo];
}
/* «-7d», «+2s» (semanas), «+1m» (meses), hoy(), inicioSemana(), 2026-12-31, 31/12/2026. Con hora regresa «2026-12-31T15:30»:
   ahora(), "2026-12-31 15:30", "31/12/2026 3:30 pm" */
export function fecha(v, falla){
  const s = sinAcentos(v).replace(/\(\)$/, '');
  if(['hoy', 'today', 'startofday'].includes(s)) return hoy();
  if(['ahora', 'now'].includes(s)) return instante();
  const rel = /^(.+?)[t ]\s*(\d{1,2}):(\d{2})\s*(?:([ap])\.?\s*m\.?)?$/.exec(s);
  if(rel){ const h = `${String(rel[4] ? +rel[2] % 12 + (rel[4] === 'p' ? 12 : 0) : +rel[2]).padStart(2, '0')}:${rel[3]}`, d = fecha(rel[1], falla); if(d && esHora(h)) return `${d.slice(0, 10)}T${h}`; }
  if(['manana', 'tomorrow'].includes(s)) return masDias(hoy(), 1);
  if(['ayer', 'yesterday'].includes(s)) return masDias(hoy(), -1);
  if(['iniciosemana', 'startofweek'].includes(s)) return lunes(hoy());
  if(['finsemana', 'endofweek'].includes(s)) return masDias(lunes(hoy()), 6);
  if(['iniciomes', 'startofmonth'].includes(s)) return hoy().slice(0, 8) + '01';
  if(['finmes', 'endofmonth'].includes(s)){ const d = new Date(); return aDia(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
  const r = /^([+-]?\d+)(d|s|w|m)$/.exec(s);
  if(r){ if(r[2] === 'm'){ const d = new Date(); d.setMonth(d.getMonth() + +r[1]); return aDia(d); } return masDias(hoy(), +r[1] * (r[2] === 'd' ? 1 : 7)); }
  if(esDia(s)) return s;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if(m){ const x = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; if(esDia(x)) return x; }
  if(falla) falla(`No entiendo la fecha «${v}». Usa 2026-12-31, "2026-12-31 15:30", hoy(), ahora() o -7d`);
  return null;
}
function igual(t, campo, v, c){
  const n = sinAcentos(v), f = n.replace(/\(\)$/, '');
  if(campo === 'asignado' || campo === 'informador'){
    if(['yo', 'mi', 'currentuser', 'me'].includes(f)) return !!c.yo && t[campo] === c.yo;
    const p = c.persona(t[campo]);
    return !!p && [p.id, p.nombre, p.correo].some((x) => x && (sinAcentos(x) === n || sinAcentos(x).split(' ')[0] === n));
  }
  if(campo === 'proyecto'){ const p = c.proyecto(t); return !!p && (sinAcentos(p.clave) === n || sinAcentos(p.nombre) === n); }
  if(campo === 'sprint'){ const s = c.sprint(t.sprint); return ['activo', 'sprintactivo', 'opensprints', 'abierto'].includes(f) ? s?.estado === 'activo' : !!s && sinAcentos(s.nombre) === n; }
  if(campo === 'epica'){ const e = c.tarea(t.epica || t.padre); return !!e && (sinAcentos(c.clave(e)) === n || sinAcentos(e.titulo) === n); }
  if(campo === 'tipo') return t.tipo === n || sinAcentos(TIPOS[t.tipo]?.n) === n || ({ epic: 'epica', story: 'historia', task: 'tarea', bug: 'error', subtask: 'subtarea', 'sub-task': 'subtarea' })[n] === t.tipo;
  if(campo === 'prioridad') return t.prioridad === n || sinAcentos(PRIORIDADES[t.prioridad]?.n) === n || ({ highest: 'urgente', high: 'alta', medium: 'media', low: 'baja', lowest: 'baja' })[n] === t.prioridad;
  if(campo === 'estado'){ const e = c.estado(t); return sinAcentos(e.n) === n || sinAcentos(e.id) === n || ({ done: 'hecho', 'to do': 'pendiente', todo: 'pendiente', 'in progress': 'curso' })[n] === e.cat; }
  if(campo === 'categoria'){ const e = c.estado(t); return e.cat === n || sinAcentos(CATEGORIAS[e.cat]) === n || ({ done: 'hecho', 'to do': 'pendiente', 'in progress': 'curso' })[n] === e.cat; }
  if(campo === 'etiquetas') return (t.etiquetas || []).some((e) => sinAcentos(e) === n);
  if(campo === 'componentes') return c.comps(t).some((x) => sinAcentos(x) === n);
  if(campo === 'puntos') return t.puntos != null && +t.puntos === +n;
  if(FECHAS.has(campo)){ const b = fecha(v), a = medir(t, campo, null, c, b); return a != null && a === b; }
  if(campo === 'texto') return contiene(t, campo, v, c);
  return sinAcentos(leer(t, campo, c)) === n;
}
const contiene = (t, campo, v, c) => {
  const n = sinAcentos(v);
  if(campo === 'asignado' || campo === 'informador') return sinAcentos(c.persona(t[campo])?.nombre || '').includes(n);
  if(campo === 'sprint') return sinAcentos(c.sprint(t.sprint)?.nombre || '').includes(n);
  if(campo === 'epica') return sinAcentos(c.tarea(t.epica || t.padre)?.titulo || '').includes(n);
  const x = leer(t, campo, c);
  return sinAcentos(Array.isArray(x) ? x.join(' ') : x ?? '').includes(n);
};
/* valor comparable: con v, el de la consulta; sin v, el de la tarea. Si la consulta trae hora (contra), la tarea también se mide con hora */
function medir(t, campo, v, c, contra){
  if(FECHAS.has(campo)){ if(v != null) return fecha(v); const x = t[campo], h = String(contra).includes('T'); return !x ? null : x.length > 10 ? (h ? instante(new Date(x)) : diaDe(x)) : h ? momento(t, campo) : x; }
  if(campo === 'prioridad'){ if(v == null) return PRIORIDADES[t.prioridad]?.v ?? null; const n = sinAcentos(v); return (PRIORIDADES[n] || PRIORIDADES[{ highest: 'urgente', high: 'alta', medium: 'media', low: 'baja' }[n]])?.v ?? null; }
  if(campo === 'clave'){ const k = v == null ? t.num : +String(v).split('-').pop(); return Number.isFinite(k) ? k : null; }
  const k = v == null ? t[campo] : v; return k == null || k === '' ? null : +k;
}
/* comparador para «ordenar por» y para los encabezados de la lista */
export function comparador(orden, c){
  const val = (t, campo) => {
    if(campo === 'prioridad') return PRIORIDADES[t.prioridad]?.v ?? 0;
    if(campo === 'clave') return t.num;
    if(campo === 'estado') return (c.proyecto(t)?.columnas || []).findIndex((x) => x.id === t.estado);
    if(campo === 'asignado' || campo === 'informador') return c.persona(t[campo])?.nombre || null;
    if(campo === 'sprint') return c.sprint(t.sprint)?.nombre || null;
    if(campo === 'epica') return c.tarea(t.epica || t.padre)?.titulo || null;
    if(campo === 'proyecto') return c.proyecto(t)?.nombre || null;
    if(campo === 'tipo') return TIPOS[t.tipo]?.n;
    if(campo === 'etiquetas') return (t.etiquetas || []).join(' ') || null;
    if(campo === 'componentes') return c.comps(t)[0] || null;
    if(campo === 'vence' || campo === 'inicio') return momento(t, campo);
    const x = t[campo]; return x === '' ? null : x ?? null;
  };
  return (a, b) => {
    for(const { c: campo, d } of orden){
      const x = val(a, campo), y = val(b, campo);
      if(x === y) continue;
      if(x == null) return 1;            // lo vacío siempre al final, suba o baje el orden
      if(y == null) return -1;
      const r = typeof x === 'string' ? x.localeCompare(y, 'es', { numeric: true, sensitivity: 'base' }) : x - y;
      if(r) return r * d;
    }
    return (a.orden ?? 0) - (b.orden ?? 0);
  };
}
