// Íconos duotono propios (estilo de la referencia de Cosmos): una figura sólida azul y otra menta
// translúcida encima, con degradado. Cada símbolo usa las clases .ia (base) y .ib (capa) para que
// el CSS anime las dos capas por separado al pasar el cursor.
// Se insertan en línea (no con <use>) para que el CSS pueda mover las dos capas al pasar el cursor.
const PARTES = {};
const S = (id, base, capa) => { PARTES[id] = `<g class="ia">${base}</g><g class="ib">${capa}</g>`; return id; };

export const ICONOS = [
  S('personas', '<circle cx="18" cy="15" r="7"/><path d="M5 40c0-8 6-14 13-14s13 6 13 14z"/>', '<circle cx="31" cy="18" r="6"/><path d="M21 41c0-7 5-12 10-12s12 5 12 12z"/>'),
  S('negocios', '<rect x="7" y="26" width="7" height="15" rx="2"/><rect x="18" y="18" width="7" height="23" rx="2"/><rect x="29" y="22" width="7" height="19" rx="2"/>', '<path d="M6 22 L18 12 L27 17 L42 6 L42 14 L27 25 L18 20 L9 27z"/>'),
  S('nube', '<path d="M14 38a10 10 0 0 1-1-20 13 13 0 0 1 25 3 8.5 8.5 0 0 1-1 17z"/>', '<circle cx="33" cy="15" r="9"/>'),
  S('ia', '<rect x="9" y="9" width="30" height="30" rx="8"/>', '<path d="M24 6 L28 20 L42 24 L28 28 L24 42 L20 28 L6 24 L20 20z"/>'),
  S('rayo', '<path d="M27 4 L9 27 H22 L19 44 L39 18 H26z"/>', '<circle cx="31" cy="31" r="11"/>'),
  S('infinito', '<path d="M13 15c5 0 8 5 11 9-3 4-6 9-11 9a9 9 0 0 1 0-18z"/>', '<path d="M35 15c-5 0-8 5-11 9 3 4 6 9 11 9a9 9 0 0 0 0-18z"/>'),
  S('red', '<circle cx="11" cy="12" r="6"/><circle cx="37" cy="12" r="6"/><circle cx="24" cy="38" r="6"/><path d="M11 12 L37 12 L24 38z" fill="none" stroke-width="3" stroke="currentColor"/>', '<circle cx="24" cy="21" r="9"/>'),
  S('servidores', '<rect x="7" y="6" width="34" height="11" rx="3"/><rect x="7" y="19" width="34" height="11" rx="3"/><rect x="7" y="32" width="34" height="11" rx="3"/>', '<rect x="18" y="12" width="26" height="24" rx="4"/>'),
  S('contenedores', '<path d="M24 4 L41 13 L41 33 L24 43 L7 33 L7 13z"/>', '<path d="M24 22 L41 13 L41 33 L24 43z"/>'),
  S('almacen', '<ellipse cx="24" cy="12" rx="16" ry="6"/><path d="M8 12v24c0 3 7 6 16 6s16-3 16-6V12c0 3-7 6-16 6S8 15 8 12z"/>', '<ellipse cx="24" cy="26" rx="16" ry="6"/>'),
  S('respaldo', '<path d="M24 6a18 18 0 1 1-17 12l6 2a12 12 0 1 0 11-8v6L13 9 24 0z"/>', '<path d="M16 25 L22 31 L33 19 L37 23 L22 38 L12 29z"/>'),
  S('basedatos', '<rect x="8" y="6" width="32" height="10" rx="5"/><rect x="8" y="19" width="32" height="10" rx="5"/><rect x="8" y="32" width="32" height="10" rx="5"/>', '<circle cx="36" cy="36" r="9"/>'),
  S('terminal', '<rect x="5" y="8" width="38" height="32" rx="5"/>', '<path d="M12 18 L20 24 L12 30 L12 26 L15 24 L12 22z"/><rect x="22" y="28" width="13" height="4" rx="2"/>'),
  S('web', '<circle cx="22" cy="24" r="17"/>', '<rect x="20" y="18" width="24" height="20" rx="4"/>'),
  S('p2v', '<rect x="5" y="9" width="24" height="24" rx="4"/>', '<rect x="19" y="17" width="24" height="24" rx="4"/>'),
  S('v2v', '<rect x="5" y="14" width="22" height="22" rx="11"/>', '<rect x="21" y="14" width="22" height="22" rx="11"/>'),
  S('sitio', '<path d="M24 4a13 13 0 0 1 13 13c0 10-13 23-13 23S11 27 11 17A13 13 0 0 1 24 4z"/>', '<ellipse cx="24" cy="40" rx="16" ry="5"/>'),
  S('subir', '<path d="M14 38a10 10 0 0 1-1-20 13 13 0 0 1 25 3 8.5 8.5 0 0 1-1 17z"/>', '<path d="M24 14 L34 25 H28 V42 H20 V25 H14z"/>'),
  S('actualizar', '<ellipse cx="20" cy="12" rx="13" ry="5"/><path d="M7 12v24c0 3 6 5 13 5s13-2 13-5V12c0 3-6 5-13 5S7 15 7 12z"/>', '<path d="M36 10 L45 21 H40 V34 H32 V21 H27z"/>'),
  S('capas', '<path d="M24 6 L44 17 L24 28 L4 17z"/>', '<path d="M24 20 L44 31 L24 42 L4 31z"/>'),
  S('video', '<rect x="4" y="12" width="28" height="24" rx="6"/>', '<path d="M27 24 L44 13 V35z"/>'),
  S('telefono', '<path d="M8 8h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H16l-8 7v-7a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z"/>', '<path d="M22 18h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-2v7l-8-7h-8a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4z"/>'),
  S('escudo', '<path d="M24 4 L40 10 V22c0 10-7 18-16 22C15 40 8 32 8 22V10z"/>', '<path d="M15 23 L21 29 L34 16 L38 20 L21 37 L11 27z"/>'),
  S('enlace', '<circle cx="18" cy="24" r="13"/>', '<circle cx="30" cy="24" r="13"/>'),
  S('estrella', '<path d="M24 4 L29 18 L44 18 L32 27 L37 42 L24 33 L11 42 L16 27 L4 18 L19 18z"/>', '<circle cx="24" cy="25" r="10"/>'),
  S('hoja', '<path d="M40 6C20 6 8 16 8 30c0 5 2 9 4 12 2-10 8-18 18-22-8 6-13 13-14 22 3 1 6 2 9 2 14 0 15-20 15-38z"/>', '<circle cx="15" cy="36" r="9"/>'),
  S('mensaje', '<path d="M24 5c11 0 19 7 19 17s-8 17-19 17c-3 0-6-1-8-2l-9 3 3-8c-2-3-4-6-4-10 0-10 8-17 18-17z"/>', '<circle cx="34" cy="14" r="9"/>'),
];

export const DEFS = `<defs>
  <linearGradient id="g-capa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--menta);stop-opacity:1"/><stop offset="1" style="stop-color:var(--cian);stop-opacity:.5"/></linearGradient>
  <linearGradient id="g-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--azul)"/><stop offset="1" style="stop-color:var(--indigo)"/></linearGradient>
</defs>`;

export const sprite = () => `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${DEFS}</svg>`;
export const icono = (id, clase = '') => { if(!PARTES[id]) throw new Error('ícono ' + id); return `<svg class="ico ${clase}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${PARTES[id]}</svg>`; };
export const iconoEn = (id, x, y, tam) => `<svg class="ico" x="${x}" y="${y}" width="${tam}" height="${tam}" viewBox="0 0 48 48">${PARTES[id]}</svg>`;
