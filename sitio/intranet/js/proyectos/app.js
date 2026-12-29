/* Proyectos 2ConnecX — arranque, navegación y acciones. La pantalla se pinta completa desde el estado (S) y los clics
   llegan aquí por data-a (clic), data-c (cambio) y data-i (al escribir). */
import { $, $$, h, ico, pintar, sprite, menu, cerrarMenu, hayMenu, avisar, recolocarAvisos, copiar, sinAcentos } from './util.js';
import { TIPOS, PRIORIDADES, COLORES, hoy, masDias, diasEntre, corta, deDia, aDia, plural, porOrden, ahora, deMinutos, masMeses, horasDelMes, conReloj, horaCorta } from './modelo.js';
import { crearAlmacen } from './almacen.js';
import { arrastrable } from './arrastre.js';
import { escucharGraficas, limpiarGraficas, cerrarGlobo } from './graficas.js';
import { tocarCasilla } from './texto.js';
import { hacerCsv } from './csv.js';
import { abrirArchivos, pasarDeLocal, esImagen, seVe } from './adjuntos.js';
import { S, guardarUi, leerUi, indexar, filtroVacio, proy, proyectos, tarea, tareasDe, hijosDe, claveT, quitarTiempo, hecha, colDe, sprint, activo, futuros, epicasDe, etiquetasDe, usaSprints, persona, personas, primerNombre, buscable, bloqueadaPor, cambiar, cambiarConAviso, crearTarea, borrarTarea, ordenPara, crearSprint, enSprint, comentar, comDe, adjDe, adjuntar, quitarAdjunto, quitarAdjuntos, cosa, casa, comp, compsDe, compsT, claveC, buscableC, cmdbVacio, cambiarC, cambiarCConAviso, borrarComp, crearComps, desligar } from './estado.js';
import { avatar, retrato, anillo, tipoIco, prioIco, insignia, vacio, boton } from './piezas.js';
import * as V from './vistas.js';
import { ficha } from './ficha.js';
import * as D from './dialogos.js';
import * as C from './cmdb.js';
import * as DC from './cmdb-dlg.js';
import { CLASES, ESTADOS, AMBIENTES, NIVELES, tablaInventario } from './cmdb-modelo.js';

const VISTAS = [['resumen', 'Resumen'], ['tablero', 'Tablero'], ['backlog', 'Backlog'], ['lista', 'Lista'], ['cronograma', 'Cronograma'], ['calendario', 'Calendario'], ['reportes', 'Reportes'], ['cmdb', 'CMDB']];
const ICONO = { resumen: 'resumen', tablero: 'tablero', backlog: 'backlog', lista: 'lista', cronograma: 'crono', calendario: 'calendario', reportes: 'grafica', cmdb: 'cmdb' };
const vistasDe = (p) => VISTAS.filter(([v]) => v !== 'backlog' || usaSprints(p));
const cel = () => matchMedia('(max-width: 760px)').matches;
const EN_CLAUDE = !!(window.claude && typeof window.claude.use === 'function');

/* ---------------------------------------------------------------- repintado */
let pedido = 0;
function refrescar(){
  if(S.arrastrando){ S.debe = true; return; }
  if(!pedido) pedido = requestAnimationFrame(() => { pedido = 0; dibujar(); });
}
/* sin esperar al siguiente cuadro: para lo que responde a un clic o a una tecla */
function yaMismo(){ if(S.arrastrando) return refrescar(); cancelAnimationFrame(pedido); pedido = 0; dibujar(); }
function dibujar(){
  indexar(); limpiarGraficas();
  if(S.vista !== 'para-ti'){
    if(!proy() || proy().archivado && !S.verArchivado) S.proy = proyectos()[0]?.id || null;
    if(S.proy && !vistasDe(proy()).some(([v]) => v === S.vista)) S.vista = 'tablero';
  }
  pintar($('.px-lat'), lateral());
  pintar($('.px-enc'), encabezado());
  pintar($('.px-vista'), h`${banda()}<div class="px-v" data-k="v-${S.vista === 'para-ti' ? 'ti' : `${S.proy}-${S.vista}`}">${cuerpo()}</div>`);
  $('.px').classList.toggle('es-cajon', S.cajon);
  const d = $('#px-ficha');
  if(S.ficha || S.comp){ d.setAttribute('aria-label', S.ficha ? 'Tarea' : 'Componente'); pintar($('.px-fi-c', d), S.ficha ? ficha() : C.fichaC());   /* en su propia caja: los menús cuelgan de la ventana y el repintado no los toca */
    if(!d.open){ d.showModal(); d.scrollTop = 0; recolocarAvisos(); } crecer($('#px-fi-titulo')); } else if(d.open){ d.close(); recolocarAvisos(); }
  const cro = $('.px-cro'); if(cro && (!cro._visto || S.alHoy)){ cro._visto = true; S.alHoy = false; alHoy(); }   // el cronograma abre en hoy, no en el principio de los tiempos
  const pe = $('.px-tabs'), act = pe && $('[aria-current]', pe), cual = `${S.proy}-${S.vista}`;   // en el celular no caben todas: la abierta siempre queda a la vista
  if(act && pe._en !== cual){ pe._en = cual; const r = act.getBoundingClientRect(), q = pe.getBoundingClientRect(); pe.scrollLeft += r.left - q.left - (q.width - r.width) / 2; }
  if(S.enfocar){ const e = $(S.enfocar); S.enfocar = null; if(e){ e.focus({ preventScroll: false }); e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } }
  ruta(); guardarUi();
  document.title = S.vista === 'para-ti' ? 'Para ti | Proyectos 2ConnecX' : `${proy()?.nombre || 'Proyectos'} | Proyectos 2ConnecX`;
}
const crecer = (el) => { if(el && !CSS.supports('field-sizing', 'content')){ el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; } };

/* ---------------------------------------------------------------- armazón */
function lateral(){
  const nuevos = V.avisosDe().filter((x) => !S.visto || x.f > S.visto).length, arch = [...S.alm.mem.proyectos.values()].filter((p) => p.archivado);
  return h`<div class="px-lat__c"><button type="button" class="px-lat__b" data-a="para-ti" ${S.vista === 'para-ti' ? h`aria-current="page"` : ''}>${ico('bandeja')}<span>Para ti</span>${nuevos ? h`<b class="px-globito" aria-label="${plural(nuevos, 'aviso nuevo', 'avisos nuevos')}">${nuevos > 9 ? '9+' : nuevos}</b>` : ''}</button>
    <h2>Proyectos</h2><ul>${proyectos().map((p) => h`<li data-k="${p.id}"><button type="button" class="px-lat__b" data-a="ir-proyecto" data-id="${p.id}" ${S.vista !== 'para-ti' && S.proy === p.id ? h`aria-current="page"` : ''}>${insignia(p)}<span>${p.nombre}</span></button></li>`)}</ul>
    <button type="button" class="px-lat__b px-lat__n" data-a="nuevo-proyecto">${ico('mas')}<span>Proyecto nuevo</span></button>
    ${arch.length ? h`<details class="px-lat__a"><summary>Archivados (${arch.length})</summary><ul>${arch.map((p) => h`<li><button type="button" class="px-lat__b" data-a="ajustes-proyecto" data-id="${p.id}">${insignia(p)}<span>${p.nombre}</span></button></li>`)}</ul></details>` : ''}
    <div class="px-lat__f">${proy() ? h`<button type="button" class="px-lat__b px-solo-cel" data-a="ajustes-proyecto" data-id="${S.proy}">${ico('ajustes')}<span>Ajustes de ${proy().nombre}</span></button>` : ''}<button type="button" class="px-lat__b" data-a="personas">${ico('personas')}<span>Personas</span></button><button type="button" class="px-lat__b" data-a="importar">${ico('subir')}<span>Importar</span></button><button type="button" class="px-lat__b" data-a="respaldo">${ico('bajar')}<span>Descargar respaldo</span></button><button type="button" class="px-lat__b px-solo-esc" data-a="atajos">${ico('ayuda')}<span>Atajos</span></button>${guardado()}</div></div>`;
}
function guardado(){
  const e = S.alm.estado, m = S.alm.modo, n = S.subiendo.size;
  const [c, i, t] = n ? ['', 'nube', `Subiendo ${plural(n, 'archivo', 'archivos')}…`] : e === 'cargando' ? ['', 'nube', 'Cargando…'] : e === 'guardando' ? ['', 'nube', 'Guardando…'] : e === 'sin-conexion' ? ['es-tarde', 'alerta', S.alm.hayPendientes() ? 'Sin conexión. Tus cambios se guardan al volver.' : 'Sin conexión. Reintentando…'] : e === 'sesion' ? ['es-tarde', 'alerta', 'Tu sesión venció. Vuelve a entrar.'] : e === 'error' ? ['es-tarde', 'alerta', S.alm.detalle]
    : m === 'local' ? ['es-hoy', 'alerta', 'Sólo en este navegador'] : ['es-bien', 'listo', m === 'claude' ? 'Guardado para quien tenga acceso' : 'Guardado en la intranet'];
  return h`<p class="px-guardado ${c}" role="status">${ico(i)}<span>${t}</span></p>`;
}
function encabezado(){
  const ti = S.vista === 'para-ti', p = proy(), r = resultados(), yo = persona(S.yo);
  return h`<header class="px-enc1"><button type="button" class="px-bi px-solo-cel" data-a="cajon" aria-label="Proyectos y opciones" aria-expanded="${S.cajon}">${ico('menu')}</button>
    ${ti || !p ? h`<h1 class="px-enc__t" data-k="t">${ti ? 'Para ti' : 'Proyectos'}</h1>` : h`<h1 class="px-enc__t" data-k="t">${insignia(p, 'px-insignia--g')}<span>${p.nombre}</span></h1><button type="button" class="px-bi px-solo-esc" data-k="aj" data-a="ajustes-proyecto" data-id="${p.id}" aria-label="Ajustes del proyecto" title="Ajustes del proyecto">${ico('ajustes')}</button>`}
    <span class="px-hueco"></span>
    <div class="px-busca${S.buscando ? ' es-abierta' : ''}"><label class="px-q">${ico('buscar')}<span class="px-oculto">Buscar en todos los proyectos</span><input id="px-buscar" type="search" placeholder="Buscar en todo" value="${S.buscar || ''}" data-i="buscar" autocomplete="off"></label>${r ? h`<div class="px-resul" id="px-resul" role="region" aria-label="Resultados de la búsqueda">${r}</div>` : ''}</div>
    <button type="button" class="px-bi px-solo-cel" data-a="buscar-cel" aria-label="Buscar">${ico('buscar')}</button>
    <button type="button" class="px-b px-b--lleno px-crear" data-a="crear" aria-label="Crear tarea" ${proyectos().length ? '' : 'disabled'}>${ico('mas')}<span>Crear</span></button>
    <button type="button" class="px-yo" data-a="menu-yo" aria-haspopup="menu" aria-label="${yo ? `Eres ${yo.nombre}` : 'Decir quién eres'}">${avatar(yo)}</button></header>
  ${ti || !p ? '' : h`<nav class="px-tabs" aria-label="Vistas de ${p.nombre}">${vistasDe(p).map(([v, n]) => h`<button type="button" data-a="vista" data-v="${v}" ${S.vista === v ? h`aria-current="page"` : ''}>${ico(ICONO[v])}<span>${n}</span></button>`)}</nav>`}`;
}
function resultados(){
  const q = sinAcentos(S.buscar || '').trim(); if(!q || !S.buscarVe) return null;
  const pal = q.split(/\s+/), l = [...S.alm.mem.tareas.values()].filter((t) => proy(t.proyecto) && pal.every((x) => buscable(t).includes(x))).sort((a, b) => (sinAcentos(claveT(b)) === q) - (sinAcentos(claveT(a)) === q) || hecha(a) - hecha(b) || (a.actualizada < b.actualizada ? 1 : -1));
  const cs = [...S.alm.mem.componentes.values()].filter((c) => proy(c.proyecto) && pal.every((x) => buscableC(c).includes(x))).sort((a, b) => sinAcentos(b.nombre).startsWith(q) - sinAcentos(a.nombre).startsWith(q) || C.porCapa(a, b)).slice(0, l.length ? 4 : 8);
  if(cs.length) return h`<ul class="px-rens">${cs.map((c) => h`<li class="px-ren" data-k="${c.id}">${C.claseIco(c.clase, 'px-ci--s')}<span class="px-clave">${claveC(c)}</span><button type="button" class="px-ren__b" data-a="abrir-comp" data-id="${c.id}">${c.nombre}</button><span class="px-suave">${CLASES[c.clase].n}</span></li>`)}${l.slice(0, 6).map((t) => h`<li class="px-ren${hecha(t) ? ' es-hecha' : ''}" data-k="${t.id}">${tipoIco(t.tipo)}<span class="px-clave">${claveT(t)}</span><button type="button" class="px-ren__b" data-a="abrir" data-id="${t.id}">${t.titulo}</button><span class="px-suave">${colDe(t).n}</span></li>`)}</ul>${l.length > 6 ? h`<button type="button" class="px-liga" data-a="buscar-lista">Ver las ${l.length} tareas en la lista</button>` : ''}`;
  return l.length ? h`<ul class="px-rens">${l.slice(0, 8).map((t) => h`<li class="px-ren${hecha(t) ? ' es-hecha' : ''}" data-k="${t.id}">${tipoIco(t.tipo)}<span class="px-clave">${claveT(t)}</span><button type="button" class="px-ren__b" data-a="abrir" data-id="${t.id}">${t.titulo}</button><span class="px-suave">${colDe(t).n}</span></li>`)}</ul>${l.length > 8 ? h`<button type="button" class="px-liga" data-a="buscar-lista">Ver las ${l.length} en la lista</button>` : ''}` : h`<p class="px-suave">Nada con «${S.buscar}».</p>`;
}
function banda(){
  const m = S.alm;
  if(m.modo === 'local' && !S.sinBanda) return h`<div class="px-banda" data-k="banda">${ico('alerta')}<p>${m.motivo === 'claude' ? 'Aquí no se pueden leer los datos compartidos: inicia sesión en Claude. Lo que hagas se queda en este navegador.' : h`<b>Falta conectar la base de datos.</b> Lo que hagas se guarda sólo en este navegador y nadie más lo ve.`}</p><button type="button" class="px-bi" data-a="quitar-banda" aria-label="Quitar este aviso">${ico('cerrar')}</button></div>`;
  if(m.modo === 'servidor' && S.porSubir) return h`<div class="px-banda es-bien" data-k="banda2">${ico('subir')}<p>En este navegador hay ${plural(S.porSubir.proyectos, 'proyecto', 'proyectos')} y ${plural(S.porSubir.tareas, 'tarea', 'tareas')} de cuando no había base. ¿Las subo para todos?</p><button type="button" class="px-b px-b--chico" data-a="subir-local"><span>Subir</span></button><button type="button" class="px-bi" data-a="no-subir" aria-label="Ahora no">${ico('cerrar')}</button></div>`;
  return '';
}
function cuerpo(){
  const e = S.alm.estado;
  if(!S.alm.modo) return e === 'sesion' ? vacio('alerta', 'Tu sesión de la intranet venció', 'Vuelve a entrar para ver los proyectos.', h`<a class="px-b px-b--lleno" href="index.html"><span>Entrar</span></a>`) : e === 'sin-conexion' ? vacio('nube', 'No hay conexión con la intranet', 'Se vuelve a intentar solo en unos segundos.') : h`<div class="px-carga" role="status"><i></i><i></i><i></i><span class="px-oculto">Cargando</span></div>`;
  if(S.vista === 'para-ti') return V.paraTi();
  if(!proy()) return vacio('tablero', 'Empieza con un proyecto', 'Un proyecto junta las tareas de un mismo trabajo: un cliente, una migración, la propia intranet.', h`${boton('nuevo-proyecto', 'Crear proyecto', { i: 'mas', lleno: true })}${boton('importar', 'Importar de Jira o Excel', { i: 'subir' })}`);
  return ({ resumen: V.resumen, tablero: V.tablero, backlog: V.backlog, lista: V.lista, cronograma: V.cronograma, calendario: V.calendario, reportes: V.reportes, cmdb: C.vista })[S.vista]();
}

/* ---------------------------------------------------------------- dirección: #INT-12 abre la tarea, #INT-C12 el componente, #INT-tablero la vista */
let rutaVista = '';
const rutaDe = () => (S.ficha && tarea(S.ficha) ? claveT(tarea(S.ficha)) : S.comp && comp(S.comp) ? claveC(comp(S.comp)) : S.vista === 'para-ti' ? 'para-ti' : proy() ? `${proy().clave}-${S.vista}` : '');
function ruta(){ const r = rutaDe(); if(!r || r === rutaVista) return; const nueva = (S.ficha || S.comp) && !/-C?\d+$/.test(rutaVista) && rutaVista; rutaVista = r; try { history[nueva ? 'pushState' : 'replaceState'](null, '', `#${r}`); } catch (_) {} }
function leerRuta(){
  const x = decodeURIComponent(location.hash.slice(1)); if(!x || x === rutaVista) return;
  const t = /^([A-Z][A-Z0-9]{1,5})-(\d+)$/i.exec(x), c = /^([A-Z][A-Z0-9]{1,5})-C(\d+)$/i.exec(x), v = /^([A-Z][A-Z0-9]{1,5})(?:-([a-z]+))?$/i.exec(x), de = (c) => [...S.alm.mem.proyectos.values()].find((p) => p.clave === c.toUpperCase());
  indexar();
  if(x === 'para-ti'){ S.ficha = S.comp = null; irParaTi(); }
  else if(c && de(c[1])){ const id = S.ix.claveC.get(x.toUpperCase()), p = de(c[1]); if(id){ if(!proy() || casa().id !== p.id){ S.proy = p.id; S.vista = 'cmdb'; } else if(S.vista === 'para-ti') S.vista = 'cmdb'; abrirComp(id); } else avisar(`No existe ${x.toUpperCase()}`, { malo: true }); }
  else if(t && de(t[1])){ const id = S.ix.clave.get(`${t[1].toUpperCase()}-${t[2]}`); if(id){ S.proy = de(t[1]).id; if(S.vista === 'para-ti') S.vista = 'tablero'; abrir(id); } else avisar(`No existe ${x.toUpperCase()}`, { malo: true }); }
  else if(v && de(v[1])){ S.ficha = S.comp = null; S.proy = de(v[1]).id; if(VISTAS.some(([k]) => k === v[2])) S.vista = v[2]; else if(S.vista === 'para-ti') S.vista = 'tablero'; }
  rutaVista = x; refrescar();
}

/* ---------------------------------------------------------------- opciones de los menús (una tarea o varias) */
const yoPrimero = () => personas().sort((a, b) => (b.id === S.yo) - (a.id === S.yo));
function opciones(campo, p, act){
  const X = {
    estado: () => p.columnas.map((c) => ({ v: c.id, t: c.n, i: anillo(p, c), act: act === c.id })),
    asignado: () => [{ v: null, t: 'Nadie', i: retrato(null), act: !act }, ...yoPrimero().map((q) => ({ v: q.id, t: q.nombre, nota: q.id === S.yo ? 'Yo' : q.puesto, i: retrato(q), act: act === q.id }))],
    prioridad: () => Object.entries(PRIORIDADES).map(([k, x]) => ({ v: k, t: x.n, i: prioIco(k), act: act === k })),
    tipo: () => ['tarea', 'historia', 'error', 'epica'].map((k) => ({ v: k, t: TIPOS[k].n, i: tipoIco(k), act: act === k })),
    puntos: () => [null, 1, 2, 3, 5, 8, 13, 21].map((n) => ({ v: n, t: n == null ? 'Sin estimar' : String(n), act: (act ?? null) === n })),
    sprint: () => [{ v: null, t: 'Backlog', act: !sprint(act) }, ...[activo(p.id), ...futuros(p.id)].filter(Boolean).map((s) => ({ v: s.id, t: s.nombre, nota: s.estado === 'activo' ? 'En marcha' : '', act: act === s.id }))],
    epica: () => [{ v: null, t: 'Ninguna', act: !act }, ...epicasDe(p.id).map((e) => ({ v: e.id, t: e.titulo, i: h`<i class="px-pinta" style="background:var(--c-${e.color || 'violeta'})"></i>`, act: act === e.id }))],
    etiqueta: () => etiquetasDe(p.id).map((x) => ({ v: x, t: x, act: act === x })),
  };
  X.informador = X.asignado;
  return X[campo]();
}
const TITULO = { estado: 'Pasar a', asignado: 'Responsable', informador: 'Quién lo pidió', prioridad: 'Prioridad', tipo: 'Tipo', puntos: 'Puntos', sprint: 'Sprint', epica: 'Épica', etiqueta: 'Etiqueta' };
const elegir = (campo) => (el) => { const t = tarea(el.dataset.id); if(!t) return; menu(el, opciones(campo, proy(t.proyecto), t[campo]), (v) => { if(campo === 'estado') pasar(t, v); else if(campo === 'tipo' && v === 'epica') cambiarConAviso(t, { tipo: v, epica: null, sprint: null, puntos: null, color: t.color || 'violeta' }, `${claveT(t)} ahora es una épica`); else cambiar(t, { [campo]: v }); refrescar(); }, { titulo: TITULO[campo] }); };
function pasar(t, estado, mas = {}){
  const p = proy(t.proyecto), c = p.columnas.find((x) => x.id === estado); if(!c) return;
  const antes = t.estado, blo = c.cat !== 'pendiente' ? bloqueadaPor(t) : [], hay = tareasDe(p.id).filter((x) => x.estado === estado && x.id !== t.id && x.tipo !== 'epica' && x.tipo !== 'subtarea' && (!usaSprints(p) || x.sprint === t.sprint)).length + 1;
  if(antes === estado){ cambiar(t, mas); return; }
  cambiarConAviso(t, { estado, ...mas }, `${claveT(t)} pasó a ${c.n}${c.tope && hay > c.tope ? `. Ojo: ya van ${hay} y el límite es ${c.tope}` : blo.length ? `. Ojo: la detiene ${blo.map(claveT).join(', ')}` : ''}`);
}

/* ---------------------------------------------------------------- acciones */
function abrir(id){ soltarFicha(); S.comp = null; S.ficha = id; S.editaDesc = false; S.editaCom = null; S.pest = 'comentarios'; S.buscarVe = false; S.buscando = false; S.rapida = null; const d = $('#px-ficha'); if(d.open) d.scrollTop = 0; refrescar(); }
function abrirComp(id){ soltarFicha(); S.ficha = null; S.comp = id; S.editaDesc = false; S.buscarVe = false; S.buscando = false; S.rapida = null; const d = $('#px-ficha'); if(d.open) $$('.px-fi__a, .px-fi__c', d).forEach((x) => { x.scrollTop = 0; }); refrescar(); }
/* lo que esté abierto y cómo se le guarda un cambio */
const abierta = () => (S.ficha ? tarea(S.ficha) : comp(S.comp)), guardarEn = (x, p, texto) => (tarea(x.id) ? (texto ? cambiarConAviso : cambiar)(x, p, texto) : (texto ? cambiarCConAviso : cambiarC)(x, p, texto));
/* al cerrar con una descripción a medias se guarda: perder lo escrito es peor que guardarlo de más */
function soltarFicha(){ guardarFecha(); const e = $('#px-desc'), t = abierta(), a = document.activeElement; if(a?.dataset?.c?.startsWith('comp')) campoComp(a); if(S.editaDesc && e && t && e.value !== (t.desc || '')) guardarEn(t, { desc: e.value }, S.ficha ? 'Descripción guardada' : 'Notas guardadas'); const b = $('#px-com'); if(b && t){ S.borradores ??= {}; S.borradores[t.id] = b.value; } }
function cerrarFicha(){ if(!S.ficha && !S.comp) return; const id = S.ficha || S.comp; soltarFicha(); S.ficha = S.comp = null; S.editaDesc = false; S.rapida = null; S.enfocar = `.px-vista [data-tj="${id}"]`; refrescar(); }
function irParaTi(){ S.vistoAntes = S.visto; S.vista = 'para-ti'; S.visto = ahora(); S.cajon = false; }
const editarCom = (id) => { S.editaCom = id; refrescar(); requestAnimationFrame(() => requestAnimationFrame(() => $('#px-com-ed')?.focus())); };
const bajar = async (nombre, texto, tipo) => {
  if(EN_CLAUDE){ const d = await window.claude.use('downloads').catch(() => null); if(!d) return avisar('Desde aquí no se pueden descargar archivos.', { malo: true }); try { await d.save({ filename: nombre, data: texto }); } catch (e) { if(e?.code !== 'declined') avisar('No se pudo descargar.', { malo: true }); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
/* imágenes, aquí mismo en grande; PDF, video y texto, en otra pestaña; lo demás se descarga */
function verAdjunto(id){
  const a = S.alm.mem.adjuntos.get(id), u = a && S.arch.url(a); if(!a) return;
  if(!u) return avisar('Ese archivo ya no está.', { malo: true });
  if(esImagen(a)) return D.dlgVer(a, u, persona(a.quien)?.nombre || 'Alguien');
  if(!seVe(a) || !window.open(u, '_blank', S.alm.modo === 'local' ? '' : 'noopener') && S.alm.modo === 'local') bajarAdjunto(a);
}
async function bajarAdjunto(a){
  const u = S.arch.bajada(a); if(!u) return avisar('Ese archivo ya no está.', { malo: true });
  if(EN_CLAUDE){ const r = await fetch(u); if(!r.ok) return avisar('Ese archivo ya no está.', { malo: true }); return bajar(a.nombre, await r.blob()); }
  const e = document.createElement('a'); e.href = u; e.download = a.nombre; ($('dialog[open]') || document.body).appendChild(e); e.click(); e.remove();
}
const ligaDe = (t) => (EN_CLAUDE ? `${claveT(t)} ${t.titulo}` : `${location.href.split('#')[0]}#${claveT(t)}`);
const copiarLiga = async (t) => avisar((await copiar(ligaDe(t))) ? (EN_CLAUDE ? `Copiado: ${claveT(t)}` : 'Liga copiada') : 'No se pudo copiar', {});

async function crearRapida(){
  const r = S.rapida, e = $('#px-rapida'); if(!r || !e) return; const titulo = e.value.trim().replace(/\s*\n\s*/g, ' '); if(!titulo){ e.focus(); return; }
  e.value = ''; e.focus();
  const d = r.datos, pid = d.padre || d.epica ? tarea(d.padre || d.epica).proyecto : S.proy, act = activo(pid);
  const n = { proyecto: pid, titulo, tipo: d.padre ? 'subtarea' : r.tipo, estado: d.estado, padre: d.padre, epica: d.epica, sprint: d.sprint !== undefined ? d.sprint : S.vista === 'tablero' && usaSprints(proy(pid)) && !d.padre && !d.epica ? act?.id : null };
  if(d.campo) n[d.campo] = d.valor || null;
  if(S.f.quien.size === 1 && !n.asignado && d.campo !== 'asignado'){ const q = [...S.f.quien][0]; if(q !== 'nadie') n.asignado = q; }
  try { const t = await crearTarea(n); if(d.epica || d.padre) return; indexar(); if(!V.listado || S.vista === 'lista') return; if(S.f.texto || S.f.tipo || S.f.prioridad || S.f.etiqueta || S.f.epica) avisar(`${claveT(t)} creada. Con los filtros puestos puede que no se vea.`); }
  catch (_) { e.value = titulo; avisar('No se pudo crear. Revisa tu conexión.', { malo: true }); }
}

const ACC = {
  cajon: () => { S.cajon = !S.cajon; }, 'para-ti': irParaTi,
  'ir-proyecto': (el) => { cerrarFicha(); if(S.proy !== el.dataset.id){ Object.assign(S.cmdb, cmdbVacio()); S.f = filtroVacio(); S.lista = { orden: [], consulta: '', sel: new Set(), avanzada: false }; S.plegados.clear(); S.rapida = null; } S.proy = el.dataset.id; if(S.vista === 'para-ti') S.vista = 'tablero'; S.cajon = false; },
  vista: (el) => { S.vista = el.dataset.v; S.rapida = null; S.lista.sel.clear(); },
  'nuevo-proyecto': () => { S.cajon = false; D.dlgProyecto(); }, 'ajustes-proyecto': (el) => { S.cajon = false; D.dlgProyecto(proy(el.dataset.id)); },
  personas: () => { S.cajon = false; D.dlgPersonas(); }, importar: () => { S.cajon = false; D.dlgImportar(); }, atajos: () => { S.cajon = false; D.dlgAtajos(); },
  respaldo: () => { S.cajon = false; bajar(`proyectos-2connecx-${hoy()}.json`, JSON.stringify({ app: 'proyectos-2connecx', version: 1, fecha: ahora(), datos: S.alm.todo() }, null, 1), 'application/json'); const n = S.alm.mem.adjuntos.size; if(n) avisar(`El respaldo trae todo menos ${n === 1 ? 'el archivo adjunto' : `los ${n} archivos adjuntos`}.`); },
  'menu-yo': (el) => { const p = persona(S.yo); if(!p) return D.dlgQuien(); menu(el, [{ v: 'ti', t: 'Mis tareas', i: ico('bandeja') }, { v: 'quien', t: 'No soy yo', i: ico('persona') }], (v) => { if(v === 'ti'){ irParaTi(); refrescar(); } else D.dlgQuien(); }, { titulo: p.nombre }); },
  'quitar-banda': () => { S.sinBanda = true; }, 'no-subir': () => { S.porSubir = null; },
  'subir-local': async (el) => { el.disabled = true; let no = 0; const ok = await S.alm.subirLocal(async (a) => { const y = await pasarDeLocal(S.arch, a); if(!y) no++; return y; }); S.porSubir = ok ? null : S.porSubir; avisar(!ok ? 'No terminó de subir. Inténtalo otra vez.' : no ? `Listo, menos ${plural(no, 'archivo adjunto que no subió', 'archivos adjuntos que no subieron')}` : 'Listo: ya lo ve todo el equipo', { malo: !ok || !!no }); refrescar(); },
  crear: (el) => D.dlgCrear({ tipo: el.dataset.tipo, vence: el.dataset.vence, epica: S.f.epica && S.f.epica !== 'ninguna' ? S.f.epica : '' }),
  'buscar-cel': () => { S.buscando = !S.buscando; S.buscarVe = true; if(S.buscando) S.enfocar = '#px-buscar'; },
  'buscar-lista': () => { S.vista = 'lista'; S.lista = { ...S.lista, avanzada: true, consulta: `proyecto en (${proyectos().map((p) => p.clave).join(', ')}) y texto ~ "${S.buscar.replace(/"/g, '')}"`, orden: [] }; S.buscarVe = false; S.buscando = false; },

  /* filtros y carriles */
  'filtro-quien': (el) => { const s = S.f.quien, v = el.dataset.v; if(s.has(v)) s.delete(v); else s.add(v); },
  'menu-filtro': (el) => { const c = el.dataset.campo, act = S.f[c], l = c === 'tipo' ? Object.keys(TIPOS).map((k) => ({ v: k, t: TIPOS[k].n, i: tipoIco(k), act: act === k })) : opciones(c, proy(), act).filter((o) => o.v != null); menu(el, [{ v: '', t: 'Cualquiera', act: !act }, ...l, ...(c === 'epica' ? [{ v: 'ninguna', t: 'Sin épica', act: act === 'ninguna' }] : [])], (v) => { S.f[c] = v; refrescar(); }, { titulo: TITULO[c] }); },
  'limpiar-filtros': () => { S.f = filtroVacio(); }, 'ver-filtros': () => { S.verFiltros = !S.verFiltros; },
  'menu-grupo': (el) => menu(el, [{ v: '', t: 'Sin carriles', act: !S.grupo }, { v: 'asignado', t: 'Por persona', act: S.grupo === 'asignado' }, { v: 'epica', t: 'Por épica', act: S.grupo === 'epica' }, { v: 'prioridad', t: 'Por prioridad', act: S.grupo === 'prioridad' }, { sep: true }, { v: 'subs', t: 'Mostrar subtareas', act: S.subs }], (v) => { if(v === 'subs') S.subs = !S.subs; else { S.grupo = v; S.plegados.clear(); S.rapida = null; } refrescar(); }, { titulo: 'Tablero' }),
  plegar: (el) => { const k = el.dataset.v; if(S.plegados.has(k)) S.plegados.delete(k); else S.plegados.add(k); },

  /* crear rápido */
  'rapida-abrir': (el) => { const { a, r, ...datos } = el.dataset; S.rapida = { id: r, datos, tipo: 'tarea' }; S.enfocar = '#px-rapida'; }, 'rapida-crear': crearRapida, 'rapida-cerrar': () => { S.rapida = null; },
  'rapida-tipo': (el) => { if(S.rapida.datos.padre) return; const v = $('#px-rapida')?.value; menu(el, ['tarea', 'historia', 'error'].map((k) => ({ v: k, t: TIPOS[k].n, i: tipoIco(k), act: S.rapida.tipo === k })), (k) => { S.rapida.tipo = k; S.enfocar = '#px-rapida'; dibujar(); $('#px-rapida').value = v || ''; }, { titulo: 'Tipo' }); },
  'ver-terminadas': () => { ACC['usar-filtro']({ dataset: { q: 'categoría = hecho ordenar por terminada desc' } }); },

  /* tarea */
  abrir: (el) => abrir(el.dataset.id), 'cerrar-ficha': cerrarFicha,
  'menu-estado': elegir('estado'), 'menu-asignado': elegir('asignado'), 'menu-informador': elegir('informador'), 'menu-prioridad': elegir('prioridad'), 'menu-puntos': elegir('puntos'), 'menu-tipo': elegir('tipo'), 'menu-epica': elegir('epica'), 'menu-sprint-t': elegir('sprint'),
  tomar: (el) => cambiar(tarea(el.dataset.id), { asignado: S.yo }), 'color-epica': (el) => S.alm.parchar('tareas', el.dataset.id, { color: el.dataset.v }),
  'copiar-liga': (el) => copiarLiga(tarea(el.dataset.id)),
  'menu-tarjeta': (el) => { const t = tarea(el.dataset.id), p = proy(t.proyecto); menu(el, [{ sep: true, t: 'Pasar a' }, ...opciones('estado', p, t.estado).map((o) => ({ ...o, v: `e:${o.v}` })), { sep: true }, ...(S.yo && t.asignado !== S.yo ? [{ v: 'tomar', t: 'Asignármela', i: ico('persona') }] : []), { v: 'arriba', t: 'Subir hasta arriba', i: ico('arriba') }, { v: 'liga', t: 'Copiar liga', i: ico('enlace') }, { v: 'borrar', t: 'Borrar', i: ico('papelera'), peligro: true }], (v) => accionTarea(t, v), { titulo: claveT(t), buscar: false }); },
  'menu-ficha': (el) => { const t = tarea(el.dataset.id), otros = proyectos().filter((p) => p.id !== t.proyecto); menu(el, [{ v: 'duplicar', t: 'Duplicar', i: ico('copiar') }, { v: 'liga', t: 'Copiar liga', i: ico('enlace') }, ...(t.tipo === 'subtarea' ? [{ v: 'suelta', t: 'Volverla tarea', i: tipoIco('tarea') }] : t.tipo === 'epica' ? [] : otros.map((p) => ({ v: `p:${p.id}`, t: `Pasar a ${p.nombre}`, i: insignia(p) }))), { sep: true }, { v: 'borrar', t: 'Borrar', i: ico('papelera'), peligro: true }], (v) => accionTarea(t, v), { titulo: claveT(t), buscar: false }); },
  'quitar-etiqueta': (el) => { const t = tarea(el.dataset.id); cambiar(t, { etiquetas: t.etiquetas.filter((x) => x !== el.dataset.v) }); },
  'quitar-hora': (el) => { fechaEn = null; cambiar(tarea(el.dataset.id), { [el.dataset.campo]: null }); },
  'editar-desc': () => { S.editaDesc = true; S.enfocar = '#px-desc'; }, 'cancelar-desc': () => { S.editaDesc = false; },
  'guardar-desc': () => { guardarEn(abierta(), { desc: $('#px-desc').value.trim() }); S.editaDesc = false; },
  pestana: (el) => { S.pest = el.dataset.v; S.enfocar = `#px-p-${S.pest}`; },
  comentar: (el) => { const e = $('#px-com'), t = tarea(el.dataset.id); if(!e.value.trim()) return e.focus(); if(!S.yo) return D.dlgQuien(); comentar(t, e.value); e.value = ''; if(S.borradores) S.borradores[t.id] = ''; e.blur(); },
  'editar-com': (el) => editarCom(el.dataset.id), 'cancelar-com': () => { S.editaCom = null; },
  'guardar-com': (el) => { const v = $('#px-com-ed').value.trim(); if(v) S.alm.parchar('comentarios', el.dataset.id, { texto: v, editado: ahora() }); S.editaCom = null; },
  'borrar-com': (el) => { const c = S.alm.mem.comentarios.get(el.dataset.id); S.alm.borrar('comentarios', c.id); avisar('Comentario borrado', { deshacer: () => S.alm.poner('comentarios', c) }); },
  'ver-adjunto': (el) => verAdjunto(el.dataset.id), 'bajar-adjunto': (el) => bajarAdjunto(S.alm.mem.adjuntos.get(el.dataset.id)), 'quitar-adjunto': (el) => quitarAdjunto(S.alm.mem.adjuntos.get(el.dataset.id)),
  tiempo: (el) => D.dlgTiempo(tarea(el.dataset.id)),
  'quitar-tiempo': (el) => { const t = tarea(el.dataset.id), antes = t.registros; quitarTiempo(t, +el.dataset.v); avisar('Registro quitado', { deshacer: () => S.alm.parchar('tareas', t.id, { registros: antes }) }); },
  'meta-horas': () => D.dlgMeta(proy()), 'mes-horas': (el) => { S.rep.mes = masMeses(V.mesHoras(), +el.dataset.v); }, 'horas-csv': horasCsv, 'horas-pdf': horasPdf, enlazar: (el) => D.dlgEnlazar(tarea(el.dataset.id)),
  'quitar-enlace': (el) => { const t = tarea(el.dataset.de); S.alm.parchar('tareas', t.id, { enlaces: t.enlaces.filter((x) => !(x.t === el.dataset.t && x.a === el.dataset.v)) }); },
  'quitar-liga': (el) => { const t = tarea(el.dataset.id); S.alm.parchar('tareas', t.id, { ligas: t.ligas.filter((_, i) => i !== +el.dataset.v) }); },

  /* columnas y sprints */
  'menu-columna': (el) => { const p = proy(), i = p.columnas.findIndex((c) => c.id === el.dataset.col), c = p.columnas[i], mover = (d) => { const l = p.columnas.slice(); [l[i], l[i + d]] = [l[i + d], l[i]]; S.alm.parchar('proyectos', p.id, { columnas: l }); }; menu(el, [...(i > 0 ? [{ v: -1, t: 'Mover a la izquierda', i: ico('izquierda') }] : []), ...(i < p.columnas.length - 1 ? [{ v: 1, t: 'Mover a la derecha', i: ico('derecha') }] : []), { v: 'tope', t: c.tope ? `Límite: ${c.tope}` : 'Poner límite de tareas', i: ico('alerta') }, { v: 'aj', t: 'Editar columnas', i: ico('ajustes') }], (v) => { if(v === 'aj') D.dlgProyecto(p); else if(v === 'tope') setTimeout(() => menu($(`[data-a="menu-columna"][data-col="${c.id}"]`), [0, 2, 3, 4, 5, 6, 8, 10].map((n) => ({ v: n, t: n ? `Hasta ${n}` : 'Sin límite', act: (c.tope || 0) === n })), (n) => S.alm.parchar('proyectos', p.id, { columnas: p.columnas.map((x) => (x.id === c.id ? { ...x, tope: n } : x)) }), { titulo: `Límite de ${c.n}` }), 0); else mover(v); }, { titulo: c.n }); },
  'usar-sprints': () => { S.alm.parchar('proyectos', S.proy, { sprints: true }); avisar('Listo. Crea el primer sprint y arrastra tareas.'); },
  'crear-sprint': () => { const s = crearSprint(); avisar(`${s.nombre} creado. Arrástrale tareas.`); }, 'iniciar-sprint': (el) => D.dlgSprint(sprint(el.dataset.id), true), 'cerrar-sprint': (el) => D.dlgCerrarSprint(sprint(el.dataset.id)),
  'menu-sprint': (el) => { const s = sprint(el.dataset.id), l = futuros(s.proyecto), i = l.findIndex((x) => x.id === s.id); menu(el, [{ v: 'ed', t: 'Editar', i: ico('lapiz') }, ...(i > 0 ? [{ v: -1, t: 'Subir', i: ico('arriba') }] : []), ...(i >= 0 && i < l.length - 1 ? [{ v: 1, t: 'Bajar', i: ico('abajo') }] : []), ...(s.estado === 'futuro' ? [{ v: 'x', t: 'Borrar sprint', i: ico('papelera'), peligro: true }] : [])], (v) => { if(v === 'ed') D.dlgSprint(s, false); else if(v === 'x'){ const x = enSprint(s.id); x.forEach((t) => cambiar(t, { sprint: null })); S.alm.borrar('sprints', s.id); avisar(`${s.nombre} se borró; sus tareas volvieron al backlog`, { deshacer: () => { S.alm.poner('sprints', s); x.forEach((t) => cambiar(t, { sprint: s.id })); } }); } else { const o = l[i + v]; S.alm.parchar('sprints', s.id, { orden: o.orden }); S.alm.parchar('sprints', o.id, { orden: s.orden }); } }, { titulo: s.nombre }); },

  /* lista */
  'usar-filtro': (el) => { S.ficha = S.comp = null; if($('#px-modal').open) D.cerrarModal(); S.vista = 'lista'; S.lista = { orden: [], consulta: el.dataset.q, sel: new Set(), avanzada: true }; },
  'consulta-avanzada': () => { S.lista.avanzada = true; S.enfocar = '#px-consulta'; }, 'consulta-simple': () => { S.lista = { orden: [], consulta: '', sel: new Set(), avanzada: false }; }, 'ayuda-consulta': () => D.dlgConsulta(),
  'guardar-filtro': (el) => { const q = S.lista.consulta.trim(); D.modal('Guardar búsqueda', h`<form class="px-form" id="px-gf"><div class="px-mo__c"><p class="px-suave">La ven todos los que usan este proyecto.</p><label>Nombre<input name="n" class="px-campo" required maxlength="40" autofocus autocomplete="off"></label></div><footer class="px-mo__p"><span class="px-hueco"></span><button type="submit" class="px-b px-b--lleno"><span>Guardar</span></button></footer></form>`, { ancho: 420 }); $('#px-gf').onsubmit = (e) => { e.preventDefault(); const n = e.target.elements.n.value.trim(); if(!n) return; const id = `f${Date.now().toString(36)}`; S.alm.poner('filtros', { id, proyecto: S.proy, nombre: n, consulta: q, quien: S.yo }); D.cerrarModal(); }; },
  'borrar-filtro': (el) => { const f = S.alm.mem.filtros.get(el.dataset.id); S.alm.borrar('filtros', f.id); avisar(`«${f.nombre}» se borró`, { deshacer: () => S.alm.poner('filtros', f) }); },
  ordenar: (el) => { const c = el.dataset.v, o = S.lista.orden[0]; S.lista.orden = o?.c === c ? (o.d > 0 ? [{ c, d: -1 }] : []) : [{ c, d: ['prioridad', 'actualizada', 'puntos'].includes(c) ? -1 : 1 }]; },
  'lista-mas': () => { S.lista.tope = (S.lista.tope || 150) + 300; }, 'exportar-csv': exportarCsv,
  bloque: (el) => { const c = el.dataset.campo, ts = [...S.lista.sel].map(tarea).filter(Boolean), aplicar = (v) => { const antes = ts.map((t) => [t, c === 'etiqueta' ? (t.etiquetas || []).includes(v) ? null : cambiar(t, { etiquetas: [...(t.etiquetas || []), v] }) : t.tipo === 'epica' && ['sprint', 'epica'].includes(c) ? null : cambiar(t, { [c]: v })]).filter((x) => x[1]); avisar(`${plural(antes.length, 'tarea cambiada', 'tareas cambiadas')}`, { deshacer: () => antes.forEach(([t, a]) => cambiar(t, a, { sinReglas: true })) }); }; const o = opciones(c, proy(), undefined).map((x) => ({ ...x, act: false })); if(!o.length) return avisar('Este proyecto todavía no tiene etiquetas. Agrégalas desde una tarea.', {}); menu(el, o, aplicar, { titulo: TITULO[c] }); },
  'bloque-nada': () => S.lista.sel.clear(),
  'bloque-borrar': async () => { const ts = [...S.lista.sel].map(tarea).filter(Boolean); if(!(await D.confirmar(`Borrar ${plural(ts.length, 'tarea', 'tareas')}`, 'Se borran para todos, con sus subtareas, comentarios y archivos.', 'Borrar'))) return; const cs = ts.flatMap((t) => comDe(t.id)), hs = ts.filter((t) => t.tipo !== 'epica').flatMap((t) => hijosDe(t.id)).filter((x) => !ts.includes(x)); const regresan = quitarAdjuntos([...ts, ...hs].flatMap((t) => adjDe(t.id))); [...ts, ...hs].forEach((t) => S.alm.borrar('tareas', t.id)); cs.forEach((c) => S.alm.borrar('comentarios', c.id)); S.lista.sel.clear(); avisar(`${plural(ts.length, 'tarea borrada', 'tareas borradas')}`, { deshacer: () => { [...ts, ...hs].forEach((t) => S.alm.poner('tareas', t)); cs.forEach((c) => S.alm.poner('comentarios', c)); regresan(); } }); refrescar(); },

  /* cronograma, calendario, resumen, reportes */
  'crono-escala': (el) => { S.crono.escala = el.dataset.v; S.alHoy = true; }, 'crono-hoy': () => alHoy(true), 'crono-plegar': (el) => { const s = S.crono.plegadas, v = el.dataset.v; if(s.has(v)) s.delete(v); else s.add(v); },
  'crono-fechas': (el) => cambiarConAviso(tarea(el.dataset.id), { inicio: hoy(), vence: masDias(hoy(), 6) }, 'Quedó de hoy a una semana. Arrastra la barra para ajustarla.'),
  'cal-mes': (el) => { const d = deDia(S.cal.mes); d.setMonth(d.getMonth() + +el.dataset.v); S.cal.mes = aDia(d); }, 'cal-hoy': () => { S.cal.mes = `${hoy().slice(0, 8)}01`; },
  'cal-dia': (el) => { const l = tareasDe().filter((t) => t.vence === el.dataset.v).sort(V.porReloj); menu(el, l.map((t) => ({ v: t.id, t: t.titulo, nota: `${claveT(t)}${t.venceHora ? ` · ${horaCorta(t.venceHora)}` : ''}`, i: tipoIco(t.tipo) })), abrir, { titulo: corta(el.dataset.v) }); },
  'ver-de': (el) => { S.f = filtroVacio(); S.f.quien.add(el.dataset.v); S.lista = { orden: [], consulta: '', sel: new Set(), avanzada: false }; S.vista = 'lista'; }, 'rep-medida': (el) => { S.rep.medida = el.dataset.v; },
  'cerrar-modal': () => D.cerrarModal(),

  /* componentes (CMDB) */
  'abrir-comp': (el) => abrirComp(el.dataset.id), 'ver-cmdb': (el) => { cerrarFicha(); if(casa().id !== el.dataset.id){ S.proy = el.dataset.id; Object.assign(S.cmdb, cmdbVacio()); } S.vista = 'cmdb'; },
  'comp-nuevo': () => DC.dlgComp(), 'comp-importar': () => DC.dlgInventario(), 'comp-csv': inventarioCsv,
  'comp-modo': (el) => { S.cmdb.modo = el.dataset.v; }, 'comp-limpiar': () => { Object.assign(S.cmdb, { texto: '', clase: '', ambiente: '', estado: '', atajo: '' }); }, 'comp-atajo': (el) => { S.cmdb.atajo = S.cmdb.atajo === el.dataset.v ? '' : el.dataset.v; },
  'comp-orden': (el) => { const c = el.dataset.v, o = S.cmdb.orden; S.cmdb.orden = o?.c === c ? (o.d > 0 ? { c, d: -1 } : null) : { c, d: 1 }; }, 'comp-mas': () => { S.cmdb.tope = (S.cmdb.tope || 200) + 400; }, 'comp-tareas': (el) => { S.verTareasC = el.dataset.id; },
  'comp-filtro': (el) => { const c = el.dataset.campo, act = S.cmdb[c], hay = new Set(compsDe().map((x) => x[c] || 'ninguno')), l = { clase: Object.entries(CLASES).map(([k, x]) => [k, x.n, C.claseIco(k, 'px-ci--s')]), ambiente: [...Object.entries(AMBIENTES), ['ninguno', 'Sin ambiente']], estado: Object.entries(ESTADOS).map(([k, x]) => [k, x.n, ico(x.i)]) }[c].filter(([k]) => hay.has(k)); menu(el, [{ v: '', t: 'Cualquiera', act: !act }, ...l.map(([v, t, i]) => ({ v, t, i, act: act === v }))], (v) => { S.cmdb[c] = v; refrescar(); }, { titulo: { clase: 'Tipo', ambiente: 'Ambiente', estado: 'Estado' }[c], buscar: false }); },
  'menu-comp': (el) => { const c = comp(el.dataset.id), k = el.dataset.campo, sin = (t) => ({ v: null, t, act: !c[k] }), l = { estado: () => Object.entries(ESTADOS).map(([v, x]) => ({ v, t: x.n, i: ico(x.i), act: c.estado === v })), clase: () => Object.entries(CLASES).map(([v, x]) => ({ v, t: x.n, i: C.claseIco(v, 'px-ci--s'), act: c.clase === v })), ambiente: () => [sin('Sin decir'), ...Object.entries(AMBIENTES).map(([v, t]) => ({ v, t, act: c.ambiente === v }))], nivel: () => [sin('Sin decir'), ...Object.entries(NIVELES).map(([v, x]) => ({ v, t: x.n, act: c.nivel === v }))], dueno: () => opciones('asignado', proy(c.proyecto), c.dueno) }[k](); menu(el, l, (v) => { if(k === 'estado') cambiarCConAviso(c, { estado: v }, `${c.nombre}: ${ESTADOS[v].n.toLowerCase()}`); else cambiarC(c, { [k]: v }); refrescar(); }, { titulo: { estado: 'Estado', clase: 'Tipo', ambiente: 'Ambiente', nivel: 'Criticidad', dueno: 'Responsable' }[k], buscar: k === 'dueno' && l.length > 9 }); },
  'menu-ficha-c': (el) => { const c = comp(el.dataset.id); menu(el, [{ v: 'tarea', t: 'Crear tarea', i: ico('mas') }, { v: 'duplicar', t: 'Duplicar', i: ico('copiar') }, { v: 'liga', t: 'Copiar liga', i: ico('enlace') }, { sep: true }, { v: 'borrar', t: 'Borrar', i: ico('papelera'), peligro: true }], async (v) => {
    if(v === 'tarea') ACC['comp-tarea'](el); else if(v === 'liga') ACC['copiar-liga-c'](el); else if(v === 'borrar'){ S.comp = null; S.editaDesc = false; borrarComp(c); }
    else { const { serie, host, ip, instancia, desc, origen, ...x } = c, [n] = await crearComps([{ ...x, nombre: `${c.nombre} (copia)` }], proy(c.proyecto)); indexar(); abrirComp(n.id); avisar(`Se creó ${claveC(n)}. Ponle su nombre, su serie y su IP.`); }
    refrescar(); }, { titulo: claveC(c), buscar: false }); },
  'copiar-liga-c': async (el) => { const c = comp(el.dataset.id); avisar((await copiar(EN_CLAUDE ? `${claveC(c)} ${c.nombre}` : `${location.href.split('#')[0]}#${claveC(c)}`)) ? (EN_CLAUDE ? `Copiado: ${claveC(c)}` : 'Liga copiada') : 'No se pudo copiar'); },
  'comp-tarea': (el) => { const c = comp(el.dataset.id); D.dlgCrear({ componente: c.id, ...(casa().id === c.proyecto ? {} : { proyecto: c.proyecto }), ...(c.estado === 'falla' ? { tipo: 'error', prioridad: 'alta' } : {}) }); },
  'comp-ligar': (el) => DC.dlgLigar(tarea(el.dataset.id)), 'quitar-comp': (el) => { const t = tarea(el.dataset.id); cambiar(t, { componentes: t.componentes.filter((x) => x !== el.dataset.v) }); },
  'rel-nueva': (el) => DC.dlgRel(comp(el.dataset.id)), 'quitar-rel': (el) => desligar(el.dataset.de, el.dataset.t, el.dataset.v),
  'extra-nuevo': (el) => DC.dlgExtra(comp(el.dataset.id)), 'quitar-extra': (el) => { const c = comp(el.dataset.id), l = c.extras.filter((_, i) => i !== +el.dataset.n); cambiarCConAviso(c, { extras: l.length ? l : null }, `Se quitó «${c.extras[+el.dataset.n].n}»`); },
  'comp-foco': (el) => { S.cmdb.foco = S.cmdb.foco === el.dataset.id ? null : el.dataset.id || null; if(!S.cmdb.foco) S.cmdb.solo = false; },
  'comp-en-mapa': (el) => { const c = comp(el.dataset.id); cerrarFicha(); if(casa().id !== c.proyecto) S.proy = c.proyecto; Object.assign(S.cmdb, cmdbVacio(), { modo: 'mapa', foco: c.id, solo: true }); S.vista = 'cmdb'; S.enfocar = `.px-mapa [data-tj="${c.id}"]`; },
};
/* lo que se teclea en un campo de la ficha de un componente */
function campoComp(el){ const c = comp(el.dataset.id); if(!c) return; const v = el.value.trim(); if(el.dataset.c === 'comp-extra'){ const i = +el.dataset.n; if(!c.extras?.[i]) return; if(v && v !== c.extras[i].v) cambiarC(c, { extras: c.extras.map((x, k) => (k === i ? { ...x, v } : x)) }); else el.value = c.extras[i].v; } else if(el.dataset.c === 'comp') cambiarC(c, { [el.dataset.campo]: v || null }); }
function inventarioCsv(){ const p = casa(), l = C.ordenados(); bajar(`componentes-${p.clave.toLowerCase()}-${hoy()}.csv`, hacerCsv(tablaInventario(l, { folio: claveC, persona: (id) => persona(id)?.nombre, comp })), 'text/csv;charset=utf-8'); }
async function accionTarea(t, v){
  if(v.startsWith('e:')) pasar(t, v.slice(2));
  else if(v === 'tomar') cambiar(t, { asignado: S.yo });
  else if(v === 'liga') copiarLiga(t);
  else if(v === 'borrar'){ if(S.ficha === t.id){ S.ficha = null; S.editaDesc = false; } borrarTarea(t); }
  else if(v === 'arriba'){ const l = tareasDe(t.proyecto).filter((x) => x.id !== t.id && (S.vista === 'backlog' || x.estado === t.estado)).sort(porOrden); if(l.length) cambiar(t, { orden: ordenPara(l, 0, t.id) }); }
  else if(v === 'duplicar'){ const n = await crearTarea({ ...t, titulo: `${t.titulo} (copia)`, estado: proy(t.proyecto).columnas[0].id, creada: null, informador: S.yo }); avisar(`Se creó ${claveT(n)}`); abrir(n.id); }
  else if(v === 'suelta'){ const m = tarea(t.padre); cambiar(t, { tipo: 'tarea', padre: null, epica: m?.epica || null, sprint: m?.sprint || null }); }
  else if(v.startsWith('p:')){ // a otro proyecto: folio nuevo, estado equivalente, y se lleva sus subtareas
    const p = proy(v.slice(2)), viejo = claveT(t), van = [t, ...hijosDe(t.id)], num = await S.alm.numero(p.id, tareasDe(p.id).reduce((m, x) => Math.max(m, x.num || 0), 0), van.length);
    van.forEach((x, i) => { const cat = colDe(x).cat, k = claveT(x); cambiar(x, { proyecto: p.id, num: num + i, estado: (p.columnas.find((c) => c.id === x.estado) || p.columnas.find((c) => c.cat === cat) || p.columnas[0]).id, sprint: null, ...(x === t ? { epica: null } : {}), origen: k }, { sinReglas: true }); comDe(x.id).forEach((c) => S.alm.parchar('comentarios', c.id, { proyecto: p.id })); });
    indexar(); S.proy = p.id; avisar(`${viejo} ahora es ${claveT(tarea(t.id))} en ${p.nombre}`);
  }
  refrescar();
}
function horasCsv(){
  const p = proy(), H = horasDelMes(tareasDe(), V.mesHoras());
  bajar(`horas-${p.clave.toLowerCase()}-${H.mes}.csv`, hacerCsv([['Día', 'Clave', 'Tarea', 'Quién', 'Qué se hizo', 'Horas'], ...H.registros.map((r) => [r.dia, claveT(r.t), r.t.titulo, persona(r.q)?.nombre || '', r.nota, Math.round(r.min / 60 * 100) / 100]), ['', '', '', '', 'Total', Math.round(H.total / 60 * 100) / 100]]));
}
function horasPdf(){
  $('#px-hoja')?.remove(); const d = document.createElement('article'), t = document.title; d.id = 'px-hoja'; document.body.append(d); pintar(d, V.hojaHoras());
  const fin = () => { document.documentElement.classList.remove('es-hoja'); document.title = t; d.remove(); }, ir = () => { document.documentElement.classList.add('es-hoja'); document.title = `Horas ${proy().nombre} ${V.mesHoras()}`; window.addEventListener('afterprint', fin, { once: true }); window.print(); };
  const img = $('img', d); img.complete ? ir() : (img.onload = img.onerror = ir);   // sin esperar al logo, la primera hoja sale sin él
}
function exportarCsv(){
  const { l } = V.listado(), nom = (id) => persona(id)?.nombre || '';
  bajar(`${proy().clave.toLowerCase()}-tareas-${hoy()}.csv`, hacerCsv([['Clave', 'Tipo', 'Título', 'Estado', 'Responsable', 'Prioridad', 'Épica', 'Sprint', 'Puntos', 'Etiquetas', 'Inicio', 'Vence', 'Tiempo', 'Informador', 'Creada', 'Terminada', 'Componentes', 'Descripción'], ...l.map((t) => [claveT(t), TIPOS[t.tipo].n, t.titulo, colDe(t).n, nom(t.asignado), PRIORIDADES[t.prioridad]?.n, tarea(t.epica || t.padre)?.titulo || '', sprint(t.sprint)?.nombre || '', t.puntos ?? '', (t.etiquetas || []).join(', '), [t.inicio, t.inicioHora].filter(Boolean).join(' '), [t.vence, t.venceHora].filter(Boolean).join(' '), t.registros?.length ? deMinutos(t.registros.reduce((a, r) => a + r.min, 0)) : '', nom(t.informador), t.creada.slice(0, 10), t.terminada ? t.terminada.slice(0, 10) : '', compsT(t).map((c) => c.nombre).join(', '), t.desc || ''])]), 'text/csv;charset=utf-8');
}
const alHoy = (suave) => { const c = $('.px-cro'); if(!c) return; const lat = $('.px-cro__n', c)?.offsetWidth || 0, x = diasEntre(c.dataset.ini, hoy()) * +c.dataset.px; c.scrollTo({ left: Math.max(0, x - (c.clientWidth - lat) * .3), behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); };

/* ---------------------------------------------------------------- arrastrar */
function alSoltar(id, z, pos){
  const t = tarea(id); if(!t) return;
  const a = pos.antes && tarea(pos.antes), b = pos.despues && tarea(pos.despues), l = [a, b].filter(Boolean);
  if(z.en === 'calendario'){ if(z.dia !== t.vence) cambiarConAviso(t, { vence: z.dia }, `${claveT(t)} vence el ${conReloj(z.dia, t.venceHora)}`); return; }
  const orden = l.length ? ordenPara(l, a ? 1 : 0, id) : t.orden;
  if(z.en === 'tablero') pasar(t, z.estado, { orden, ...(z.campo ? { [z.campo]: z.valor || null } : {}) });
  else if(z.en === 'backlog'){ const s = z.sprint || null; if((sprint(t.sprint)?.id || null) === s) cambiar(t, { orden }); else cambiarConAviso(t, { sprint: s, orden }, `${claveT(t)} pasó a ${s ? sprint(s).nombre : 'el backlog'}`); }
}
/* barras del cronograma: el centro mueve, las orillas alargan. Un clic sin mover abre la tarea. */
function cronoBarras(raiz){
  raiz.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-cro]'); if(!b || e.button) return;
    const c = b.closest('.px-cro'), px = +c.dataset.px, r = b.getBoundingClientRect(), o = Math.min(11, r.width / 3), modo = e.clientX < r.left + o ? 'ini' : e.clientX > r.right - o ? 'fin' : 'todo', t = tarea(b.dataset.cro), f = V.fechasDe(t), x0 = parseFloat(b.style.left), w0 = parseFloat(b.style.width), largo = diasEntre(f.a, f.b); let d = 0;
    S.arrastrando = true; try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('es-mueve');
    const nuevo = () => ({ a: modo === 'fin' ? f.a : masDias(f.a, modo === 'ini' ? Math.min(d, largo) : d), b: modo === 'ini' ? f.b : masDias(f.b, modo === 'fin' ? Math.max(d, -largo) : d) });
    const mover = (ev) => { const n = Math.round((ev.clientX - e.clientX) / px); if(n === d) return; d = n; const v = nuevo(); b.style.left = `${x0 + diasEntre(f.a, v.a) * px}px`; b.style.width = `${(diasEntre(v.a, v.b) + 1) * px}px`; $('span', b).textContent = `${corta(v.a)}${v.a !== v.b ? ` – ${corta(v.b)}` : ''}`; };
    const fin = (ev) => { b.removeEventListener('pointermove', mover); b.removeEventListener('pointerup', fin); b.removeEventListener('pointercancel', fin); b.classList.remove('es-mueve'); S.arrastrando = false; const v = nuevo(); if(ev.type === 'pointerup' && !d) abrir(t.id); else if(ev.type === 'pointerup') cambiarConAviso(t, { inicio: v.a, vence: v.b }, `${claveT(t)}: ${corta(v.a)} a ${corta(v.b)}`); else { b.style.left = `${x0}px`; b.style.width = `${w0}px`; } refrescar(); };
    b.addEventListener('pointermove', mover); b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', fin);
  });
}

/* ---------------------------------------------------------------- @menciones */
function arroba(el){
  const c = $('#px-arroba'), txt = el.value.slice(0, el.selectionStart), m = /(^|[\s(])@([^\s@]{0,20})$/.exec(txt);
  if(!m){ c.hidden = true; return; }
  const q = sinAcentos(m[2]), l = personas().filter((p) => sinAcentos(p.nombre).split(' ').some((x) => x.startsWith(q))).slice(0, 6); if(!l.length){ c.hidden = true; return; }
  (el.closest('dialog') || $('.px')).appendChild(c); const r = el.getBoundingClientRect(); c.style.left = `${r.left}px`; c.style.top = `${Math.min(r.bottom + 4, innerHeight - 44 * l.length - 12)}px`; c.hidden = false; c._el = el; c._n = 0;
  c._poner = (p) => { const ini = el.selectionStart - m[2].length - 1; el.setRangeText(`@${p.nombre} `, ini, el.selectionStart, 'end'); c.hidden = true; el.focus(); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const dib = () => pintar(c, l.map((p, i) => h`<button type="button" class="px-menu__op${i === c._n ? ' es-act' : ''}" tabindex="-1">${retrato(p)}<span>${p.nombre}</span></button>`)); dib();
  c._ir = (d) => { c._n = (c._n + d + l.length) % l.length; dib(); }; c._si = () => c._poner(l[c._n]); c.onmousedown = (e) => { e.preventDefault(); const i = $$('button', c).indexOf(e.target.closest('button')); if(i >= 0) c._poner(l[i]); };
}

/* ---------------------------------------------------------------- escuchas */
function escuchar(raiz){
  // lo que pide un clic se pinta en ese mismo instante: si se abre un campo, lo siguiente que se teclee ya cae ahí
  const correr = (f, el, e) => { const r = f(el, e); if(r?.then) r.then(refrescar, (x) => { console.error(x); avisar('Algo falló. Inténtalo otra vez.', { malo: true }); }); yaMismo(); };
  raiz.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if(!e.target.closest('.px-busca') && S.buscarVe && !e.target.closest('[data-a="buscar-cel"]')){ S.buscarVe = false; refrescar(); }
    if(!el || el.disabled) return; const f = ACC[el.dataset.a]; if(f) correr(f, el, e);
  });
  raiz.addEventListener('change', (e) => {
    const el = e.target.closest('[data-c]'); if(!el) return; const a = el.dataset.c, L = S.lista;
    if(a === 'casilla'){ const t = tarea(S.ficha); cambiar(t, { desc: tocarCasilla(t.desc, +el.dataset.n) }); }
    else if(a === 'elegir'){ if(el.checked) L.sel.add(el.dataset.id); else L.sel.delete(el.dataset.id); }
    else if(a === 'elegir-todas'){ const { l } = V.listado(); L.sel = new Set(el.checked ? l.map((t) => t.id) : []); }
    else if(a === 'adjuntar'){ const l = [...el.files]; el.value = ''; if(l.length) subir(cosa(el.dataset.id), l); }
    else if(a === 'comp' || a === 'comp-extra') campoComp(el); else if(a === 'comp-solo') S.cmdb.solo = el.checked;
    else if(a === 'fecha'){ const { id, campo } = el.dataset; if(fechaEn && (fechaEn.id !== id || fechaEn.campo !== campo)) guardarFecha(); clearTimeout(fechaEn?.t); fechaEn = { id, campo, v: el.value || null, t: setTimeout(guardarFecha, 1200) }; return; }
    else if(a === 'rep-sprint') S.rep.sprint = el.value; else if(a === 'rep-dias') S.rep.dias = +el.value;
    yaMismo();
  });
  raiz.addEventListener('input', (e) => {
    const el = e.target, i = el.dataset?.i;
    if(i === 'filtro') S.f.texto = el.value; else if(i === 'filtro-c') S.cmdb.texto = el.value; else if(i === 'consulta'){ S.lista.consulta = el.value; S.lista.orden = []; } else if(i === 'buscar'){ S.buscar = el.value; S.buscarVe = true; }
    if(el.id === 'px-fi-titulo') crecer(el); if('arroba' in (el.dataset || {})) arroba(el);
    if(i) refrescar();
  });
  raiz.addEventListener('submit', (e) => { if(e.target.dataset.s){ e.preventDefault(); } });
  raiz.addEventListener('focusin', (e) => { if(e.target.id === 'px-buscar' && S.buscar){ S.buscarVe = true; refrescar(); } });
  raiz.addEventListener('focusout', (e) => {
    const el = e.target;
    if(el.id === 'px-fi-titulo'){ const v = el.value.trim().replace(/\s*\n\s*/g, ' '), t = cosa(el.dataset.id), k = el.dataset.campo; if(t && v && v !== t[k]) guardarEn(t, { [k]: v }); else if(t) el.value = t[k]; }
    else if(el.dataset?.c === 'fecha'){ if(el.validity.badInput) el.value = ''; guardarFecha(); }   // una hora a medias («3:--») no se queda ahí como si contara
    else if(el.id === 'px-etiqueta') ponerEtiqueta(el);
    else if(el.id === 'px-rapida' && !el.value.trim()) setTimeout(() => { if(S.rapida && !$('.px-rapida')?.contains(document.activeElement) && !hayMenu()){ S.rapida = null; refrescar(); } }, 120);
    else if('arroba' in (el.dataset || {})) setTimeout(() => { $('#px-arroba').hidden = true; }, 150);
  });
  addEventListener('keydown', teclas);
  soltarArchivos();
  const f = $('#px-ficha'), m = $('#px-modal');
  f.addEventListener('cancel', (e) => { e.preventDefault(); if(!hayMenu()) cerrarFicha(); }); f.addEventListener('pointerdown', (e) => { if(e.target === f) f._fuera = true; }); f.addEventListener('click', (e) => { if(e.target === f && f._fuera) cerrarFicha(); f._fuera = false; });
  m.addEventListener('cancel', (e) => { e.preventDefault(); if(!m.dataset.fijo) D.cerrarModal(); }); m.addEventListener('pointerdown', (e) => { m._fuera = e.target === m; }); m.addEventListener('click', (e) => { if(e.target === m && m._fuera && !m.dataset.fijo && !$('form', m)) D.cerrarModal(); });
}
/* ---------------------------------------------------------------- archivos: soltarlos encima o pegarlos
   Van a donde se esté viendo: la ventana de «Crear» si está abierta; si no, la ficha. */
const subir = (t, l, op) => { if(!t) return; if(S.arch.falta) return avisar('Aquí todavía no se pueden subir archivos.', { malo: true }); if(!S.yo) return D.dlgQuien(); adjuntar(t, l, op); };
const destino = () => { const m = $('#px-modal'); if(m.open) return $('form', m)?._archivos ? m : null; const f = $('#px-ficha'); return f.open && abierta() ? f : null; };
const recibir = (l, op) => { const c = destino(); if(!c) return; if(c.id === 'px-modal') $('form', c)._archivos(l, op?.pegado); else subir(abierta(), l, op); };
function soltarArchivos(){
  const trae = (e) => [...(e.dataTransfer?.types || [])].includes('Files'), quitar = () => $$('.es-soltar').forEach((x) => x.classList.remove('es-soltar')); let t = 0;
  // en toda la página, no sólo en la ficha: si se falla por poquito, el navegador abriría el archivo encima de lo que se está haciendo
  addEventListener('dragover', (e) => { if(!trae(e) || e.target.closest?.('.px-suelta')) return; e.preventDefault(); const c = destino(); e.dataTransfer.dropEffect = c && !S.arch.falta ? 'copy' : 'none'; if(c && !S.arch.falta) c.classList.add('es-soltar'); clearTimeout(t); t = setTimeout(quitar, 300); });
  addEventListener('drop', (e) => { if(!trae(e) || e.target.closest?.('.px-suelta')) return; e.preventDefault(); quitar(); if(e.dataTransfer.files.length) recibir([...e.dataTransfer.files]); });
  // Excel y Word pegan texto y, además, una foto de ese texto: si se está escribiendo, gana el texto
  addEventListener('paste', (e) => { const l = [...(e.clipboardData?.files || [])]; if(!l.length || !destino() || /^(INPUT|TEXTAREA)$/.test(e.target.nodeName) && e.clipboardData.types.includes('text/plain')) return; e.preventDefault(); recibir(l, { pegado: true }); });
}
/* Teclear «15:30» pasa por «01:00», y eso no hay que guardarlo ni que empuje a la otra fecha: se espera a que la persona
   salga del campo, dé Enter o deje de escribir. */
let fechaEn = null;
function guardarFecha(){
  if(!fechaEn) return; const { id, campo, v, t: reloj } = fechaEn, t = cosa(id); clearTimeout(reloj); fechaEn = null;
  if(!t || v && !campo.endsWith('Hora') && +v.slice(0, 4) < 2000) return;
  if(!tarea(id)){ cambiarC(t, { [campo]: v }); return yaMismo(); }
  const p = { [campo]: v }, dia = campo.replace('Hora', '');
  if(v && dia !== campo && !t[dia]){ const otro = dia === 'vence' ? t.inicio : t.vence; p[dia] = otro && (dia === 'vence' ? otro > hoy() : otro < hoy()) ? otro : hoy(); }   // hora sin día: es hoy
  cambiar(t, p); yaMismo();
}
function ponerEtiqueta(el){ const t = tarea(el.dataset.id), n = D.etqs(el.value).filter((x) => !(t.etiquetas || []).some((y) => sinAcentos(y) === sinAcentos(x))); el.value = ''; if(n.length){ cambiar(t, { etiquetas: [...(t.etiquetas || []), ...n] }); refrescar(); } }
function teclas(e){
  const el = e.target, escribe = /^(INPUT|TEXTAREA|SELECT)$/.test(el.nodeName) && !['checkbox', 'radio'].includes(el.type), ab = $('#px-arroba');
  if(!ab.hidden && ab._el === el){ if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); return ab._ir(e.key === 'ArrowDown' ? 1 : -1); } if(e.key === 'Enter' || e.key === 'Tab'){ e.preventDefault(); return ab._si(); } if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); ab.hidden = true; return; } }
  if(e.key === 'Enter' && !e.isComposing){
    if(el.id === 'px-fi-titulo'){ e.preventDefault(); return el.blur(); }
    if(el.id === 'px-rapida' && !e.shiftKey){ e.preventDefault(); return crearRapida(); }
    if(el.id === 'px-etiqueta'){ e.preventDefault(); return ponerEtiqueta(el); }
    if(el.dataset?.c === 'fecha') return guardarFecha();
    if(el.dataset?.c?.startsWith('comp') && el.type !== 'checkbox'){ e.preventDefault(); campoComp(el); return yaMismo(); }
    if(e.ctrlKey || e.metaKey){ const b = el.id === 'px-desc' ? '[data-a="guardar-desc"]' : el.id === 'px-com' ? '[data-a="comentar"]' : el.id === 'px-com-ed' ? '[data-a="guardar-com"]' : ''; if(b){ e.preventDefault(); return $(b).click(); } }
  }
  if(e.key === 'Escape'){
    if(el.id === 'px-rapida'){ e.preventDefault(); e.stopPropagation(); S.rapida = null; return yaMismo(); }
    if(el.id === 'px-desc'){ e.preventDefault(); e.stopPropagation(); if(el.value === (abierta()?.desc || '')){ S.editaDesc = false; refrescar(); } return; }
    if(el.id === 'px-buscar'){ S.buscar = ''; el.value = ''; S.buscarVe = false; S.buscando = false; el.blur(); return yaMismo(); }
    if(S.cajon){ S.cajon = false; return yaMismo(); }
  }
  if(el.id === 'px-buscar' && e.key === 'ArrowDown'){ e.preventDefault(); return $('.px-resul .px-ren__b')?.focus(); }
  if(el.id === 'px-buscar' && e.key === 'Enter'){ e.preventDefault(); return $('.px-resul .px-ren__b')?.click(); }
  if(el.closest?.('.px-resul') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){ e.preventDefault(); const l = $$('.px-resul .px-ren__b'), i = l.indexOf(el) + (e.key === 'ArrowDown' ? 1 : -1); return (l[i] || $('#px-buscar')).focus(); }
  if(el.getAttribute?.('role') === 'tab' && ['ArrowLeft', 'ArrowRight'].includes(e.key)){ const l = $$('[role=tab]', el.parentNode); l[(l.indexOf(el) + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length].click(); return; }
  if(el.dataset?.cro && ['ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)){ e.preventDefault(); const t = tarea(el.dataset.cro), f = V.fechasDe(t); if(e.key === 'Enter') return abrir(t.id); const d = e.key === 'ArrowRight' ? 1 : -1, b = masDias(f.b, d); cambiar(t, e.shiftKey ? { inicio: f.a, vence: b < f.a ? f.a : b } : { inicio: masDias(f.a, d), vence: b }); return yaMismo(); }
  if(e.shiftKey && el.dataset?.tj && e.key.startsWith('Arrow') && el.closest('[data-zona="lista"]')){ e.preventDefault(); return moverConTeclas(el, e.key); }
  if(escribe || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || hayMenu()) return;
  const v = proy() ? vistasDe(proy()) : [];
  if(e.key === 'c' || e.key === 'C'){ e.preventDefault(); if(proyectos().length) D.dlgCrear(); } else if(e.key === '/'){ e.preventDefault(); if(cel()) ACC['buscar-cel'](); else $('#px-buscar').focus(); refrescar(); } else if(e.key === '?'){ e.preventDefault(); D.dlgAtajos(); } else if(e.key === '0'){ irParaTi(); yaMismo(); }
  else if(/^[1-8]$/.test(e.key) && v[+e.key - 1]){ if(S.vista === 'para-ti' && !S.proy) return; S.vista = v[+e.key - 1][0]; S.rapida = null; yaMismo(); }
}
function moverConTeclas(el, k){
  const t = tarea(el.dataset.tj), z = el.closest('[data-zona]'), l = $$('[data-arr]', z).map((x) => x.dataset.arr), i = l.indexOf(t.id), p = proy(t.proyecto);
  S.enfocar = `.px-vista [data-tj="${t.id}"]`;
  if(z.dataset.en === 'tablero' && (k === 'ArrowLeft' || k === 'ArrowRight')){ const c = p.columnas[p.columnas.findIndex((x) => x.id === z.dataset.estado) + (k === 'ArrowRight' ? 1 : -1)]; if(c) pasar(t, c.id); }
  else if(k === 'ArrowUp' && i > 0) cambiar(t, { orden: ordenPara([tarea(l[i - 2]), tarea(l[i - 1])].filter(Boolean), i > 1 ? 1 : 0, t.id) });
  else if(k === 'ArrowDown' && i < l.length - 1) cambiar(t, { orden: ordenPara([tarea(l[i + 1]), tarea(l[i + 2])].filter(Boolean), 1, t.id) });
  refrescar();
}

/* ---------------------------------------------------------------- arranque */
async function arrancar(){
  const raiz = $('.px'); if(!raiz) return;
  pintar(raiz, h`${sprite()}<aside class="px-lat" aria-label="Proyectos"></aside><button type="button" class="px-velo" data-a="cajon" tabindex="-1" aria-label="Cerrar el menú"></button><div class="px-prin"><div class="px-enc"></div><div class="px-vista"></div></div><dialog id="px-ficha" class="px-dlg px-dlg--f" aria-label="Tarea"><div class="px-fi-c"></div></dialog><dialog id="px-modal" class="px-dlg" aria-labelledby="px-mo-t"><div class="px-mo-c"></div></dialog><div id="px-avisos" class="px-avisos" role="status" aria-live="polite"></div><div id="px-globo" class="px-globo" hidden></div><div id="px-arroba" class="px-menu px-arroba-l" hidden></div>`);
  leerUi(); S.vistoAntes = S.visto;
  S.alm = crearAlmacen({ alCambiar: refrescar, alEstado: refrescar });
  S.ancho = $('.px-vista').clientWidth;
  escuchar(raiz); escucharGraficas($('.px-vista')); cronoBarras($('.px-vista'));
  arrastrable($('.px-prin'), { alEmpezar: () => { S.arrastrando = true; cerrarMenu(false); cerrarGlobo(); }, alSoltar, alTerminar: () => { S.arrastrando = false; refrescar(); } });
  new ResizeObserver(() => { const w = $('.px-vista').clientWidth; if(Math.abs(w - S.ancho) > 1){ S.ancho = w; refrescar(); } }).observe($('.px-vista'));
  addEventListener('hashchange', leerRuta); addEventListener('popstate', leerRuta);
  addEventListener('beforeunload', (e) => { if(S.subiendo.size || S.alm.hayPendientes() && S.alm.modo !== 'local') e.preventDefault(); });
  S.alElegirme = S.alCambiarAdj = refrescar; S.alAbrirComp = (id) => { if(id) abrirComp(id); refrescar(); };
  setInterval(() => { if(!document.hidden) refrescar(); }, 60000);   // lo que vence a las 3 se pone en rojo a las 3, sin recargar
  refrescar();
  await S.alm.iniciar({ api: 'api/proyectos' });
  S.arch = abrirArchivos(S.alm.modo, { api: 'api/archivos', alCambiar: refrescar });
  if(S.alm.modo === 'servidor') S.porSubir = S.alm.hayLocal();
  indexar(); leerRuta(); if(S.vista === 'para-ti') irParaTi();
  dibujar();
  if(!S.yo || !persona(S.yo) || persona(S.yo).baja){ S.yo = null; D.dlgQuien(true); }
}
window.PROYECTOS = { S, D, refrescar };   // para las pruebas y para quien quiera curiosear en la consola
export { COLORES, primerNombre };
arrancar();
