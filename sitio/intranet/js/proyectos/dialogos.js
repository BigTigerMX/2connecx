/* Proyectos 2ConnecX — ventanas: crear tarea, proyecto, sprint, personas, importar, tiempo, enlazar, atajos.
   Se pintan una vez al abrir (no se repintan con los cambios de los demás: nadie quiere perder lo que lleva escrito). */
import { h, ico, $, $$, pintar, avisar, recolocarAvisos, sinAcentos } from './util.js';
import { TIPOS, PRIORIDADES, COLORES, ENLACES, CATEGORIAS, hoy, masDias, diasEntre, corta, sugerirClave, nuevoId, plural, aMinutos, deMinutos, ahora, deDia, esDia, conReloj, cuadrarFechas } from './modelo.js';
import { S, proy, proyectos, tarea, tareasDe, claveT, personas, persona, epicasDe, etiquetasDe, activo, futuros, usaSprints, crearTarea, crearProyecto, borrarProyecto, sprint, iniciarSprint, cerrarSprint, enSprint, sumaPuntos, hecha, cambiar, registrarTiempo, tiempoDe, indexar, adjuntar, compsDe, casa, mudarComps } from './estado.js';
import { retrato, tipoIco, insignia, iniciales } from './piezas.js';
import { leerCsv, entender } from './csv.js';
import { nombreDe, peso } from './adjuntos.js';
import { opcionesComp } from './cmdb-dlg.js';
import { sinAcentos as N } from './util.js';

let alCerrar = null;
export function modal(titulo, cuerpo, { ancho = 560, cerrar = null, fijo = false } = {}){
  const d = $('#px-modal'); alCerrar = cerrar;
  d.style.setProperty('--w', `${ancho}px`); d.dataset.fijo = fijo ? '1' : '';
  const c = $('.px-mo-c', d); pintar(c, ''); pintar(c, h`<div class="px-mo"><header class="px-mo__cab"><h2 id="px-mo-t">${titulo}</h2>${fijo ? '' : h`<button type="button" class="px-bi" data-a="cerrar-modal" aria-label="Cerrar">${ico('cerrar')}</button>`}</header>${cuerpo}</div>`);
  if(!d.open){ d.showModal(); recolocarAvisos(); }
  ($('[autofocus]', d) || $('input:not([type=hidden]), textarea, select, .px-mo__c button', d))?.focus();
  return d;
}
export function cerrarModal(){ const d = $('#px-modal'); if(d.open) d.close(); recolocarAvisos(); const f = alCerrar; alCerrar = null; pintar($('.px-mo-c', d), ''); d.onclick = null; f?.(); }
export const pie = (texto, extra = '') => h`<footer class="px-mo__p">${extra}<span class="px-hueco"></span><button type="button" class="px-b" data-a="cerrar-modal"><span>Cancelar</span></button><button type="submit" class="px-b px-b--lleno"><span>${texto}</span></button></footer>`;
export const op = (v, act, t) => h`<option value="${v}"${v === act ? ' selected' : ''}>${t}</option>`;
export const datos = (f) => Object.fromEntries(new FormData(f));
export const gente = (act) => h`<option value="">Nadie</option>${personas().map((p) => op(p.id, act, p.id === S.yo ? `${p.nombre} (yo)` : p.nombre))}`;
/* día y hora juntos. La hora es opcional; si se pone sin día, se entiende que es hoy */
const cuando = (n, c, v, ob = false) => h`<fieldset class="px-fh"><legend>${n}</legend><input type="date" name="${c}" class="px-campo" value="${v[c] || ''}" aria-label="${n}: día"${ob ? ' required' : ''}><input type="time" name="${c}Hora" class="px-campo" value="${v[`${c}Hora`] || ''}" aria-label="${n}: hora (opcional)"></fieldset>`;
const horaSinDia = (f) => f.addEventListener('change', (e) => { const n = e.target.name || '', c = n.endsWith('Hora') && f.elements[n.slice(0, -4)]; if(c && e.target.value && !c.value){ const i = f.elements.inicio; c.value = c !== i && i.value > hoy() ? i.value : hoy(); } });
const alReves = (x, a, b) => !!(x[a] && x[b]) && (x[b] < x[a] || x[a] === x[b] && !!x[`${a}Hora`] && !!x[`${b}Hora`] && x[`${b}Hora`] < x[`${a}Hora`]);
export const alEnviar = (d, hacer) => { const f = $('form', d); f.addEventListener('submit', async (e) => { e.preventDefault(); const b = $('[type=submit]', f); if(b.disabled) return; b.disabled = true; try { await hacer(datos(f), f); } catch (x) { console.error(x); avisar('No se pudo. Revisa tu conexión e inténtalo otra vez.', { malo: true }); } finally { b.disabled = false; } }); return f; };

/* ---------- pregunta de sí o no */
export const confirmar = (titulo, texto, si, { peligro = true } = {}) => new Promise((ok) => {
  let r = false;
  const d = modal(titulo, h`<div class="px-mo__c"><p>${texto}</p></div><footer class="px-mo__p"><span class="px-hueco"></span><button type="button" class="px-b" data-a="cerrar-modal"><span>Cancelar</span></button><button type="button" class="px-b ${peligro ? 'px-b--peligro' : 'px-b--lleno'}" id="px-si" autofocus><span>${si}</span></button></footer>`, { ancho: 460, cerrar: () => ok(r) });
  $('#px-si', d).onclick = () => { r = true; cerrarModal(); };
});

/* ---------- crear tarea */
export function dlgCrear(d0 = {}){
  if(!proyectos().length) return dlgProyecto();
  const pid = d0.proyecto || S.proy || proyectos()[0].id, otra = !!d0.otra, madre = d0.padre && tarea(d0.padre), tipo = d0.tipo || (madre ? 'subtarea' : 'tarea'), p = proy(pid), ep = epicasDe(pid), epica = tipo === 'epica', cs = compsDe(p).filter((c) => c.estado !== 'baja' || c.id === d0.componente); let arch = d0.archivos || [];
  const d = modal(madre ? `Subtarea de ${claveT(madre)}` : 'Crear', h`<form class="px-form" autocomplete="off"><div class="px-mo__c">
    ${madre ? '' : h`<div class="px-form__2"><label>Proyecto<select name="proyecto" class="px-campo">${proyectos().map((x) => op(x.id, pid, `${x.nombre} (${x.clave})`))}</select></label><fieldset class="px-tipos"><legend>Tipo</legend>${['tarea', 'historia', 'error', 'epica'].map((x) => h`<label title="${TIPOS[x].n}"><input type="radio" name="tipo" value="${x}"${x === tipo ? ' checked' : ''}><span>${tipoIco(x)}${TIPOS[x].n}</span></label>`)}</fieldset></div>`}
    <label>Título<textarea name="titulo" class="px-campo" rows="2" maxlength="300" required autofocus placeholder="${epica ? 'El objetivo grande, por ejemplo: Portal de clientes' : 'Qué hay que hacer'}">${d0.titulo || ''}</textarea></label>
    <label>Descripción<textarea name="desc" class="px-campo" rows="4" placeholder="Contexto, ligas, cómo se sabe que quedó. Acepta listas y casillas: - [ ] paso">${d0.desc || ''}</textarea></label>
    <div class="px-form__2"><label>Responsable<select name="asignado" class="px-campo">${gente(d0.asignado || '')}</select></label><label>Prioridad<select name="prioridad" class="px-campo">${Object.entries(PRIORIDADES).map(([k, x]) => op(k, d0.prioridad || 'media', x.n))}</select></label>
      ${epica || madre ? '' : h`<label>Épica<select name="epica" class="px-campo"><option value="">Ninguna</option>${ep.map((e) => op(e.id, d0.epica || '', e.titulo))}</select></label>`}${!epica && !madre && usaSprints(p) ? h`<label>Sprint<select name="sprint" class="px-campo"><option value="">Backlog</option>${[activo(pid), ...futuros(pid)].filter(Boolean).map((s) => op(s.id, d0.sprint ?? (S.vista === 'tablero' ? activo(pid)?.id : ''), s.nombre + (s.estado === 'activo' ? ' (en marcha)' : '')))}</select></label>` : ''}
      ${cuando('Inicio', 'inicio', d0)}${cuando('Vence', 'vence', d0)}
      ${epica ? '' : h`<label>Puntos<input name="puntos" class="px-campo" inputmode="decimal" pattern="[0-9]+([.,][0-9]+)?" title="Un número" placeholder="Sin estimar" value="${d0.puntos ?? ''}"></label>`}<label>Etiquetas<input name="etiquetas" class="px-campo" list="px-etq-l" placeholder="Separadas por coma" value="${(d0.etiquetas || []).join(', ')}"><datalist id="px-etq-l">${etiquetasDe(pid).map((x) => h`<option value="${x}"></option>`)}</datalist></label>${cs.length ? h`<label>Componente<select name="componente" class="px-campo">${opcionesComp(cs, d0.componente || '')}</select></label>` : ''}</div>
    ${S.arch?.falta ? '' : h`<div class="px-adj"><ul class="px-adj__l" id="px-cr-a"></ul><div class="px-adj__p"><label class="px-poner px-poner--chico">${ico('clip')}Adjuntar archivos<input type="file" multiple id="px-cr-f"></label><span class="px-suave px-solo-esc">o suéltalos aquí, o pega una captura</span></div></div>`}
    </div>${pie('Crear', madre ? '' : h`<label class="px-check"><input type="checkbox" name="otra"${otra ? ' checked' : ''}>Crear otra después</label>`)}</form>`, { ancho: 680 });
  const f = alEnviar(d, async (x) => {
    if(!x.titulo.trim()) return;
    if(alReves(x, 'inicio', 'vence')) return avisar('Vence antes de empezar. Revisa el día y la hora.', { malo: true });
    const n = { ...x, proyecto: madre ? madre.proyecto : x.proyecto, tipo: madre ? 'subtarea' : x.tipo, padre: madre?.id, estado: d0.estado, puntos: x.puntos ? parseFloat(x.puntos.replace(',', '.')) : null, etiquetas: etqs(x.etiquetas), componentes: x.componente ? [x.componente] : [] };
    const t = await crearTarea(n);
    indexar();
    avisar(`${claveT(t)} creada`);
    if(arch.length) adjuntar(tarea(t.id), arch.map((a) => a.f), { pegado: true });   // suben solos mientras se sigue trabajando
    if(x.otra) dlgCrear({ ...d0, proyecto: x.proyecto, tipo: x.tipo, epica: x.epica, sprint: x.sprint, asignado: x.asignado, prioridad: x.prioridad, componente: x.componente, otra: true, archivos: [] }); else cerrarModal();
  });
  horaSinDia(f);
  const pintaArch = () => pintar($('#px-cr-a', d), arch.map((a, i) => h`<li data-k="${a.k}"><span class="px-adj__c"><span>${ico('clip')}</span></span><span class="px-adj__n"><span>${a.n}</span><small>${peso(a.f.size)}</small></span><button type="button" class="px-bi" data-x="${i}" aria-label="Quitar ${a.n}">${ico('cerrar')}</button></li>`));
  f._archivos = (l, pegado = false) => { arch = [...arch, ...[...l].map((x) => ({ k: nuevoId('f'), f: x, n: nombreDe(x, pegado) }))]; pintaArch(); };
  if(!S.arch?.falta){ pintaArch(); $('#px-cr-f', d).onchange = (e) => { f._archivos(e.target.files); e.target.value = ''; }; $('#px-cr-a', d).onclick = (e) => { const b = e.target.closest('[data-x]'); if(b){ arch = arch.filter((_, i) => i !== +b.dataset.x); pintaArch(); } }; }
  // cambiar de proyecto o de tipo cambia qué se puede llenar: se vuelve a pintar con lo que ya se escribió
  f.addEventListener('change', (e) => { if(e.target.name === 'proyecto' || e.target.name === 'tipo' && (e.target.value === 'epica') !== epica){ const x = datos(f); dlgCrear({ ...d0, ...x, archivos: arch, etiquetas: etqs(x.etiquetas), ...(e.target.name === 'proyecto' ? { epica: '', componente: '', sprint: undefined, estado: undefined } : {}) }); } });
  f.addEventListener('keydown', (e) => { if(e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.target.name === 'titulo' && !e.shiftKey)){ e.preventDefault(); f.requestSubmit(); } });
}
export const etqs = (s) => [...new Set(String(s || '').split(/[,;]/).map((x) => x.trim().slice(0, 40)).filter(Boolean))];

/* ---------- proyecto nuevo y ajustes */
export function dlgProyecto(p = null){
  const usadas = [...S.alm.mem.proyectos.values()].filter((x) => x.id !== p?.id).map((x) => x.clave), col = (p?.columnas || []).map((c) => ({ ...c }));
  const colores = (act) => h`<fieldset class="px-colores"><legend>Color</legend>${COLORES.map((c) => h`<label><input type="radio" name="color" value="${c}"${c === act ? ' checked' : ''} aria-label="${c}"><span style="background:var(--c-${c})"></span></label>`)}</fieldset>`;
  const d = modal(p ? `Ajustes de ${p.nombre}` : 'Proyecto nuevo', h`<form class="px-form" autocomplete="off"><div class="px-mo__c">
    <div class="px-form__2 px-form__pc"><label>Nombre<input name="nombre" class="px-campo" required maxlength="60" autofocus placeholder="Por ejemplo: Migración OpenShift" value="${p?.nombre || ''}"></label><label>Clave<input name="clave" class="px-campo" required maxlength="6" pattern="[A-Z][A-Z0-9]{1,5}" title="De 2 a 6 letras o números, empezando con letra" value="${p?.clave || ''}" style="text-transform:uppercase"></label></div>
    <p class="px-suave px-form__n">La clave va en el folio de cada tarea: <b id="px-ej">${p?.clave || 'INT'}-1</b>.</p>
    <div class="px-form__2">${colores(p?.color || COLORES[proyectos().length % COLORES.length])}<label>Lo lleva<select name="lider" class="px-campo">${gente(p?.lider || S.yo || '')}</select></label></div>
    <fieldset class="px-modo"><legend>Cómo van a trabajar</legend><label><input type="radio" name="sprints" value=""${p?.sprints ? '' : ' checked'}><span><b>Flujo continuo</b>Las tareas entran al tablero y avanzan cuando se pueda. Para soporte, operación y equipos chicos.</span></label><label><input type="radio" name="sprints" value="1"${p?.sprints ? ' checked' : ''}><span><b>Por sprints</b>Periodos de 1 a 4 semanas con una meta. Suma backlog, velocidad y avance del sprint.</span></label></fieldset>
    ${p ? h`<fieldset class="px-cols-e"><legend>Columnas del tablero</legend><div id="px-cols"></div><button type="button" class="px-b px-b--chico" id="px-col-mas">${ico('mas')}<span>Agregar columna</span></button></fieldset>
    ${otrosCmdb(p)}<fieldset class="px-reglas"><legend>Reglas automáticas</legend><label class="px-check"><input type="checkbox" name="tomar"${p.auto?.tomar ? ' checked' : ''}>Si alguien pasa a «En curso» una tarea sin responsable, se le asigna</label><label class="px-check"><input type="checkbox" name="cerrar"${p.auto?.cerrar ? ' checked' : ''}>Cuando se terminan todas las subtareas, se cierra la tarea</label></fieldset>` : ''}
    </div>${pie(p ? 'Guardar' : 'Crear proyecto', p ? h`<button type="button" class="px-b px-b--peligro" id="px-borra-p">${ico('papelera')}<span>Borrar proyecto</span></button><button type="button" class="px-b" id="px-archiva"><span>${p.archivado ? 'Reactivar' : 'Archivar'}</span></button>` : '')}</form>`, { ancho: 640 });
  const f = $('form', d), nom = f.elements.nombre, cl = f.elements.clave, ej = $('#px-ej', d); let tocada = !!p;
  nom.addEventListener('input', () => { if(!tocada){ cl.value = sugerirClave(nom.value, usadas); ej.textContent = `${cl.value}-1`; } });
  cl.addEventListener('input', () => { tocada = true; cl.value = cl.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); ej.textContent = `${cl.value || '?'}-1`; cl.setCustomValidity(usadas.includes(cl.value) ? 'Esa clave ya la usa otro proyecto' : ''); });
  if(p){
    const pc = $('#px-cols', d), cuantas = (id) => tareasDe(p.id).filter((t) => t.estado === id).length;
    const leer = () => $$('.px-cole', pc).forEach((x, i) => { col[i].n = $('[data-n]', x).value; col[i].cat = $('[data-cat]', x).value; col[i].tope = Math.max(0, parseInt($('[data-tope]', x).value, 10) || 0); });
    const pintaCols = () => pintar(pc, col.map((c, i) => h`<div class="px-cole" data-k="${c.id}"><span class="px-cole__o"><button type="button" class="px-bi" data-m="-1" aria-label="Subir ${c.n}"${i ? '' : ' disabled'}>${ico('arriba')}</button><button type="button" class="px-bi" data-m="1" aria-label="Bajar ${c.n}"${i < col.length - 1 ? '' : ' disabled'}>${ico('abajo')}</button></span><input class="px-campo" data-n aria-label="Nombre de la columna" maxlength="30" required value="${c.n}"><select class="px-campo" data-cat aria-label="Qué significa">${Object.entries(CATEGORIAS).map(([k, n]) => op(k, c.cat, n))}</select><input class="px-campo" data-tope type="number" min="0" max="99" aria-label="Límite de tareas (0 es sin límite)" title="Límite de tareas (0 es sin límite)" value="${c.tope || 0}"><button type="button" class="px-bi" data-x aria-label="Borrar ${c.n}">${ico('papelera')}</button></div>`));
    pintaCols();
    pc.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if(!b) return; leer(); const i = $$('.px-cole', pc).indexOf(b.closest('.px-cole'));
      if(b.dataset.m){ const j = i + +b.dataset.m; [col[i], col[j]] = [col[j], col[i]]; pintaCols(); }
      else if(col.length < 3) avisar('El tablero necesita al menos dos columnas.', { malo: true });
      else if(cuantas(col[i].id)) avisar(`«${col[i].n}» tiene ${plural(cuantas(col[i].id), 'tarea', 'tareas')}. Muévelas a otra columna antes de borrarla.`, { malo: true });
      else { col.splice(i, 1); pintaCols(); }
    });
    $('#px-col-mas', d).onclick = () => { leer(); if(col.length >= 10) return avisar('Con más de 10 columnas el tablero ya no se lee.', { malo: true }); const u = col.map((c) => c.cat).lastIndexOf('hecho'); col.splice(u < 0 ? col.length : u, 0, { id: nuevoId('k'), n: 'Columna nueva', cat: 'curso', tope: 0 }); pintaCols(); const l = $$('.px-cole [data-n]', pc); l[u < 0 ? l.length - 1 : u]?.select(); };
    $('#px-archiva', d).onclick = () => { S.alm.parchar('proyectos', p.id, { archivado: p.archivado ? null : ahora() }); cerrarModal(); avisar(p.archivado ? `${p.nombre} está activo otra vez` : `${p.nombre} se archivó`, p.archivado ? {} : { deshacer: () => S.alm.parchar('proyectos', p.id, { archivado: null }) }); };
    $('#px-borra-p', d).onclick = () => dlgBorrarProyecto(p);
    f._cols = () => { leer(); return col.map((c) => ({ id: c.id, n: c.n.trim() || 'Columna', cat: c.cat, tope: c.tope })); };
  }
  alEnviar(d, async (x) => {
    if(usadas.includes(x.clave)) return cl.reportValidity();
    const b = { nombre: x.nombre.trim(), clave: x.clave, color: x.color, lider: x.lider || null, sprints: !!x.sprints };
    if(!p){ const n = crearProyecto(b); S.proy = n.id; S.vista = 'tablero'; S.alAbrirProyecto?.(n); cerrarModal(); return avisar(`Proyecto ${n.nombre} creado`); }
    const cols = f._cols(); if(!cols.some((c) => c.cat === 'hecho')) return avisar('Al menos una columna tiene que significar «Hecho»: con esa se miden los avances.', { malo: true });
    S.alm.parchar('proyectos', p.id, { ...b, columnas: cols, auto: { tomar: !!x.tomar, cerrar: !!x.cerrar }, ...('cmdb' in x ? { cmdb: x.cmdb || null } : {}) });
    const van = x.cmdb && x.cmdb !== p.cmdb && casa(p).id === p.id ? await mudarComps(p, casa(proy(x.cmdb))) : 0; cerrarModal(); avisar(van ? `Ajustes guardados. ${plural(van, 'componente pasó', 'componentes pasaron')} a ${casa(proy(x.cmdb)).nombre}` : 'Ajustes guardados');
  });
}
/* dos proyectos del mismo cliente (la migración y el soporte) pueden compartir el inventario */
function otrosCmdb(p){
  const l = proyectos().filter((x) => x.id !== p.id && casa(x).id !== p.id), n = casa(p).id === p.id ? compsDe(p).length : 0; if(!l.length) return '';
  return h`<label>Componentes del cliente (CMDB)<select name="cmdb" class="px-campo"><option value="">Los propios de este proyecto${n ? ` (${n})` : ''}</option>${l.map((x) => op(x.id, p.cmdb || '', `Los mismos que ${x.nombre}`))}</select>${n ? h`<span class="px-suave">Si eliges otro proyecto, ${n === 1 ? 'su componente se pasa' : `sus ${n} componentes se pasan`} para allá con folio nuevo.</span>` : ''}</label>`;
}
function dlgBorrarProyecto(p){
  const n = tareasDe(p.id).length, nc = casa(p).id === p.id ? compsDe(p).length : 0, usan = proyectos().filter((x) => x.cmdb === p.id);
  const d = modal(`Borrar ${p.nombre}`, h`<form class="px-form"><div class="px-mo__c"><p>Se borra el proyecto para todos${n ? `, con ${plural(n, 'tarea', 'tareas')} y sus comentarios` : ''}${nc ? `${n ? ', y' : ', con'} ${plural(nc, 'componente', 'componentes')} de su CMDB${usan.length ? ` (${usan.length === 1 ? 'que también usa' : 'que también usan'} ${usan.map((x) => x.nombre).join(', ')})` : ''}` : ''}. Esto no se puede deshacer; si sólo quieres quitarlo de la vista, mejor archívalo.</p><label>Para confirmar escribe la clave <b>${p.clave}</b><input name="clave" class="px-campo" autofocus autocomplete="off" required></label></div>${pie('Borrar para siempre')}</form>`, { ancho: 480 });
  $('[type=submit]', d).className = 'px-b px-b--peligro';
  alEnviar(d, async (x) => { if(x.clave.trim().toUpperCase() !== p.clave) return avisar('La clave no coincide.', { malo: true }); borrarProyecto(p); S.proy = null; cerrarModal(); avisar(`${p.nombre} se borró`); });
}

/* ---------- sprint: editar, iniciar y completar */
export function dlgSprint(s, iniciar){
  const l = enSprint(s.id), ini = s.inicio || hoy(), dur = s.inicio && s.fin ? diasEntre(s.inicio, s.fin) + 1 : 14;
  const d = modal(iniciar ? `Iniciar ${s.nombre}` : `Editar ${s.nombre}`, h`<form class="px-form" autocomplete="off"><div class="px-mo__c">${iniciar ? h`<p>Entran ${plural(l.length, 'tarea', 'tareas')}${sumaPuntos(l) ? ` (${plural(sumaPuntos(l), 'punto', 'puntos')})` : ''}.</p>` : ''}
    <label>Nombre<input name="nombre" class="px-campo" required maxlength="50" value="${s.nombre}"></label><label>Meta<input name="meta" class="px-campo" maxlength="160" placeholder="Qué queremos tener listo al terminar" value="${s.meta || ''}"${iniciar ? ' autofocus' : ''}></label>
    <label>Dura<select name="dur" class="px-campo">${[[7, '1 semana'], [14, '2 semanas'], [21, '3 semanas'], [28, '4 semanas'], [0, 'Otra']].map(([v, n]) => op(String(v), String([7, 14, 21, 28].includes(dur) ? dur : 0), n))}</select></label><div class="px-form__2">${cuando('Empieza', 'inicio', { ...s, inicio: ini }, true)}${cuando('Termina', 'fin', { ...s, fin: s.fin || masDias(ini, dur - 1) }, true)}</div></div>${pie(iniciar ? 'Iniciar sprint' : 'Guardar')}</form>`, { ancho: 680 });
  const f = $('form', d), e = f.elements;
  f.addEventListener('change', (ev) => { if(ev.target === e.fin) e.dur.value = String([7, 14, 21, 28].find((x) => x === diasEntre(e.inicio.value, e.fin.value) + 1) || 0); else if(+e.dur.value && e.inicio.value) e.fin.value = masDias(e.inicio.value, +e.dur.value - 1); });
  alEnviar(d, async (x) => {
    if(alReves(x, 'inicio', 'fin')) return avisar('El sprint termina antes de empezar. Revisa el día y la hora.', { malo: true });
    const b = { nombre: x.nombre.trim(), meta: x.meta.trim(), inicio: x.inicio, inicioHora: x.inicioHora || null, fin: x.fin, finHora: x.finHora || null };
    if(iniciar){ iniciarSprint(s, b); S.vista = 'tablero'; avisar(`${b.nombre} está en marcha`); } else { S.alm.parchar('sprints', s.id, b); avisar('Sprint guardado'); }
    cerrarModal();
  });
}
export function dlgCerrarSprint(s){
  const l = enSprint(s.id), si = l.filter(hecha), no = l.filter((t) => !hecha(t));
  const d = modal(`Completar ${s.nombre}`, h`<form class="px-form"><div class="px-mo__c"><p><b>${si.length}</b> ${si.length === 1 ? 'terminada' : 'terminadas'} y <b>${no.length}</b> ${no.length === 1 ? 'pendiente' : 'pendientes'}.</p>${no.length ? h`<label>Pasar lo pendiente a<select name="a" class="px-campo">${futuros(s.proyecto).map((x) => op(x.id, '', x.nombre))}<option value="nuevo">Un sprint nuevo</option><option value="">El backlog</option></select></label>` : h`<p class="px-suave">Se terminó todo lo que se comprometió.</p>`}</div>${pie('Completar sprint')}</form>`, { ancho: 460 });
  alEnviar(d, async (x) => { const r = cerrarSprint(s, x.a); cerrarModal(); S.vista = 'reportes'; S.rep.sprint = s.id; avisar(`${s.nombre} completado: ${plural(r.si, 'tarea terminada', 'tareas terminadas')}`); });
}

/* ---------- personas */
export function dlgQuien(obligado = false){
  const d = modal('¿Quién eres?', h`<div class="px-mo__c"><p class="px-suave">Para firmar lo que hagas y enseñarte tus tareas. Se recuerda en este navegador.</p><div class="px-gente">${personas().map((p) => h`<button type="button" data-soy="${p.id}" aria-pressed="${p.id === S.yo}">${retrato(p, 'px-av--g')}<b>${p.nombre}</b><small>${p.puesto || p.correo || ''}</small></button>`)}<button type="button" id="px-no-estoy"><span class="px-av px-av--g px-av--nadie">${ico('mas')}</span><b>No estoy en la lista</b><small>Agregarme</small></button></div></div>`, { ancho: 720, fijo: obligado });
  const soy = (id) => { S.yo = id; S.alElegirme?.(); cerrarModal(); };
  d.onclick = (e) => { const b = e.target.closest('[data-soy]'); if(b) soy(b.dataset.soy); else if(e.target.closest('#px-no-estoy')) dlgPersona(null, soy); };
}
export function dlgPersona(p, luego){
  const d = modal(p ? 'Editar persona' : 'Agregar persona', h`<form class="px-form" autocomplete="off"><div class="px-mo__c"><label>Nombre y apellido<input name="nombre" class="px-campo" required maxlength="60" autofocus value="${p?.nombre || ''}"></label><label>Correo <span class="px-suave">(opcional)</span><input name="correo" type="email" class="px-campo" maxlength="120" value="${p?.correo || ''}"></label></div>${pie(p ? 'Guardar' : 'Agregar')}</form>`, { ancho: 440 });
  alEnviar(d, async (x) => {
    const nombre = x.nombre.trim().replace(/\s+/g, ' '), igual = personas(true).find((q) => q.id !== p?.id && sinAcentos(q.nombre) === sinAcentos(nombre));
    if(igual) return avisar(`${igual.nombre} ya está en la lista.`, { malo: true });
    const id = p?.id || nuevoId('u');
    if(S.alm.mem.personas.has(id)) S.alm.parchar('personas', id, { nombre, correo: x.correo }); else S.alm.poner('personas', { id, nombre, correo: x.correo });
    cerrarModal(); if(luego) luego(id); else dlgPersonas();
  });
}
export function dlgPersonas(){
  const n = (id) => [...S.alm.mem.tareas.values()].filter((t) => t.asignado === id && proy(t.proyecto) && !hecha(t)).length;
  const d = modal('Personas', h`<div class="px-mo__c"><p class="px-suave">Sale del organigrama. Quien no esté ahí se agrega aquí; quien ya no participe se puede ocultar y sus tareas conservan su nombre.</p><ul class="px-pers">${personas(true).map((p) => h`<li class="${p.baja ? 'es-baja' : ''}">${retrato(p)}<span><b>${p.nombre}</b><small>${p.correo || p.puesto || ''}</small></span><small class="px-suave">${n(p.id) ? plural(n(p.id), 'abierta', 'abiertas') : ''}</small>${p.propia ? h`<button type="button" class="px-bi" data-ed="${p.id}" aria-label="Editar a ${p.nombre}">${ico('lapiz')}</button>` : ''}<button type="button" class="px-b px-b--chico" data-baja="${p.id}"><span>${p.baja ? 'Mostrar' : 'Ocultar'}</span></button></li>`)}</ul></div><footer class="px-mo__p"><button type="button" class="px-b" id="px-soy">${ico('persona')}<span>Cambiar quién soy</span></button><span class="px-hueco"></span><button type="button" class="px-b px-b--lleno" id="px-nueva">${ico('mas')}<span>Agregar persona</span></button></footer>`, { ancho: 580 });
  d.onclick = (e) => {
    const b = e.target.closest('[data-baja]'), ed = e.target.closest('[data-ed]');
    if(b){ const p = persona(b.dataset.baja); if(S.alm.mem.personas.has(p.id)) S.alm.parchar('personas', p.id, { baja: p.baja ? null : true }); else S.alm.poner('personas', { id: p.id, baja: true }); dlgPersonas(); }
    else if(ed) dlgPersona(persona(ed.dataset.ed)); else if(e.target.closest('#px-nueva')) dlgPersona(null); else if(e.target.closest('#px-soy')) dlgQuien();
  };
}

/* ---------- tiempo y enlaces */
export function dlgTiempo(t){
  const d = modal(`Tiempo en ${claveT(t)}`, h`<form class="px-form" autocomplete="off"><div class="px-mo__c"><p class="px-suave">Llevan ${deMinutos(tiempoDe(t))}${t.estimado ? ` de ${deMinutos(t.estimado)} estimadas` : ''}. Escribe por ejemplo <b>1h 30m</b>, <b>45m</b> o <b>2d</b> (un día son 8 horas).</p><div class="px-form__2"><label>Trabajé<input name="min" class="px-campo" placeholder="1h 30m" autofocus></label><label>Estimación total<input name="est" class="px-campo" placeholder="Sin estimar" value="${t.estimado ? deMinutos(t.estimado) : ''}"></label></div><div class="px-form__2"><label>Día<input name="dia" type="date" class="px-campo" value="${hoy()}" max="${hoy()}" required></label><label>Quién trabajó<select name="quien" class="px-campo">${personas().map((p) => op(p.id, S.yo, p.id === S.yo ? `${p.nombre} (yo)` : p.nombre))}</select></label></div><label>Nota <span class="px-suave">(opcional)</span><input name="nota" class="px-campo" maxlength="140" placeholder="Qué se hizo. Sale en el reporte del cliente"></label></div>${pie('Guardar')}</form>`, { ancho: 460 });
  alEnviar(d, async (x) => {
    const m = x.min.trim() ? aMinutos(x.min) : 0, est = x.est.trim() ? aMinutos(x.est) : null;
    if(m == null || x.est.trim() && est == null) return avisar('No entendí el tiempo. Prueba con 1h 30m.', { malo: true });
    if(m && (!esDia(x.dia) || x.dia > hoy())) return avisar('Elige un día que ya haya pasado.', { malo: true });
    if(m) registrarTiempo(t, m, x.nota.trim(), x.dia, x.quien || S.yo); if((est ?? null) !== (t.estimado ?? null)) cambiar(t, { estimado: est });
    cerrarModal(); if(m) avisar(`${deMinutos(m)} registradas en ${claveT(t)}`);
  });
}
/* cuántas horas al mes se acordaron con el cliente: contra eso se mide el reporte */
export function dlgMeta(p){
  const d = modal(`Horas al mes de ${p.nombre}`, h`<form class="px-form" autocomplete="off"><div class="px-mo__c"><label>Horas acordadas al mes<input name="meta" type="number" inputmode="numeric" min="0" max="5000" step="1" class="px-campo" placeholder="100" value="${p.metaHoras || ''}" autofocus></label><p class="px-suave">El reporte muestra cuántas llevan y cuántas faltan. Déjalo vacío si no hay un acuerdo.</p></div>${pie('Guardar')}</form>`, { ancho: 420 });
  alEnviar(d, async (x) => { const n = Math.round(+x.meta || 0); S.alm.parchar('proyectos', p.id, { metaHoras: n > 0 ? n : null }); cerrarModal(); avisar(n > 0 ? `Meta de ${n} horas al mes` : 'Sin meta de horas'); });
}
export function dlgEnlazar(t){
  const d = modal(`Enlazar ${claveT(t)}`, h`<form class="px-form" autocomplete="off"><div class="px-mo__c"><label>Qué relación tiene<select name="rel" class="px-campo"><option value="bloquea">Bloquea a</option><option value="bloqueada">La bloquea</option><option value="relacionada">Está relacionada con</option><option value="duplica">Duplica a</option><option value="liga">Página web o documento</option></select></label>
    <div id="px-en-t"><label>Tarea<input name="q" class="px-campo" placeholder="Busca por clave o título" autofocus></label><ul class="px-rens px-elige" id="px-en-r"></ul></div><div id="px-en-l" hidden><label>Dirección<input name="u" type="url" class="px-campo" placeholder="https://drive.google.com/…"></label><label>Nombre <span class="px-suave">(opcional)</span><input name="n" class="px-campo" maxlength="80"></label></div></div>${pie('Enlazar')}</form>`, { ancho: 540 });
  const f = $('form', d), e = f.elements; let elegido = null;
  const buscar = () => {
    const q = N(e.q.value).trim(), l = [...S.alm.mem.tareas.values()].filter((x) => x.id !== t.id && proy(x.proyecto) && (!q || N(`${claveT(x)} ${x.titulo}`).includes(q))).sort((a, b) => (a.proyecto === t.proyecto ? 0 : 1) - (b.proyecto === t.proyecto ? 0 : 1) || (a.actualizada < b.actualizada ? 1 : -1)).slice(0, 7);
    if(!l.some((x) => x.id === elegido)) elegido = q && l.length === 1 ? l[0].id : null;
    pintar($('#px-en-r', d), l.length ? l.map((x) => h`<li class="px-ren" data-k="${x.id}">${tipoIco(x.tipo)}<span class="px-clave">${claveT(x)}</span><button type="button" class="px-ren__b" data-v="${x.id}" aria-pressed="${elegido === x.id}">${x.titulo}</button></li>`) : h`<li class="px-suave">No encontré ninguna.</li>`);
  };
  buscar(); e.q.addEventListener('input', buscar);
  $('#px-en-r', d).addEventListener('click', (ev) => { const b = ev.target.closest('[data-v]'); if(b){ elegido = b.dataset.v; buscar(); } });
  e.rel.addEventListener('change', () => { const l = e.rel.value === 'liga'; $('#px-en-l', d).hidden = !l; $('#px-en-t', d).hidden = l; (l ? e.u : e.q).focus(); });
  alEnviar(d, async (x) => {
    if(x.rel === 'liga'){ if(!/^https?:\/\/[^\s]+\.[^\s]+/i.test(x.u)) return avisar('Pega una dirección que empiece con https://', { malo: true }); S.alm.parchar('tareas', t.id, { ligas: [...(tarea(t.id).ligas || []), { u: x.u, n: x.n.trim() }], actualizada: ahora() }); return cerrarModal(); }
    if(!elegido) return avisar('Elige la tarea de la lista.', { malo: true });
    const de = x.rel === 'bloqueada' ? tarea(elegido) : tarea(t.id), a = x.rel === 'bloqueada' ? t.id : elegido, tipo = x.rel === 'bloqueada' ? 'bloquea' : x.rel;
    if(!(de.enlaces || []).some((y) => y.a === a && y.t === tipo)) S.alm.parchar('tareas', de.id, { enlaces: [...(de.enlaces || []), { t: tipo, a }], actualizada: ahora() });
    cerrarModal(); avisar('Tareas enlazadas');
  });
}

/* ---------- ver una imagen en grande */
export function dlgVer(a, url, quien){
  modal(a.nombre, h`<div class="px-mo__c px-visor"><img src="${url}" alt="${a.nombre}"></div><footer class="px-mo__p"><span class="px-suave">${peso(a.peso)} · ${quien}</span><span class="px-hueco"></span><button type="button" class="px-b px-b--lleno" data-a="bajar-adjunto" data-id="${a.id}">${ico('bajar')}<span>Descargar</span></button></footer>`, { ancho: 1180 });
}

/* ---------- importar: CSV (el de Jira u otro) y respaldo JSON */
export function dlgImportar(){
  const d = modal('Importar', h`<div class="px-mo__c"><p>Trae tareas de un <b>CSV</b> (el que exporta Jira funciona tal cual, o uno de Excel con una columna «Título») o restaura un <b>respaldo</b> de Proyectos (.json).</p><label class="px-suelta" id="px-suelta">${ico('subir')}<b>Elige el archivo o suéltalo aquí</b><input type="file" id="px-archivo" accept=".csv,.json,text/csv,application/json"></label><div id="px-previa"></div></div>`, { ancho: 640 });
  const z = $('#px-suelta', d), abrir = async (f) => { if(!f) return; if(f.size > 12e6) return avisar('El archivo pesa más de 12 MB. Pártelo en dos.', { malo: true }); const t = await f.text(); /^\s*\{/.test(t) ? respaldo(t) : previa(t, f.name); };
  $('#px-archivo', d).onchange = (e) => abrir(e.target.files[0]);
  ['dragover', 'dragenter'].forEach((n) => z.addEventListener(n, (e) => { e.preventDefault(); z.classList.add('es-destino'); })); ['dragleave', 'drop'].forEach((n) => z.addEventListener(n, () => z.classList.remove('es-destino'))); z.addEventListener('drop', (e) => { e.preventDefault(); abrir(e.dataTransfer.files[0]); });

  function respaldo(txt){
    let j; try { j = JSON.parse(txt); } catch (_) { return avisar('El archivo está dañado.', { malo: true }); }
    if(j.app !== 'proyectos-2connecx' || !j.datos) return avisar('Ese archivo no es un respaldo de Proyectos.', { malo: true });
    const n = (c) => (j.datos[c] || []).filter((x) => x && /^[A-Za-z0-9_-]{1,64}$/.test(x.id)).length;
    pintar($('#px-previa', d), h`<div class="px-previa"><p>Respaldo del ${corta(j.fecha.slice(0, 10))}: <b>${plural(n('proyectos'), 'proyecto', 'proyectos')}</b>, <b>${plural(n('tareas'), 'tarea', 'tareas')}</b>${n('componentes') ? h`, <b>${plural(n('componentes'), 'componente', 'componentes')}</b>` : ''} y ${plural(n('comentarios'), 'comentario', 'comentarios')}. Lo que ya exista con el mismo folio interno se reemplaza por lo del respaldo.</p><button type="button" class="px-b px-b--lleno" id="px-ya"><span>Restaurar</span></button></div>`);
    $('#px-ya', d).onclick = async (e) => { e.currentTarget.disabled = true; for(const c of ['proyectos', 'personas', 'sprints', 'componentes', 'tareas', 'comentarios', 'filtros']) for(const x of j.datos[c] || []) if(x && /^[A-Za-z0-9_-]{1,64}$/.test(x.id)) S.alm.poner(c, x);
      let no = 0; for(const x of j.datos.adjuntos || []) if(x && /^[A-Za-z0-9_-]{8,64}$/.test(x.id)){ if(await S.arch.existe(x).catch(() => false)) S.alm.poner('adjuntos', x); else no++; }   // el respaldo trae la lista, no los archivos
      const p = j.datos.proyectos?.[0]; if(p) S.proy = p.id; await S.alm.esperar(60000); cerrarModal(); avisar(no ? `Respaldo restaurado, sin ${plural(no, 'archivo que ya no está', 'archivos que ya no están')}` : 'Respaldo restaurado'); };
  }
  function previa(txt, nombre){
    const { reng, sinUsar, error } = entender(leerCsv(txt)); if(error) return avisar(error, { malo: true }); if(!reng.length) return avisar('El archivo no trae tareas.', { malo: true });
    const pre = (reng.find((r) => r.clave)?.clave || '').split('-')[0], ya = proyectos().find((p) => p.clave === pre), est = [...new Set(reng.map((r) => r.estado).filter(Boolean))], quien = [...new Set(reng.flatMap((r) => [r.asignado, r.informador]).filter(Boolean))], nuevos = quien.filter((q) => !buscaPersona(q));
    pintar($('#px-previa', d), h`<form class="px-previa px-form"><p><b>${plural(reng.length, 'tarea', 'tareas')}</b> en «${nombre}»${est.length ? h`, con los estados ${est.slice(0, 6).join(', ')}` : ''}.</p><label>Ponerlas en<select name="a" class="px-campo">${pre && !ya ? h`<option value="nuevo">Un proyecto nuevo (${pre})</option>` : h`<option value="nuevo">Un proyecto nuevo</option>`}${proyectos().map((p) => op(p.id, ya?.id || (pre ? '' : S.proy), p.nombre))}</select></label>
      ${nuevos.length ? h`<p class="px-suave">Se agregan a Personas: ${nuevos.slice(0, 8).join(', ')}${nuevos.length > 8 ? ` y ${nuevos.length - 8} más` : ''}.</p>` : ''}${sinUsar.length ? h`<p class="px-suave">No se usan estas columnas: ${sinUsar.slice(0, 10).join(', ')}${sinUsar.length > 10 ? '…' : ''}.</p>` : ''}
      <div class="px-datos__c"><table class="px-tabla px-tabla--p"><thead><tr><th>Título</th><th>Tipo</th><th>Estado</th><th>Responsable</th><th>Vence</th></tr></thead><tbody>${reng.slice(0, 5).map((r) => h`<tr><td>${r.titulo}</td><td>${TIPOS[r.tipo].n}</td><td>${r.estado || 'Por hacer'}</td><td>${r.asignado}</td><td>${r.vence ? conReloj(r.vence, r.venceHora) : ''}</td></tr>`)}</tbody></table></div><button type="submit" class="px-b px-b--lleno"><span>Importar ${plural(reng.length, 'tarea', 'tareas')}</span></button></form>`);
    $('#px-previa form', d).onsubmit = async (e) => { e.preventDefault(); const b = $('[type=submit]', e.target); b.disabled = true; pintar(b, h`<span>Importando…</span>`); const n = await importar(reng, e.target.elements.a.value, pre, nombre); cerrarModal(); avisar(`${plural(n, 'tarea importada', 'tareas importadas')}`); };
  }
}
const buscaPersona = (n) => { const x = N(n); return personas(true).find((p) => N(p.nombre) === x || p.correo && N(p.correo) === x || p.correo && N(p.correo).split('@')[0] === x); };
async function importar(reng, a, pre, archivo){
  const usadas = [...S.alm.mem.proyectos.values()].map((p) => p.clave);
  const base = a === 'nuevo' ? crearProyecto({ nombre: pre || archivo.replace(/\.[^.]+$/, '').slice(0, 40) || 'Importado', clave: pre && !usadas.includes(pre) ? pre : sugerirClave(pre || archivo, usadas), color: COLORES[proyectos().length % COLORES.length], lider: S.yo, sprints: reng.some((r) => r.sprint) }) : proy(a);
  const id = {}; for(const n of new Set(reng.flatMap((r) => [r.asignado, r.informador]).filter(Boolean))) id[n] = buscaPersona(n)?.id || S.alm.poner('personas', { id: nuevoId('u'), nombre: n.includes('@') ? n.split('@')[0] : n, correo: n.includes('@') ? n : '' }).id;
  // estados: se usan los que coincidan por nombre; los que no, se vuelven columnas (en proyecto nuevo) o caen en su categoría
  const col = base.columnas.map((c) => ({ ...c })), est = {};
  for(const r of reng){ const e = r.estado || '', k = N(e); if(est[k]) continue; let c = col.find((x) => N(x.n) === k); if(!c && a === 'nuevo' && e && !['to do', 'in progress', 'done', 'in review'].includes(k)){ c = { id: nuevoId('k'), n: e.slice(0, 30), cat: r.cat, tope: 0 }; const u = col.map((x) => x.cat).lastIndexOf(r.cat); col.splice(u + 1, 0, c); } est[k] = c || (k === 'in review' ? col.find((x) => x.id === 'en-revision') : null) || col.find((x) => x.cat === r.cat) || col[0]; }
  if(col.length !== base.columnas.length) S.alm.parchar('proyectos', base.id, { columnas: col });
  const spr = {}; let o = 1; for(const n of new Set(reng.map((r) => r.sprint).filter(Boolean))) spr[n] = [...S.alm.mem.sprints.values()].find((s) => s.proyecto === base.id && s.nombre === n)?.id || S.alm.poner('sprints', { id: nuevoId('s'), proyecto: base.id, nombre: n.slice(0, 50), meta: '', estado: 'futuro', orden: o++ }).id;
  indexar(); const lista = tareasDe(base.id), max = lista.reduce((m, t) => Math.max(m, t.num || 0), 0), num = (r) => { const m = r.clave.match(/^([A-Z][A-Z0-9]*)-(\d+)$/i); return m && m[1].toUpperCase() === base.clave ? +m[2] : 0; }, tomados = new Set(lista.map((t) => t.num));
  const conserva = reng.map((r) => { const n = num(r); if(n && !tomados.has(n)){ tomados.add(n); return n; } return 0; }), faltan = conserva.filter((n) => !n).length, alto = Math.max(max, ...conserva);
  let sig = faltan ? await S.alm.numero(base.id, alto, faltan) : 0, ord = Math.max(0, ...lista.map((t) => t.orden || 0));
  const por = {}, mes = (d, hr) => { const x = deDia(d); x.setHours(hr); return x.toISOString(); }, ts = reng.map((r, i) => {
    const e = est[N(r.estado || '')], creada = r.creada ? mes(r.creada, 9) : ahora(), hechaEn = e.cat === 'hecho' ? (r.terminada ? mes(r.terminada, 18) : ahora()) : null, t = { id: nuevoId('t') + i.toString(36), proyecto: base.id, num: conserva[i] || sig++, tipo: r.tipo === 'subtarea' ? 'subtarea' : r.tipo, titulo: r.titulo.slice(0, 300), desc: r.desc, estado: e.id, prioridad: r.prioridad, etiquetas: r.etiquetas, orden: (ord += 1024), creada, actualizada: ahora(), historial: [{ f: creada, q: id[r.informador] || S.yo, c: 'creada' }, ...(hechaEn ? [{ f: hechaEn, q: id[r.asignado] || S.yo, c: 'estado', de: col[0].id, a: e.id }] : [])] };
    for(const [k, v] of Object.entries({ asignado: id[r.asignado], informador: id[r.informador] || S.yo, puntos: r.puntos, ...cuadrarFechas({}, { inicio: r.inicio, inicioHora: r.inicioHora, vence: r.vence, venceHora: r.venceHora }), sprint: r.tipo === 'epica' || r.tipo === 'subtarea' ? null : spr[r.sprint], terminada: hechaEn, empezada: e.cat !== 'pendiente' ? creada : null, origen: r.clave && conserva[i] === 0 ? r.clave : null, color: r.tipo === 'epica' ? COLORES[i % COLORES.length] : null })) if(v != null && v !== '') t[k] = v;
    if(r.clave) por[r.clave] = t; if(r.idViejo) por[r.idViejo] = t; return t;
  });
  ts.forEach((t, i) => { const m = reng[i].epica.map((x) => por[x]).find((x) => x && x !== t); if(t.tipo === 'subtarea'){ if(m && m.tipo !== 'subtarea') t.padre = m.id; else t.tipo = 'tarea'; } else if(m?.tipo === 'epica' && t.tipo !== 'epica') t.epica = m.id; });
  ts.forEach((t) => S.alm.poner('tareas', t));
  ts.forEach((t, i) => reng[i].comentarios.forEach((c, k) => { const m = /^(\d{1,2}\/\w{3}\/\d{2,4}[^;]*);([^;]*);([\s\S]*)$/.exec(c); S.alm.poner('comentarios', { id: nuevoId('c') + i.toString(36) + k, tarea: t.id, proyecto: base.id, quien: S.yo, fecha: t.creada, texto: m ? m[3] : c }); }));
  S.proy = base.id; S.vista = 'lista'; await S.alm.esperar(120000); return ts.length;
}

/* ---------- ayuda */
export const dlgAtajos = () => modal('Atajos del teclado', h`<div class="px-mo__c"><dl class="px-atajos">${[['C', 'Crear una tarea'], ['/', 'Buscar en todos los proyectos'], ['1 a 8', 'Cambiar de vista'], ['0', 'Para ti'], ['Mayús + ← →', 'Pasar la tarjeta elegida a la columna de al lado'], ['Mayús + ↑ ↓', 'Subirla o bajarla de lugar'], ['Ctrl + Enter', 'Guardar el comentario o la descripción'], ['Esc', 'Cerrar lo que esté abierto'], ['?', 'Ver esta lista']].map(([k, n]) => h`<div><dt><kbd>${k}</kbd></dt><dd>${n}</dd></div>`)}</dl></div>`, { ancho: 520 });
export const dlgConsulta = () => modal('Cómo se escribe una búsqueda', h`<div class="px-mo__c px-txt"><p>Se arma con <b>campo</b>, <b>comparación</b> y <b>valor</b>, y se une con <code>y</code>, <code>o</code>, <code>no</code> y paréntesis.</p><ul class="px-ejem">${['asignado = yo y categoría != hecho', 'prioridad >= alta y vence <= +7d', 'texto ~ "correo" o etiqueta = urgente', 'estado en ("En curso", "En revisión") ordenar por prioridad desc', 'asignado es vacío y creada >= -14d'].map((q) => h`<li><button type="button" class="px-liga" data-a="usar-filtro" data-q="${q}">${q}</button></li>`)}</ul><p><b>Campos:</b> estado, categoría (pendiente, curso, hecho), asignado, informador, prioridad, tipo, etiqueta, épica, sprint, puntos, vence, inicio, creada, actualizada, terminada, componente, texto, título, clave y proyecto.</p><p><b>Fechas:</b> <code>hoy()</code>, <code>-7d</code>, <code>+2s</code> (semanas), <code>finSemana()</code>, <code>finMes()</code> o <code>2026-12-31</code>. Con hora: <code>ahora()</code> o <code>"2026-12-31 15:30"</code>.</p><p class="px-suave">Si ya tienes búsquedas escritas en inglés, pégalas tal cual: <code>assignee = currentUser() AND status != Done ORDER BY due</code> también funciona.</p></div>`, { ancho: 640 });
export { insignia, iniciales, sprint, ENLACES };
