/* Proyectos 2ConnecX — ventanas del CMDB: agregar un componente, ligarlo con otros o con una tarea, y traer el inventario
   de un Excel (pegando las celdas o con un CSV). */
import { h, ico, $, pintar, avisar, sinAcentos } from './util.js';
import { plural } from './modelo.js';
import { S, proy, casa, comp, compsDe, claveC, tarea, claveT, personas, indexar, crearComps, cambiarC, cambiar, relacionar } from './estado.js';
import { CLASES, CAMPOS, ESTADOS, AMBIENTES, NIVELES, RELACIONES, CAPAS, nombreVence, datoClave, entenderInventario, esSecreto } from './cmdb-modelo.js';
import { modal, cerrarModal, pie, op, datos, gente, alEnviar } from './dialogos.js';
import { claseIco, porCapa } from './cmdb.js';
import { leerCsv } from './csv.js';

const porTipo = (l, act) => Object.entries(CLASES).map(([k, x]) => { const y = l.filter((c) => c.clase === k).sort(porCapa); return y.length ? h`<optgroup label="${x.nn}">${y.map((c) => op(c.id, act, c.nombre))}</optgroup>` : ''; });
export const opcionesComp = (l, act) => h`<option value="">Ninguno</option>${porTipo(l, act)}`;
/* lo que ya se escribió en otros componentes se ofrece para no teclearlo distinto cada vez («Red Hat», «RedHat»…) */
const DE_CAJON = { nube: ['AWS', 'Azure', 'Google Cloud', 'Oracle Cloud (OCI)', 'IBM Cloud'], frecuencia: ['Diario', 'Semanal', 'Mensual', 'Cada hora'], horario: ['24 x 7', 'Lunes a viernes, 9:00 a 18:00'] };
const sugiere = (k) => [...new Set([...compsDe().map((c) => c[k]).filter(Boolean), ...(DE_CAJON[k] || [])])].slice(0, 40);
const campo = (k, v, n = CAMPOS[k]) => { const s = ['ip', 'serie', 'host', 'url', 'contrato', 'instancia'].includes(k) ? [] : sugiere(k); return h`<label>${n}<input name="${k}" class="px-campo" maxlength="200" value="${v || ''}" autocomplete="off" spellcheck="false"${k === 'url' ? ' placeholder="https://…"' : ''}${s.length ? h` list="px-s-${k}"` : ''}>${s.length ? h`<datalist id="px-s-${k}">${s.map((x) => h`<option value="${x}"></option>`)}</datalist>` : ''}</label>`; };

/* ---------- agregar */
export function dlgComp(d0 = {}){
  const clase = d0.clase || S.cmdb.clase || 'servidor', K = CLASES[clase], l = compsDe(), p = casa();
  const d = modal('Agregar componente', h`<form class="px-form" autocomplete="off"><div class="px-mo__c">
    <div class="px-form__2"><label>Tipo<select name="clase" class="px-campo">${CAPAS.map((x, i) => h`<optgroup label="${x.n}">${Object.entries(CLASES).filter(([, y]) => y.capa === i).map(([k, y]) => op(k, clase, y.n))}</optgroup>`)}</select></label><label>Nombre<input name="nombre" class="px-campo" required maxlength="160" autofocus placeholder="${K.ej}" value="${d0.nombre || ''}"></label></div>
    <div class="px-form__3"><label>Estado<select name="estado" class="px-campo">${Object.entries(ESTADOS).filter(([k]) => k !== 'baja').map(([k, x]) => op(k, d0.estado || 'operacion', x.n))}</select></label><label>Ambiente<select name="ambiente" class="px-campo"><option value="">Sin decir</option>${Object.entries(AMBIENTES).map(([k, x]) => op(k, d0.ambiente ?? S.cmdb.ambiente, x))}</select></label><label>Criticidad<select name="nivel" class="px-campo"><option value="">Sin decir</option>${Object.entries(NIVELES).map(([k, x]) => op(k, d0.nivel, x.n))}</select></label></div>
    ${l.length ? h`<div class="px-form__2"><label>Corre en<select name="corre" class="px-campo">${opcionesComp(l.filter((c) => c.clase !== 'servicio' && c.estado !== 'baja'), d0.corre)}</select></label><label>Depende de<select name="usa" class="px-campo">${opcionesComp(l.filter((c) => c.estado !== 'baja'), d0.usa)}</select></label></div>` : ''}
    <fieldset class="px-form__3 px-form__k"><legend>Datos de ${K.n.toLowerCase()} <span class="px-suave">(lo que tengas a la mano)</span></legend>${K.campos.map((k) => campo(k, d0[k]))}</fieldset>
    <div class="px-form__2">${campo('ubicacion', d0.ubicacion, 'Ubicación')}${campo('proveedor', d0.proveedor, 'Proveedor')}<label>${nombreVence(clase)}<input type="date" name="vence" class="px-campo" value="${d0.vence || ''}"></label><label>Responsable<select name="dueno" class="px-campo">${gente(d0.dueno || '')}</select></label></div>
    <p class="px-suave">No pongas contraseñas: aquí las ve todo el equipo.</p></div>${pie('Agregar', h`<label class="px-check"><input type="checkbox" name="otra"${d0.otra ? ' checked' : ''}>Agregar otro después</label>`)}</form>`, { ancho: 700 });
  const f = alEnviar(d, async (x) => {
    if(!x.nombre.trim()) return;
    const { corre, usa, otra, ...n } = x, igual = compsDe().find((c) => sinAcentos(c.nombre) === sinAcentos(x.nombre.trim()) && c.clase === x.clase);
    if(igual && f.dataset.igual !== igual.id + x.nombre){ f.dataset.igual = igual.id + x.nombre; return avisar(`Ya hay uno que se llama así: ${claveC(igual)}. Si es otro, pica «Agregar» de nuevo.`, { malo: true }); }
    const [c] = await crearComps([{ ...n, relaciones: [corre && { t: 'corre', a: corre }, usa && usa !== corre && { t: 'usa', a: usa }].filter(Boolean) }], p);
    indexar(); avisar(`${claveC(c)} ${c.nombre} quedó registrado`);
    if(otra) dlgComp({ clase: x.clase, estado: x.estado, ambiente: x.ambiente, ubicacion: x.ubicacion, proveedor: x.proveedor, dueno: x.dueno, corre, usa, otra: true }); else { cerrarModal(); S.alAbrirComp?.(c.id); }
  });
  f.elements.clase.addEventListener('change', () => { const x = datos(f); dlgComp({ ...d0, ...x, otra: !!x.otra }); });
}

/* ---------- escoger componentes de una lista, uno o varios */
function selector(d, l, ya = new Set()){
  const sel = new Set(), q = $('[name=q]', d), caja = $('.px-elige', d);
  const dib = () => {
    const n = sinAcentos(q.value).split(/\s+/).filter(Boolean), v = l.filter((c) => !n.length || n.every((x) => sinAcentos(`${c.nombre} ${claveC(c)} ${CLASES[c.clase].n} ${datoClave(c)}`).includes(x))).sort((a, b) => sel.has(b.id) - sel.has(a.id) || porCapa(a, b));
    pintar(caja, v.length ? v.slice(0, 80).map((c) => h`<li data-k="${c.id}"><button type="button" class="px-opc" data-v="${c.id}" aria-pressed="${sel.has(c.id)}"${ya.has(c.id) ? ' disabled' : ''}><i class="px-opc__s">${ico('listo')}</i>${claseIco(c.clase, 'px-ci--s')}<span><b>${c.nombre}</b><small>${[CLASES[c.clase].n, datoClave(c)].filter(Boolean).join(' · ')}</small></span>${ya.has(c.id) ? h`<small class="px-suave">Ya está</small>` : ''}</button></li>`) : h`<li class="px-suave">No encontré ninguno.</li>`);
  };
  dib(); q.addEventListener('input', dib);
  q.addEventListener('keydown', (e) => { if(e.key === 'Enter' && q.value.trim()){ e.preventDefault(); const b = $('.px-opc:not(:disabled)', caja); if(b){ b.click(); q.value = ''; dib(); } } });
  caja.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if(!b) return; if(sel.has(b.dataset.v)) sel.delete(b.dataset.v); else sel.add(b.dataset.v); dib(); });
  return sel;
}
const buscador = h`<label>Componentes <span class="px-suave">(puedes elegir varios)</span><input name="q" class="px-campo" placeholder="Busca por nombre, tipo o IP" autofocus autocomplete="off"></label><ul class="px-elige px-elige--c"></ul>`;

export function dlgRel(c){
  const l = compsDe(proy(c.proyecto)).filter((x) => x.id !== c.id); if(!l.length) return avisar('Todavía no hay otro componente con quien ligarlo.', {});
  const PRIMERO = { servicio: 'usa:0', aplicacion: 'corre:0', basedatos: 'corre:0', middleware: 'corre:0', virtual: 'corre:0', cluster: 'parte:1', respaldo: 'respalda:0', licencia: 'cubre:0', servidor: 'conecta:0', almacenamiento: 'usa:1', red: 'conecta:0' };
  const d = modal(`Ligar ${c.nombre}`, h`<form class="px-form" autocomplete="off"><div class="px-mo__c"><label>${c.nombre}<select name="rel" class="px-campo">${Object.entries(RELACIONES).flatMap(([t, n]) => (t === 'conecta' ? [[`${t}:0`, 'está conectado a']] : [[`${t}:0`, { corre: 'corre en', usa: 'depende de', parte: 'es parte de', respalda: 'respalda a', cubre: 'cubre a' }[t]], [`${t}:1`, { corre: 'aloja a (ahí corren)', usa: 'es necesario para', parte: 'se compone de', respalda: 'está respaldado por', cubre: 'está cubierto por' }[t]]])).map(([v, n]) => op(v, PRIMERO[c.clase] || 'corre:0', n))}</select></label>${buscador}</div>${pie('Ligar')}</form>`, { ancho: 560 });
  const sel = selector(d, l);
  alEnviar(d, async (x) => { if(!sel.size) return avisar('Elige al menos un componente de la lista.', { malo: true }); const [t, dir] = x.rel.split(':'), r = relacionar(c, t, +dir, [...sel]); cerrarModal(); avisar(r.n ? `${c.nombre} quedó ligado` : 'Ya estaban ligados así', r.n ? { deshacer: r.regresa } : {}); });
}
/* ligar componentes a una tarea */
export function dlgLigar(t){
  const l = compsDe(proy(t.proyecto)); if(!l.length) return dlgComp();
  const d = modal(`Componentes de ${claveT(t)}`, h`<form class="px-form" autocomplete="off"><div class="px-mo__c">${buscador}</div>${pie('Ligar')}</form>`, { ancho: 560 }), sel = selector(d, l.filter((c) => c.estado !== 'baja'), new Set(t.componentes || []));
  alEnviar(d, async () => { if(!sel.size) return avisar('Elige al menos un componente de la lista.', { malo: true }); cambiar(t, { componentes: [...(tarea(t.id).componentes || []), ...sel] }); cerrarModal(); });
}
export function dlgExtra(c){
  const ya = [...new Set(compsDe(proy(c.proyecto)).flatMap((x) => (x.extras || []).map((y) => y.n)))];
  const d = modal('Agregar otro dato', h`<form class="px-form" autocomplete="off"><div class="px-mo__c"><div class="px-form__2"><label>Qué es<input name="n" class="px-campo" required maxlength="60" list="px-ex-l" autofocus placeholder="Número de inventario"><datalist id="px-ex-l">${ya.map((x) => h`<option value="${x}"></option>`)}</datalist></label><label>Valor<input name="v" class="px-campo" required maxlength="300"></label></div></div>${pie('Agregar')}</form>`, { ancho: 520 });
  alEnviar(d, async (x) => { const n = x.n.trim(), v = x.v.trim(); if(!n || !v) return; if(esSecreto(n)) return avisar('Aquí no se guardan contraseñas: las vería todo el equipo.', { malo: true }); const l = comp(c.id).extras || []; cambiarC(c, { extras: [...l.filter((y) => sinAcentos(y.n) !== sinAcentos(n)), { n, v }] }); cerrarModal(); });
}

/* ---------- traer el inventario */
export function dlgInventario(){
  const p = casa(); let R = null;
  const d = modal('Traer componentes de Excel', h`<div class="px-mo__c px-form"><ol class="px-pasos"><li>En Excel selecciona la tabla con todo y encabezados, y cópiala.</li><li>Pégala aquí abajo.</li></ol><label class="px-oculto" for="px-pega">Celdas copiadas de Excel</label><textarea id="px-pega" class="px-campo px-pega" rows="4" placeholder="Pega aquí" spellcheck="false" autofocus></textarea>
    <p class="px-suave">Con que traiga una columna «Nombre» basta. También entiende Tipo, Estado, Ambiente, Criticidad, Marca, Modelo, Serie, IP, Sistema operativo, Vence, Corre en, Depende de y otras. ¿Lo tienes en un archivo? <label class="px-liga px-archivo-l">Elige un CSV<input type="file" id="px-inv-f" accept=".csv,.txt,text/csv"></label></p><div id="px-previa"></div></div>`, { ancho: 720 });
  const t = $('#px-pega', d), lee = (txt) => {
    if(!txt.trim()){ R = null; return pintar($('#px-previa', d), ''); }
    if(/^PK\u0003\u0004/.test(txt)) return pintar($('#px-previa', d), h`<p class="px-aviso-i">${ico('alerta')}Ese es un archivo de Excel. Ábrelo, copia la tabla y pégala aquí.</p>`);
    R = entenderInventario(leerCsv(txt)); previa();
  };
  t.addEventListener('input', () => lee(t.value));
  $('#px-inv-f', d).onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; if(f.size > 6e6) return avisar('El archivo pesa más de 6 MB. Pártelo en dos.', { malo: true }); const b = new Uint8Array(await f.arrayBuffer()); let x; try { x = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (_) { x = new TextDecoder('windows-1252').decode(b); } t.value = ''; lee(x); };   // Excel en español suele guardar el CSV sin UTF-8
  const cual = (r) => { const l = compsDe(), n = sinAcentos(r.nombre); return l.find((c) => r.folio && claveC(c) === r.folio.toUpperCase()) || (r.serie && l.find((c) => c.serie && sinAcentos(c.serie) === sinAcentos(r.serie))) || l.find((c) => sinAcentos(c.nombre) === n && (!r.clase || c.clase === r.clase)) || null; };
  function previa(){
    const z = $('#px-previa', d); if(R.error) return pintar(z, h`<p class="px-aviso-i">${ico('alerta')}${R.error}</p>`); if(!R.reng.length) return pintar(z, h`<p class="px-aviso-i">${ico('alerta')}Sólo vienen los encabezados. Copia también los renglones.</p>`);
    const ya = R.reng.filter(cual).length, nuevos = R.reng.length - ya;
    pintar(z, h`<form class="px-previa px-form"><p><b>${plural(R.reng.length, 'componente', 'componentes')}</b>: ${[nuevos && plural(nuevos, 'nuevo', 'nuevos'), ya && `${ya} que ya ${ya === 1 ? 'está' : 'están'} y se ${ya === 1 ? 'actualiza' : 'actualizan'}`].filter(Boolean).join(' y ')}.</p>
      ${R.secretas.length ? h`<p class="px-aviso-i">${ico('alerta')}<span>No se ${R.secretas.length === 1 ? 'trae la columna' : 'traen las columnas'} «${R.secretas.join('», «')}»: aquí no se guardan contraseñas.</span></p>` : ''}${R.sobran.length ? h`<p class="px-suave">Quedan como datos extra: ${R.sobran.slice(0, 10).join(', ')}${R.sobran.length > 10 ? '…' : ''}.</p>` : ''}
      ${R.sinTipo ? h`<label>${R.sinTipo === R.reng.length ? 'Qué son' : `${plural(R.sinTipo, 'no dice', 'no dicen')} de qué tipo ${R.sinTipo === 1 ? 'es. Ponerlo' : 'son. Ponerlos'} como`}<select name="clase" class="px-campo">${Object.entries(CLASES).map(([k, x]) => op(k, R.sinTipo === R.reng.length ? 'servidor' : 'otro', x.n))}</select></label>` : ''}
      <div class="px-datos__c"><table class="px-tabla px-tabla--p"><thead><tr><th>Nombre</th><th>Tipo</th><th>Ambiente</th><th>Dato</th><th>Vence</th></tr></thead><tbody>${R.reng.slice(0, 5).map((r) => h`<tr><td>${r.nombre}</td><td>${CLASES[r.clase]?.n || '?'}</td><td>${AMBIENTES[r.ambiente] || ''}</td><td>${datoClave(r)}</td><td>${r.vence || ''}</td></tr>`)}</tbody></table></div><button type="submit" class="px-b px-b--lleno"><span>Traer ${plural(R.reng.length, 'componente', 'componentes')}</span></button></form>`);
    $('form', z).onsubmit = async (e) => { e.preventDefault(); const b = $('[type=submit]', e.target); if(b.disabled) return; b.disabled = true; pintar(b, h`<span>Trayendo…</span>`); const cl = e.target.elements.clase?.value; try { const r = await traer(R.reng, cl); cerrarModal(); S.vista = 'cmdb'; S.alAbrirComp?.(null); avisar(`${[r.nuevos && plural(r.nuevos, 'componente nuevo', 'componentes nuevos'), r.cambios && plural(r.cambios, 'actualizado', 'actualizados')].filter(Boolean).join(' y ') || 'No había nada que cambiar'}${r.perdidas.length ? `. No encontré con quién ligar: ${r.perdidas.slice(0, 3).join(', ')}${r.perdidas.length > 3 ? '…' : ''}` : ''}`, { malo: !!r.perdidas.length }); } catch (x) { console.error(x); b.disabled = false; pintar(b, h`<span>Intentar otra vez</span>`); avisar('No se pudo traer. Revisa tu conexión.', { malo: true }); } };
  }
  async function traer(reng, cl){
    const quien = (n) => { const x = sinAcentos(n); return personas(true).find((q) => [q.nombre, q.correo].some((y) => y && sinAcentos(y) === x))?.id; };
    const limpio = (r) => { const { folio, rel, dueno, extras, ...x } = r, q = dueno && quien(dueno), e = dueno && !q ? [...extras, { n: 'Responsable', v: dueno }] : extras; return { ...Object.fromEntries(Object.entries(x).filter(([, v]) => v != null && v !== '')), clase: x.clase || null, ...(q ? { dueno: q } : {}), extras: e }; };
    const de = reng.map(cual), nuevos = reng.map((r, i) => (de[i] ? null : i)).filter((i) => i != null); let cambios = 0;
    reng.forEach((r, i) => { if(!de[i]) return; const { extras, clase, ...x } = limpio(r), c = comp(de[i].id), l = c.extras || [], y = [...l.filter((a) => !extras.some((b) => sinAcentos(b.n) === sinAcentos(a.n))), ...extras], igual = JSON.stringify(y.slice().sort((a, b) => (a.n < b.n ? -1 : 1))) === JSON.stringify(l.slice().sort((a, b) => (a.n < b.n ? -1 : 1))); if(cambiarC(c, { ...x, ...(clase ? { clase } : {}), ...(igual ? {} : { extras: y }) })) cambios++; });   // lo que venga vacío no borra lo que ya había
    const cs = await crearComps(nuevos.map((i) => { const x = limpio(reng[i]); return { ...x, clase: x.clase || cl || 'otro' }; }), p); cs.forEach((c, k) => { de[nuevos[k]] = c; });
    indexar(); const por = new Map(); for(const c of [...compsDe(), ...de]) for(const k of [sinAcentos(c.nombre), sinAcentos(claveC(c)), c.host && sinAcentos(c.host)]) if(k && !por.has(k)) por.set(k, c.id);
    const perdidas = new Set(); reng.forEach((r, i) => r.rel.forEach(({ t, n }) => (por.has(sinAcentos(n)) ? [n] : n.split(',').map((x) => x.trim()).filter(Boolean)).forEach((x) => { const a = por.get(sinAcentos(x)); if(a) relacionar(comp(de[i].id), t, 0, [a]); else perdidas.add(x); })));
    await S.alm.esperar(120000); return { nuevos: cs.length, cambios, perdidas: [...perdidas] };
  }
}
