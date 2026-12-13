/* Plantillas de presentación de 2ConnecX (oscura y clara) con el estilo del kickoff de OpenShift.
   Presentación estructurada: un tema con la paleta de la marca y diseños base (portada, contenido, divisor),
   así que cambiar un color o una tipografía en el tema cambia todo el archivo.
   Uso: node armar.js <carpeta de salida>   (necesita pptxgenjs, react-icons, react, react-dom y sharp) */
const path = require('path');
const fs = require('fs');
const pptxgen = require('pptxgenjs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const sharp = require('sharp');
const lu = require('react-icons/lu');
const { applyTheme } = require(process.env.APPLY_THEME);

const SALIDA = process.argv[2] || '.';
const MARCA = path.join(__dirname, '..', '..', 'sitio');
const W = 13.333, H = 7.5, M = 0.42;   // lienzo 16:9 y margen lateral (como el kickoff)

/* ------------------------------------------------------------------ paletas */
const VARIANTES = {
  oscura: {
    nombre: 'Oscura',
    hex: { bg: '070B14', texto: 'F2F5F9', tarjeta: '0C1423', suave: '9AABC2', cian: '27C4E5', menta: '39DDB2', azul: '3D6BFF', indigo: '5146E5', borde: '1C2A40', tenue: '5F7089', pista: '16233A' },
    // mapa del tema: en la oscura el fondo es dk1 y el texto lt1
    tema: { dk1: '070B14', lt1: 'F2F5F9', dk2: '0C1423', lt2: '9AABC2' },
    rol: { fondo: 'text1', texto: 'background1', tarjeta: 'text2', suave: 'background2' },
  },
  clara: {
    nombre: 'Clara',
    hex: { bg: 'FFFFFF', texto: '0B1426', tarjeta: 'F3F6FB', suave: '4A5A72', cian: '0B7FA0', menta: '0C7A5E', azul: '2B55E6', indigo: '4338CA', borde: 'D6DFEB', tenue: '7A889D', pista: 'E1E8F2' },
    tema: { dk1: '0B1426', lt1: 'FFFFFF', dk2: '4A5A72', lt2: 'F3F6FB' },
    rol: { fondo: 'background1', texto: 'text1', tarjeta: 'background2', suave: 'text2' },
  },
};

/* ------------------------------------------------------------------ imágenes: iconos, línea superior, ilustración */
async function png(svg, ancho){ return 'image/png;base64,' + (await sharp(Buffer.from(svg)).resize({ width: ancho }).png().toBuffer()).toString('base64'); }
function svgIcono(nombre, color, tam = 256){
  return renderToStaticMarkup(React.createElement(lu[nombre], { size: tam, color: '#' + color, strokeWidth: 1.6 }));
}
const cacheIco = new Map();
async function icono(nombre, color){
  const k = nombre + color;
  if(!cacheIco.has(k)) cacheIco.set(k, await png(svgIcono(nombre, color), 256));
  return cacheIco.get(k);
}
async function lineaSuperior(v){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="8"><defs><linearGradient id="g"><stop offset="0" stop-color="#${v.hex.azul}"/><stop offset=".55" stop-color="#${v.hex.cian}"/><stop offset="1" stop-color="#${v.hex.menta}"/></linearGradient></defs><rect width="2000" height="8" fill="url(#g)"/></svg>`;
  return png(svg, 2000);
}
function iconoEnSvg(nombre, color, x, y, tam){
  const inner = svgIcono(nombre, color, 24).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<g transform="translate(${x - tam / 2} ${y - tam / 2}) scale(${tam / 24})" fill="none" stroke="#${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
}
/* ilustración de la portada: órbitas, hexágono con tres cubos y nodos de servicio unidos por circuitos */
async function ilustracion(v, conNodos = true){
  const { cian, menta, azul, indigo, bg } = v.hex;
  const cx = 700, cy = 600, a = (al) => al.toFixed(2);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1250" height="1200" viewBox="0 0 1250 1200"><defs>
<radialGradient id="f" cx="${cx}" cy="${cy}" r="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="m"><rect width="1250" height="1200" fill="url(#f)"/></mask></defs>`;
  // retícula de plano
  s += `<g mask="url(#m)" stroke="#${cian}" stroke-opacity="${a(v === VARIANTES.clara ? .16 : .10)}" stroke-width="1">`;
  for(let x = 0; x <= 1250; x += 62) s += `<line x1="${x}" y1="0" x2="${x}" y2="1200"/>`;
  for(let y = 0; y <= 1200; y += 62) s += `<line x1="0" y1="${y}" x2="1250" y2="${y}"/>`;
  s += '</g>';
  // órbitas
  [[230, .35], [340, .22], [460, .16], [600, .12]].forEach(([r, o]) => { s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#${cian}" stroke-opacity="${o}" stroke-width="2"/>`; });
  s += `<circle cx="${cx}" cy="${cy}" r="600" fill="none" stroke="#${cian}" stroke-opacity=".7" stroke-width="5" stroke-dasharray="420 3400" transform="rotate(-150 ${cx} ${cy})"/>`;
  // hexágonos
  const hex = (r) => Array.from({ length: 6 }, (_, k) => { const t = Math.PI / 3 * k + Math.PI / 6; return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`; }).join(' ');
  s += `<polygon points="${hex(215)}" fill="none" stroke="#${cian}" stroke-opacity=".18" stroke-width="2"/><polygon points="${hex(185)}" fill="#${cian}" fill-opacity=".03" stroke="#${cian}" stroke-opacity=".55" stroke-width="2.5"/>`;
  // cubos isométricos
  const cubo = (x, y, t) => {
    const h = t * .58;
    const arriba = `${x},${y - h} ${x + t},${y} ${x},${y + h} ${x - t},${y}`;
    const izq = `${x - t},${y} ${x},${y + h} ${x},${y + h + t * 1.05} ${x - t},${y + t * 1.05}`;
    const der = `${x + t},${y} ${x},${y + h} ${x},${y + h + t * 1.05} ${x + t},${y + t * 1.05}`;
    return `<polygon points="${izq}" fill="#${azul}" fill-opacity=".22" stroke="#${cian}" stroke-width="2.5" stroke-linejoin="round"/><polygon points="${der}" fill="#${indigo}" fill-opacity=".26" stroke="#${cian}" stroke-width="2.5" stroke-linejoin="round"/><polygon points="${arriba}" fill="#${cian}" fill-opacity=".14" stroke="#${cian}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x}" cy="${y + h}" r="4" fill="#${cian}"/>`;
  };
  s += cubo(cx, cy - 130, 82) + cubo(cx - 86, cy + 10, 76) + cubo(cx + 86, cy + 10, 76);
  if(conNodos){
    // nodos de servicio con su circuito hacia el centro
    const nodos = [[420, 330, 'LuHardDriveUpload', `M420 382 V${cy - 40} H${cx - 170}`], [900, 230, 'LuShieldCheck', `M900 282 V${cy - 110}`], [1180, 560, 'LuServer', `M1128 560 H${cx + 185}`],
      [330, 600, 'LuLayers', `M382 600 H${cx - 186}`], [470, 900, 'LuHeadphones', `M470 848 V${cy + 120} H${cx - 120}`], [1000, 900, 'LuBookOpen', `M1000 848 V${cy + 150} H${cx + 120}`]];
    nodos.forEach(([x, y, ic, d]) => {
      s += `<path d="${d}" fill="none" stroke="#${cian}" stroke-opacity=".5" stroke-width="2"/>`;
      s += `<circle cx="${x}" cy="${y}" r="68" fill="none" stroke="#${cian}" stroke-opacity=".18" stroke-width="2"/><circle cx="${x}" cy="${y}" r="52" fill="#${bg}" stroke="#${cian}" stroke-opacity=".7" stroke-width="2.5"/>`;
      s += iconoEnSvg(ic, cian, x, y, 52);
    });
    [[560, 420], [880, 420], [cx - 186, 600], [cx + 185, 560], [560, 760], [880, 780]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="5" fill="#${cian}"/>`; });
    [[300, 200], [1120, 170], [250, 900], [1180, 1050], [700, 1150]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="6" fill="#${menta}" fill-opacity=".7"/>`; });
  }
  s += '</svg>';
  return png(s, 1500);
}
async function logo(v){
  // el logo tiene letras claras: en la clara se oscurecen sólo las partes blancas para que se lean sobre blanco
  const base = sharp(path.join(MARCA, 'assets/brand/2cx-header.webp')).trim();
  if(v === VARIANTES.oscura) return 'image/png;base64,' + (await base.png().toBuffer()).toString('base64');
  const { data, info } = await base.raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  for(let i = 0; i < data.length; i += 4){
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if(r > 170 && g > 170 && b > 170 && Math.max(r, g, b) - Math.min(r, g, b) < 40){ const k = 1 - (r + g + b) / 765; data[i] = 0x0b + k * 40; data[i + 1] = 0x14 + k * 40; data[i + 2] = 0x26 + k * 40; }
  }
  return 'image/png;base64,' + (await sharp(data, { raw: info }).png().toBuffer()).toString('base64');
}

/* ------------------------------------------------------------------ presentación */
async function construir(clave){
  const v = VARIANTES[clave], X = v.hex;
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.author = '2ConnecX'; pres.company = '2ConnecX'; pres.title = `Plantilla 2ConnecX · ${v.nombre}`;
  const THEME = { name: `2ConnecX ${v.nombre}`, headFontFace: 'Unbounded', bodyFontFace: 'Manrope',
    colors: { ...v.tema, accent1: X.cian, accent2: X.menta, accent3: X.azul, accent4: X.indigo, accent5: X.borde, accent6: X.tenue, hlink: X.cian, folHlink: X.menta } };
  pres.theme = { headFontFace: 'Unbounded', bodyFontFace: 'Manrope' };
  const C = pres.SchemeColor;
  const R = { fondo: C[v.rol.fondo], texto: C[v.rol.texto], tarjeta: C[v.rol.tarjeta], suave: C[v.rol.suave], cian: C.accent1, menta: C.accent2, azul: C.accent3, indigo: C.accent4, borde: C.accent5, tenue: C.accent6 };
  const MONO = 'JetBrains Mono';

  const linea = await lineaSuperior(v), arte = await ilustracion(v), arteChica = await ilustracion(v, false), marca = await logo(v);
  const LOGO_R = 1011 / 370;

  /* diseños base */
  const comunes = [{ image: { data: linea, x: 0, y: 0, w: W, h: 0.04 } }];
  const pie = [
    { line: { x: M, y: 6.98, w: W - 2 * M, h: 0, line: { color: X.borde, width: 0.75 } } },
    { text: { text: '2ConnecX · Connecting people. Empowering business.', options: { x: M, y: 7.04, w: 7, h: 0.25, fontSize: 8, color: R.suave, margin: 0 } } },
  ];
  pres.defineSlideMaster({
    title: 'PORTADA', background: { color: X.bg },
    objects: [...comunes, { image: { data: arte, x: 5.55, y: 0, w: 7.79, h: 7.48 } }, { image: { data: marca, x: M, y: 0.42, w: 0.62 * LOGO_R, h: 0.62 } },
      { text: { text: 'Connecting people. Empowering business.', options: { x: M, y: 6.72, w: 5, h: 0.3, fontSize: 11, color: R.suave, margin: 0 } } },
      { text: { text: '2connecx.com', options: { x: W - M - 3, y: 6.72, w: 3, h: 0.3, fontFace: MONO, fontSize: 10, color: R.cian, align: 'right', margin: 0 } } },
      { placeholder: { options: { name: 'kicker', type: 'body', align: 'left', x: M, y: 1.42, w: 5.2, h: 0.3, fontFace: MONO, fontSize: 10, color: R.cian, charSpacing: 1.5, margin: 0 }, text: 'TECNOLOGÍA / PERSONAS / NEGOCIO' } },
      { placeholder: { options: { name: 'title', type: 'title', align: 'left', x: M, y: 1.95, w: 5.6, h: 2.6, fontFace: 'Unbounded', fontSize: 46, bold: true, color: R.texto, valign: 'top', lineSpacingMultiple: 0.95, margin: 0 }, text: 'Título' } },
      { placeholder: { options: { name: 'subtitulo', type: 'body', align: 'left', x: M, y: 4.62, w: 5.2, h: 0.45, fontSize: 20, color: R.texto, margin: 0 }, text: 'Subtítulo' } },
      { placeholder: { options: { name: 'fecha', type: 'body', align: 'left', x: M, y: 5.12, w: 5.2, h: 0.35, fontSize: 13, color: R.suave, margin: 0 }, text: 'Fecha' } }],
  });
  pres.defineSlideMaster({
    title: 'CONTENIDO', background: { color: X.bg },
    objects: [...comunes, ...pie, { image: { data: marca, x: W - M - 0.44 * LOGO_R, y: 0.24, w: 0.44 * LOGO_R, h: 0.44 } },
      { placeholder: { options: { name: 'kicker', type: 'body', align: 'left', x: M, y: 0.32, w: 7, h: 0.25, fontFace: MONO, fontSize: 9, color: R.cian, charSpacing: 1.2, margin: 0 }, text: 'NOMBRE DE LA PRESENTACIÓN' } },
      { placeholder: { options: { name: 'title', type: 'title', align: 'left', x: M, y: 0.66, w: 10.2, h: 0.62, fontFace: 'Unbounded', fontSize: 28, bold: true, color: R.texto, valign: 'middle', margin: 0 }, text: 'Título de la lámina' } },
      { placeholder: { options: { name: 'body', type: 'body', align: 'left', x: M, y: 1.3, w: 10.2, h: 0.36, fontSize: 13, color: R.suave, margin: 0 }, text: 'Subtítulo de la lámina' } }],
    slideNumber: { x: W - M - 1.2, y: 7.03, w: 1.2, h: 0.25, fontFace: MONO, fontSize: 9, color: X.suave, align: 'right', margin: 0 },
  });
  pres.defineSlideMaster({
    title: 'DIVISOR', background: { color: X.bg },
    objects: [...comunes, ...pie, { image: { data: arteChica, x: 6.4, y: 0.2, w: 7.3, h: 7.0 } }, { image: { data: marca, x: M, y: 0.42, w: 0.5 * LOGO_R, h: 0.5 } },
      { placeholder: { options: { name: 'title', type: 'title', align: 'left', x: M, y: 3.3, w: 6.6, h: 1.4, fontFace: 'Unbounded', fontSize: 36, bold: true, color: R.texto, valign: 'top', margin: 0 }, text: 'Título de la sección' } },
      { placeholder: { options: { name: 'body', type: 'body', align: 'left', x: M, y: 4.85, w: 5.8, h: 0.9, fontSize: 15, color: R.suave, valign: 'top', margin: 0 }, text: 'Descripción de la sección' } }],
    slideNumber: { x: W - M - 1.2, y: 7.03, w: 1.2, h: 0.25, fontFace: MONO, fontSize: 9, color: X.suave, align: 'right', margin: 0 },
  });

  /* piezas */
  const tarjeta = (s, x, y, w, h, nombre, opts = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.14, fill: { color: opts.fill || R.tarjeta }, line: { color: opts.borde || R.borde, width: 0.75 }, objectName: nombre });
  const txt = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, color: R.texto, fontSize: 13, ...o });
  const ico = async (s, nombre, x, y, tam, color, objName) => s.addImage({ data: await icono(nombre, color), x, y, w: tam, h: tam, objectName: objName, altText: '' });
  const losa = async (s, nombre, x, y, tam = 0.62) => { tarjeta(s, x, y, tam, tam, 'Losa ' + nombre, { fill: R.fondo }); await ico(s, nombre, x + tam * 0.21, y + tam * 0.21, tam * 0.58, X.cian, 'Icono ' + nombre); };
  const nueva = (master, seccion, kicker = 'NOMBRE DE LA PRESENTACIÓN') => { const s = pres.addSlide({ masterName: master, sectionTitle: seccion }); if(master === 'CONTENIDO') s.addText(kicker, { placeholder: 'kicker' }); return s; };

  /* 1. portada */
  pres.addSection({ title: 'Apertura' });
  let s = pres.addSlide({ masterName: 'PORTADA', sectionTitle: 'Apertura' });
  s.addText('TECNOLOGÍA / PERSONAS / NEGOCIO', { placeholder: 'kicker' });
  s.addText([{ text: 'Título', options: { fontSize: 54, breakLine: true } }, { text: 'de la', options: { fontSize: 36, breakLine: true } }, { text: 'presentación', options: { fontSize: 36, color: R.menta } }], { placeholder: 'title' });
  s.addText('Subtítulo o tipo de reunión', { placeholder: 'subtitulo' });
  s.addText('Mes 2027 – Mes 2027', { placeholder: 'fecha' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.68, w: 2.7, h: 0.42, rectRadius: 0.21, fill: { color: R.tarjeta }, line: { color: R.borde, width: 0.75 }, objectName: 'Dato clave' });
  txt(s, 'DATO CLAVE DEL PROYECTO', { x: M + 0.2, y: 5.68, w: 2.4, h: 0.42, fontFace: MONO, fontSize: 9, color: R.texto, valign: 'middle', charSpacing: 1 });
  s.addNotes('Portada. Cambia el título (tres renglones: el último va en color), el subtítulo, las fechas y el dato clave. La ilustración, el logo y el pie son parte del diseño base.');

  /* 2. agenda */
  s = nueva('CONTENIDO', 'Apertura');
  s.addText('Agenda', { placeholder: 'title' }); s.addText('Temas de la reunión', { placeholder: 'body' });
  const agenda = ['Equipo', 'Alcance del servicio', 'Modelo de soporte', 'Flujo de atención', 'Servicios y horas', 'Desglose de actividades', 'Siguientes pasos', 'Anexo: catálogo por unidad', 'Anexo: asignación de esfuerzo', 'Preguntas'];
  agenda.forEach((t, k) => {
    const col = k < 5 ? 0 : 1, fila = k % 5, x = M + col * 6.28, y = 1.95 + fila * 0.86;
    txt(s, String(k + 1).padStart(2, '0'), { x, y, w: 0.6, h: 0.5, fontFace: MONO, fontSize: 13, color: R.cian, valign: 'middle' });
    txt(s, t, { x: x + 0.66, y, w: 4.6, h: 0.5, fontSize: 15, valign: 'middle' });
    txt(s, String(k + 3).padStart(2, '0'), { x: x + 5.2, y, w: 0.6, h: 0.5, fontFace: MONO, fontSize: 11, color: R.suave, align: 'right', valign: 'middle' });
    s.addShape(pres.shapes.LINE, { x, y: y + 0.66, w: 5.82, h: 0, line: { color: X.borde, width: 0.75 } });
  });
  s.addNotes('Agenda. Hasta diez temas en dos columnas; el número de la derecha es la lámina donde empieza cada tema.');

  /* 3. equipo */
  pres.addSection({ title: 'Equipo y alcance' });
  s = nueva('CONTENIDO', 'Equipo y alcance');
  s.addText('Equipo del servicio', { placeholder: 'title' }); s.addText('Estructura de colaboración', { placeholder: 'body' });
  tarjeta(s, 4.45, 1.95, 4.4, 0.98, 'Líder', { fill: R.tarjeta, borde: R.cian });
  await ico(s, 'LuUser', 4.72, 2.2, 0.48, X.cian, 'Icono líder');
  txt(s, 'Christopher Chan', { x: 5.38, y: 2.08, w: 3.3, h: 0.42, fontSize: 19 });
  txt(s, 'CEO · Líder del servicio', { x: 5.38, y: 2.48, w: 3.3, h: 0.3, fontSize: 12, color: R.cian });
  s.addShape(pres.shapes.LINE, { x: 6.65, y: 2.93, w: 0, h: 0.34, line: { color: X.borde, width: 1 } });
  s.addShape(pres.shapes.LINE, { x: 1.86, y: 3.27, w: 9.6, h: 0, line: { color: X.borde, width: 1 } });
  const miembros = [['Enrique Sandoval', 'CTO · Virtualización', 'LuServer'], ['Maurice Valdés', 'Especialista OpenShift', 'LuLayers'], ['Gabriel Rosales', 'Especialista OpenShift', 'LuLayers'], ['Eduardo Rosales', 'Respaldos y almacenamiento', 'LuShieldCheck']];
  for(const [k, [n, p, ic]] of miembros.entries()){
    const x = M + k * 3.18, cxm = x + 1.44;
    s.addShape(pres.shapes.LINE, { x: cxm, y: 3.27, w: 0, h: 0.34, line: { color: X.borde, width: 1 } });
    tarjeta(s, x, 3.61, 2.88, 1.62, 'Integrante ' + (k + 1));
    await ico(s, ic, x + 0.26, 3.84, 0.42, X.cian, 'Icono ' + n);
    txt(s, n, { x: x + 0.26, y: 4.36, w: 2.45, h: 0.36, fontSize: 15 });
    txt(s, p, { x: x + 0.26, y: 4.74, w: 2.45, h: 0.32, fontSize: 11, color: R.suave });
  }
  [['800 horas', 'Bolsa total del servicio'], ['12 meses', 'Enero – diciembre 2027'], ['67 h / mes', 'Promedio planeado']].forEach(([n, l], k) => {
    txt(s, n, { x: M + k * 4.2, y: 5.55, w: 4, h: 0.62, fontFace: 'Unbounded', fontSize: 30, bold: true, color: R.menta });
    txt(s, l, { x: M + k * 4.2, y: 6.2, w: 4, h: 0.3, fontSize: 12, color: R.suave });
  });
  s.addNotes('Equipo. Una tarjeta de líder y hasta cuatro integrantes; si son menos, borra la tarjeta completa y su línea. Abajo, tres cifras del servicio.');

  /* 4. alcance */
  s = nueva('CONTENIDO', 'Equipo y alcance');
  s.addText('Alcance del servicio', { placeholder: 'title' }); s.addText('Soporte técnico remoto, bajo demanda', { placeholder: 'body' });
  const alcance = [['LuHardDriveUpload', 'Actualizaciones', 'Planeación técnica, revisión de compatibilidad y acompañamiento en la ventana.'], ['LuShieldCheck', 'Seguridad', 'Políticas de contenedores, permisos y revisión de roles y accesos.'],
    ['LuHeadphones', 'Atención de casos', 'Ayuda paso a paso para abrir, documentar y dar seguimiento a casos con el fabricante.'], ['LuServer', 'Máquinas virtuales', 'Creación y diagnóstico de máquinas virtuales de alta complejidad.'],
    ['LuLayers', 'Componentes de la plataforma', 'Configuración, recursos, cuotas y políticas de protección y recuperación.'], ['LuBookOpen', 'Transferencia de conocimiento', 'Sesiones guiadas para el equipo: operación, diagnóstico y herramientas.']];
  for(const [k, [ic, t, d]] of alcance.entries()){
    const x = M + (k % 2) * 6.28, y = 1.95 + Math.floor(k / 2) * 1.36;
    await losa(s, ic, x, y);
    txt(s, t, { x: x + 0.88, y: y - 0.02, w: 5.1, h: 0.4, fontSize: 17 });
    txt(s, d, { x: x + 0.88, y: y + 0.4, w: 5.1, h: 0.62, fontSize: 12, color: R.suave, valign: 'top' });
  }
  tarjeta(s, M, 6.1, W - 2 * M, 0.58, 'Horario');
  await ico(s, 'LuClock', M + 0.22, 6.22, 0.34, X.cian, 'Icono horario');
  txt(s, 'Horario: lunes a viernes, 10:00 a 18:00 · Atención remota', { x: M + 0.72, y: 6.1, w: 10, h: 0.58, fontSize: 13, valign: 'middle' });
  s.addNotes('Alcance. Seis bloques de icono, título y descripción de dos renglones. La barra de abajo sirve para una condición general (horario, modalidad).');

  /* 5. métricas */
  pres.addSection({ title: 'Modelo de servicio' });
  s = nueva('CONTENIDO', 'Modelo de servicio');
  s.addText('Modelo de soporte', { placeholder: 'title' }); s.addText('Servicio remoto coordinado por el líder de proyecto', { placeholder: 'body' });
  const kpis = [['LuClock', '4 h', 'Tiempo máximo de respuesta', 'El equipo responde para confirmar la solicitud y acordar los siguientes pasos.'], ['LuHeadphones', '8/5', 'Horario de servicio', 'Lunes a viernes de 10:00 a 18:00: ocho horas al día, cinco días a la semana.'], ['LuMonitorDot', 'Mensual', 'Reporte de avance', 'Actividades realizadas, horas consumidas y guías generadas en el mes.']];
  for(const [k, [ic, n, l, d]] of kpis.entries()){
    const x = M + k * 4.2;
    tarjeta(s, x, 1.95, 3.95, 2.95, 'Indicador ' + (k + 1));
    await ico(s, ic, x + 0.3, 2.22, 0.46, X.cian, 'Icono ' + l);
    txt(s, n, { x: x + 0.3, y: 2.86, w: 3.4, h: 0.72, fontFace: 'Unbounded', fontSize: 34, bold: true, color: R.menta });
    txt(s, l, { x: x + 0.3, y: 3.62, w: 3.4, h: 0.36, fontSize: 15 });
    txt(s, d, { x: x + 0.3, y: 4.02, w: 3.4, h: 0.72, fontSize: 11.5, color: R.suave, valign: 'top' });
  }
  txt(s, 'Entregables mensuales', { x: M, y: 5.22, w: 6, h: 0.42, fontSize: 18 });
  txt(s, 'ANTES DEL DÍA 10 DE CADA MES', { x: W - M - 4, y: 5.22, w: 4, h: 0.42, fontFace: MONO, fontSize: 9, color: R.cian, align: 'right', valign: 'middle' });
  for(const [k, t] of ['Detalle de actividades realizadas', 'Tablero de consumo de horas', 'Guías y referencias de capacitación'].entries()){
    await ico(s, 'LuCheck', M + k * 4.2, 5.86, 0.3, X.menta, 'Palomita ' + (k + 1));
    txt(s, t, { x: M + k * 4.2 + 0.42, y: 5.8, w: 3.6, h: 0.42, fontSize: 13, valign: 'middle' });
  }
  s.addNotes('Métricas. Tres cifras grandes en tarjetas y una fila de entregables con palomitas.');

  /* 6. flujo */
  s = nueva('CONTENIDO', 'Modelo de servicio');
  s.addText('Flujo de atención', { placeholder: 'title' }); s.addText('Respuesta inicial y coordinación del servicio', { placeholder: 'body' });
  const pasos = [['LuUser', 'Cliente', 'Envía la solicitud a la mesa de servicio con el detalle y la evidencia disponible.'], ['LuNetwork', 'Mesa de servicio', 'Recibe la solicitud y la canaliza al equipo de soporte.'], ['LuHeadphones', 'Equipo de soporte', 'Da la respuesta inicial y coordina la atención con la mesa de servicio.']];
  for(const [k, [ic, t, d]] of pasos.entries()){
    const x = M + k * 4.3;
    tarjeta(s, x, 1.98, 3.62, 2.36, 'Paso ' + (k + 1));
    await losa(s, ic, x + 0.28, 2.24, 0.58);
    txt(s, t, { x: x + 0.28, y: 3.0, w: 3.1, h: 0.42, fontSize: 17 });
    txt(s, d, { x: x + 0.28, y: 3.44, w: 3.1, h: 0.75, fontSize: 12, color: R.suave, valign: 'top' });
    if(k < 2) await ico(s, 'LuArrowRight', x + 3.74, 2.98, 0.44, X.cian, 'Flecha ' + (k + 1));
  }
  tarjeta(s, M, 4.66, W - 2 * M, 1.62, 'Compromiso');
  txt(s, '4 h máximo', { x: M + 0.32, y: 4.86, w: 4.4, h: 0.7, fontFace: 'Unbounded', fontSize: 30, bold: true, color: R.menta });
  txt(s, 'RESPUESTA INICIAL', { x: M + 0.32, y: 5.6, w: 4, h: 0.3, fontFace: MONO, fontSize: 9, color: R.cian, charSpacing: 1 });
  txt(s, 'Se mide desde que la mesa de servicio recibe la solicitud, dentro del horario: lunes a viernes de 10:00 a 18:00.', { x: 5.6, y: 4.86, w: 6.9, h: 1.2, fontSize: 14, valign: 'middle' });
  s.addNotes('Flujo. Tres pasos con flechas y una tarjeta de compromiso abajo. Para cuatro pasos, achica las tarjetas a 2.9" de ancho.');

  /* 7. matriz de horas */
  s = nueva('CONTENIDO', 'Modelo de servicio');
  s.addText('Servicios y horas', { placeholder: 'title' }); s.addText('Estimación inicial del equipo de soporte', { placeholder: 'body' });
  const matriz = [['LuHardDriveUpload', 'Actualizaciones', 120], ['LuHeadphones', 'Atención de casos', 90], ['LuLayers', 'Configuración de componentes', 160], ['LuShieldCheck', 'Seguridad y control de acceso', 140], ['LuServer', 'Máquinas virtuales', 240], ['LuBookOpen', 'Transferencia de conocimiento', 50]];
  const total = matriz.reduce((a, [, , h]) => a + h, 0), maxh = Math.max(...matriz.map(([, , h]) => h));
  [['SERVICIO', M, 'left'], ['ASIGNACIÓN', 6.9, 'left'], ['HORAS', 10.05, 'right'], ['%', 11.6, 'right']].forEach(([t, x, al]) => txt(s, t, { x: al === 'right' ? x - 0.9 : x, y: 1.86, w: 0.9 + (al === 'left' ? 2 : 0), h: 0.28, fontFace: MONO, fontSize: 9, color: R.suave, align: al, charSpacing: 1 }));
  for(const [k, [ic, t, h]] of matriz.entries()){
    const y = 2.2 + k * 0.6;
    await ico(s, ic, M, y + 0.12, 0.34, X.cian, 'Icono ' + t);
    txt(s, t, { x: M + 0.52, y, w: 6.3, h: 0.58, fontSize: 15, valign: 'middle' });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.9, y: y + 0.24, w: 2.3, h: 0.1, rectRadius: 0.05, fill: { color: R.borde }, line: { color: R.borde, width: 0 }, objectName: 'Pista ' + (k + 1) });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.9, y: y + 0.24, w: Math.max(0.12, 2.3 * h / maxh), h: 0.1, rectRadius: 0.05, fill: { color: R.cian }, line: { color: R.cian, width: 0 }, objectName: 'Barra ' + (k + 1) });
    txt(s, String(h), { x: 9.15, y, w: 0.9, h: 0.58, fontFace: MONO, fontSize: 14, align: 'right', valign: 'middle' });
    txt(s, (h / total * 100).toFixed(1) + '%', { x: 10.7, y, w: 0.9, h: 0.58, fontFace: MONO, fontSize: 12, color: R.suave, align: 'right', valign: 'middle' });
    s.addShape(pres.shapes.LINE, { x: M, y: y + 0.58, w: 11.18, h: 0, line: { color: X.borde, width: 0.75 } });
  }
  tarjeta(s, M, 5.92, 11.18, 0.5, 'Total');
  txt(s, 'TOTAL', { x: M + 0.22, y: 5.92, w: 2, h: 0.5, fontFace: MONO, fontSize: 10, color: R.cian, valign: 'middle', charSpacing: 1 });
  txt(s, `${total} h`, { x: 8.75, y: 5.92, w: 1.3, h: 0.5, fontSize: 16, color: R.menta, align: 'right', valign: 'middle' });
  txt(s, '100%', { x: 10.7, y: 5.92, w: 0.9, h: 0.5, fontFace: MONO, fontSize: 12, align: 'right', valign: 'middle' });
  txt(s, 'Horas-persona estimadas, no duración en calendario. Se ajustan a la demanda dentro de la bolsa total.', { x: M, y: 6.5, w: 11, h: 0.3, fontSize: 10, color: R.suave });
  s.addNotes('Matriz. Cambia servicios y horas; la barra se dibuja proporcional a la fila más grande (ajusta su ancho a mano si cambias las horas).');

  /* 8. desglose */
  s = nueva('CONTENIDO', 'Modelo de servicio');
  s.addText('Desglose de actividades', { placeholder: 'title' }); s.addText('Horas propuestas por actividad', { placeholder: 'body' });
  const desglose = [['LuHardDriveUpload', 'Actualizaciones', 120, [['Inventario técnico y análisis de compatibilidad', 30], ['Plan de actualización y criterios de reversa', 35], ['Acompañamiento en la ventana', 35], ['Validación posterior y evidencia técnica', 20]], 'Plan de actualización y registros de validación.'],
    ['LuHeadphones', 'Atención de casos', 90, [['Recepción, clasificación y evidencia', 15], ['Diagnóstico remoto y guía de solución', 40], ['Casos con el fabricante: apertura y seguimiento', 20], ['Validación y cierre documentado', 15]], 'Bitácora de casos, evidencia y soluciones.']];
  for(const [k, [ic, t, h, filas, nota]] of desglose.entries()){
    const x = M + k * 6.28;
    tarjeta(s, x, 1.95, 5.96, 4.72, 'Bloque ' + (k + 1));
    await ico(s, ic, x + 0.3, 2.2, 0.46, X.cian, 'Icono ' + t);
    txt(s, `${h} h`, { x: x + 3.2, y: 2.12, w: 2.45, h: 0.6, fontFace: 'Unbounded', fontSize: 26, bold: true, color: R.menta, align: 'right' });
    txt(s, t, { x: x + 0.3, y: 2.82, w: 5.3, h: 0.42, fontSize: 18 });
    txt(s, 'ESTIMACIÓN INICIAL DEL EQUIPO', { x: x + 0.3, y: 3.3, w: 5.3, h: 0.26, fontFace: MONO, fontSize: 8, color: R.suave, charSpacing: 1 });
    filas.forEach(([a, hh], j) => {
      const y = 3.66 + j * 0.56;
      txt(s, a, { x: x + 0.3, y, w: 4.5, h: 0.5, fontSize: 12.5, valign: 'middle' });
      txt(s, `${hh} h`, { x: x + 4.8, y, w: 0.85, h: 0.5, fontFace: MONO, fontSize: 12, color: R.cian, align: 'right', valign: 'middle' });
      s.addShape(pres.shapes.LINE, { x: x + 0.3, y: y + 0.52, w: 5.35, h: 0, line: { color: X.borde, width: 0.75 } });
    });
    txt(s, nota, { x: x + 0.3, y: 6.02, w: 5.3, h: 0.4, fontSize: 11, color: R.suave });
  }
  s.addNotes('Desglose. Dos bloques con su total de horas y cuatro actividades cada uno.');

  /* 9. siguientes pasos */
  pres.addSection({ title: 'Cierre' });
  s = nueva('CONTENIDO', 'Cierre');
  s.addText('Siguientes pasos', { placeholder: 'title' }); s.addText('Accesos, requisitos y coordinación', { placeholder: 'body' });
  const siguientes = [['LuNetwork', 'Verificar la VPN', 'Probar la conexión y confirmar si admite varios usuarios a la vez.'], ['LuMail', 'Habilitar cuentas', 'Dar de alta las cuentas de la mesa de servicio o de correo y confirmar los canales.'], ['LuKeyRound', 'Validar licenciamiento', 'Confirmar suscripciones activas y el usuario autorizado para abrir casos.'], ['LuMonitorDot', 'Validar accesos de monitoreo', 'Revisar permisos en la plataforma, alertas y listas de notificación.'], ['LuUser', 'Acordar la coordinación', 'Confirmar contactos, canal de servicio y ruta de escalamiento.']];
  for(const [k, [ic, t, d]] of siguientes.entries()){
    const y = 1.92 + k * 0.94;
    txt(s, String(k + 1).padStart(2, '0'), { x: M, y, w: 0.7, h: 0.6, fontFace: MONO, fontSize: 18, color: R.cian, valign: 'middle' });
    await ico(s, ic, M + 0.9, y + 0.1, 0.42, X.cian, 'Icono ' + t);
    txt(s, t, { x: M + 1.62, y: y - 0.02, w: 10, h: 0.38, fontSize: 16 });
    txt(s, d, { x: M + 1.62, y: y + 0.34, w: 10, h: 0.32, fontSize: 12, color: R.suave });
    s.addShape(pres.shapes.LINE, { x: M + 1.62, y: y + 0.8, w: W - 2 * M - 1.62, h: 0, line: { color: X.borde, width: 0.75 } });
  }
  s.addNotes('Siguientes pasos. Hasta cinco filas numeradas con icono, acción y detalle.');

  /* 10. tabla de anexo (tabla nativa: se edita como tabla en PowerPoint) */
  s = nueva('CONTENIDO', 'Cierre', 'CATÁLOGO / ANEXO A');
  s.addText('A1. Actualizaciones', { placeholder: 'title' }); s.addText('Anexo A · Estimación por unidad de servicio', { placeholder: 'body' });
  const cab = (t, al = 'left') => ({ text: t, options: { fontFace: MONO, fontSize: 9, color: R.cian, bold: false, align: al, fill: { color: R.tarjeta }, charSpacing: 1 } });
  const filaT = (a, d, u, h, k) => [
    { text: [{ text: a, options: { fontSize: 13, color: R.texto, breakLine: true } }, { text: d, options: { fontSize: 10.5, color: R.suave } }], options: { fill: { color: k % 2 ? R.fondo : R.tarjeta } } },
    { text: u, options: { fontSize: 12, color: R.suave, fill: { color: k % 2 ? R.fondo : R.tarjeta } } },
    { text: h, options: { fontSize: 13, color: R.texto, align: 'right', fill: { color: k % 2 ? R.fondo : R.tarjeta } } }];
  const tabla = [[cab('ACTIVIDAD Y DETALLE'), cab('UNIDAD'), cab('HORAS EST.', 'right')],
    ...[['Inventario de versiones y componentes', 'Revisión de versiones, operadores y dependencias.', 'Por clúster', '2 - 3'], ['Análisis de compatibilidad', 'Validación de requisitos y ruta de actualización.', 'Por actualización', '3 - 5'],
      ['Planeación técnica', 'Secuencia, ventana de mantenimiento y criterios de recuperación.', 'Por actualización', '3 - 4'], ['Revisión previa', 'Salud de nodos, operadores y cargas de trabajo.', 'Por clúster', '2 - 3'],
      ['Acompañamiento en la ventana', 'Soporte técnico durante la ventana acordada.', 'Por ventana', '4 - 8'], ['Documentación de resultados', 'Versiones, incidentes y recomendaciones de cierre.', 'Por actualización', '1 - 2']].map((r, k) => filaT(...r, k))];
  s.addTable(tabla, { x: M, y: 1.9, w: W - 2 * M, colW: [7.6, 2.4, W - 2 * M - 10], fontFace: 'Manrope', border: { type: 'none' }, margin: [0.07, 0.16, 0.07, 0.16], valign: 'middle', rowH: [0.36, 0.58, 0.58, 0.58, 0.58, 0.58, 0.58] });
  txt(s, 'ESTIMACIÓN INICIAL DEL EQUIPO', { x: M, y: 6.08, w: 6, h: 0.25, fontFace: MONO, fontSize: 8, color: R.cian, charSpacing: 1 });
  txt(s, 'Horas-persona por unidad, con accesos y requisitos listos; se ajustan a la complejidad. No son tiempos de respuesta.', { x: M, y: 6.36, w: 11.5, h: 0.4, fontSize: 10.5, color: R.suave });
  s.addNotes('Tabla de anexo. Es una tabla de PowerPoint: agrega o quita filas con clic derecho → Insertar/Eliminar.');

  /* 11. divisor */
  s = pres.addSlide({ masterName: 'DIVISOR', sectionTitle: 'Cierre' });
  txt(s, '02', { x: M, y: 1.4, w: 4, h: 1.7, fontFace: 'Unbounded', fontSize: 96, bold: true, color: R.menta });
  s.addText('Título de la sección', { placeholder: 'title' });
  s.addText('Una o dos líneas que expliquen qué se va a ver en esta parte de la presentación.', { placeholder: 'body' });
  s.addNotes('Divisor de sección. Cambia el número, el título y la descripción. Úsalo para separar bloques en presentaciones largas.');

  /* 12. cierre */
  s = pres.addSlide({ masterName: 'DIVISOR', sectionTitle: 'Cierre' });
  s.addText([{ text: 'Gracias.', options: { fontSize: 60 } }], { placeholder: 'title' });
  s.addText([{ text: 'Hablemos del siguiente paso.', options: { color: R.menta, fontSize: 20 } }], { placeholder: 'body' });
  const contactos = [['LuMail', 'cchan@2connecx.com'], ['LuMessageCircle', 'WhatsApp +52 55 8330 3525'], ['LuGlobe', '2connecx.com']];
  for(const [k, [ic, t]] of contactos.entries()){
    await ico(s, ic, M, 5.66 + k * 0.42, 0.28, X.cian, 'Icono contacto ' + (k + 1));
    txt(s, t, { x: M + 0.46, y: 5.6 + k * 0.42, w: 5, h: 0.4, fontSize: 13, valign: 'middle' });
  }
  s.addNotes('Cierre. Cambia el contacto por el de quien presenta.');

  const archivo = path.join(SALIDA, `2ConnecX_Plantilla_${v.nombre}.pptx`);
  await pres.writeFile({ fileName: archivo });
  await applyTheme(archivo, THEME);
  return archivo;
}

(async () => { for(const k of Object.keys(VARIANTES)) console.log('listo:', await construir(k)); })().catch((e) => { console.error(e); process.exit(1); });
