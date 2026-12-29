/* Proyectos 2ConnecX — las vistas de un proyecto: resumen, tablero, backlog, lista, cronograma, calendario, reportes; y
   «Para ti», que junta lo tuyo de todos los proyectos. Cada una regresa HTML; los clics los atiende app.js por data-a. */
import { h, ico, sinAcentos } from './util.js';
import { TIPOS, PRIORIDADES, CATEGORIAS, porOrden, hoy, masDias, diasEntre, lunes, deDia, corta, larga, mesDe, mesCorto, hace, conHora, diaDe, quemado, flujo, creadasTerminadas, cicloMediano, plural, columnaDe, deMinutos, enHoras, horasDelMes, horaCorta, horaMini, conReloj, instante, momento, yaVencio } from './modelo.js';
import { analizar, comparador } from './consulta.js';
import { S, proy, tarea, sprint, proyectos, tareasDe, hijosDe, comDe, claveT, hecha, colDe, sprintsDe, activo, futuros, cerrados, epicasDe, etiquetasDe, usaSprints, persona, personas, primerNombre, pasa, hayFiltro, cuantosFiltros, ctx, enSprint, sumaPuntos, tiempoDe } from './estado.js';
import { avatar, retrato, anillo, tipoIco, prioIco, insignia, chipEpica, chipVence, pildoraEstado, tarjeta, renglon, vacio, boton, avanceDe, rangoSprint } from './piezas.js';
import { grafica, barraPartes, barra } from './graficas.js';
import { cajaResumen } from './cmdb.js';

const normales = (l) => l.filter((t) => t.tipo !== 'epica' && t.tipo !== 'subtarea');
const opcion = (v, act, t) => h`<option value="${v}"${v === act ? ' selected' : ''}>${t}</option>`;

/* ---------------------------------------------------------------- barra de filtros (tablero, backlog, lista, cronograma, calendario) */
export function filtros({ grupo = false } = {}){
  const f = S.f, l = tareasDe(), cuenta = new Map(); l.forEach((t) => { if(!hecha(t) && t.asignado) cuenta.set(t.asignado, (cuenta.get(t.asignado) || 0) + 1); });
  const gente = [...new Set([S.yo, ...f.quien, ...[...cuenta].sort((a, b) => b[1] - a[1]).map((x) => x[0])])].filter((x) => x && x !== 'nadie').map(persona).filter((p) => p && !p.baja), tope = S.ancho < 700 ? 5 : 7;
  const sel = (campo, nombre, act, texto) => h`<button type="button" class="px-fil${act ? ' es-puesto' : ''}" data-a="menu-filtro" data-campo="${campo}" aria-haspopup="menu" aria-expanded="false">${act ? h`<span class="px-fil__n">${nombre}:</span> ${texto}` : nombre}${ico('abajo')}</button>`;
  const n = cuantosFiltros();
  return h`<div class="px-filtros${S.verFiltros ? ' es-abierta' : ''}">
    <label class="px-q">${ico('filtro')}<span class="px-oculto">Filtrar esta vista</span><input id="px-filtro" type="search" placeholder="Filtrar por texto" value="${f.texto}" data-i="filtro" autocomplete="off"></label>
    <button type="button" class="px-fil px-solo-cel${n ? ' es-puesto' : ''}" data-a="ver-filtros" aria-expanded="${S.verFiltros ? 'true' : 'false'}">Filtros${n ? ` (${n})` : ''}${ico('abajo')}</button>
    <div class="px-caras" role="group" aria-label="Filtrar por persona">${gente.slice(0, tope).map((p) => h`<button type="button" class="px-cara" data-a="filtro-quien" data-v="${p.id}" aria-pressed="${f.quien.has(p.id)}" aria-label="${p.id === S.yo ? 'Mis tareas' : p.nombre}" title="${p.id === S.yo ? `${p.nombre} (tú)` : p.nombre}">${avatar(p)}</button>`)}
      <button type="button" class="px-cara" data-a="filtro-quien" data-v="nadie" aria-pressed="${f.quien.has('nadie')}" aria-label="Sin responsable">${avatar(null)}</button></div>
    <div class="px-filtros__m">${sel('tipo', 'Tipo', f.tipo, TIPOS[f.tipo]?.n)}${sel('prioridad', 'Prioridad', f.prioridad, PRIORIDADES[f.prioridad]?.n)}${epicasDe().length ? sel('epica', 'Épica', f.epica, f.epica === 'ninguna' ? 'Sin épica' : tarea(f.epica)?.titulo) : ''}${etiquetasDe().length ? sel('etiqueta', 'Etiqueta', f.etiqueta, f.etiqueta) : ''}
      ${n ? h`<button type="button" class="px-fil px-fil--limpia" data-a="limpiar-filtros">${ico('cerrar')}Quitar filtros</button>` : ''}</div>
    ${grupo ? h`<div class="px-filtros__d"><button type="button" class="px-fil${S.grupo ? ' es-puesto' : ''}" data-a="menu-grupo" aria-haspopup="menu" aria-expanded="false"><span class="px-fil__n">Carriles:</span> ${{ asignado: 'por persona', epica: 'por épica', prioridad: 'por prioridad' }[S.grupo] || 'ninguno'}${ico('abajo')}</button></div>` : ''}
  </div>`;
}
const sinNada = () => vacio('filtro', 'Nada con esos filtros', 'Ninguna tarea cumple con lo que elegiste.', boton('limpiar-filtros', 'Quitar filtros', { i: 'cerrar' }));

/* renglón para crear rápido dentro de una lista. Enter crea y deja abierto para la siguiente. */
export const rapida = (id, datos, texto = 'Crear tarea') => S.rapida?.id === id
  ? h`<li class="px-rapida" data-k="rapida" data-noarr><button type="button" class="px-bt" data-a="rapida-tipo" aria-haspopup="menu" aria-label="Tipo: ${TIPOS[S.rapida.tipo].n}. Cambiar">${tipoIco(S.rapida.tipo)}</button><textarea id="px-rapida" rows="2" placeholder="¿Qué hay que hacer?" aria-label="Título de la tarea nueva" maxlength="300"></textarea><button type="button" class="px-b px-b--lleno px-b--chico" data-a="rapida-crear"><span>Crear</span></button><button type="button" class="px-bi" data-a="rapida-cerrar" aria-label="Cancelar">${ico('cerrar')}</button></li>`
  : h`<li class="px-agrega" data-k="agrega" data-noarr><button type="button" data-a="rapida-abrir" data-r="${id}"${Object.entries(datos).map(([k, v]) => h` data-${k}="${v}"`)}>${ico('mas')}${texto}</button></li>`;

/* ---------------------------------------------------------------- tablero */
export function tablero(){
  const p = proy(), act = activo();
  if(usaSprints(p) && !act){
    const f = futuros()[0];
    return vacio('rayo', 'No hay un sprint en marcha', f ? `«${f.nombre}» ya está listo para empezar: tiene ${plural(enSprint(f.id).length, 'tarea', 'tareas')}.` : 'Arma el primero en el backlog: pones las tareas y le das «Iniciar».', h`${f && enSprint(f.id).length ? boton('iniciar-sprint', `Iniciar ${f.nombre}`, { i: 'rayo', lleno: true, datos: h` data-id="${f.id}"` }) : ''}${boton('vista', 'Ir al backlog', { i: 'backlog', datos: h` data-v="backlog"` })}`);
  }
  const mio = (t) => !usaSprints(p) || t.sprint === act.id || (t.tipo === 'subtarea' && tarea(t.padre)?.sprint === act.id);
  const todas = tareasDe().filter((t) => t.tipo !== 'epica' && (S.subs || t.tipo !== 'subtarea') && mio(t));
  let l = todas.filter(pasa).sort(porOrden);
  // sin sprints, lo terminado hace más de dos semanas ya no estorba en el tablero (sigue en la lista)
  const corte = masDias(hoy(), -14), viejas = usaSprints(p) ? [] : l.filter((t) => hecha(t) && t.terminada && diaDe(t.terminada) < corte);
  if(viejas.length){ const s = new Set(viejas); l = l.filter((t) => !s.has(t)); }
  const carr = carriles(p, l), n = p.columnas.length;
  const cuantas = (c) => todas.filter((t) => columnaDe(p, t.estado).id === c.id && !viejas.includes(t)).length;
  return h`${filtros({ grupo: true })}
  ${act && usaSprints(p) ? h`<div class="px-sprint-b"><strong>${act.nombre}</strong>${act.meta ? h`<span class="px-sprint-b__m">${ico('meta')}${act.meta}</span>` : ''}<span class="px-suave">${rangoSprint(act)}${act.fin ? ` · ${quedan(act)}` : ''}</span><span class="px-hueco"></span>${boton('cerrar-sprint', h`Completar<span class="px-solo-esc"> sprint</span>`, { i: 'listo', datos: h` data-id="${act.id}"` })}</div>` : ''}
  <div class="px-tab" style="--n:${n}" data-desliza="tablero">
    <div class="px-tab__cab" role="presentation">${p.columnas.map((c, i) => { const k = cuantas(c), pasado = c.tope && k > c.tope; return h`<div class="px-cab${pasado ? ' es-pasada' : ''}" data-k="${c.id}">${anillo(p, c)}<h2>${c.n}</h2><span class="px-cab__n" title="${c.tope ? `Límite: ${c.tope}` : ''}">${k}${c.tope ? ` / ${c.tope}` : ''}</span>${pasado ? h`<span class="px-cab__a">${ico('alerta')}Pasa el límite</span>` : ''}<span class="px-hueco"></span><button type="button" class="px-bi" data-a="menu-columna" data-col="${c.id}" aria-haspopup="menu" aria-label="Opciones de la columna ${c.n}">${ico('puntos')}</button></div>`; })}</div>
    ${carr.map((r) => h`<section class="px-carril" data-k="c-${r.k}" aria-label="${r.nombre || 'Tareas'}">${r.cab ? h`<button type="button" class="px-carril__cab" data-a="plegar" data-v="${r.k}" aria-expanded="${!S.plegados.has(r.k)}">${ico('abajo')}${r.cab}<span class="px-cab__n">${r.l.length}</span></button>` : ''}
      ${S.plegados.has(r.k) ? '' : h`<div class="px-carril__c">${p.columnas.map((c, i) => { const id = `${r.k}:${c.id}`; return h`<ol class="px-pila" data-k="${id}" data-zona="lista" data-en="tablero" data-estado="${c.id}"${r.campo ? h` data-campo="${r.campo}" data-valor="${r.valor}"` : ''} aria-label="${c.n}">${r.l.filter((t) => columnaDe(p, t.estado).id === c.id).map((t) => tarjeta(t))}${rapida(id, { estado: c.id, ...(r.campo ? { campo: r.campo, valor: r.valor } : {}) }, 'Crear')}${i === n - 1 && viejas.length && !r.campo ? h`<li class="px-viejas" data-k="viejas"><button type="button" data-a="ver-terminadas">Ver ${plural(viejas.length, 'terminada', 'terminadas')} hace más de dos semanas</button></li>` : ''}</ol>`; })}</div>`}</section>`)}
    ${!l.length && hayFiltro() ? h`<div class="px-tab__nada">${sinNada()}</div>` : ''}
  </div>`;
}
const quedan = (s) => { const d = diasEntre(hoy(), s.fin); return d < 0 ? `terminó hace ${plural(-d, 'día', 'días')}` : d === 0 ? (s.finHora && `${s.fin}T${s.finHora}` < instante() ? 'terminó hoy' : 'termina hoy') : `${d === 1 ? 'queda' : 'quedan'} ${plural(d, 'día', 'días')}`; };
function carriles(p, l){
  if(S.grupo === 'asignado'){
    const ids = [...new Set(l.map((t) => t.asignado || ''))], g = ids.filter(Boolean).map(persona).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return [...g.map((q) => ({ k: q.id, nombre: q.nombre, campo: 'asignado', valor: q.id, cab: h`${retrato(q)}<span>${q.nombre}</span>`, l: l.filter((t) => t.asignado === q.id) })), { k: 'nadie', nombre: 'Sin responsable', campo: 'asignado', valor: '', cab: h`${retrato(null)}<span>Sin responsable</span>`, l: l.filter((t) => !t.asignado) }];
  }
  if(S.grupo === 'epica') return [...epicasDe(p.id).filter((e) => l.some((t) => t.epica === e.id) || !hecha(e)).map((e) => ({ k: e.id, nombre: e.titulo, campo: 'epica', valor: e.id, cab: h`${tipoIco('epica')}<span>${e.titulo}</span>`, l: l.filter((t) => t.epica === e.id) })), { k: 'sinepica', nombre: 'Sin épica', campo: 'epica', valor: '', cab: h`<span>Sin épica</span>`, l: l.filter((t) => !t.epica) }];
  if(S.grupo === 'prioridad') return Object.entries(PRIORIDADES).map(([k, x]) => ({ k: `pr-${k}`, nombre: x.n, campo: 'prioridad', valor: k, cab: h`${prioIco(k)}<span>${x.n}</span>`, l: l.filter((t) => t.prioridad === k) }));
  return [{ k: 'todo', l }];
}

/* ---------------------------------------------------------------- backlog y sprints */
export function backlog(){
  const p = proy();
  if(!usaSprints(p)) return vacio('rayo', 'Este proyecto trabaja sin sprints', 'Las tareas pasan directo al tablero. Si prefieren trabajar por semanas, con meta y fecha de cierre, actívalos: no se pierde nada.', boton('usar-sprints', 'Trabajar con sprints', { i: 'rayo', lleno: true }));
  const l = tareasDe().filter((t) => t.tipo !== 'epica' && t.tipo !== 'subtarea').sort(porOrden), act = activo(), ss = [act, ...futuros()].filter(Boolean), sin = l.filter((t) => !sprint(t.sprint)), pend = sin.filter((t) => !hecha(t)), listas = sin.length - pend.length;
  const cuenta = (x) => ['pendiente', 'curso', 'hecho'].map((c) => { const q = x.filter((t) => colDe(t).cat === c), n = sumaPuntos(q); return h`<span class="px-cta es-${c}" title="${CATEGORIAS[c]}: ${plural(n, 'punto', 'puntos')} en ${plural(q.length, 'tarea', 'tareas')}">${n}</span>`; });
  const caja = (id, cab, x, datos, nada) => h`<section class="px-bl" data-k="${id || 'backlog'}"><header class="px-bl__cab">${cab}</header><ol class="px-bl__l" data-zona="lista" data-en="backlog" data-sprint="${id}">${x.filter(pasa).map((t) => renglon(t, { arrastra: true }))}${!x.length ? h`<li class="px-bl__nada" data-k="nada">${nada}</li>` : !x.some(pasa) ? h`<li class="px-bl__nada" data-k="nada">Ninguna cumple con los filtros.</li>` : ''}${rapida(`bl:${id}`, datos)}</ol></section>`;
  return h`${filtros()}<div class="px-lienzo" data-desliza="backlog"><div class="px-bls">
    ${ss.map((s) => { const x = l.filter((t) => t.sprint === s.id), va = s.estado === 'activo'; return caja(s.id, h`<div class="px-bl__t"><h2>${s.nombre}</h2>${va ? h`<span class="px-sello es-vivo">En marcha</span>` : ''}<span class="px-suave">${rangoSprint(s)}${va && s.fin ? ` · ${quedan(s)}` : ''}</span><span class="px-suave">${plural(x.length, 'tarea', 'tareas')}</span></div>${s.meta ? h`<p class="px-bl__m">${ico('meta')}${s.meta}</p>` : ''}<div class="px-bl__a">${cuenta(x)}${va ? boton('cerrar-sprint', 'Completar', { i: 'listo', clase: 'px-b--chico', datos: h` data-id="${s.id}"` }) : boton('iniciar-sprint', 'Iniciar', { i: 'rayo', clase: 'px-b--chico', datos: h` data-id="${s.id}"${!x.length || act ? ' disabled' : ''}${act ? h` title="Primero completa «${act.nombre}»"` : !x.length ? ' title="Ponle al menos una tarea"' : ''}` })}<button type="button" class="px-bi" data-a="menu-sprint" data-id="${s.id}" aria-haspopup="menu" aria-label="Opciones de ${s.nombre}">${ico('puntos')}</button></div>`, x, { sprint: s.id }, 'Arrastra aquí lo que van a hacer en este sprint.'); })}
    ${caja('', h`<div class="px-bl__t"><h2>Backlog</h2><span class="px-suave">${plural(pend.length, 'tarea', 'tareas')} por acomodar${listas ? ` · ${plural(listas, 'terminada', 'terminadas')} fuera de sprint` : ''}</span></div><div class="px-bl__a">${cuenta(pend)}${boton('crear-sprint', 'Crear sprint', { i: 'mas', clase: 'px-b--chico' })}</div>`, pend, { sprint: '' }, 'No hay nada pendiente fuera de los sprints.')}
    ${cerrados().length ? h`<p class="px-suave px-bls__c">${plural(cerrados().length, 'sprint completado', 'sprints completados')}. Sus números están en <button type="button" class="px-liga" data-a="vista" data-v="reportes">Reportes</button>.</p>` : ''}
  </div></div>`;
}

/* ---------------------------------------------------------------- lista y búsqueda avanzada */
export const FIJOS = [
  { id: 'mias', n: 'Mis pendientes', q: 'asignado = yo y categoría != hecho ordenar por vence, prioridad desc' },
  { id: 'vencidas', n: 'Vencidas', q: 'vence < ahora() y categoría != hecho ordenar por vence' },
  { id: 'semana', n: 'Esta semana', t: 'Vencen esta semana', q: 'vence >= hoy() y vence <= finSemana() y categoría != hecho ordenar por vence' },
  { id: 'nadie', n: 'Sin responsable', q: 'asignado es vacío y categoría != hecho y tipo != épica' },
  { id: 'nuevas', n: 'Nuevas', t: 'Creadas en los últimos 7 días', q: 'creada >= -7d ordenar por creada desc' },
  { id: 'listas', n: 'Terminadas', t: 'Terminadas en los últimos 7 días', q: 'terminada >= -7d ordenar por terminada desc' },
];
/* regresa las tareas de la lista ya filtradas y ordenadas; también la usan «Descargar CSV» y las acciones en bloque */
export function listado(){
  const L = S.lista; let l, orden = L.orden, error = '';
  if(L.avanzada && L.consulta.trim()){
    try { const a = analizar(L.consulta), c = ctx(), otros = /\b(proyecto|project)\b/i.test(L.consulta); l = (otros ? proyectos().flatMap((p) => tareasDe(p.id)) : tareasDe()).filter((t) => a.filtro(t, c)); if(!orden.length) orden = a.orden; }
    catch (e) { return { l: [], error: e.message, orden }; }
  } else l = tareasDe().filter((t) => (L.avanzada || pasa(t)));
  return { l: l.slice().sort(orden.length ? comparador(orden, ctx()) : porOrden), error, orden };
}
export function lista(){
  const p = proy(), L = S.lista, { l, error, orden } = listado(), guardados = [...S.alm.mem.filtros.values()].filter((f) => f.proyecto === p.id).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), tope = L.tope || 150;
  const COL = [['clave', 'Clave'], ['titulo', 'Título'], ['estado', 'Estado'], ['asignado', 'Responsable'], ['prioridad', 'Prioridad'], ['epica', 'Épica'], ...(usaSprints(p) ? [['sprint', 'Sprint']] : []), ['puntos', 'Puntos'], ['vence', 'Vence'], ...(S.ancho < 1300 ? [] : [['actualizada', 'Actualizada']])];
  const dir = (c) => { const o = orden.find((x) => x.c === c); return o ? (o.d > 0 ? 'ascending' : 'descending') : 'none'; }, sel = l.filter((t) => L.sel.has(t.id));
  return h`${L.avanzada ? h`<form class="px-avz" data-s="consulta"><label class="px-q px-q--avz${error ? ' es-mala' : ''}">${ico('buscar')}<span class="px-oculto">Búsqueda avanzada</span><input id="px-consulta" type="text" value="${L.consulta}" data-i="consulta" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="asignado = yo y prioridad >= alta ordenar por vence" aria-describedby="px-consulta-e"></label>
      <button type="button" class="px-b" data-a="guardar-filtro"${L.consulta.trim() && !error ? '' : ' disabled'}>${ico('etiqueta')}<span>Guardar búsqueda</span></button><button type="button" class="px-b" data-a="ayuda-consulta">${ico('ayuda')}<span>Cómo se escribe</span></button><button type="button" class="px-b" data-a="consulta-simple"><span>Volver a filtros</span></button>
      <p id="px-consulta-e" class="px-avz__e" role="status">${error ? h`${ico('alerta')}${error}` : ''}</p></form>` : filtros()}
  <div class="px-listab"><div class="px-chips" role="group" aria-label="Búsquedas listas">${FIJOS.map((f) => h`<button type="button" class="px-chip" data-a="usar-filtro" data-q="${f.q}" title="${f.t || f.n}" aria-pressed="${L.avanzada && L.consulta === f.q}">${f.n}</button>`)}${guardados.map((f) => h`<span class="px-chip px-chip--g"><button type="button" data-a="usar-filtro" data-q="${f.consulta}" aria-pressed="${L.avanzada && L.consulta === f.consulta}">${f.nombre}</button><button type="button" data-a="borrar-filtro" data-id="${f.id}" aria-label="Borrar la búsqueda ${f.nombre}">${ico('cerrar')}</button></span>`)}</div>
    <span class="px-suave" role="status">${plural(l.length, 'tarea', 'tareas')}</span>${L.avanzada ? '' : boton('consulta-avanzada', 'Avanzada', { i: 'buscar', clase: 'px-b--chico', datos: h` title="Búsqueda avanzada"` })}${boton('exportar-csv', 'CSV', { i: 'bajar', clase: 'px-b--chico', datos: h` title="Descargar en CSV para Excel" aria-label="Descargar CSV"` })}</div>
  ${sel.length ? h`<div class="px-bloque" role="toolbar" aria-label="Cambiar varias a la vez"><strong>${plural(sel.length, 'elegida', 'elegidas')}</strong>${['estado', 'asignado', 'prioridad', ...(usaSprints(p) ? ['sprint'] : []), 'epica', 'etiqueta'].map((c) => h`<button type="button" class="px-fil" data-a="bloque" data-campo="${c}" aria-haspopup="menu">${{ estado: 'Estado', asignado: 'Responsable', prioridad: 'Prioridad', sprint: 'Sprint', epica: 'Épica', etiqueta: 'Etiqueta' }[c]}${ico('abajo')}</button>`)}<button type="button" class="px-fil es-peligro" data-a="bloque-borrar">${ico('papelera')}Borrar</button><button type="button" class="px-bi" data-a="bloque-nada" aria-label="Quitar la selección">${ico('cerrar')}</button></div>` : ''}
  <div class="px-lienzo px-lienzo--tabla" data-desliza="lista">${!l.length ? (error ? '' : hayFiltro() || L.avanzada ? vacio('buscar', 'Sin resultados', 'Ninguna tarea cumple con esa búsqueda.', L.avanzada ? boton('consulta-simple', 'Volver a filtros') : boton('limpiar-filtros', 'Quitar filtros', { i: 'cerrar' })) : vacio('lista', 'Todavía no hay tareas', 'Crea la primera con el botón «Crear» o con la tecla C.', boton('crear', 'Crear tarea', { i: 'mas', lleno: true }))) : h`<table class="px-tabla"><thead><tr><th class="px-tabla__s"><input type="checkbox" data-c="elegir-todas" aria-label="Elegir todas"${sel.length === l.length ? ' checked' : ''}></th>${COL.map(([c, n]) => h`<th scope="col" class="c-${c}" aria-sort="${dir(c)}"><button type="button" data-a="ordenar" data-v="${c}">${n}${dir(c) === 'none' ? '' : ico(dir(c) === 'ascending' ? 'arriba' : 'abajo')}</button></th>`)}</tr></thead>
    <tbody>${l.slice(0, tope).map((t) => { const e = t.epica && tarea(t.epica), padre = t.padre && tarea(t.padre), q = persona(t.asignado); return h`<tr data-k="${t.id}" class="${hecha(t) ? 'es-hecha' : ''}${L.sel.has(t.id) ? ' es-elegida' : ''}"><td class="px-tabla__s"><input type="checkbox" data-c="elegir" data-id="${t.id}" aria-label="Elegir ${claveT(t)}"${L.sel.has(t.id) ? ' checked' : ''}></td>
      <td class="c-clave"><span class="px-tabla__k">${tipoIco(t.tipo)}<span class="px-clave">${claveT(t)}</span></span></td><td class="c-titulo"><button type="button" class="px-ren__b" data-a="abrir" data-id="${t.id}" data-tj="${t.id}">${t.titulo}</button>${padre ? h`<small class="px-suave">en ${claveT(padre)}</small>` : ''}${(t.etiquetas || []).map((x) => h`<span class="px-etq">${x}</span>`)}</td>
      <td class="c-estado">${pildoraEstado(t)}</td><td class="c-asignado"><button type="button" class="px-quien" data-a="menu-asignado" data-id="${t.id}" aria-haspopup="menu" aria-label="Responsable: ${q ? q.nombre : 'nadie'}. Cambiar">${retrato(q)}<span>${q ? q.nombre : 'Nadie'}</span></button></td><td class="c-prioridad"><button type="button" class="px-quien" data-a="menu-prioridad" data-id="${t.id}" aria-haspopup="menu">${prioIco(t.prioridad)}<span>${PRIORIDADES[t.prioridad]?.n}</span></button></td>
      <td class="c-epica">${e ? chipEpica(e) : ''}</td>${usaSprints(p) ? h`<td class="c-sprint">${sprint(t.sprint)?.nombre || ''}</td>` : ''}<td class="c-puntos">${t.puntos ?? ''}</td><td class="c-vence">${chipVence(t)}</td>${S.ancho < 1300 ? '' : h`<td class="c-actualizada px-suave">${hace(t.actualizada)}</td>`}</tr>`; })}</tbody></table>${l.length > tope ? h`<p class="px-mas"><button type="button" class="px-b" data-a="lista-mas"><span>Mostrar más (faltan ${l.length - tope})</span></button></p>` : ''}`}</div>`;
}

/* ---------------------------------------------------------------- cronograma */
export const PXD = { semana: 26, mes: 9, trimestre: 3.6 };
export function rangoCrono(filas){
  const f = filas.flatMap((t) => [t.inicio, t.vence]).filter(Boolean), min = [hoy(), ...f].sort()[0], max = [hoy(), ...f].sort().pop(), e = S.crono.escala;
  const ini = lunes(masDias(min, -14)); return { ini, dias: Math.min(1600, Math.max(diasEntre(ini, masDias(max, { semana: 35, mes: 90, trimestre: 240 }[e])), Math.ceil(Math.max(0, S.ancho - 260) / PXD[e]))), px: PXD[e] };
}
export const fechasDe = (t) => { if(t.inicio || t.vence) return { a: t.inicio || t.vence, b: t.vence || t.inicio, ha: t.inicioHora, hb: t.venceHora, propia: true }; if(t.tipo !== 'epica') return null; const l = hijosDe(t.id).flatMap((x) => [x.inicio, x.vence]).filter(Boolean).sort(); return l.length ? { a: l[0], b: l[l.length - 1], propia: false } : null; };
export function cronograma(){
  const ep = epicasDe(), todas = normales(tareasDe()).filter(pasa).sort(porOrden), filas = [];
  const vale = (t) => !hecha(t) || t.inicio || t.vence;
  for(const e of ep){ const h2 = todas.filter((t) => t.epica === e.id && vale(t)); if(!pasa(e) && !h2.length) continue; filas.push({ t: e, n: h2.length }); if(!S.crono.plegadas.has(e.id)) h2.forEach((t) => filas.push({ t, hija: true })); }
  const sueltas = todas.filter((t) => !t.epica && vale(t)); if(sueltas.length && ep.length) filas.push({ titulo: 'Sin épica' }); sueltas.forEach((t) => filas.push({ t }));
  if(!filas.length) return h`${filtros()}${hayFiltro() ? sinNada() : vacio('crono', 'El cronograma está vacío', 'Aquí se ven las tareas y épicas en el tiempo. Crea una épica para agrupar trabajo grande.', boton('crear', 'Crear épica', { i: 'mas', lleno: true, datos: h` data-tipo="epica"` }))}`;
  const R = rangoCrono(filas.map((f) => f.t).filter(Boolean).flatMap((t) => { const f = fechasDe(t); return f ? [{ inicio: f.a, vence: f.b }] : []; })), an = R.dias * R.px, meses = [], marcas = [];
  for(let i = 0; i < R.dias; i++){ const d = masDias(R.ini, i), f = deDia(d); if(i === 0 || f.getDate() === 1) meses.push({ i, d }); if(f.getDay() === 1 && S.crono.escala !== 'trimestre') marcas.push({ i, t: f.getDate() }); }
  meses.forEach((m, k) => { m.w = ((meses[k + 1]?.i ?? R.dias) - m.i) * R.px; m.t = m.w > 160 ? mesDe(m.d) : m.w > 82 ? mesCorto(m.d) : m.w > 44 ? mesCorto(m.d, false) : ''; });
  const hx = diasEntre(R.ini, hoy()) * R.px + R.px / 2;
  return h`${filtros()}<div class="px-crob"><div class="px-seg" role="group" aria-label="Escala">${[['semana', 'Semanas'], ['mes', 'Meses'], ['trimestre', 'Trimestres']].map(([k, n]) => h`<button type="button" data-a="crono-escala" data-v="${k}" aria-pressed="${S.crono.escala === k}">${n}</button>`)}</div>${boton('crono-hoy', 'Ir a hoy', { clase: 'px-b--chico' })}<span class="px-suave px-solo-esc">Arrastra una barra para moverla; de sus orillas, para alargarla.</span></div>
  <div class="px-cro" data-desliza="crono" style="--an:${an}px;--px:${R.px}px;--sem:${R.px * 7}px" data-ini="${R.ini}" data-px="${R.px}">
    <div class="px-cro__cab"><div class="px-cro__n">Tarea</div><div class="px-cro__e">${meses.map((m) => h`<span class="px-cro__mes" style="left:${m.i * R.px}px;width:${m.w}px"><b>${m.t}</b></span>`)}${marcas.map((m) => h`<span class="px-cro__dia" style="left:${m.i * R.px}px">${m.t}</span>`)}<b class="px-cro__hoyb" style="left:${hx}px">hoy</b></div></div>
    <div class="px-cro__cuerpo"><span class="px-cro__hoy" style="left:calc(var(--lat) + ${hx}px)"></span>
    ${filas.map((f) => { if(f.titulo) return h`<div class="px-cro__f es-titulo" data-k="tit"><div class="px-cro__n"><b>${f.titulo}</b></div><div class="px-cro__p"></div></div>`; const t = f.t, x = fechasDe(t), av = avanceDe(t), rot = x && (x.a !== x.b ? `${conReloj(x.a, x.ha)} – ${conReloj(x.b, x.hb)}` : `${corta(x.a)}${x.ha || x.hb ? `, ${[x.ha, x.hb].filter(Boolean).map(horaCorta).join(' – ')}` : ''}`), corto = x && (diasEntre(x.a, x.b) + 1) * R.px < rot.length * 6.8 + 24, col = t.tipo === 'epica' ? t.color || 'violeta' : tarea(t.epica)?.color || 'azul';
    return h`<div class="px-cro__f${t.tipo === 'epica' ? ' es-epica' : ''}${f.hija ? ' es-hija' : ''}" data-k="f-${t.id}"><div class="px-cro__n">${t.tipo === 'epica' ? h`<button type="button" class="px-bi" data-a="crono-plegar" data-v="${t.id}" aria-expanded="${!S.crono.plegadas.has(t.id)}" aria-label="Mostrar u ocultar sus tareas"${f.n ? '' : ' disabled'}>${ico('abajo')}</button>` : ''}${tipoIco(t.tipo)}<button type="button" class="px-ren__b" data-a="abrir" data-id="${t.id}" title="${claveT(t)} ${t.titulo}">${t.titulo}</button></div>
      <div class="px-cro__p">${x ? h`<div class="px-cro__b${x.propia ? '' : ' es-derivada'}${hecha(t) ? ' es-hecha' : ''}${corto ? ' es-corta' : ''}" style="--c:var(--c-${col});left:${diasEntre(R.ini, x.a) * R.px}px;width:${(diasEntre(x.a, x.b) + 1) * R.px}px"${x.propia ? h` data-cro="${t.id}" tabindex="0" role="slider" aria-label="${claveT(t)}: ${rot}. Flechas para mover, Mayús y flechas para alargar" aria-valuetext="${rot}" aria-valuenow="${diasEntre(R.ini, x.a)}" aria-valuemin="0" aria-valuemax="${R.dias}"` : h` title="Se calcula con las fechas de sus tareas"`}>${av && av.n ? h`<i style="width:${av.si / av.n * 100}%"></i>` : ''}<span>${rot}</span></div>` : h`<button type="button" class="px-cro__poner" style="left:${Math.max(0, hx - R.px / 2)}px" data-a="crono-fechas" data-id="${t.id}">${ico('mas')}Poner fechas</button>`}</div></div>`; })}
    </div></div>`;
}

/* ---------------------------------------------------------------- calendario */
/* dentro de un día: primero lo que tiene hora, en su orden */
export const porReloj = (a, b) => { const x = a.venceHora || '99', y = b.venceHora || '99'; return x < y ? -1 : x > y ? 1 : porOrden(a, b); };
export function calendario(){
  const m = S.cal.mes, ini = lunes(m), l = tareasDe().filter((t) => t.vence && pasa(t)).sort(porReloj), por = new Map(); l.forEach((t) => { if(!por.has(t.vence)) por.set(t.vence, []); por.get(t.vence).push(t); });
  const f = deDia(m), ult = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), sem = Math.ceil(((f.getDay() + 6) % 7 + ult) / 7), dias = Array.from({ length: sem * 7 }, (_, i) => masDias(ini, i)), sin = normales(tareasDe()).filter((t) => !t.vence && !hecha(t)).length;
  const hitos = new Map(); sprintsDe().forEach((s) => { if(s.fin && s.estado !== 'cerrado') hitos.set(s.fin, `Cierra ${s.nombre}${s.finHora ? `, ${horaCorta(s.finHora)}` : ''}`); if(s.inicio && s.estado !== 'cerrado') hitos.set(s.inicio, `Empieza ${s.nombre}${s.inicioHora ? `, ${horaCorta(s.inicioHora)}` : ''}`); });
  const delMes = dias.filter((d) => d.slice(0, 7) === m.slice(0, 7) && (por.has(d) || hitos.has(d)));
  return h`${filtros()}<div class="px-calb"><button type="button" class="px-bi" data-a="cal-mes" data-v="-1" aria-label="Mes anterior">${ico('izquierda')}</button><h2 aria-live="polite">${mesDe(m)}</h2><button type="button" class="px-bi" data-a="cal-mes" data-v="1" aria-label="Mes siguiente">${ico('derecha')}</button>${boton('cal-hoy', 'Hoy', { clase: 'px-b--chico' })}<span class="px-hueco"></span>${sin ? h`<span class="px-suave">${plural(sin, 'pendiente', 'pendientes')} sin fecha</span>` : ''}</div>
  <div class="px-lienzo" data-desliza="cal"><div class="px-cal" role="table" aria-label="${mesDe(m)}"><div class="px-cal__d" role="row">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => h`<span role="columnheader">${d}</span>`)}</div><div class="px-cal__g" role="rowgroup" style="--s:${sem}">${Array.from({ length: sem }, (_, i) => h`<div class="px-cal__s" role="row" data-k="s-${dias[i * 7]}">${dias.slice(i * 7, i * 7 + 7).map((d) => { const x = por.get(d) || [], fuera = d.slice(0, 7) !== m.slice(0, 7); return h`<div class="px-dia${fuera ? ' es-fuera' : ''}${d === hoy() ? ' es-hoy' : ''}" role="cell" data-k="${d}" data-zona="celda" data-en="calendario" data-dia="${d}"><button type="button" class="px-dia__n" data-a="crear" data-vence="${d}" aria-label="${larga(d)}${x.length ? `, ${plural(x.length, 'tarea', 'tareas')}` : ''}. Crear tarea">${+d.slice(8)}</button>${hitos.has(d) ? h`<span class="px-hito">${ico('rayo')}${hitos.get(d)}</span>` : ''}${x.slice(0, x.length > 4 ? 3 : 4).map((t) => h`<button type="button" class="px-ct${hecha(t) ? ' es-hecha' : yaVencio(t) ? ' es-tarde' : ''}" data-k="${t.id}" data-arr="${t.id}" data-a="abrir" data-id="${t.id}" title="${claveT(t)} ${t.titulo}${t.venceHora ? `. Vence a las ${horaCorta(t.venceHora)}` : ''}">${tipoIco(t.tipo)}${t.venceHora ? h`<b>${horaMini(t.venceHora)}</b>` : ''}<span>${t.titulo}</span></button>`)}${x.length > 4 ? h`<button type="button" class="px-ct px-ct--mas" data-a="cal-dia" data-v="${d}">${x.length - 3} más</button>` : ''}</div>`; })}</div>`)}</div></div>
    <div class="px-agenda">${delMes.length ? delMes.map((d) => h`<section data-k="a-${d}"><h3 class="${d === hoy() ? 'es-hoy' : ''}">${larga(d).replace(/ de \d{4}$/, '')}${d === hoy() ? ' · hoy' : ''}</h3>${hitos.has(d) ? h`<p class="px-hito">${ico('rayo')}${hitos.get(d)}</p>` : ''}<ul class="px-rens">${(por.get(d) || []).map((t) => renglon(t))}</ul></section>`) : h`<p class="px-suave px-agenda__n">No hay tareas con fecha en ${mesDe(m).toLowerCase()}.</p>`}</div></div>`;
}

/* ---------------------------------------------------------------- resumen */
export function resumen(){
  const p = proy(), l = normales(tareasDe()), ab = l.filter((t) => !hecha(t)), d7 = masDias(hoy(), -6), en7 = masDias(hoy(), 7);
  if(!tareasDe().length) return vacio('tablero', `${p.nombre} está listo para arrancar`, 'Crea la primera tarea, o trae las que ya tengan en un archivo.', h`${boton('crear', 'Crear tarea', { i: 'mas', lleno: true })}${boton('importar', 'Importar CSV', { i: 'subir' })}`);
  const nTer = l.filter((t) => t.terminada && diaDe(t.terminada) >= d7).length, nCre = l.filter((t) => diaDe(t.creada) >= d7).length, nVen = ab.filter((t) => t.vence && !yaVencio(t) && t.vence <= en7).length, tarde = ab.filter(yaVencio).length;
  const dato = (n, t, q, c = '') => h`<button type="button" class="px-num ${c}" data-a="usar-filtro" data-q="${q}"><strong>${n}</strong><span>${c ? ico('alerta') : ''}${t}</span></button>`;
  const cur = p.columnas.filter((c) => c.cat === 'curso').length; let k = 0;
  const partes = p.columnas.map((c) => ({ n: c.n, v: l.filter((t) => colDe(t).id === c.id).length, c: c.cat === 'hecho' ? 'hecho' : c.cat === 'curso' ? 'curso' : 'pend', o: c.cat === 'curso' && cur > 1 ? .62 + .38 * (k++ / (cur - 1)) : 1 }));
  const gente = new Map(); ab.forEach((t) => gente.set(t.asignado || '', (gente.get(t.asignado || '') || 0) + 1)); const g = [...gente].sort((a, b) => b[1] - a[1]), gm = Math.max(...g.map((x) => x[1]), 1);
  const pr = Object.entries(PRIORIDADES).map(([id, x]) => ({ id, n: x.n, v: ab.filter((t) => t.prioridad === id).length })), pm = Math.max(...pr.map((x) => x.v), 1), ep = epicasDe().filter((e) => !hecha(e) || hijosDe(e.id).some((t) => !hecha(t)));
  return h`<div class="px-lienzo" data-desliza="resumen"><div class="px-res">
    <div class="px-nums">${dato(nTer, 'terminadas en 7 días', FIJOS[5].q)}${dato(nCre, 'creadas en 7 días', FIJOS[4].q)}${dato(nVen, 'vencen en 7 días', 'vence >= ahora() y vence <= +7d y categoría != hecho ordenar por vence')}${tarde ? dato(tarde, tarde === 1 ? 'vencida' : 'vencidas', FIJOS[1].q, 'es-tarde') : dato(ab.length, 'abiertas', 'categoría != hecho y tipo != épica')}</div>
    <section class="px-caja px-caja--ancha"><h2>En qué van las ${l.length} tareas</h2>${barraPartes(partes)}</section>
    <section class="px-caja"><h2>Quién trae qué</h2>${g.length ? h`<ul class="px-medidas">${g.slice(0, 8).map(([id, n]) => { const q = persona(id); return h`<li><button type="button" data-a="ver-de" data-v="${id || 'nadie'}">${retrato(q)}<span class="px-medidas__n">${q ? q.nombre : 'Sin responsable'}</span>${barra(n, gm, q ? 'curso' : 'pend')}<b>${n}</b></button></li>`; })}</ul>` : h`<p class="px-suave">No hay tareas abiertas.</p>`}</section>
    <section class="px-caja"><h2>Prioridad de lo abierto</h2><ul class="px-medidas">${pr.map((x) => h`<li><button type="button" data-a="usar-filtro" data-q="prioridad = ${x.n} y categoría != hecho y tipo != épica">${prioIco(x.id)}<span class="px-medidas__n">${x.n}</span>${barra(x.v, pm)}<b>${x.v}</b></button></li>`)}</ul></section>
    <section class="px-caja"><h2>Épicas</h2>${ep.length ? h`<ul class="px-epicas">${ep.map((e) => { const a = avanceDe(e); return h`<li><button type="button" class="px-epicas__b" data-a="abrir" data-id="${e.id}"><span class="px-epicas__t"><i style="background:var(--c-${e.color || 'violeta'})"></i>${e.titulo}</span><span class="px-suave">${a ? `${a.si} de ${a.n}` : 'sin tareas'}</span>${barra(a ? a.si : 0, a ? a.n : 1, 'hecho')}</button></li>`; })}</ul>` : h`<p class="px-suave">Una épica junta varias tareas de un mismo objetivo. Aquí se ve cuánto lleva cada una.</p>${boton('crear', 'Crear épica', { i: 'mas', clase: 'px-b--chico', datos: h` data-tipo="epica"` })}`}</section>
    ${cajaResumen()}
    <section class="px-caja"><h2>Lo último</h2>${actividad(tareasDe(), 9)}</section>
  </div></div>`;
}
const CAMPOS = { estado: 'el estado', asignado: 'el responsable', prioridad: 'la prioridad', tipo: 'el tipo', titulo: 'el título', epica: 'la épica', padre: 'la tarea madre', sprint: 'el sprint', puntos: 'los puntos', vence: 'el vencimiento', inicio: 'el inicio', venceHora: 'la hora en que vence', inicioHora: 'la hora de inicio', etiquetas: 'las etiquetas', informador: 'quién lo pidió', estimado: 'el tiempo estimado', desc: 'la descripción', proyecto: 'el proyecto', componentes: 'los componentes' };
export function valorHistoria(t, c, v){
  if(v == null || v === '' || (Array.isArray(v) && !v.length)) return { asignado: 'nadie', sprint: 'el backlog', epica: 'ninguna', vence: 'sin fecha', inicio: 'sin fecha', venceHora: 'sin hora', inicioHora: 'sin hora', puntos: 'sin estimar' }[c] || 'vacío';
  if(c === 'estado') return columnaDe(proy(t.proyecto), v).n; if(c === 'asignado' || c === 'informador') return persona(v).nombre; if(c === 'prioridad') return PRIORIDADES[v]?.n || v; if(c === 'tipo') return TIPOS[v]?.n || v;
  if(c === 'epica' || c === 'padre') return tarea(v)?.titulo || 'una que ya no existe'; if(c === 'sprint') return sprint(v)?.nombre || 'un sprint borrado'; if(c === 'vence' || c === 'inicio') return corta(v); if(c === 'venceHora' || c === 'inicioHora') return horaCorta(v); if(c === 'estimado') return deMinutos(v); if(c === 'proyecto') return proy(v)?.nombre || 'otro proyecto'; if(c === 'componentes') return v.map((x) => S.alm.mem.componentes.get(x)?.nombre || 'uno que ya no existe').join(', ');
  return Array.isArray(v) ? v.join(', ') : String(v);
}
export function frase(t, x){
  if(x.c === 'creada') return h`creó la tarea`; if(x.c === 'com') return h`comentó`; if(x.c === 'desc') return h`cambió la descripción`; if(x.c === 'adjunto') return h`adjuntó <b>${x.a}</b>`; if(x.c === 'desadjunto') return h`quitó el archivo <b>${x.a}</b>`;
  if(x.c === 'estado') return h`la pasó a <b>${valorHistoria(t, x.c, x.a)}</b>`; if(x.c === 'asignado') return x.a ? (x.a === x.q ? h`la tomó` : h`se la asignó a <b>${valorHistoria(t, x.c, x.a)}</b>`) : h`le quitó el responsable`;
  return h`cambió ${CAMPOS[x.c] || x.c} a <b>${valorHistoria(t, x.c, x.a)}</b>`;
}
export function actividad(l, n){
  const ev = l.flatMap((t) => [...(t.historial || []).slice(-12).map((x) => ({ t, ...x })), ...comDe(t.id).slice(-6).map((c) => ({ t, f: c.fecha, q: c.quien, c: 'com' }))]).sort((a, b) => (a.f < b.f ? 1 : -1)).slice(0, n);
  return ev.length ? h`<ul class="px-act">${ev.map((x) => { const q = persona(x.q); return h`<li>${retrato(q)}<p><b>${q ? primerNombre(q) : 'Alguien'}</b> ${frase(x.t, x)} <button type="button" class="px-liga" data-a="abrir" data-id="${x.t.id}">${claveT(x.t)} ${x.t.titulo}</button> <small title="${conHora(x.f)}">${hace(x.f)}</small></p></li>`; })}</ul>` : h`<p class="px-suave">Todavía no hay movimientos.</p>`;
}

/* ---------------------------------------------------------------- horas del mes: lo que se le enseña al cliente */
export const mesHoras = () => S.rep.mes || hoy().slice(0, 7);
function horas(p, l, w){
  const mes = mesHoras(), H = horasDelMes(l, mes), nom = mesDe(`${mes}-01`), meta = p.metaHoras || 0, hr = H.total / 60, pct = meta ? Math.min(100, hr / meta * 100) : 0, faltan = meta - hr, dec = (n) => enHoras(n * 60);
  return h`<section class="px-caja px-caja--ancha px-hrs" data-k="horas"><header class="px-hrs__c"><h2>Horas de ${nom.toLowerCase()}</h2><div class="px-hrs__m"><button type="button" class="px-bi" data-a="mes-horas" data-v="-1" aria-label="Mes anterior">${ico('izquierda')}</button><button type="button" class="px-bi" data-a="mes-horas" data-v="1" aria-label="Mes siguiente"${mes >= hoy().slice(0, 7) ? ' disabled' : ''}>${ico('derecha')}</button></div>
    ${H.total ? h`<div class="px-hrs__b"><button type="button" class="px-b px-b--chico" data-a="horas-csv">${ico('bajar')}<span>Excel</span></button><button type="button" class="px-b px-b--chico px-b--lleno" data-a="horas-pdf">${ico('bajar')}<span>Reporte para el cliente</span></button></div>` : ''}</header>
    <div class="px-hrs__d"><div class="px-hrs__t"><p class="px-hrs__n"><strong>${enHoras(H.total)}</strong>${meta ? h`<span>de ${meta} h acordadas</span>` : ''}</p>${meta ? h`<span class="px-barra" role="img" aria-label="${Math.round(hr / meta * 100)} por ciento de la meta"><i class="${hr >= meta ? 'es-hecho' : ''}" style="width:${pct}%"></i></span><p class="px-suave">${faltan > 0 ? `Faltan ${dec(faltan)}` : faltan < 0 ? `${dec(-faltan)} por encima de lo acordado` : 'Justo lo acordado'}</p>` : ''}<button type="button" class="px-liga" data-a="meta-horas">${meta ? 'Cambiar la meta' : 'Poner una meta de horas al mes'}</button>
      ${H.personas.length ? h`<h3>Por persona</h3><ul class="px-hrs__p">${H.personas.map((x) => { const q = persona(x.q); return h`<li>${retrato(q)}<span>${q?.nombre || 'Alguien que ya no está'}</span><b>${enHoras(x.min)}</b><span class="px-barra"><i style="width:${x.min / H.personas[0].min * 100}%"></i></span></li>`; })}</ul>` : ''}</div>
      <div class="px-hrs__g">${H.total ? grafica({ id: 'horas', tipo: 'columnas', datos: H.semanas.map((s) => ({ x: corta(s.ini), t: `Del ${corta(s.ini)} al ${corta(s.fin)}`, h: Math.round(s.min / 6) / 10 })), series: [{ k: 'h', n: 'Horas', c: 'curso' }], ancho: w, alto: 210, resumen: `${enHoras(H.total)} en ${nom.toLowerCase()}` }) : h`<p class="px-suave px-hrs__v">Nadie ha registrado horas en este mes. Se registran dentro de cada tarea, en «Registrar tiempo».</p>`}</div></div>
    ${H.tareas.length ? h`<div class="px-datos__c px-hrs__l"><table class="px-tabla px-tabla--p"><thead><tr><th>Tarea</th><th>Quién</th><th>Estado</th><th>Horas</th></tr></thead><tbody>${H.tareas.map((x) => h`<tr><td><button type="button" class="px-liga" data-a="abrir" data-id="${x.t.id}"><span class="px-clave">${claveT(x.t)}</span> ${x.t.titulo}</button></td><td>${[...x.q].map((q) => primerNombre(persona(q))).join(', ')}</td><td>${colDe(x.t).n}</td><td>${enHoras(x.min)}</td></tr>`)}</tbody><tfoot><tr><th colspan="3">Total</th><td>${enHoras(H.total)}</td></tr></tfoot></table></div>` : ''}</section>`;
}
/* hoja para imprimir o guardar en PDF: sin menús, en blanco, con lo que le importa al cliente */
export function hojaHoras(){
  const p = proy(), mes = mesHoras(), H = horasDelMes(tareasDe(), mes), nom = mesDe(`${mes}-01`), meta = p.metaHoras || 0;
  return h`<header><img src="../marca/logo.webp" alt="2ConnecX"><div><h1>Reporte de horas</h1><p>${nom}</p></div></header>
    <dl><div><dt>Proyecto</dt><dd>${p.nombre}</dd></div><div><dt>Periodo</dt><dd>1 al ${larga(H.fin)}</dd></div><div><dt>Horas usadas</dt><dd class="es-total">${enHoras(H.total)}</dd></div>${meta ? h`<div><dt>Horas acordadas</dt><dd>${meta} h</dd></div>` : ''}</dl>
    <h2>Por tarea</h2><table><thead><tr><th>Tarea</th><th>Estado</th><th>Horas</th></tr></thead><tbody>${H.tareas.map((x) => h`<tr><td><b>${claveT(x.t)}</b> ${x.t.titulo}</td><td>${colDe(x.t).n}</td><td>${enHoras(x.min)}</td></tr>`)}</tbody><tfoot><tr><td colspan="2">Total</td><td>${enHoras(H.total)}</td></tr></tfoot></table>
    <h2>Detalle por día</h2><table><thead><tr><th>Día</th><th>Quién</th><th>Qué se hizo</th><th>Horas</th></tr></thead><tbody>${H.registros.map((r) => h`<tr><td>${corta(r.dia)}</td><td>${persona(r.q)?.nombre || ''}</td><td>${r.nota || r.t.titulo} <small>${claveT(r.t)}</small></td><td>${enHoras(r.min)}</td></tr>`)}</tbody></table>
    <footer>2ConnecX · 2connecx.com · Generado el ${larga(hoy())}</footer>`;
}

/* ---------------------------------------------------------------- reportes */
export function reportes(){
  const p = proy(), l = tareasDe(), n = normales(l), an = Math.min(S.ancho - 40, 1180), doble = S.ancho > 980, w = doble ? (an - 24) / 2 - 48 : an - 40, ss = [activo(), ...cerrados()].filter((s) => s && s.inicio);
  if(!n.length) return vacio('grafica', 'Aún no hay qué medir', 'Los reportes se arman solos en cuanto haya tareas y se vayan moviendo.');
  const con = usaSprints(p) || ss.length, s = ss.find((x) => x.id === S.rep.sprint) || ss[0], med = S.rep.medida, un = med === 'puntos' ? 'puntos' : 'tareas', cic = cicloMediano(n, masDias(hoy(), -60)), ct = creadasTerminadas(l, 8), fl = flujo(p, l, S.rep.dias), h7 = ct.slice(-4).reduce((a, x) => a + x.terminadas, 0) / 4;
  let q = null; if(s){ const b = quemado(p, s, l, med); q = { b, d: b.ideal.map((x, i) => ({ x: corta(x.dia), t: larga(x.dia), real: b.real[i]?.v ?? null, ideal: Math.round(x.v * 10) / 10 })) }; }
  const v = cerrados().filter((x) => x.final).slice(0, 8).reverse().map((x) => ({ x: x.nombre.replace(/^sprint\s*/i, 'S'), t: x.nombre, com: x.inicial?.[med] ?? 0, fin: x.final?.[med] ?? 0 })), prom = v.length ? v.reduce((a, x) => a + x.fin, 0) / v.length : 0;
  const tiempo = l.reduce((a, t) => a + tiempoDe(t), 0);
  return h`<div class="px-lienzo" data-desliza="reportes"><div class="px-rep">
    ${horas(p, l, doble ? an - 48 - 340 : an - 40)}
    <div class="px-rep__f">${con ? h`<label>Sprint<select class="px-campo" data-c="rep-sprint"${ss.length ? '' : ' disabled'}>${ss.length ? ss.map((x) => opcion(x.id, s?.id, `${x.nombre}${x.estado === 'activo' ? ' (en marcha)' : ''}`)) : h`<option>Ninguno iniciado</option>`}</select></label><div class="px-seg" role="group" aria-label="Medir en">${[['puntos', 'Puntos'], ['tareas', 'Tareas']].map(([k, t]) => h`<button type="button" data-a="rep-medida" data-v="${k}" aria-pressed="${med === k}">${t}</button>`)}</div>` : ''}<label>Periodo del flujo<select class="px-campo" data-c="rep-dias">${[14, 30, 60, 90].map((d) => opcion(String(d), String(S.rep.dias), `${d} días`))}</select></label></div>
    <div class="px-nums"><div class="px-num"><strong>${cic ? (cic.dias < 1 ? '<1' : cic.dias.toFixed(cic.dias < 10 ? 1 : 0)) : '–'}</strong><span>${cic ? 'días de que se empieza a que se termina (mediana)' : 'tiempo de ciclo: falta terminar tareas'}</span></div><div class="px-num"><strong>${h7 < 10 ? h7.toFixed(1).replace('.0', '') : Math.round(h7)}</strong><span>terminadas por semana, promedio de 4</span></div>${con ? h`<div class="px-num"><strong>${v.length ? prom.toFixed(prom < 10 ? 1 : 0).replace('.0', '') : '–'}</strong><span>${un} por sprint (velocidad)</span></div>` : ''}<div class="px-num"><strong>${enHoras(tiempo)}</strong><span>registradas desde que empezó</span></div></div>
    ${con ? h`<section class="px-caja"><h2>${s ? `Lo que falta de ${s.nombre}` : 'Trabajo pendiente del sprint'}</h2>${q ? h`${q.b.inicial === 0 && med === 'puntos' ? h`<p class="px-aviso-i">${ico('alerta')}Sus tareas no tienen puntos. Ponlos en el backlog o mide en tareas.</p>` : ''}${grafica({ id: 'quemado', tipo: 'lineas', datos: q.d, series: [{ k: 'real', n: `Faltan (${un})`, c: 'curso' }], ref: { k: 'ideal', n: 'Ritmo ideal' }, ancho: w, resumen: `Quedan ${q.b.real.at(-1)?.v ?? 0} ${un} de ${q.b.inicial}` })}` : h`<p class="px-suave">Aparece cuando inicies un sprint.</p>`}</section>
    <section class="px-caja"><h2>Velocidad</h2>${v.length ? grafica({ id: 'velocidad', tipo: 'columnas', datos: v, series: [{ k: 'com', n: 'Comprometido', c: 'pend' }, { k: 'fin', n: 'Terminado', c: 'hecho' }], ancho: w, resumen: `Promedio de ${prom.toFixed(1)} ${un} por sprint` }) : h`<p class="px-suave">Compara lo que se comprometió con lo que se terminó. Sale al completar el primer sprint.</p>`}</section>` : ''}
    <section class="px-caja"><h2>Flujo de los últimos ${S.rep.dias} días</h2>${grafica({ id: 'flujo', tipo: 'areas', datos: fl.map((x) => ({ x: corta(x.dia), t: larga(x.dia), hecho: x.hecho, curso: x.curso, pendiente: x.pendiente })), series: [{ k: 'hecho', n: 'Hecho', c: 'hecho' }, { k: 'curso', n: 'En curso', c: 'curso' }, { k: 'pendiente', n: 'Por hacer', c: 'pend' }], ancho: w, resumen: `Hoy: ${fl.at(-1).pendiente} por hacer, ${fl.at(-1).curso} en curso, ${fl.at(-1).hecho} hechas` })}<p class="px-suave px-nota">Si la franja azul se ensancha, se está empezando más de lo que se termina.</p></section>
    <section class="px-caja"><h2>Creadas y terminadas por semana</h2>${grafica({ id: 'ct', tipo: 'columnas', datos: ct.map((x) => ({ x: corta(x.ini), t: `Semana del ${corta(x.ini)}`, c: x.creadas, f: x.terminadas })), series: [{ k: 'c', n: 'Creadas', c: 'curso' }, { k: 'f', n: 'Terminadas', c: 'hecho' }], ancho: w, resumen: `Esta semana: ${ct.at(-1).creadas} creadas y ${ct.at(-1).terminadas} terminadas` })}</section>
  </div></div>`;
}

/* ---------------------------------------------------------------- para ti: lo tuyo de todos los proyectos */
export function avisosDe(){
  if(!S.yo) return [];
  const yo = persona(S.yo), arroba = `@${sinAcentos(yo.nombre)}`, r = [];
  for(const t of S.alm.mem.tareas.values()){
    if(!proy(t.proyecto)) continue;
    for(const x of (t.historial || []).slice(-15)) if(x.c === 'asignado' && x.a === S.yo && x.q !== S.yo) r.push({ t, f: x.f, q: x.q, c: 'asignado', a: S.yo });
    for(const c of comDe(t.id)) if(c.quien !== S.yo){ if(sinAcentos(c.texto).includes(arroba)) r.push({ t, f: c.fecha, q: c.quien, c: 'menciona', texto: c.texto }); else if(t.asignado === S.yo || t.informador === S.yo) r.push({ t, f: c.fecha, q: c.quien, c: 'com', texto: c.texto }); }
  }
  return r.sort((a, b) => (a.f < b.f ? 1 : -1)).slice(0, 40);
}
export function paraTi(){
  const cuando = (t) => momento(t, 'vence') || '9', yo = persona(S.yo), l = [...S.alm.mem.tareas.values()].filter((t) => proy(t.proyecto) && !proy(t.proyecto).archivado && t.asignado === S.yo && !hecha(t)).sort((a, b) => cuando(a) < cuando(b) ? -1 : cuando(a) > cuando(b) ? 1 : (PRIORIDADES[b.prioridad]?.v - PRIORIDADES[a.prioridad]?.v) || porOrden(a, b));
  const fin = masDias(lunes(hoy()), 6), g = [['Vencidas', l.filter(yaVencio)], ['Hoy', l.filter((t) => t.vence === hoy() && !yaVencio(t))], ['Esta semana', l.filter((t) => t.vence > hoy() && t.vence <= fin)], ['Después', l.filter((t) => t.vence > fin)], ['Sin fecha', l.filter((t) => !t.vence)]].filter((x) => x[1].length), av = avisosDe(), varios = proyectos().length > 1;
  return h`<div class="px-lienzo" data-desliza="parati"><div class="px-ti"><div class="px-ti__a"><h1 class="px-ti__h">${yo ? `Hola, ${primerNombre(yo)}` : 'Hola'}</h1><p class="px-suave">${l.length ? `Traes ${plural(l.length, 'tarea abierta', 'tareas abiertas')}.` : 'No tienes tareas abiertas. Buen momento para tomar una del tablero.'}</p>
    ${g.map(([n, x]) => h`<section class="px-ti__g${n === 'Vencidas' ? ' es-tarde' : ''}" data-k="${n}"><h2>${n} <span class="px-cab__n">${x.length}</span></h2><ul class="px-rens">${x.map((t) => renglon(t, { proyecto: varios }))}</ul></section>`)}</div>
    <aside class="px-ti__b"><section class="px-caja"><h2>Avisos</h2>${av.length ? h`<ul class="px-act">${av.slice(0, 20).map((x) => { const q = persona(x.q); return h`<li class="${!S.vistoAntes || x.f > S.vistoAntes ? 'es-nuevo' : ''}">${retrato(q)}<p><b>${primerNombre(q)}</b> ${x.c === 'asignado' ? 'te asignó' : x.c === 'menciona' ? 'te mencionó en' : 'comentó en'} <button type="button" class="px-liga" data-a="abrir" data-id="${x.t.id}">${claveT(x.t)} ${x.t.titulo}</button> <small>${hace(x.f)}</small>${x.texto ? h`<q>${x.texto.slice(0, 140)}${x.texto.length > 140 ? '…' : ''}</q>` : ''}</p></li>`; })}</ul>` : h`<p class="px-suave">Aquí te llegan las tareas que te asignen, cuando te mencionen con @ y los comentarios en lo tuyo.</p>`}</section></aside></div></div>`;
}
export { insignia, personas };
