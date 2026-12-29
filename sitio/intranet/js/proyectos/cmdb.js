/* Proyectos 2ConnecX — CMDB en pantalla: la lista de componentes del cliente, el mapa por capas y la ficha de cada uno.
   Los datos y las cuentas están en cmdb-modelo.js; las ventanas, en cmdb-dlg.js. */
import { h, ico, sinAcentos } from './util.js';
import { hace, conHora, corta, plural } from './modelo.js';
import { S, proy, casa, comp, compsDe, claveC, compsT, tareasC, relDe, grafoDe, buscableC, hecha, persona, primerNombre } from './estado.js';
import { CAPAS, CLASES, CAMPOS, COMUNES, ESTADOS, AMBIENTES, NIVELES, RELACIONES, PASAN, AVISO, alcance, venceEn, datoClave, nombreVence } from './cmdb-modelo.js';
import { retrato, renglon, vacio, boton } from './piezas.js';
import { conFormato, adjuntos } from './ficha.js';

/* ---------------------------------------------------------------- piezas */
export const claseIco = (k, clase = '') => h`<span class="px-ci ${clase}" style="--c:var(--c-${CAPAS[CLASES[k]?.capa ?? 6].c})" aria-hidden="true">${ico(`c-${CLASES[k] ? k : 'otro'}`)}</span>`;
export const estadoC = (c, { boton: b = true } = {}) => { const e = ESTADOS[c.estado] || ESTADOS.operacion, x = h`${ico(e.i)}<span>${e.n}</span>`; return b ? h`<button type="button" class="px-estado px-estado--c ${e.c}" data-a="menu-comp" data-campo="estado" data-id="${c.id}" aria-haspopup="menu" aria-label="Estado: ${e.n}. Cambiar">${x}</button>` : h`<span class="px-estado px-estado--c ${e.c}">${x}</span>`; };
const nivelC = (k) => (NIVELES[k] ? h`<span class="px-nivel es-${k}">${[1, 2, 3, 4].map((i) => h`<i class="${i <= NIVELES[k].v ? 'si' : ''}"></i>`)}<span>${NIVELES[k].n}</span></span>` : '');
export const chipC = (c) => { const v = venceEn(c); return v ? h`<span class="px-vence ${v.c}" title="${nombreVence(c.clase)}: ${corta(c.vence)}">${ico(v.c === 'es-tarde' ? 'alerta' : 'calendario')}${v.t}</span>` : ''; };
const Y = new Intl.ListFormat('es', { type: 'conjunction' });
const enLista = (l, n) => Y.format(l.length > n + 1 ? [...l.slice(0, n), `${l.length - n} más`] : l);
/* primero lo que nota la gente: un servicio pesa más que el disco en donde vive */
export const porCapa = (a, b) => CLASES[a.clase].capa - CLASES[b.clase].capa || a.nombre.localeCompare(b.nombre, 'es', { numeric: true });
export const afecta = (c) => [...alcance(grafoDe(c.proyecto).arriba, c.id)].map(([id, n]) => ({ c: comp(id), n })).filter((x) => x.c).sort((a, b) => porCapa(a.c, b.c));
const sostiene = (c) => [...alcance(grafoDe(c.proyecto).abajo, c.id)].map(([id, n]) => ({ c: comp(id), n })).filter((x) => x.c);
export const ligaC = (c) => h`<button type="button" class="px-ligac" data-a="abrir-comp" data-id="${c.id}" title="${claveC(c)} · ${CLASES[c.clase].n}">${claseIco(c.clase, 'px-ci--s')}<span>${c.nombre}</span></button>`;

/* ---------------------------------------------------------------- filtros */
export const ATAJOS = [
  ['criticos', 'Críticos', (c) => c.nivel === 'critica' && c.estado !== 'baja'], ['falla', 'Con falla', (c) => c.estado === 'falla'],
  ['vencidos', 'Soporte vencido', (c) => (venceEn(c)?.d ?? 1) < 0], ['vencen', `Vencen en ${AVISO} días`, (c) => { const v = venceEn(c); return !!v && v.d >= 0 && v.d <= AVISO; }],
  ['abiertas', 'Con tareas abiertas', (c) => tareasC(c.id).some((t) => !hecha(t))], ['sueltos', 'Sin relaciones', (c) => c.estado !== 'baja' && !relDe(c).length], ['nadie', 'Sin responsable', (c) => !c.dueno && c.estado !== 'baja'],
];
export const hayFiltroC = () => { const f = S.cmdb; return !!(f.texto || f.clase || f.ambiente || f.estado || f.atajo); };
export function filtrados(){
  const f = S.cmdb, q = sinAcentos(f.texto).split(/\s+/).filter(Boolean), at = ATAJOS.find((a) => a[0] === f.atajo)?.[2];
  return compsDe().filter((c) => (!f.clase || c.clase === f.clase) && (!f.ambiente || (c.ambiente || 'ninguno') === f.ambiente) && (f.estado ? c.estado === f.estado : true) && (!at || at(c)) && (!q.length || q.every((x) => buscableC(c).includes(x))));
}
const VAL = { nombre: (c) => c.nombre, clase: (c) => CLASES[c.clase].n, estado: (c) => Object.keys(ESTADOS).indexOf(c.estado), ambiente: (c) => AMBIENTES[c.ambiente], nivel: (c) => (NIVELES[c.nivel] ? -NIVELES[c.nivel].v : null), dueno: (c) => persona(c.dueno)?.nombre, vence: (c) => c.vence, afecta: (c) => -afecta(c).length || null };
export function ordenados(l = filtrados()){
  const o = S.cmdb.orden; if(!o) return l.slice().sort(porCapa);
  return l.slice().sort((a, b) => { const x = VAL[o.c](a) ?? null, y = VAL[o.c](b) ?? null; if(x === y) return porCapa(a, b); if(x == null) return 1; if(y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y, 'es', { numeric: true }) : x - y) * o.d; });
}

/* ---------------------------------------------------------------- la pestaña */
export function vista(){
  const p = proy(), duena = casa(p), todos = compsDe(p), f = S.cmdb;
  if(!todos.length) return vacio('cmdb', 'Registra lo que tiene el cliente', h`Servidores, bases de datos, clústeres, licencias, red. Al ligarlos entre sí se ve qué se cae si algo falla, y en cada tarea queda dicho a qué componente toca.${duena.id !== p.id ? ` Se guardan en ${duena.nombre}.` : ''}`, h`${boton('comp-nuevo', 'Agregar componente', { i: 'mas', lleno: true })}${boton('comp-importar', 'Traer de Excel', { i: 'subir' })}`);
  const l = ordenados(), sel = (campo, nombre, act, texto) => h`<button type="button" class="px-fil${act ? ' es-puesto' : ''}" data-a="comp-filtro" data-campo="${campo}" aria-haspopup="menu" aria-expanded="false">${act ? h`<span class="px-fil__n">${nombre}:</span> ${texto}` : nombre}${ico('abajo')}</button>`, n = [f.texto, f.clase, f.ambiente, f.estado].filter(Boolean).length;
  const at = ATAJOS.map(([k, t, si]) => ({ k, t, n: todos.filter(si).length })).filter((x) => x.n || x.k === f.atajo);
  return h`<div class="px-filtros px-filtros--c${S.verFiltros ? ' es-abierta' : ''}">
    <label class="px-q">${ico('filtro')}<span class="px-oculto">Buscar un componente</span><input id="px-filtro-c" type="search" placeholder="Nombre, IP, serie…" value="${f.texto}" data-i="filtro-c" autocomplete="off"></label>
    <button type="button" class="px-fil px-solo-cel${n ? ' es-puesto' : ''}" data-a="ver-filtros" aria-expanded="${S.verFiltros ? 'true' : 'false'}">Filtros${n ? ` (${n})` : ''}${ico('abajo')}</button>
    <div class="px-filtros__m">${sel('clase', 'Tipo', f.clase, CLASES[f.clase]?.n)}${sel('ambiente', 'Ambiente', f.ambiente, AMBIENTES[f.ambiente] || 'Sin ambiente')}${sel('estado', 'Estado', f.estado, ESTADOS[f.estado]?.n)}${hayFiltroC() ? h`<button type="button" class="px-fil px-fil--limpia" data-a="comp-limpiar">${ico('cerrar')}Quitar filtros</button>` : ''}</div>
    <div class="px-filtros__d px-cb"><div class="px-seg" role="group" aria-label="Cómo verlos">${[['lista', 'Lista', 'lista'], ['mapa', 'Mapa', 'mapa']].map(([k, t]) => h`<button type="button" data-a="comp-modo" data-v="${k}" aria-pressed="${f.modo === k}">${t}</button>`)}</div>${boton('comp-importar', 'Importar', { i: 'subir', clase: 'px-b--chico', datos: h` title="Traer componentes de Excel"` })}${boton('comp-csv', 'Excel', { i: 'bajar', clase: 'px-b--chico', datos: h` title="Descargar el inventario para Excel" aria-label="Descargar para Excel"` })}${boton('comp-nuevo', 'Componente', { i: 'mas', lleno: true, clase: 'px-b--chico', datos: h` aria-label="Agregar componente"` })}</div></div>
  <div class="px-listab"><div class="px-chips" role="group" aria-label="Atajos">${at.map((a) => h`<button type="button" class="px-chip${['falla', 'vencidos'].includes(a.k) ? ' es-ojo' : ''}" data-a="comp-atajo" data-v="${a.k}" aria-pressed="${f.atajo === a.k}">${a.t} <b>${a.n}</b></button>`)}</div><span class="px-suave" role="status">${plural(l.length, 'componente', 'componentes')}${duena.id !== p.id ? ` de ${duena.nombre}` : ''}</span></div>
  ${!l.length ? vacio('filtro', 'Nada con esos filtros', 'Ningún componente cumple con lo que elegiste.', boton('comp-limpiar', 'Quitar filtros', { i: 'cerrar' })) : f.modo === 'mapa' ? mapa(l) : tabla(l)}`;
}
function tabla(l){
  const f = S.cmdb, ancha = S.ancho > 1240, COL = [['nombre', 'Componente'], ['estado', 'Estado'], ['ambiente', 'Ambiente'], ['nivel', 'Criticidad'], ['dueno', 'Responsable'], ['vence', 'Vence'], ['afecta', 'Si falla, afecta a']], dir = (c) => (f.orden?.c === c ? (f.orden.d > 0 ? 'ascending' : 'descending') : 'none'), tope = f.tope || 200;
  const fila = (c) => { const q = persona(c.dueno), a = afecta(c), ab = tareasC(c.id).filter((t) => !hecha(t)).length, d = datoClave(c); return h`<tr data-k="${c.id}" class="${c.estado === 'baja' ? 'es-hecha' : ''}"><td class="c-comp"><div class="px-comp">${claseIco(c.clase)}<div><button type="button" class="px-ren__b" data-a="abrir-comp" data-id="${c.id}" data-tj="${c.id}">${c.nombre}</button><small class="px-suave"><span class="px-clave">${claveC(c)}</span>${d ? h`<span>${d}</span>` : ''}</small></div>${ab ? h`<span class="px-dato" title="${plural(ab, 'tarea abierta', 'tareas abiertas')}">${ico('tablero')}${ab}</span>` : ''}</div></td>
    <td class="c-estado">${estadoC(c)}</td><td class="c-ambiente">${AMBIENTES[c.ambiente] || ''}</td><td class="c-nivel">${nivelC(c.nivel)}</td><td class="c-asignado">${q ? h`<span class="px-quien">${retrato(q)}<span>${ancha ? q.nombre : primerNombre(q)}</span></span>` : ''}</td><td class="c-vence">${chipC(c)}</td>
    <td class="c-afecta">${a.length ? h`<button type="button" class="px-liga" data-a="comp-en-mapa" data-id="${c.id}" title="Verlo en el mapa">${plural(a.length, 'componente', 'componentes')}</button>` : ''}</td></tr>`; };
  let antes = null;
  return h`<div class="px-lienzo px-lienzo--tabla" data-desliza="cmdb"><table class="px-tabla px-tabla--c"><thead><tr>${COL.map(([c, n]) => h`<th scope="col" class="c-${c === 'nombre' ? 'comp' : c}" aria-sort="${dir(c)}"><button type="button" data-a="comp-orden" data-v="${c}">${n}${dir(c) === 'none' ? '' : ico(dir(c) === 'ascending' ? 'arriba' : 'abajo')}</button></th>`)}</tr></thead>
    <tbody>${l.slice(0, tope).map((c) => { const k = f.orden ? null : c.clase, cab = k && k !== antes; antes = k; return h`${cab ? h`<tr class="px-grupo" data-k="g-${k}"><th colspan="${COL.length}" scope="colgroup">${CLASES[k].nn} <span class="px-cab__n">${l.filter((x) => x.clase === k).length}</span></th></tr>` : ''}${fila(c)}`; })}</tbody></table>${l.length > tope ? h`<p class="px-mas"><button type="button" class="px-b" data-a="comp-mas"><span>Mostrar más (faltan ${l.length - tope})</span></button></p>` : ''}</div>`;
}

/* ---------------------------------------------------------------- mapa: arriba lo que usa la gente, abajo lo que lo sostiene */
const AN = 186, AL = 64, GX = 26, GY = 34, CAB = 36, MG = 22;
export function acomodar(l, ancho){
  const ids = new Set(l.map((c) => c.id)), filas = CAPAS.map((_, i) => l.filter((c) => CLASES[c.clase].capa === i).sort(porCapa)), ar = [], vec = new Map(), pos = new Map();
  for(const c of l) for(const r of c.relaciones || []) if(ids.has(r.a) && r.a !== c.id){ ar.push({ a: c.id, b: r.a, t: r.t }); for(const [x, y] of [[c.id, r.a], [r.a, c.id]]){ if(!vec.has(x)) vec.set(x, []); vec.get(x).push(y); } }
  // cada quien se acerca a con quien tiene relación: unas pasadas bastan para que las líneas se crucen poco
  const lugar = () => filas.forEach((f) => f.forEach((c, i) => pos.set(c.id, (i + .5) / f.length))); lugar();
  for(let k = 0; k < 6; k++){ for(const f of k % 2 ? filas.slice().reverse() : filas){ const m = new Map(f.map((c) => { const v = vec.get(c.id) || []; return [c.id, v.length ? v.reduce((s, x) => s + pos.get(x), 0) / v.length : pos.get(c.id)]; })); f.sort((a, b) => m.get(a.id) - m.get(b.id)); f.forEach((c, i) => pos.set(c.id, (i + .5) / f.length)); } }
  const cols = Math.max(3, Math.floor((ancho - MG * 2 + GX) / (AN + GX))), W = Math.max(ancho, cols * (AN + GX) - GX + MG * 2), sitio = new Map(), bandas = [], renglones = []; let y = 0;
  filas.forEach((f, i) => { if(!f.length) return; const y0 = y, rs = Math.ceil(f.length / cols), por = Math.ceil(f.length / rs); y += CAB; for(let r = 0; r < rs; r++){ const x = f.slice(r * por, (r + 1) * por), x0 = (W - (x.length * (AN + GX) - GX)) / 2; x.forEach((c, j) => sitio.set(c.id, { x: x0 + j * (AN + GX), y, r: renglones.length })); renglones.push({ y, huecos: Array.from({ length: x.length + 1 }, (_, j) => x0 - GX / 2 + j * (AN + GX)) }); y += AL + (r < rs - 1 ? GY : 0); } y += 26; bandas.push({ n: CAPAS[i].n, y: y0, al: y - y0 }); });
  return { sitio, bandas, renglones, ar, W, H: y };
}
/* una línea que cruza varias filas se mete por los huecos entre tarjetas: si pasara por detrás de una, parecería que llega a ella */
function trazos(M){
  const cx = (z) => z.x + AN / 2, usado = new Map(), CARRIL = [0, 6, -6, 3, -3, 9, -9];
  return (r) => {
    const p = M.sitio.get(r.a), q = M.sitio.get(r.b);
    if(p.r === q.r){ const y = p.y + AL, b = Math.min(24, 10 + Math.abs(cx(p) - cx(q)) / 40); return `M${cx(p)} ${y}C${cx(p)} ${y + b} ${cx(q)} ${y + b} ${cx(q)} ${y}`; }
    const [s, i] = p.r < q.r ? [p, q] : [q, p]; let x = cx(s), y = s.y + AL, d = `M${x} ${y}`;
    const va = (nx, ny) => { const m = Math.max(16, (ny - y) / 2); d += `C${x} ${y + m} ${nx} ${ny - m} ${nx} ${ny}`; x = nx; y = ny; };
    for(let k = s.r + 1; k < i.r; k++){
      const f = M.renglones[k], meta = x + (cx(i) - x) / (i.r - k + 1), g = f.huecos.reduce((a, b) => (Math.abs(b - meta) < Math.abs(a - meta) ? b : a)), u = `${k}:${g}`, n = usado.get(u) || 0; usado.set(u, n + 1);
      va(g + CARRIL[n % CARRIL.length], f.y); y = f.y + AL; d += `V${y}`;
    }
    va(cx(i), i.y); return d;
  };
}
function mapa(l){
  const f = S.cmdb, foco = f.foco && comp(f.foco), mal = foco ? alcance(grafoDe(foco.proyecto).arriba, foco.id) : new Map(), base = foco ? alcance(grafoDe(foco.proyecto).abajo, foco.id) : new Map(), junto = new Set(foco ? relDe(foco).map((r) => r.o.id) : []);
  const toca = (id) => id === foco.id || mal.has(id) || base.has(id) || junto.has(id), ver = foco && f.solo ? [...new Set([foco, ...mal.keys(), ...base.keys(), ...junto].map((x) => (typeof x === 'string' ? comp(x) : x)).filter(Boolean))] : l, M = acomodar(ver, Math.max(300, S.ancho - (S.ancho < 760 ? 24 : 44)));
  const papel = (id) => (!foco ? '' : id === foco.id ? 'es-foco' : mal.has(id) ? 'es-mal' : base.has(id) ? 'es-base' : junto.has(id) ? 'es-junto' : 'es-aparte'), DICE = { 'es-foco': 'Si falla éste', 'es-mal': 'Se puede caer', 'es-base': 'Lo sostiene', 'es-junto': 'Relacionado' };
  const color = (r) => { if(!foco) return ''; const en = (m) => (m.has(r.a) || r.a === foco.id) && (m.has(r.b) || r.b === foco.id); return PASAN.has(r.t) && en(mal) ? 'es-mal' : PASAN.has(r.t) && en(base) ? 'es-base' : (r.a === foco.id || r.b === foco.id) ? 'es-junto' : 'es-aparte'; };
  const serv = foco ? afecta(foco) : [], peso = (r) => ({ 'es-aparte': 0, '': 1, 'es-junto': 2, 'es-base': 3, 'es-mal': 4 })[color(r)], linea = trazos(M);
  return h`<div class="px-mapa__b" data-k="mb">${foco ? h`<div class="px-imp" role="status">${claseIco(foco.clase)}<p><b>Si falla ${foco.nombre}</b>, ${serv.length ? h`puede afectar a ${plural(serv.length, 'componente', 'componentes')}: ${enLista(serv.map((x) => x.c.nombre), 4)}.` : 'no afecta a nadie más de lo que está ligado.'}</p><label class="px-check"><input type="checkbox" data-c="comp-solo"${f.solo ? ' checked' : ''}>Ver sólo lo relacionado</label>${boton('abrir-comp', 'Abrir', { clase: 'px-b--chico', datos: h` data-id="${foco.id}"` })}<button type="button" class="px-bi" data-a="comp-foco" data-id="" aria-label="Quitar la selección">${ico('cerrar')}</button></div>`
      : h`<p class="px-suave">Pica un componente para ver qué se cae con él.</p><ul class="px-ley"><li><i class="es-raya"></i>Corre en, depende de o es parte de</li><li><i class="es-ref"></i>Conecta, respalda o cubre</li></ul>`}</div>
    <div class="px-mapa" data-desliza="mapa" tabindex="0" role="group" aria-label="Mapa de componentes"><div class="px-mapa__l" style="width:${M.W}px;height:${M.H}px">
      ${M.bandas.map((b) => h`<div class="px-mapa__f" style="top:${b.y}px;height:${b.al}px"><h2>${b.n}</h2></div>`)}
      <svg width="${M.W}" height="${M.H}" aria-hidden="true">${M.ar.filter((r) => M.sitio.has(r.a) && M.sitio.has(r.b)).sort((a, b) => peso(a) - peso(b)).map((r) => h`<path class="${PASAN.has(r.t) ? '' : 'es-ref'} ${color(r)}" d="${linea(r)}"/>`)}</svg>
      ${[...M.sitio].map(([id, z]) => { const c = comp(id), k = papel(id), e = ESTADOS[c.estado]; return h`<button type="button" class="px-nodo ${k}" data-k="${id}" data-a="comp-foco" data-id="${id}" data-tj="${id}" style="transform:translate(${Math.round(z.x)}px, ${z.y}px)" aria-pressed="${id === foco?.id}" title="${c.nombre}${k && toca(id) ? ` · ${DICE[k]}` : ''}">${claseIco(c.clase)}<span><b>${c.nombre}</b><small>${DICE[k] || CLASES[c.clase].n}</small></span>${['falla', 'mantenimiento', 'baja'].includes(c.estado) ? h`<span class="px-nodo__e ${e.c}" title="${e.n}">${ico(e.i)}<span class="px-oculto">${e.n}</span></span>` : ''}</button>`; })}</div></div>`;
}

/* ---------------------------------------------------------------- ficha de un componente */
const elige = (campo, c, x, etq) => h`<button type="button" class="px-valor" data-a="menu-comp" data-campo="${campo}" data-id="${c.id}" aria-haspopup="menu" aria-label="${etq}. Cambiar">${x}</button>`;
const campo2 = (n, x) => h`<div class="px-campo2"><dt>${n}</dt><dd>${x}</dd></div>`;
const entrada = (c, k, n) => h`<input type="${k === 'url' ? 'url' : 'text'}" class="px-campo" value="${c[k] || ''}" data-c="comp" data-campo="${k}" data-id="${c.id}" aria-label="${n}" title="${c[k] || ''}" maxlength="200" placeholder="—" autocomplete="off" spellcheck="false">`;
export function fichaC(){
  const c = comp(S.comp), p = c && proy(c.proyecto);
  if(!p) return h`<div class="px-fi__no"><p>Este componente ya no existe. Puede que alguien lo haya borrado.</p><button type="button" class="px-b" data-a="cerrar-ficha"><span>Cerrar</span></button></div>`;
  const k = claveC(c), K = CLASES[c.clase], q = persona(c.dueno), a = afecta(c), b = sostiene(c), rel = relDe(c), ts = tareasC(c.id), v = venceEn(c), otras = Object.keys(CAMPOS).filter((x) => c[x] && !K.campos.includes(x));
  const grupos = Object.keys(RELACIONES).flatMap((t) => (t === 'conecta' ? [{ t, n: RELACIONES[t][0], l: rel.filter((r) => r.t === t) }] : [0, 1].map((d) => ({ t, n: RELACIONES[t][d], l: rel.filter((r) => r.t === t && r.d === d) })))).filter((g) => g.l.length);
  return h`<div class="px-fi" data-k="ci-${c.id}" tabindex="-1" autofocus>
  <header class="px-fi__cab"><nav aria-label="Ubicación"><button type="button" class="px-liga" data-a="ver-cmdb" data-id="${p.id}">CMDB de ${p.nombre}</button><i>/</i><span class="px-fi__k"><b>${k}</b></span><button type="button" class="px-bi" data-a="copiar-liga-c" data-id="${c.id}" aria-label="Copiar la liga de ${k}" title="Copiar la liga">${ico('enlace')}</button></nav>
    <span class="px-hueco"></span><button type="button" class="px-bi" data-a="menu-ficha-c" data-id="${c.id}" aria-haspopup="menu" aria-label="Más acciones">${ico('puntos')}</button><button type="button" class="px-bi" data-a="cerrar-ficha" aria-label="Cerrar">${ico('cerrar')}</button></header>
  <div class="px-fi__c"><div class="px-fi__a">
    <div class="px-fi__n">${claseIco(c.clase, 'px-ci--g')}<textarea id="px-fi-titulo" class="px-fi__t" rows="1" maxlength="160" data-campo="nombre" data-id="${c.id}" aria-label="Nombre">${c.nombre}</textarea></div>
    ${a.length ? h`<div class="px-imp" data-k="imp">${ico('alerta')}<div><p><b>Si falla, puede afectar a ${plural(a.length, 'componente', 'componentes')}</b></p><div class="px-imp__l">${a.slice(0, 8).map((x) => ligaC(x.c))}${a.length > 8 ? h`<span class="px-suave">y ${a.length - 8} más</span>` : ''}</div></div>${boton('comp-en-mapa', 'Ver en el mapa', { i: 'mapa', clase: 'px-b--chico', datos: h` data-id="${c.id}"` })}</div>` : ''}
    <section class="px-fi__s" data-k="dat"><h3>Datos</h3><dl class="px-datosc">${[...K.campos, ...otras].map((x) => campo2(CAMPOS[x], x === 'url' && /^https?:\/\//i.test(c.url || '') ? h`<div class="px-conliga">${entrada(c, x, CAMPOS[x])}<a class="px-bi" href="${c.url}" target="_blank" rel="noopener noreferrer" aria-label="Abrir la dirección" title="Abrir">${ico('enlace')}</a></div>` : entrada(c, x, CAMPOS[x])))}
      ${(c.extras || []).map((x, i) => h`<div class="px-campo2" data-k="x-${i}"><dt>${x.n}</dt><dd><div class="px-conliga"><input type="text" class="px-campo" value="${x.v}" data-c="comp-extra" data-n="${i}" data-id="${c.id}" aria-label="${x.n}" maxlength="300" autocomplete="off"><button type="button" class="px-bi" data-a="quitar-extra" data-n="${i}" data-id="${c.id}" aria-label="Quitar ${x.n}">${ico('cerrar')}</button></div></dd></div>`)}</dl><button type="button" class="px-poner px-poner--chico" data-a="extra-nuevo" data-id="${c.id}">${ico('mas')}Agregar otro dato</button></section>
    <section class="px-fi__s" data-k="rel"><h3>Relaciones${rel.length ? h`<span class="px-suave">${rel.length}</span>` : ''}</h3>${!rel.length ? h`<p class="px-suave px-nota0">Liga en qué corre y de qué depende. Con eso se sabe a quién afecta si falla.</p>` : ''}${grupos.length ? h`<ul class="px-enl">${grupos.map((g) => g.l.sort((x, y) => porCapa(x.o, y.o)).map((r, i) => h`<li data-k="r-${r.t}${r.d}-${r.o.id}"><span class="px-suave">${i ? '' : g.n}</span>${claseIco(r.o.clase, 'px-ci--s')}<button type="button" class="px-ren__b" data-a="abrir-comp" data-id="${r.o.id}" aria-label="${g.n} ${r.o.nombre}">${r.o.nombre}</button>${r.o.estado !== 'operacion' ? estadoC(r.o, { boton: false }) : ''}<button type="button" class="px-bi" data-a="quitar-rel" data-de="${r.de.id}" data-t="${r.t}" data-v="${r.a}" aria-label="Quitar la relación con ${r.o.nombre}">${ico('cerrar')}</button></li>`))}</ul>` : ''}<button type="button" class="px-poner px-poner--chico" data-a="rel-nueva" data-id="${c.id}">${ico('mas')}Ligar con otro componente</button></section>
    <section class="px-fi__s" data-k="tar"><h3>Tareas${ts.length ? h`<span class="px-suave">${plural(ts.filter((t) => !hecha(t)).length, 'abierta', 'abiertas')} de ${ts.length}</span>` : ''}</h3>${ts.length ? h`<ul class="px-rens">${ts.slice(0, S.verTareasC === c.id ? 500 : 6).map((t) => renglon(t))}</ul>${ts.length > 6 && S.verTareasC !== c.id ? h`<button type="button" class="px-liga" data-a="comp-tareas" data-id="${c.id}">Ver las ${ts.length}</button>` : ''}` : ''}<button type="button" class="px-poner px-poner--chico" data-a="comp-tarea" data-id="${c.id}">${ico('mas')}Crear una tarea de este componente</button></section>
    <section class="px-fi__s" data-k="desc"><h3>Notas${S.editaDesc || !c.desc ? '' : h`<button type="button" class="px-bi" data-a="editar-desc" aria-label="Editar las notas">${ico('lapiz')}</button>`}</h3>
      ${S.editaDesc ? h`<div class="px-ed" data-k="ed"><textarea id="px-desc" class="px-campo" rows="6" data-id="${c.id}" aria-label="Notas" maxlength="5000">${c.desc || ''}</textarea><p class="px-suave">No pongas contraseñas: aquí las ve todo el equipo. Mejor di en dónde están guardadas.</p><div class="px-ed__b"><button type="button" class="px-b px-b--lleno px-b--chico" data-a="guardar-desc"><span>Guardar</span></button><button type="button" class="px-b px-b--chico" data-a="cancelar-desc"><span>Cancelar</span></button></div></div>`
        : c.desc ? h`<div class="px-txt" data-k="txt">${conFormato(c.desc)}</div>` : h`<button type="button" class="px-poner" data-k="poner" data-a="editar-desc">Agregar notas: para qué sirve, cómo se entra, a quién llamar…</button>`}</section>
    ${adjuntos(c)}
    <section class="px-fi__s" data-k="his"><details class="px-datos"><summary>Historial (${(c.historial || []).length})</summary><ul class="px-act px-act--h">${(c.historial || []).slice(-60).reverse().map((x) => { const y = persona(x.q); return h`<li>${retrato(y)}<p><b>${y ? primerNombre(y) : 'Alguien'}</b> ${fraseC(x)} <small>${conHora(x.f)}</small></p></li>`; })}</ul></details></section>
  </div>
  <aside class="px-fi__b" aria-label="Datos generales"><div class="px-fi__e">${estadoC(c)}</div><dl>
    ${campo2('Tipo', elige('clase', c, h`<span>${K.n}</span>`, `Tipo: ${K.n}`))}
    ${campo2('Ambiente', elige('ambiente', c, AMBIENTES[c.ambiente] ? h`<span>${AMBIENTES[c.ambiente]}</span>` : h`<span class="px-suave">Sin decir</span>`, `Ambiente: ${AMBIENTES[c.ambiente] || 'sin decir'}`))}
    ${campo2('Criticidad', elige('nivel', c, NIVELES[c.nivel] ? nivelC(c.nivel) : h`<span class="px-suave">Sin decir</span>`, `Criticidad: ${NIVELES[c.nivel]?.n || 'sin decir'}`))}
    ${campo2('Responsable', elige('dueno', c, h`${retrato(q)}<span>${q ? q.nombre : 'Nadie'}</span>`, `Responsable: ${q ? q.nombre : 'nadie'}`))}
    ${campo2('Ubicación', entrada(c, 'ubicacion', 'Ubicación'))}${campo2('Proveedor', entrada(c, 'proveedor', 'Proveedor'))}
    ${campo2(nombreVence(c.clase), h`<input type="date" class="px-campo" value="${c.vence || ''}" data-c="fecha" data-campo="vence" data-id="${c.id}" aria-label="${nombreVence(c.clase)}">${v?.c ? h`<p class="px-vence ${v.c}">${ico('alerta')}${v.t}</p>` : ''}`)}
    ${b.length ? campo2('Se sostiene en', h`<span class="px-solo-texto">${plural(b.length, 'componente', 'componentes')}</span>`) : ''}
  </dl><p class="px-fi__f px-suave">Registrado ${conHora(c.creada)}<br>Actualizado ${hace(c.actualizada)}${c.origen ? h`<br>Antes era ${c.origen}` : ''}</p></aside></div></div>`;
}
const NOM = { ...COMUNES, ...CAMPOS };
const valorC = (k, v) => (v == null || v === '' ? 'vacío' : k === 'clase' ? CLASES[v]?.n : k === 'estado' ? ESTADOS[v]?.n : k === 'ambiente' ? AMBIENTES[v] : k === 'nivel' ? NIVELES[v]?.n : k === 'dueno' ? persona(v).nombre : k === 'vence' ? corta(v) : String(v)) || String(v);
function fraseC(x){
  if(x.c === 'creada') return 'lo registró'; if(x.c === 'relaciones') return 'cambió sus relaciones'; if(x.c === 'extras') return 'cambió los datos extra'; if(x.c === 'desc') return 'cambió las notas'; if(x.c === 'adjunto') return h`adjuntó <b>${x.a}</b>`; if(x.c === 'desadjunto') return h`quitó el archivo <b>${x.a}</b>`;
  return h`cambió ${(NOM[x.c] || x.c).toLowerCase().replace(/\bip\b/, 'IP')} a <b>${valorC(x.c, x.a)}</b>${x.de != null ? h` <span class="px-suave">(antes ${valorC(x.c, x.de)})</span>` : ''}`;
}

/* ---------------------------------------------------------------- dentro de una tarea, y en el resumen del proyecto */
export function componentesDe(t){
  const l = compsT(t); if(!l.length && !compsDe(proy(t.proyecto)).length) return '';
  const ya = new Set(l.map((c) => c.id)), al = new Map(); l.forEach((c) => afecta(c).forEach((x) => { if(!ya.has(x.c.id)) al.set(x.c.id, x.c); })); const a = [...al.values()].sort(porCapa);
  return h`<section class="px-fi__s" data-k="comps"><h3>Componentes${l.length ? h`<span class="px-suave">${l.length}</span>` : ''}</h3>${l.length ? h`<ul class="px-enl px-enl--c">${l.map((c) => h`<li data-k="${c.id}">${claseIco(c.clase, 'px-ci--s')}<button type="button" class="px-ren__b" data-a="abrir-comp" data-id="${c.id}">${c.nombre}</button><small class="px-suave px-solo-esc">${datoClave(c) || CLASES[c.clase].n}</small>${estadoC(c, { boton: false })}<button type="button" class="px-bi" data-a="quitar-comp" data-id="${t.id}" data-v="${c.id}" aria-label="Quitar ${c.nombre} de la tarea">${ico('cerrar')}</button></li>`)}</ul>` : ''}
    ${a.length ? h`<p class="px-imp px-imp--t">${ico('alerta')}<span>Puede afectar a ${enLista(a.map((c) => c.nombre), 5)}.</span></p>` : ''}<button type="button" class="px-poner px-poner--chico" data-a="comp-ligar" data-id="${t.id}">${ico('mas')}Ligar un componente</button></section>`;
}
export function cajaResumen(){
  const l = compsDe(); if(!l.length) return '';
  const v = l.map((c) => ({ c, v: venceEn(c) })).filter((x) => x.v && x.v.d <= AVISO).sort((a, b) => a.v.d - b.v.d), mal = l.filter((c) => c.estado === 'falla');
  return h`<section class="px-caja" data-k="cmdb"><h2>Componentes por atender</h2>${v.length || mal.length ? h`<ul class="px-enl px-enl--c">${[...mal.map((c) => h`<li data-k="m-${c.id}">${claseIco(c.clase, 'px-ci--s')}<button type="button" class="px-ren__b" data-a="abrir-comp" data-id="${c.id}">${c.nombre}</button>${estadoC(c, { boton: false })}</li>`), ...v.filter((x) => x.c.estado !== 'falla').map((x) => h`<li data-k="v-${x.c.id}">${claseIco(x.c.clase, 'px-ci--s')}<button type="button" class="px-ren__b" data-a="abrir-comp" data-id="${x.c.id}">${x.c.nombre}</button>${chipC(x.c)}</li>`)].slice(0, 7)}</ul>` : h`<p class="px-suave">Nada con falla ni por vencer en ${AVISO} días.</p>`}<button type="button" class="px-liga" data-a="vista" data-v="cmdb">Ver los ${plural(l.length, 'componente', 'componentes')}</button></section>`;
}
