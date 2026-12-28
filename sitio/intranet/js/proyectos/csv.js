/* Proyectos 2ConnecX — entrar y salir con CSV. Lee el CSV que exporta Jira (encabezados en inglés o en español) y
   cualquier otro con una columna de título. */
import { sinAcentos } from './util.js';
import { aDia, esDia, esHora } from './modelo.js';

export function leerCsv(txt){
  txt = txt.replace(/^\uFEFF/, '');
  const cab = txt.slice(0, txt.indexOf('\n') < 0 ? undefined : txt.indexOf('\n'));
  const sep = [',', ';', '\t'].map((s) => [cab.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];   // Excel en español guarda con «;»
  const filas = []; let f = [], c = '', q = false;
  for(let i = 0; i < txt.length; i++){
    const x = txt[i];
    if(q){ if(x === '"'){ if(txt[i + 1] === '"'){ c += '"'; i++; } else q = false; } else c += x; }
    else if(x === '"' && c === '') q = true;
    else if(x === sep){ f.push(c); c = ''; }
    else if(x === '\n' || x === '\r'){ if(x === '\r' && txt[i + 1] === '\n') i++; f.push(c); c = ''; if(f.some((v) => v !== '')) filas.push(f); f = []; }
    else c += x;
  }
  f.push(c); if(f.some((v) => v !== '')) filas.push(f);
  return filas;
}
export const hacerCsv = (filas) => '\uFEFF' + filas.map((f) => f.map((v) => {
  let s = v == null ? '' : String(v);
  if(/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = "'" + s;   // que Excel no ejecute como fórmula lo que escribió alguien
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}).join(',')).join('\r\n');

const COLS = {
  titulo: ['summary', 'resumen', 'titulo', 'title', 'nombre', 'name', 'tarea', 'task'], clave: ['issue key', 'clave de incidencia', 'clave', 'key'], idViejo: ['issue id', 'id de la incidencia', 'id'],
  tipo: ['issue type', 'tipo de incidencia', 'tipo de actividad', 'tipo', 'type', 'work type'], estado: ['status', 'estado'], categoria: ['status category', 'categoria de estado'], prioridad: ['priority', 'prioridad'],
  asignado: ['assignee', 'persona asignada', 'responsable', 'asignado'], informador: ['reporter', 'informador', 'creator', 'creador'], desc: ['description', 'descripcion'],
  etiquetas: ['labels', 'etiquetas', 'etiqueta', 'label'], puntos: ['custom field (story points)', 'custom field (story point estimate)', 'campo personalizado (story points)', 'story points', 'puntos', 'puntos de historia', 'points'],
  vence: ['due date', 'due', 'fecha de vencimiento', 'vence', 'vencimiento'], inicio: ['custom field (start date)', 'start date', 'fecha de inicio', 'inicio'], creada: ['created', 'creada', 'creado'], terminada: ['resolved', 'resuelta', 'terminada'],
  sprint: ['sprint'], epica: ['custom field (epic link)', 'epic link', 'parent key', 'parent', 'epica', 'padre', 'parent id', 'campo personalizado (epic link)'], epicaNombre: ['custom field (epic name)', 'epic name', 'parent summary'], comentarios: ['comment', 'comments', 'comentario', 'comentarios'],
};
const TIPO = { epic: 'epica', epica: 'epica', story: 'historia', historia: 'historia', bug: 'error', error: 'error', defecto: 'error', incidente: 'error', task: 'tarea', tarea: 'tarea', subtask: 'subtarea', 'sub-task': 'subtarea', subtarea: 'subtarea' };
const PRIO = { highest: 'urgente', 'mas alta': 'urgente', urgente: 'urgente', critical: 'urgente', critica: 'urgente', blocker: 'urgente', high: 'alta', alta: 'alta', major: 'alta', medium: 'media', media: 'media', low: 'baja', baja: 'baja', minor: 'baja', lowest: 'baja', 'mas baja': 'baja', trivial: 'baja' };
export const CAT = (s) => { const n = sinAcentos(s); return /^(done|hecho|hecha|closed|cerrad|resolved|resuelt|terminad|finaliz|complet|listo|cancel)/.test(n) ? 'hecho' : /^(in progress|en curso|en progreso|in review|en revis|review|testing|prueba|qa|doing|haciendo|bloque|block)/.test(n) ? 'curso' : 'pendiente'; };

const MESES = { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, oct: 10, nov: 11, dec: 12, dic: 12 };
export function fechaSuelta(s){
  s = String(s || '').trim(); if(!s) return null;
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if(m) return esDia(m[0]) ? m[0] : null;
  m = /^(\d{1,2})[\/\- ]([A-Za-zé]{3})[a-z.]*[\/\- ](\d{2,4})/.exec(s);          // 24/Dec/26 2:48 AM
  if(m && MESES[m[2].toLowerCase()]) return armar(m[3], MESES[m[2].toLowerCase()], m[1]);
  m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(s);                      // 24/12/2026: día primero, como se escribe en México
  if(m) return +m[2] > 12 ? armar(m[3], m[1], m[2]) : armar(m[3], m[2], m[1]);
  const d = new Date(s); return isNaN(d) ? null : aDia(d);
}
/* la hora que venga junto a la fecha. Jira pone 12:00 AM (o 0:00) cuando no hay hora: eso no es medianoche, es «sin hora» */
export function horaSuelta(s){
  const m = /[T ](\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(?:([ap])\.?\s*m\.?)?$/i.exec(String(s || '').trim()); if(!m) return null;
  const h = `${String(m[3] ? +m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0) : +m[1]).padStart(2, '0')}:${m[2]}`;
  return esHora(h) && h !== '00:00' ? h : null;
}
const armar = (a, m, d) => { const x = `${a.length === 2 ? '20' + a : a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return esDia(x) ? x : null; };

/* de filas a renglones entendidos; no crea nada todavía: sirve para enseñar qué se va a importar */
export function entender(filas){
  const cab = filas[0].map((x) => sinAcentos(x).trim()), col = {}, usadas = new Set();
  for(const [k, nombres] of Object.entries(COLS)) for(const n of nombres){ const is = cab.map((c, i) => (c === n ? i : -1)).filter((i) => i >= 0); if(is.length){ (col[k] ??= []).push(...is); is.forEach((i) => usadas.add(i)); if(k !== 'epica') break; } }
  if(!col.titulo) return { error: 'No encontré la columna del título. El archivo necesita una que se llame «Resumen», «Título» o «Summary».' };
  const v = (f, k) => (col[k] || []).map((i) => (f[i] || '').trim()).filter(Boolean);
  const reng = filas.slice(1).map((f) => {
    const tipo = TIPO[sinAcentos(v(f, 'tipo')[0] || '')] || 'tarea', estado = v(f, 'estado')[0] || '';
    const p = v(f, 'puntos')[0], n = p ? parseFloat(p.replace(',', '.')) : NaN;
    return {
      titulo: v(f, 'titulo')[0] || '', clave: v(f, 'clave')[0] || '', idViejo: v(f, 'idViejo')[0] || '', tipo, estado, cat: v(f, 'categoria')[0] ? CAT(v(f, 'categoria')[0]) : CAT(estado),
      prioridad: PRIO[sinAcentos(v(f, 'prioridad')[0] || '')] || 'media', asignado: v(f, 'asignado')[0] || '', informador: v(f, 'informador')[0] || '', desc: v(f, 'desc')[0] || '',
      etiquetas: [...new Set(v(f, 'etiquetas').flatMap((e) => e.split(/[,;]\s*|\s+/)).filter(Boolean))], puntos: Number.isFinite(n) ? n : null,
      vence: fechaSuelta(v(f, 'vence')[0]), venceHora: horaSuelta(v(f, 'vence')[0]), inicio: fechaSuelta(v(f, 'inicio')[0]), inicioHora: horaSuelta(v(f, 'inicio')[0]), creada: fechaSuelta(v(f, 'creada')[0]), terminada: fechaSuelta(v(f, 'terminada')[0]),
      sprint: v(f, 'sprint').pop() || '', epica: v(f, 'epica'), epicaNombre: v(f, 'epicaNombre')[0] || '', comentarios: v(f, 'comentarios'),
    };
  }).filter((r) => r.titulo);
  return { reng, sinUsar: filas[0].filter((_, i) => !usadas.has(i)), columnas: Object.keys(col) };
}
