/* Proyectos 2ConnecX — gráficas en SVG, dibujadas al ancho real. Sólo dos colores con significado (azul: en curso,
   menta: terminado) y gris para lo que falta o lo que sirve de referencia; validados para daltonismo en claro y oscuro.
   Cada gráfica trae su lectura al pasar el cursor (o con las flechas) y su tabla de datos. */
import { h, crudo, pintar, $ } from './util.js';

const GR = new Map();
export const limpiarGraficas = () => GR.clear();
const n1 = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
function escala(max){
  const m = Math.max(max, 1), p = 10 ** Math.floor(Math.log10(m / 4)), r = m / 4 / p, paso = Math.max(1, (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p), tope = Math.ceil(m / paso) * paso;
  return { tope, marcas: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso) };
}
/* datos: [{ x: 'etiqueta', k1: n, k2: n|null }]  series: [{ k, n, c: 'curso'|'hecho'|'pend' }]  tipo: lineas · areas · columnas */
export function grafica({ id, tipo, datos, series, ancho, alto = 230, ref = null, unidad = '', resumen = '' }){
  const mi = 38, md = 14, ma = 14, mb = 28, W = Math.max(260, ancho), w = W - mi - md, a = alto - ma - mb, N = datos.length;
  const suma = (d) => series.reduce((t, s) => t + (d[s.k] || 0), 0);
  const max = tipo === 'areas' ? Math.max(...datos.map(suma), 0) : Math.max(...datos.flatMap((d) => series.map((s) => d[s.k] ?? 0)), ...(ref ? datos.map((d) => d[ref.k] ?? 0) : [0]), 0);
  const { tope, marcas } = escala(max), Y = (v) => ma + a - (v / tope) * a;
  const X = tipo === 'columnas' ? (i) => mi + (i + .5) * (w / N) : (i) => mi + (N > 1 ? (i / (N - 1)) * w : w / 2);
  const cada = Math.max(1, Math.ceil(N / Math.max(2, Math.floor(w / 74))));
  let marcasSvg = '';
  if(tipo === 'columnas'){
    const banda = w / N, b = Math.min(24, (banda - 14) / series.length);
    marcasSvg = datos.map((d, i) => series.map((s, j) => {
      const v = d[s.k] || 0; if(!v) return '';
      const x = X(i) - (series.length * b + (series.length - 1) * 2) / 2 + j * (b + 2), y = Y(v), r = Math.min(4, b / 2, ma + a - y);
      return `<path class="px-s es-${s.c}" d="M${x} ${ma + a}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + b - r}Q${x + b} ${y} ${x + b} ${y + r}V${ma + a}Z"/>`;
    }).join('')).join('');
  } else if(tipo === 'areas'){
    const base = datos.map(() => 0);
    marcasSvg = series.map((s) => {
      const abajo = base.map((v) => v), arriba = datos.map((d, i) => (base[i] += d[s.k] || 0));
      const l = arriba.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), r = abajo.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).reverse().join('L');
      return `<path class="px-area es-${s.c}" d="M${l}L${r}Z"/><path class="px-corte" d="M${l}"/>`;
    }).join('');
  } else {
    if(ref) marcasSvg += `<path class="px-ref-l" d="M${datos.map((d, i) => `${X(i).toFixed(1)} ${Y(d[ref.k] ?? 0).toFixed(1)}`).join('L')}"/>`;
    marcasSvg += series.map((s) => {
      const p = datos.map((d, i) => (d[s.k] == null ? null : [X(i), Y(d[s.k])])).filter(Boolean); if(!p.length) return '';
      const f = p[p.length - 1], l = p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L');
      return `${series.length === 1 && p.length > 1 ? `<path class="px-lava es-${s.c}" d="M${l}L${f[0].toFixed(1)} ${ma + a}L${p[0][0].toFixed(1)} ${ma + a}Z"/>` : ''}<path class="px-l es-${s.c}" d="M${l}"/><circle class="px-punto es-${s.c}" cx="${f[0].toFixed(1)}" cy="${f[1].toFixed(1)}" r="4.500"/>`;
    }).join('');
  }
  GR.set(id, { datos, series, ref, X, Y, tipo, N, ma, a, unidad, W, suma });
  return h`<figure class="px-graf">
    ${series.length > 1 || ref ? h`<figcaption class="px-ley">${series.map((s) => h`<span><i class="es-${s.c}${tipo === 'lineas' ? ' es-raya' : ''}"></i>${s.n}</span>`)}${ref ? h`<span><i class="es-ref"></i>${ref.n}</span>` : ''}</figcaption>` : ''}
    <div class="px-graf__c" data-gr="${id}" tabindex="0" role="img" aria-label="${resumen}">
      <svg width="${W}" height="${alto}" viewBox="0 0 ${W} ${alto}" aria-hidden="true">
        ${marcas.map((v) => h`<line class="px-guia" x1="${mi}" x2="${W - md}" y1="${Y(v)}" y2="${Y(v)}"/><text class="px-eje" x="${mi - 8}" y="${Y(v) + 4}" text-anchor="end">${n1(v)}</text>`)}
        ${crudo(marcasSvg)}
        ${datos.map((d, i) => (i % cada === 0 && (i + cada <= N || N - i > cada * .6 || i === N - 1) ? h`<text class="px-eje" x="${X(i)}" y="${alto - 8}" text-anchor="${tipo !== 'columnas' && i === 0 ? 'start' : 'middle'}">${d.x}</text>` : ''))}
        <line class="px-mira" x1="0" x2="0" y1="${ma}" y2="${ma + a}" visibility="hidden"/>
      </svg>
    </div>
    <details class="px-datos"><summary>Ver los datos</summary><div class="px-datos__c"><table><thead><tr><th scope="col">Fecha</th>${series.map((s) => h`<th scope="col">${s.n}</th>`)}${ref ? h`<th scope="col">${ref.n}</th>` : ''}</tr></thead><tbody>${datos.map((d) => h`<tr><th scope="row">${d.t || d.x}</th>${series.map((s) => h`<td>${d[s.k] == null ? '–' : n1(d[s.k])}</td>`)}${ref ? h`<td>${n1(d[ref.k] ?? 0)}</td>` : ''}</tr>`)}</tbody></table></div></details>
  </figure>`;
}
/* lectura: la línea busca el día más cercano; no hay que atinarle al punto */
function leer(el, i){
  const g = GR.get(el.dataset.gr), globo = $('#px-globo'); if(!g || !globo) return;
  i = Math.max(0, Math.min(g.N - 1, i)); el.dataset.i = i;
  const d = g.datos[i], r = el.getBoundingClientRect(), x = g.X(i) * (r.width / g.W);
  const m = $('.px-mira', el); m.setAttribute('x1', g.X(i)); m.setAttribute('x2', g.X(i)); m.setAttribute('visibility', 'visible');
  pintar(globo, h`<b>${d.t || d.x}</b>${[...g.series].map((s) => (d[s.k] == null ? '' : h`<span><i class="es-${s.c}"></i><strong>${n1(d[s.k])}</strong> ${s.n.toLowerCase()}</span>`))}${g.ref ? h`<span><i class="es-ref"></i><strong>${n1(d[g.ref.k] ?? 0)}</strong> ${g.ref.n.toLowerCase()}</span>` : ''}`);
  globo.hidden = false;
  const w = globo.offsetWidth, izq = r.left + x + 14 + w > innerWidth - 8 ? r.left + x - w - 14 : r.left + x + 14;
  globo.style.transform = `translate3d(${Math.max(8, izq)}px, ${Math.max(8, r.top + 10)}px, 0)`;
}
export const cerrarGlobo = () => { const g = $('#px-globo'); if(g) g.hidden = true; document.querySelectorAll('.px-mira[visibility=visible]').forEach((m) => m.setAttribute('visibility', 'hidden')); };
export function escucharGraficas(raiz){
  const cual = (el, x) => { const g = GR.get(el.dataset.gr), r = el.getBoundingClientRect(), p = (x - r.left) * (g.W / r.width); let m = 0; for(let i = 1; i < g.N; i++) if(Math.abs(g.X(i) - p) < Math.abs(g.X(m) - p)) m = i; return m; };
  raiz.addEventListener('pointermove', (e) => { const el = e.target.closest?.('[data-gr]'); if(el && GR.has(el.dataset.gr)) leer(el, cual(el, e.clientX)); else cerrarGlobo(); });
  raiz.addEventListener('pointerleave', cerrarGlobo);
  raiz.addEventListener('focusout', (e) => { if(e.target.matches?.('[data-gr]')) cerrarGlobo(); });
  raiz.addEventListener('keydown', (e) => { const el = e.target.closest?.('[data-gr]'); if(!el || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); const g = GR.get(el.dataset.gr); leer(el, (el.dataset.i == null ? g.N - 1 : +el.dataset.i) + (e.key === 'ArrowRight' ? 1 : -1)); });
}
/* barra partida: un todo dividido en partes. Los números van dentro si caben; los nombres, en la leyenda. */
export function barraPartes(partes){
  const tot = partes.reduce((a, p) => a + p.v, 0); if(!tot) return '';
  return h`<div class="px-partes" role="img" aria-label="${partes.filter((p) => p.v).map((p) => `${p.n}: ${p.v}`).join(', ')}">${partes.filter((p) => p.v).map((p) => h`<span class="es-${p.c}" style="flex-grow:${p.v};--o:${p.o ?? 1}" title="${p.n}: ${p.v} de ${tot} (${Math.round(p.v / tot * 100)} %)">${p.v / tot > .07 ? p.v : ''}</span>`)}</div>
    <ul class="px-ley px-ley--p">${partes.map((p) => h`<li><i class="es-${p.c}" style="--o:${p.o ?? 1}"></i>${p.n}${p.v / tot > .07 ? '' : h` <b>${p.v}</b>`}</li>`)}</ul>`;
}
export const barra = (v, max, c = 'curso') => h`<span class="px-barra"><i class="es-${c}" style="width:${max ? Math.max(v ? 2 : 0, v / max * 100) : 0}%"></i></span>`;
