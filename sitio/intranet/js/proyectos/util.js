/* Proyectos 2ConnecX — utilidades de pantalla: plantilla que escapa sola, repintado que conserva el foco y el
   scroll, menús y avisos. Sin librerías. */
export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ---------- plantilla segura
   h`<b>${x}</b>` escapa todo lo que se interpola. Lo que escriben los demás (títulos, comentarios, nombres) llega de
   una base compartida: aquí no hay forma de olvidar escaparlo. Sólo pasa sin escapar lo que ya salió de h``. */
class Html { constructor(s){ this.s = s; } toString(){ return this.s; } }
const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => MAPA[c]);
const trozo = (v) => v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(trozo).join('') : esc(v);
/* dentro de un atributo (aria-pressed="${si}") un sí/no se escribe; fuera, un sí/no no pinta nada (${hay && h`…`}) */
export const h = (t, ...v) => new Html(t.map((s, i) => s + (i < v.length ? (typeof v[i] === 'boolean' && s.endsWith('="') ? String(v[i]) : trozo(v[i])) : '')).join(''));
export const crudo = (s) => new Html(s);

/* ---------- repintado
   Compara lo que hay con lo nuevo y sólo toca lo que cambió. Así, cuando llega un cambio de otra persona, no se
   pierde lo que estás escribiendo ni en dónde ibas. data-k identifica renglones y tarjetas que se pueden mover. */
const clave = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') : null);
export function pintar(raiz, html){
  const t = document.createElement('template');
  t.innerHTML = trozo(html);
  const foco = document.activeElement, dentro = foco && raiz.contains(foco);
  const sel = dentro && 'selectionStart' in foco && foco.type !== 'checkbox' ? safeSel(foco) : null;
  hijos(raiz, t.content);
  if(dentro && document.activeElement !== foco && raiz.contains(foco)){
    foco.focus({ preventScroll: true });
    if(sel) try { foco.setSelectionRange(sel[0], sel[1]); } catch (_) {}
  }
}
const safeSel = (el) => { try { return el.selectionStart == null ? null : [el.selectionStart, el.selectionEnd]; } catch (_) { return null; } };
function hijos(a, b){
  const con = new Map();
  for(let n = a.firstChild; n; n = n.nextSibling){ const k = clave(n); if(k) con.set(k, n); }
  let act = a.firstChild;
  for(const n of [...b.childNodes]){
    const k = clave(n);
    let par = null;
    if(k){ par = con.get(k) || null; if(par && par.nodeName !== n.nodeName) par = null; }
    else if(act && !clave(act) && act.nodeType === n.nodeType && act.nodeName === n.nodeName) par = act;
    if(par){
      if(k) con.delete(k);
      if(par === act) act = act.nextSibling; else a.insertBefore(par, act);
      igualar(par, n);
    } else a.insertBefore(n, act);
  }
  while(act){ const s = act.nextSibling; act.remove(); act = s; }
}
function igualar(a, b){
  if(a.nodeType !== 1){ if(a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for(const { name } of [...a.attributes]) if(!b.hasAttribute(name) && !(name === 'open' && a.nodeName === 'DETAILS')) a.removeAttribute(name);
  for(const { name, value } of [...b.attributes]) if(a.getAttribute(name) !== value) a.setAttribute(name, value);
  const foco = a === document.activeElement;
  if(a.nodeName === 'INPUT'){
    if(a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked');
    else if(!foco && a.value !== (b.getAttribute('value') || '')) a.value = b.getAttribute('value') || '';
    return;
  }
  if(a.nodeName === 'TEXTAREA'){ if(!foco && a.value !== b.textContent) a.value = b.textContent; return; }
  hijos(a, b);
  if(a.nodeName === 'SELECT' && !foco){
    const o = [...a.options].find((x) => x.hasAttribute('selected'));
    if(o && a.value !== o.value) a.value = o.value;
  }
}

/* ---------- iconos: un trazo parejo de 24×24, definidos una sola vez como <symbol> */
const TRAZOS = {
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  puntos: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  abajo: '<path d="M7 10l5 5 5-5"/>',
  derecha: '<path d="M10 7l5 5-5 5"/>',
  izquierda: '<path d="M14 7l-5 5 5 5"/>',
  arriba: '<path d="M7 14l5-5 5 5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  resumen: '<rect x="4" y="4" width="7" height="9" rx="1.6"/><rect x="13" y="4" width="7" height="5" rx="1.6"/><rect x="13" y="11" width="7" height="9" rx="1.6"/><rect x="4" y="15" width="7" height="5" rx="1.6"/>',
  tablero: '<rect x="4" y="4" width="4.6" height="16" rx="1.4"/><rect x="9.8" y="4" width="4.6" height="10" rx="1.4"/><rect x="15.6" y="4" width="4.6" height="13" rx="1.4"/>',
  backlog: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
  lista: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M10 10v9"/>',
  crono: '<path d="M4 6h9M8 12h10M12 18h8"/><path d="M4 3v18" opacity=".5"/>',
  calendario: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  grafica: '<path d="M4 4v16h16"/><path d="M8 15l3.5-4 3 2.5L20 7"/>',
  persona: '<circle cx="12" cy="8.5" r="3.7"/><path d="M5 20c.6-4 3.4-6 7-6s6.400 2 7 6"/>',
  personas: '<circle cx="9" cy="9" r="3.3"/><path d="M3 19.500c.5-3.500 2.900-5.300 6-5.300s5.500 1.800 6 5.300"/><path d="M15.500 6a3.200 3.200 0 010 6M17.500 14.600c2 .6 3.200 2.200 3.500 4.900"/>',
  bandeja: '<path d="M4 13l2.500-7.500h11L20 13v5.500H4z"/><path d="M4 13h4.500l1.200 2.500h4.600l1.200-2.500H20"/>',
  etiqueta: '<path d="M4 4.500h7.500l8.500 8.500-7 7L4.500 11.500z"/><circle cx="8.400" cy="8.400" r="1.200"/>',
  reloj: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>',
  enlace: '<path d="M10 14a4 4 0 005.700 0l3-3A4 4 0 0013 5.300l-1.200 1.200"/><path d="M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1.200-1.200"/>',
  comentario: '<path d="M4.500 5h15v11h-8.500L6.500 20v-4h-2z"/>',
  subtarea: '<path d="M6 4v11a2 2 0 002 2h4"/><path d="M6 8h6"/><rect x="13" y="5.500" width="6" height="5" rx="1.200"/><rect x="13" y="14.500" width="6" height="5" rx="1.200"/>',
  clip: '<path d="M19.500 11.300l-7.600 7.600a4.600 4.600 0 01-6.500-6.500l7.900-7.900a3.100 3.100 0 014.400 4.400l-7.900 7.900a1.550 1.550 0 01-2.200-2.200l7.100-7.100"/>',
  papelera: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"/>',
  lapiz: '<path d="M5 19l.8-3.800L16 5l3 3L8.800 18.200z"/><path d="M13.800 7.200l3 3"/>',
  copiar: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500V5.500a1 1 0 00-1-1h-9a1 1 0 00-1 1v9a1 1 0 001 1h3"/>',
  bajar: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',
  subir: '<path d="M12 16V5M7.500 9L12 4.500 16.500 9M5 20h14"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  ayuda: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.500a2.400 2.400 0 114 1.900c-.9.700-1.700 1.200-1.700 2.300M12 16.800h.01"/>',
  rayo: '<path d="M13 3L5.500 13.500H11L10 21l8-11h-5.500z"/>',
  listo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  alerta: '<path d="M12 4l8.500 15h-17z"/><path d="M12 10v4M12 16.500h.01"/>',
  nube: '<path d="M7 18a4 4 0 01-.4-8A5.500 5.500 0 0117.200 9 4.500 4.500 0 0117 18z"/>',
  tomar: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="2.600"/>',
  deshacer: '<path d="M8 5L4 9l4 4"/><path d="M4 9h9.500a5.500 5.500 0 010 11H9"/>',
  meta: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/>',
  bandera: '<path d="M6 21V4.500M6 5h11l-2.500 4L17 13H6"/>',
  ojo: '<path d="M3 12c2.500-4.300 5.500-6.500 9-6.500s6.500 2.200 9 6.500c-2.500 4.300-5.500 6.500-9 6.500S5.500 16.300 3 12z"/><circle cx="12" cy="12" r="2.700"/>',
  filtro: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  cmdb: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  mapa: '<rect x="9" y="3.5" width="6" height="5" rx="1.2"/><rect x="3.5" y="15.5" width="6" height="5" rx="1.2"/><rect x="14.5" y="15.5" width="6" height="5" rx="1.2"/><path d="M12 8.5V12M6.500 15.500V12h11v3.500"/>',
  /* un dibujo por tipo de componente */
  'c-servicio': '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.600 2.400 3.700 5 3.700 8s-1.100 5.600-3.700 8c-2.600-2.400-3.700-5-3.700-8s1.100-5.600 3.700-8z"/>',
  'c-aplicacion': '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.500 9.500h17M6.500 7.300h.01M9 7.300h.01"/>',
  'c-basedatos': '<ellipse cx="12" cy="6.500" rx="7" ry="2.700"/><path d="M5 6.500v11c0 1.500 3.100 2.700 7 2.700s7-1.200 7-2.700v-11M5 12c0 1.500 3.100 2.700 7 2.700s7-1.200 7-2.700"/>',
  'c-middleware': '<path d="M4 8.500h15.500L16 5M20 15.500H4.500L8 19"/>',
  'c-cluster': '<circle cx="12" cy="6.500" r="2.800"/><circle cx="6" cy="16.500" r="2.800"/><circle cx="18" cy="16.500" r="2.800"/><path d="M10.600 9l-3.200 5M13.400 9l3.200 5M8.800 16.500h6.400"/>',
  'c-virtual': '<path d="M12 3.500l7.500 4.200v8.600L12 20.500l-7.500-4.200V7.700z"/><path d="M4.500 7.700L12 12l7.500-4.300M12 12v8.500"/>',
  'c-nube': '<path d="M7 18a4 4 0 01-.4-8A5.500 5.500 0 0117.200 9 4.500 4.500 0 0117 18z"/>',
  'c-servidor': '<rect x="4" y="4" width="16" height="7" rx="1.800"/><rect x="4" y="13" width="16" height="7" rx="1.800"/><path d="M7.500 7.500h.01M7.500 16.500h.01M12 7.500h4.500M12 16.500h4.500"/>',
  'c-almacenamiento': '<path d="M4 14.500L7 5.500h10l3 9"/><rect x="4" y="14" width="16" height="5.500" rx="1.600"/><path d="M7.500 16.800h.01M10.500 16.800h.01"/>',
  'c-respaldo': '<path d="M4.500 4.500v4.200h4.200"/><path d="M4.800 8.700A8 8 0 114 12.500"/><path d="M12 8v4.300l2.800 1.700"/>',
  'c-red': '<path d="M12 3.500l7 2.700v5.300c0 4.300-2.800 7.300-7 9-4.200-1.700-7-4.700-7-9V6.200z"/><path d="M9 12l2.200 2.200L15.300 10"/>',
  'c-licencia': '<path d="M6 3.500h8.500l4 4v13H6z"/><path d="M14 3.500V8h4.500M9 12.500h6M9 16h4"/>',
  'c-equipo': '<rect x="5" y="5" width="14" height="10" rx="1.600"/><path d="M3 19h18"/>',
  'c-otro': '<path d="M12 3.500l7.400 4.250v8.500L12 20.500l-7.400-4.250v-8.500z"/><circle cx="12" cy="12" r="2.500"/>',
};
/* tipo de tarea: un cuadrito de color con su dibujo. Se distinguen por la forma, no sólo por el color. */
const TIPO = {
  epica: '<path d="M7 17V6.500h7.500l-1.800 2.700 1.800 2.700H7"/>',
  historia: '<path d="M7 7.500h10v7h-5.500L8.500 17.500v-3H7z"/>',
  tarea: '<path d="M7 12.400l3.400 3.400L17 8.800"/>',
  error: '<path d="M9 10a3 3 0 016 0v4a3 3 0 01-6 0zM9.700 7.600L8.200 6M14.300 7.600L15.800 6M9 11H6.500M15 11h2.500M9 14.500l-2.200 1.300M15 14.500l2.200 1.300"/>',
  subtarea: '<path d="M8 6.500v7a2 2 0 002 2h2M14 13.300h3v4.400h-3zM8 9.500h6"/>',
};
export const sprite = () => crudo(`<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${
  Object.entries(TRAZOS).map(([k, d]) => `<symbol id="pxi-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</symbol>`).join('')}${
  Object.entries(TIPO).map(([k, d]) => `<symbol id="pxt-${k}" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor"/><g fill="none" stroke="var(--px-sobre)" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${d}</g></symbol>`).join('')}</defs></svg>`);
export const ico = (n, clase = '') => h`<svg class="px-i ${clase}" aria-hidden="true" focusable="false"><use href="#pxi-${n}"/></svg>`;

/* ---------- menú flotante: responsable, estado, prioridad, «Mover a…». En celular sale desde abajo. */
let abierto = null;
export function cerrarMenu(regresar = true){
  if(!abierto) return;
  const { caja, ancla, fuera } = abierto; abierto = null;
  document.removeEventListener('pointerdown', fuera, true);
  caja.remove(); ancla.setAttribute('aria-expanded', 'false');
  if(regresar && ancla.isConnected) ancla.focus({ preventScroll: true });
}
export const hayMenu = () => !!abierto;
/* opciones: [{ v, t, i, act, peligro, sep, nota }]. t e i pueden venir de h``. */
export function menu(ancla, opciones, alElegir, { titulo = '', buscar = opciones.length > 9 } = {}){
  if(abierto && abierto.ancla === ancla){ cerrarMenu(); return; }
  cerrarMenu(false);
  const caja = document.createElement('div');
  caja.className = 'px-menu'; caja.setAttribute('role', 'menu'); if(titulo) caja.setAttribute('aria-label', titulo);
  const lista = (q = '') => {
    const n = sinAcentos(q);
    const v = opciones.filter((o) => !n || (o.sep ? false : sinAcentos(String(o.b || o.t).replace(/<[^>]+>/g, '')).includes(n)));
    return v.length ? v.map((o) => o.sep ? h`<div class="px-menu__sep" role="separator">${o.t || ''}</div>`
      : h`<button type="button" role="menuitem" class="px-menu__op${o.peligro ? ' es-peligro' : ''}" data-v="${opciones.indexOf(o)}">${o.i || ''}<span>${o.t}${o.nota ? h`<small>${o.nota}</small>` : ''}</span>${o.act ? ico('listo', 'px-menu__si') : ''}</button>`)
      : h`<p class="px-menu__nada">No hay coincidencias.</p>`;
  };
  pintar(caja, h`${titulo ? h`<p class="px-menu__t">${titulo}</p>` : ''}${buscar ? h`<input class="px-campo px-menu__q" type="search" placeholder="Buscar" aria-label="Buscar en la lista" autocomplete="off">` : ''}<div class="px-menu__l">${lista()}</div>`);
  const anfitrion = ancla.closest('dialog') || $('.px') || document.body;   // dentro de un diálogo modal tiene que colgar de él
  anfitrion.appendChild(caja);
  colocar(caja, ancla);
  const fuera = (e) => { if(!caja.contains(e.target) && !ancla.contains(e.target)) cerrarMenu(false); };
  document.addEventListener('pointerdown', fuera, true);
  abierto = { caja, ancla, fuera };
  ancla.setAttribute('aria-expanded', 'true');
  const ops = () => $$('.px-menu__op', caja);
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('.px-menu__op'); if(!b) return;
    const o = opciones[+b.dataset.v]; cerrarMenu(); alElegir(o.v, o);
  });
  caja.addEventListener('keydown', (e) => {
    const l = ops(), i = l.indexOf(document.activeElement);
    if(e.key === 'Escape' || e.key === 'Tab'){ e.preventDefault(); e.stopPropagation(); cerrarMenu(); }
    else if(e.key === 'ArrowDown'){ e.preventDefault(); (l[i + 1] || l[0])?.focus(); }
    else if(e.key === 'ArrowUp'){ e.preventDefault(); (l[i - 1] || l[l.length - 1])?.focus(); }
    else if(e.key === 'Enter' && e.target.classList.contains('px-menu__q')){ e.preventDefault(); l[0]?.click(); }
  });
  const q = $('.px-menu__q', caja);
  if(q) q.addEventListener('input', () => { pintar($('.px-menu__l', caja), h`${lista(q.value)}`); });
  if(q && matchMedia('(hover: hover)').matches) q.focus(); else (ops().find((b) => $('.px-menu__si', b)) || ops()[0])?.focus({ preventScroll: true });
}
function colocar(caja, ancla){
  if(matchMedia('(max-width: 640px)').matches){ caja.classList.add('es-hoja'); return; }
  const r = ancla.getBoundingClientRect(), w = caja.offsetWidth, alto = caja.offsetHeight, m = 8;
  const x = Math.max(m, Math.min(r.left, innerWidth - w - m));
  const y = r.bottom + 6 + alto > innerHeight - m && r.top - 6 - alto > m ? r.top - 6 - alto : Math.max(m, Math.min(r.bottom + 6, innerHeight - alto - m));
  caja.style.left = `${x}px`; caja.style.top = `${y}px`;
}

/* ---------- aviso corto abajo, con «Deshacer» cuando aplica */
/* con una ventana abierta, todo lo de afuera queda inactivo: el aviso se muda adentro para que «Deshacer» se pueda picar */
export const recolocarAvisos = () => { const c = $('#px-avisos'), casa = $$('dialog[open]').pop() || $('.px'); if(c && c.parentNode !== casa) casa.appendChild(c); return c; };
let tAviso = 0;
export function avisar(texto, { deshacer, malo } = {}){
  const c = recolocarAvisos(); if(!c) return;
  clearTimeout(tAviso);
  pintar(c, h`<div class="px-aviso${malo ? ' es-malo' : ''}">${ico(malo ? 'alerta' : 'listo')}<span>${texto}</span>${deshacer ? h`<button type="button" class="px-aviso__b">Deshacer</button>` : ''}</div>`);
  const b = $('.px-aviso__b', c);
  if(b) b.onclick = () => { pintar(c, ''); deshacer(); };
  tAviso = setTimeout(() => pintar(c, ''), malo ? 7000 : 5000);
}

export const sinAcentos = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export async function copiar(txt){
  try { await navigator.clipboard.writeText(txt); return true; }
  catch (_) {
    const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0';
    ($('dialog[open]') || document.body).appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} t.remove(); return ok;
  }
}
