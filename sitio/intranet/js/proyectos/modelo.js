/* Proyectos 2ConnecX — modelo: tipos, estados, fechas, orden y cuentas. No toca la pantalla: se prueba en node. */
export const TIPOS = {
  epica: { n: 'Épica', nn: 'Épicas' },
  historia: { n: 'Historia', nn: 'Historias' },
  tarea: { n: 'Tarea', nn: 'Tareas' },
  error: { n: 'Error', nn: 'Errores' },
  subtarea: { n: 'Subtarea', nn: 'Subtareas' },
};
export const PRIORIDADES = { urgente: { n: 'Urgente', v: 4 }, alta: { n: 'Alta', v: 3 }, media: { n: 'Media', v: 2 }, baja: { n: 'Baja', v: 1 } };
export const CATEGORIAS = { pendiente: 'Por hacer', curso: 'En curso', hecho: 'Hecho' };
export const COLORES = ['azul', 'cian', 'menta', 'oro', 'coral', 'violeta', 'rosa', 'indigo'];
export const ENLACES = { bloquea: ['Bloquea a', 'Bloqueada por'], relacionada: ['Relacionada con', 'Relacionada con'], duplica: ['Duplica a', 'Duplicada por'] };
export const columnasBase = () => [
  { id: 'por-hacer', n: 'Por hacer', cat: 'pendiente', tope: 0 },
  { id: 'en-curso', n: 'En curso', cat: 'curso', tope: 0 },
  { id: 'en-revision', n: 'En revisión', cat: 'curso', tope: 0 },
  { id: 'hecho', n: 'Hecho', cat: 'hecho', tope: 0 },
];

/* ---------- identificadores */
export const nuevoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const claveDe = (proy, t) => `${proy ? proy.clave : '?'}-${t.num}`;
export function sugerirClave(nombre, usadas = []){
  const limpio = String(nombre).normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().split(/\s+/).filter((p) => p && !['DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'Y', 'PARA'].includes(p));
  let c = limpio.length > 1 ? limpio.map((p) => p[0]).join('').slice(0, 4) : (limpio[0] || '').slice(0, 3);
  c = c.replace(/^\d+/, '') || 'PRO';
  if(c.length < 2) c = (limpio[0] || 'PRO').slice(0, 3);
  let r = c, k = 2; while(usadas.includes(r)) r = c + k++;
  return r;
}

/* ---------- fechas: «2026-12-24» siempre en hora local (new Date('2026-12-24') se va al día anterior en México) */
const p2 = (n) => String(n).padStart(2, '0');
export const aDia = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const deDia = (s) => { const [a, m, d] = String(s).split('-').map(Number); return new Date(a, m - 1, d); };
export const hoy = () => aDia(new Date());
export const ahora = () => new Date().toISOString();
export const masDias = (s, n) => { const d = deDia(s); d.setDate(d.getDate() + n); return aDia(d); };
export const diasEntre = (a, b) => Math.round((deDia(b) - deDia(a)) / 864e5);
export const diaDe = (iso) => aDia(new Date(iso));
export const lunes = (s) => { const d = deDia(s); return masDias(s, -((d.getDay() + 6) % 7)); };
export const esDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && aDia(deDia(s)) === s;
const F = (o) => new Intl.DateTimeFormat('es-MX', o);
const fCorta = F({ day: 'numeric', month: 'short' }), fLarga = F({ day: 'numeric', month: 'long', year: 'numeric' }), fHora = F({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }), fMes = F({ month: 'long', year: 'numeric' }), fAnio = F({ day: 'numeric', month: 'short', year: 'numeric' });
export const corta = (s) => { const d = deDia(s); return (d.getFullYear() === new Date().getFullYear() ? fCorta : fAnio).format(d).replace('.', ''); };
export const larga = (s) => fLarga.format(deDia(s));
export const conHora = (iso) => fHora.format(new Date(iso));
const fMesC = new Intl.DateTimeFormat('es-MX', { month: 'short' });
export const mesCorto = (s, anio = true) => { const d = deDia(s), t = fMesC.format(d).replace('.', ''); return `${t[0].toUpperCase()}${t.slice(1)}${anio ? ` ${d.getFullYear()}` : ''}`; };
export const mesDe = (s) => { const t = fMes.format(deDia(s)); return t[0].toUpperCase() + t.slice(1); };
/* ---------- hora: «15:30», opcional. Va en su propio campo (vence y venceHora): lo que se acomoda por día —calendario,
   cronograma, reportes— no se entera, y una tarea sin hora vale para todo el día. */
const fReloj = F({ hour: 'numeric', minute: '2-digit' });
export const esHora = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '');
export const horaCorta = (s) => fReloj.format(new Date(2000, 0, 1, +s.slice(0, 2), +s.slice(3)));
export const horaMini = (s) => horaCorta(s).replace(':00', '');
export const conReloj = (dia, hora) => `${corta(dia)}${hora ? `, ${horaCorta(hora)}` : ''}`;
export const instante = (d = new Date()) => `${aDia(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
/* fecha y hora en un solo texto que se compara. Sin hora, empieza con el día y vence cuando el día termina. */
export const momento = (t, campo) => (t[campo] ? `${t[campo]}T${t[`${campo}Hora`] || (campo === 'inicio' ? '00:00' : '24:00')}` : null);
export const yaVencio = (t) => !!t.vence && momento(t, 'vence') < instante();
/* que nunca termine antes de empezar: si se movió el inicio, empuja al final; si se movió el final, jala al inicio */
const FH = ['inicio', 'inicioHora', 'vence', 'venceHora'];
export function cuadrarFechas(t, p){
  if(!FH.some((c) => c in p)) return p;
  const r = Object.fromEntries(FH.map((c) => [c, (c in p ? p[c] : t[c]) || null])), manda = ('inicio' in p || 'inicioHora' in p) && !('vence' in p || 'venceHora' in p);
  if(r.inicio && r.vence && r.inicio > r.vence){ if(manda) r.vence = r.inicio; else r.inicio = r.vence; }
  if(!r.inicio) r.inicioHora = null;
  if(!r.vence) r.venceHora = null;
  if(r.inicio === r.vence && r.inicioHora && r.venceHora && r.inicioHora > r.venceHora){ if(manda) r.venceHora = r.inicioHora; else r.inicioHora = r.venceHora; }
  return { ...p, ...r };
}
export function hace(iso){
  const s = (Date.now() - new Date(iso)) / 1000;
  if(s < 60) return 'hace un momento';
  if(s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if(s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = diasEntre(diaDe(iso), hoy());
  return d <= 1 ? 'ayer' : d < 7 ? `hace ${d} días` : corta(diaDe(iso));
}
export function vencimiento(t, hecha){
  if(!t.vence) return null;
  const d = diasEntre(hoy(), t.vence), h = t.venceHora ? `, ${horaCorta(t.venceHora)}` : '';
  if(hecha) return { t: corta(t.vence) + h, c: '' };
  return d < 0 ? { t: d === -1 ? 'Venció ayer' : `Venció hace ${-d} d`, c: 'es-tarde' } : d === 0 ? (yaVencio(t) ? { t: `Venció hoy${h}`, c: 'es-tarde' } : { t: `Hoy${h}`, c: 'es-hoy' }) : d === 1 ? { t: `Mañana${h}`, c: 'es-hoy' } : { t: corta(t.vence) + h, c: '' };
}

/* ---------- orden: cada tarea trae un número; para meterla entre dos se usa el punto medio, así mover una tarjeta
   cambia un solo registro y no toda la columna. */
export const porOrden = (a, b) => (a.orden ?? 0) - (b.orden ?? 0) || (a.num ?? 0) - (b.num ?? 0);
export function ordenEntre(antes, despues){
  if(antes == null && despues == null) return 1024;
  if(antes == null) return despues - 1024;
  if(despues == null) return antes + 1024;
  return (antes + despues) / 2;
}

/* ---------- estados */
export const columnaDe = (proy, id) => (proy?.columnas || []).find((c) => c.id === id) || (proy?.columnas || [])[0] || { id: '', n: '—', cat: 'pendiente' };
export const catDe = (proy, t) => columnaDe(proy, t.estado).cat;
export const estaHecha = (proy, t) => catDe(proy, t) === 'hecho';

/* ---------- historia: qué valor tenía un campo en un momento dado (para las gráficas) */
export function valorEn(t, campo, iso){
  let v = t[campo] ?? null;
  const l = (t.historial || []).filter((x) => x.c === campo && x.f > iso).sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : 0));
  for(const x of l) v = x.de ?? null;
  return v;
}
const finDia = (dia) => { const d = deDia(dia); d.setHours(23, 59, 59, 999); return d.toISOString(); };
/* trabajo que falta al cierre de cada día del sprint */
export function quemado(proy, sprint, tareas, medida = 'puntos'){
  const fin = sprint.fin || masDias(sprint.inicio, 14), dias = Math.max(1, diasEntre(sprint.inicio, fin)), corte = sprint.cerrado ? diaDe(sprint.cerrado) : hoy();
  const peso = (t) => (medida === 'puntos' ? +t.puntos || 0 : 1);
  const lote = tareas.filter((t) => t.tipo !== 'epica' && t.tipo !== 'subtarea' && (t.sprint === sprint.id || (t.historial || []).some((x) => x.c === 'sprint' && (x.de === sprint.id || x.a === sprint.id))));
  const real = [];
  for(let i = 0; i <= dias; i++){
    const dia = masDias(sprint.inicio, i);
    if(dia > corte) break;
    // el último punto de un sprint cerrado se mide en el momento del cierre: al cerrar, lo pendiente sale del sprint
    const iso = sprint.cerrado && dia >= corte ? new Date(new Date(sprint.cerrado) - 1).toISOString() : finDia(dia);
    let resta = 0;
    for(const t of lote){
      if(t.creada > iso || valorEn(t, 'sprint', iso) !== sprint.id) continue;
      if(columnaDe(proy, valorEn(t, 'estado', iso)).cat !== 'hecho') resta += peso(t);
    }
    real.push({ dia, v: resta });
  }
  const inicial = sprint.inicial?.[medida] ?? (real[0] ? real[0].v : 0);
  return { dias, inicial, real, ideal: Array.from({ length: dias + 1 }, (_, i) => ({ dia: masDias(sprint.inicio, i), v: inicial * (1 - i / dias) })) };
}
/* cuántas tareas había en cada categoría al cierre de cada día */
export function flujo(proy, tareas, dias = 30){
  const l = tareas.filter((t) => t.tipo !== 'epica' && t.tipo !== 'subtarea');
  return Array.from({ length: dias }, (_, i) => {
    const dia = masDias(hoy(), i - dias + 1), iso = finDia(dia), r = { dia, pendiente: 0, curso: 0, hecho: 0 };
    for(const t of l) if(t.creada <= iso) r[columnaDe(proy, valorEn(t, 'estado', iso)).cat]++;
    return r;
  });
}
export function creadasTerminadas(tareas, semanas = 8){
  const base = lunes(hoy()), l = tareas.filter((t) => t.tipo !== 'epica' && t.tipo !== 'subtarea');
  return Array.from({ length: semanas }, (_, i) => {
    const ini = masDias(base, (i - semanas + 1) * 7), fin = masDias(ini, 6), en = (iso) => iso && diaDe(iso) >= ini && diaDe(iso) <= fin;
    return { ini, fin, creadas: l.filter((t) => en(t.creada)).length, terminadas: l.filter((t) => en(t.terminada)).length };
  });
}
/* tiempo de ciclo: de que se empezó a que se terminó, en días (mediana, que no se deja llevar por una tarea atorada) */
export function cicloMediano(tareas, desde){
  const d = tareas.filter((t) => t.terminada && t.empezada && (!desde || diaDe(t.terminada) >= desde)).map((t) => (new Date(t.terminada) - new Date(t.empezada)) / 864e5).sort((a, b) => a - b);
  return d.length ? { n: d.length, dias: d.length % 2 ? d[(d.length - 1) / 2] : (d[d.length / 2 - 1] + d[d.length / 2]) / 2 } : null;
}

/* ---------- tiempo: «1h 30m», «2d», «45m», «1.5h». Un día son 8 horas de trabajo y una semana, 5 días. */
export function aMinutos(s){
  const t = String(s || '').trim().toLowerCase().replace(',', '.');
  if(!t) return null;
  if(/^\d+(\.\d+)?$/.test(t)) return Math.round(+t * 60);
  let m = 0, ok = false;
  const resto = t.replace(/(\d+(?:\.\d+)?)\s*(semanas?|sem|s|w|dias?|días?|d|horas?|hrs?|h|minutos?|mins?|m)(?![a-z])/g, (_, n, u) => { ok = true; m += +n * (/^(s|w)/.test(u) ? 2400 : /^d/.test(u) ? 480 : /^h/.test(u) ? 60 : 1); return ''; });
  return ok && !resto.trim() ? Math.round(m) : null;
}
export function deMinutos(m){
  if(!m) return '0m';
  const d = Math.floor(m / 480), hh = Math.floor((m % 480) / 60), mm = m % 60;
  return [d && `${d}d`, hh && `${hh}h`, mm && `${mm}m`].filter(Boolean).join(' ');
}
/* «37.5 h»: para reportes al cliente, donde un día de 8 horas no significa nada */
export const enHoras = (m) => `${(Math.round((m || 0) / 6) / 10).toLocaleString('es-MX', { maximumFractionDigits: 1 })} h`;
export const masMeses = (mes, n) => { const [a, m] = mes.split('-').map(Number); return aDia(new Date(a, m - 1 + n, 1)).slice(0, 7); };
/* horas registradas en un mes («2026-12»): total, por persona, por tarea y por semana; cada registro cuenta en el día en que se trabajó */
export function horasDelMes(tareas, mes){
  const reg = [], q = new Map(), t = new Map();
  for(const x of tareas) for(const r of x.registros || []){ const dia = diaDe(r.f); if(dia.slice(0, 7) !== mes || !(r.min > 0)) continue; reg.push({ dia, t: x, q: r.q, min: r.min, nota: r.nota || '' }); q.set(r.q, (q.get(r.q) || 0) + r.min); const y = t.get(x.id) || { t: x, min: 0, q: new Set() }; y.min += r.min; y.q.add(r.q); t.set(x.id, y); }
  reg.sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0));
  const semanas = [], ini = `${mes}-01`, fin = masDias(`${masMeses(mes, 1)}-01`, -1);
  for(let d = ini; d <= fin; d = masDias(lunes(d), 7)){ const a = masDias(lunes(d), 6), hasta = a < fin ? a : fin; semanas.push({ ini: d, fin: hasta, min: reg.reduce((s, r) => s + (r.dia >= d && r.dia <= hasta ? r.min : 0), 0) }); }
  return { mes, ini, fin, total: reg.reduce((s, r) => s + r.min, 0), registros: reg, personas: [...q].map(([k, min]) => ({ q: k, min })).sort((a, b) => b.min - a.min), tareas: [...t.values()].sort((a, b) => b.min - a.min), semanas };
}
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
