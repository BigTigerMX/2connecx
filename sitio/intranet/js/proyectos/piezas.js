/* Proyectos 2ConnecX — piezas que se repiten: retratos, estados, prioridad, tarjeta, renglón. */
import { h, ico } from './util.js';
import { TIPOS, PRIORIDADES, vencimiento, plural, conReloj } from './modelo.js';
import { contarCasillas } from './texto.js';
import { S, proy, tarea, sprint, claveT, hecha, colDe, hijosDe, comDe, adjDe, compsT, bloqueadaPor, persona, usaSprints } from './estado.js';

export const iniciales = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
export const avatar = (p, clase = '') => !p ? h`<span class="px-av px-av--nadie ${clase}" title="Sin responsable">${ico('persona')}</span>`
  : p.foto ? h`<img class="px-av ${clase}" src="${p.foto}" alt="${p.nombre}" title="${p.nombre}" width="28" height="28" decoding="async" draggable="false">`
    : h`<span class="px-av ${clase}" style="--c:var(--c-${p.color})" role="img" aria-label="${p.nombre}" title="${p.nombre}">${iniciales(p.nombre)}</span>`;
/* el mismo retrato cuando el nombre va escrito junto: así el lector de pantalla no lo dice dos veces */
export const retrato = (p, clase = '') => !p ? h`<span class="px-av px-av--nadie ${clase}" aria-hidden="true">${ico('persona')}</span>`
  : p.foto ? h`<img class="px-av ${clase}" src="${p.foto}" alt="" width="28" height="28" decoding="async" draggable="false">`
    : h`<span class="px-av ${clase}" style="--c:var(--c-${p.color})" aria-hidden="true">${iniciales(p.nombre)}</span>`;

/* Estado: una órbita que se va cerrando. El electrón marca hasta dónde llegó; al terminar se llena. Se lee por la forma,
   sin depender del color (y es el mismo átomo de la portada del sitio). */
export function anillo(p, c){
  if(c.cat === 'hecho') return h`<svg class="px-anillo es-hecho" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M4.800 8.300l2.200 2.200 4.300-4.600"/></svg>`;
  const l = p.columnas.filter((x) => x.cat === 'curso'), f = c.cat === 'pendiente' ? 0 : (l.findIndex((x) => x.id === c.id) + 1) / (l.length + 1), a = (f * 360 - 90) * Math.PI / 180, L = 2 * Math.PI * 6;
  return h`<svg class="px-anillo es-${c.cat}" viewBox="0 0 16 16" aria-hidden="true"><circle class="px-anillo__v" cx="8" cy="8" r="6"/>${f ? h`<circle class="px-anillo__a" cx="8" cy="8" r="6" stroke-dasharray="${(L * f).toFixed(2)} ${L.toFixed(2)}" transform="rotate(-90 8 8)"/>` : ''}<circle class="px-anillo__e" cx="${(8 + 6 * Math.cos(a)).toFixed(2)}" cy="${(8 + 6 * Math.sin(a)).toFixed(2)}" r="2"/></svg>`;
}
export const tipoIco = (t, clase = '') => h`<svg class="px-tipo es-${t} ${clase}" role="img" aria-label="${TIPOS[t]?.n}"><title>${TIPOS[t]?.n}</title><use href="#pxt-${t}"/></svg>`;
export function prioIco(k){
  const v = PRIORIDADES[k]?.v || 2, n = PRIORIDADES[k]?.n || 'Media';
  return v === 4 ? h`<svg class="px-prio es-urgente" viewBox="0 0 16 16" role="img" aria-label="Prioridad urgente"><title>Urgente</title><rect x="1" y="1" width="14" height="14" rx="4"/><path d="M8 4v5M8 11.600h.01"/></svg>`
    : h`<svg class="px-prio" viewBox="0 0 16 16" role="img" aria-label="Prioridad ${n.toLowerCase()}"><title>${n}</title>${[1, 2, 3].map((i) => h`<rect x="${(i - 1) * 5 + 1}" y="${11 - i * 3}" width="3.400" height="${3 + i * 3}" rx="1" class="${i <= v ? 'si' : ''}"/>`)}</svg>`;
}
export const insignia = (p, clase = '') => h`<span class="px-insignia ${clase}" style="--c:var(--c-${p.color || 'azul'})" aria-hidden="true">${p.clave.slice(0, 3)}</span>`;
export const chipEpica = (e) => h`<button type="button" class="px-epi" style="--c:var(--c-${e.color || 'violeta'})" data-a="abrir" data-id="${e.id}" title="Épica: ${e.titulo}">${e.titulo}</button>`;
export const chipVence = (t) => { const v = vencimiento(t, hecha(t)); return v ? h`<span class="px-vence ${v.c}" title="Vence el ${conReloj(t.vence, t.venceHora)}">${ico(v.c === 'es-tarde' ? 'alerta' : 'calendario')}${v.t}</span>` : ''; };
export const pildoraEstado = (t, { boton = true } = {}) => { const p = proy(t.proyecto), c = colDe(t); return boton ? h`<button type="button" class="px-estado es-${c.cat}" data-a="menu-estado" data-id="${t.id}" aria-haspopup="menu" aria-label="Estado: ${c.n}. Cambiar">${anillo(p, c)}<span>${c.n}</span></button>` : h`<span class="px-estado es-${c.cat}">${anillo(p, c)}<span>${c.n}</span></span>`; };

export function avanceDe(t){
  const l = hijosDe(t.id); if(!l.length) return null;
  return { n: l.length, si: l.filter(hecha).length };
}
export function tarjeta(t, { arrastra = true } = {}){
  const e = t.epica && tarea(t.epica), av = avanceDe(t), blo = bloqueadaPor(t), com = comDe(t.id).length, adj = adjDe(t.id).length, ci = compsT(t), cas = contarCasillas(t.desc), si = hecha(t), k = claveT(t), padre = t.padre && tarea(t.padre);
  const extra = e || t.etiquetas?.length || blo.length || padre;
  return h`<li class="px-tj${si ? ' es-hecha' : ''}" data-k="${t.id}"${arrastra ? h` data-arr="${t.id}"` : ''}>
    <button type="button" class="px-tj__b" data-a="abrir" data-id="${t.id}" data-tj="${t.id}"><span class="px-tj__t">${t.titulo}</span></button>
    <button type="button" class="px-bi px-tj__m" data-a="menu-tarjeta" data-id="${t.id}" data-noarr aria-haspopup="menu" aria-label="Acciones de ${k}">${ico('puntos')}</button>
    ${extra ? h`<div class="px-tj__x">${padre ? h`<span class="px-etq">${ico('subtarea')}${claveT(padre)}</span>` : ''}${blo.length ? h`<span class="px-bloq" title="La detiene ${blo.map(claveT).join(', ')}">${ico('alerta')}Bloqueada</span>` : ''}${e ? chipEpica(e) : ''}${(t.etiquetas || []).slice(0, 3).map((x) => h`<span class="px-etq">${x}</span>`)}</div>` : ''}
    <div class="px-tj__p"><div class="px-tj__i">${tipoIco(t.tipo)}<span class="px-clave">${k}</span>${prioIco(t.prioridad)}${chipVence(t)}
      ${av ? h`<span class="px-dato" title="${av.si} de ${plural(av.n, 'subtarea', 'subtareas')}">${ico('subtarea')}${av.si}/${av.n}</span>` : ''}${cas ? h`<span class="px-dato" title="${cas.si} de ${cas.n} puntos de la lista">${ico('listo')}${cas.si}/${cas.n}</span>` : ''}${com ? h`<span class="px-dato" title="${plural(com, 'comentario', 'comentarios')}">${ico('comentario')}${com}</span>` : ''}${adj ? h`<span class="px-dato" title="${plural(adj, 'archivo', 'archivos')}">${ico('clip')}${adj}</span>` : ''}${ci.length ? h`<span class="px-dato" title="${ci.map((c) => c.nombre).join(', ')}">${ico('cmdb')}${ci.length}</span>` : ''}
</div><div class="px-tj__d">${t.puntos != null ? h`<span class="px-pts" title="${plural(+t.puntos, 'punto', 'puntos')}">${t.puntos}</span>` : ''}${avatar(persona(t.asignado))}</div></div>
  </li>`;
}
/* renglón compacto: backlog, subtareas, resultados, «Para ti» */
export function renglon(t, { arrastra = false, sprintCol = false, proyecto = false } = {}){
  const e = t.epica && tarea(t.epica), blo = bloqueadaPor(t);
  return h`<li class="px-ren${hecha(t) ? ' es-hecha' : ''}" data-k="${t.id}"${arrastra ? h` data-arr="${t.id}"` : ''}>
    ${tipoIco(t.tipo)}<span class="px-clave">${claveT(t)}</span>
    <button type="button" class="px-ren__b" data-a="abrir" data-id="${t.id}" data-tj="${t.id}">${t.titulo}</button>
    <span class="px-ren__x">${blo.length ? h`<span class="px-bloq" title="La detiene ${blo.map(claveT).join(', ')}">${ico('alerta')}Bloqueada</span>` : ''}${e ? chipEpica(e) : ''}${proyecto ? h`<span class="px-etq">${proy(t.proyecto).nombre}</span>` : ''}${sprintCol && t.sprint ? h`<span class="px-etq">${sprint(t.sprint)?.nombre}</span>` : ''}${chipVence(t)}</span>
    ${pildoraEstado(t)}
    <button type="button" class="px-pts px-pts--b" data-a="menu-puntos" data-id="${t.id}" aria-haspopup="menu" aria-label="Puntos: ${t.puntos ?? 'sin estimar'}. Cambiar" title="Puntos">${t.puntos ?? '–'}</button>
    <button type="button" class="px-bt" data-a="menu-prioridad" data-id="${t.id}" aria-haspopup="menu" aria-label="Prioridad ${PRIORIDADES[t.prioridad]?.n}. Cambiar">${prioIco(t.prioridad)}</button>
    <button type="button" class="px-bt" data-a="menu-asignado" data-id="${t.id}" aria-haspopup="menu" aria-label="Responsable: ${persona(t.asignado)?.nombre || 'nadie'}. Cambiar">${avatar(persona(t.asignado))}</button>
  </li>`;
}
export const vacio = (icono, titulo, texto, botones = '') => h`<div class="px-vacio">${ico(icono)}<h2>${titulo}</h2><p>${texto}</p>${botones ? h`<div class="px-vacio__b">${botones}</div>` : ''}</div>`;
export const boton = (a, texto, { i = '', lleno = false, clase = '', datos = '' } = {}) => h`<button type="button" class="px-b${lleno ? ' px-b--lleno' : ''} ${clase}" data-a="${a}"${datos}>${i ? ico(i) : ''}<span>${texto}</span></button>`;
export const rangoSprint = (s) => (s.inicio && s.fin ? `${conReloj(s.inicio, s.inicioHora)} – ${conReloj(s.fin, s.finHora)}` : '');
export const conSprints = () => usaSprints(proy());
export const ui = S;
