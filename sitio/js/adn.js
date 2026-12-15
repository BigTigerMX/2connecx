/* 2ConnecX — doble hélice de ADN en «Lo que nos define» (rueda de valores).
   Va dentro del círculo de la rueda, del lado izquierdo, y sigue el mismo avance de scroll (--p, lo pone sitio.js):
   - Al bajar, la hélice gira y sus peldaños descienden: cada valor que entra pasa por el centro, a la altura del
     valor activo de la rueda, y ahí se enciende con el color de ese valor.
   - Al cambiar de valor sale una onda desde el centro.
   - Sin scroll sigue girando despacio para que no se vea muerta.
   Se dibuja en un canvas 2D chico (sólo esa franja), con un solo requestAnimationFrame que corre mientras la
   sección está a la vista. «Reducir movimiento» o modo ligero: sólo se redibuja al hacer scroll, sin giro propio. */
(() => {
  const D = document, W = window, R = D.documentElement;
  const rueda = D.querySelector('[data-rueda]');
  const cv = rueda && rueda.querySelector('.adn');
  if (!cv || !cv.getContext) return;
  const cx2 = cv.getContext('2d');
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VALORES = 6;
  let ancho = 0, alto = 0, dpr = 1, visible = false, frame = 0, previo = 0, activoPrevio = -1, onda = -1e9, idle = 0;
  let colores = [], base = '#8fa6c8';

  function leerColores() {
    const cs = getComputedStyle(R), v = (n, d) => (cs.getPropertyValue(n) || d).trim() || d;
    const claro = R.dataset.theme === 'light';
    // un color por valor: innovación, confianza, conexión, excelencia, colaboración, responsabilidad
    colores = [v('--cian', '#27C4E5'), v('--azul', '#3D6BFF'), v('--menta', '#39DDB2'), claro ? '#B7791F' : v('--oro', '#F2B544'), claro ? '#6A4FD6' : '#A38AFB', v('--menta', '#39DDB2')];
    base = claro ? v('--tenue', '#7A889D') : '#8FA6C8';
  }
  function medir() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, W.devicePixelRatio || 1);
    ancho = Math.max(1, Math.round(r.width)); alto = Math.max(1, Math.round(r.height));
    cv.width = Math.round(ancho * dpr); cv.height = Math.round(alto * dpr);
    cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const rgba = (hex, a) => {
    let h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    const n = parseInt(h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a.toFixed(3)})`;
  };
  const avance = () => parseFloat(rueda.style.getPropertyValue('--p')) || 0;

  function dibujar(ahora) {
    const p = avance();
    const activo = Math.round(p * (VALORES - 1));
    if (activo !== activoPrevio) { if (activoPrevio >= 0) onda = ahora; activoPrevio = activo; }
    const S = alto < 500 ? 15 : 18;                 // separación entre peldaños (px)
    const DF = 0.43;                               // giro entre un peldaño y el siguiente (rad)
    const A = ancho * 0.34, cx = ancho / 2, cy = alto / 2;
    const giro = p * Math.PI * 7 + idle;            // gira con el scroll y un poco solo
    const baja = p * (VALORES - 1) * S * 6;         // y baja: cada valor recorre seis peldaños
    const col = colores[activo] || colores[0];
    cx2.clearRect(0, 0, ancho, alto);

    const k0 = Math.floor((-baja - S) / S), k1 = Math.ceil((alto - baja + S) / S);
    const fase = (y) => ((y - baja) / S) * DF + giro;
    const foco = (y) => Math.exp(-Math.pow((y - cy) / (alto * 0.13), 2));   // brillo cerca del valor activo
    const borde = (y) => Math.min(1, y / (alto * 0.14), (alto - y) / (alto * 0.14));

    // 1) peldaños (pares de bases): primero los de atrás
    const peldanos = [];
    for (let k = k0; k <= k1; k++) {
      const y = k * S + baja; if (y < -S || y > alto + S) continue;
      const f = k * DF + giro, xa = cx + A * Math.sin(f), xb = cx + A * Math.sin(f + Math.PI);
      peldanos.push({ y, xa, xb, z: Math.cos(f), k });
    }
    peldanos.sort((a, b) => Math.abs(a.z) - Math.abs(b.z));
    for (const t of peldanos) {
      const fo = foco(t.y), b = Math.max(0, borde(t.y));
      const c = ((t.k % 6) + 6) % 6 === 0 ? col : (fo > 0.35 ? col : base);
      cx2.strokeStyle = rgba(c, (0.16 + 0.55 * fo) * b);
      cx2.lineWidth = 1.4 + 1.6 * fo;
      cx2.beginPath(); cx2.moveTo(t.xa, t.y); cx2.lineTo(t.xb, t.y); cx2.stroke();
    }

    // 2) las dos hebras, en tramos: el tramo de atrás más tenue y delgado que el de enfrente
    for (const desf of [0, Math.PI]) {
      let x0 = cx + A * Math.sin(fase(0) + desf), y0 = 0;
      for (let y = 4; y <= alto + 4; y += 4) {
        const f = fase(y) + desf, x = cx + A * Math.sin(f), z = Math.cos(f), fo = foco(y), b = Math.max(0, borde(y));
        const c = desf ? colores[(activo + 2) % 6] : col;
        cx2.strokeStyle = rgba(z > 0 ? c : base, ((z > 0 ? 0.55 : 0.18) + 0.4 * fo) * b);
        cx2.lineWidth = z > 0 ? 2.4 + 1.2 * fo : 1.3;
        cx2.beginPath(); cx2.moveTo(x0, y0); cx2.lineTo(x, y); cx2.stroke();
        x0 = x; y0 = y;
      }
    }

    // 3) nucleótidos: un punto en cada extremo del peldaño, más grande enfrente
    for (const t of peldanos) {
      const fo = foco(t.y), b = Math.max(0, borde(t.y));
      for (const [x, z] of [[t.xa, t.z], [t.xb, -t.z]]) {
        const r = 1.6 + 1.8 * (z + 1) / 2 + 2 * fo;
        cx2.fillStyle = rgba(z > 0 ? col : base, (0.3 + 0.45 * (z + 1) / 2 + 0.25 * fo) * b);
        cx2.beginPath(); cx2.arc(x, t.y, r, 0, Math.PI * 2); cx2.fill();
      }
    }

    // 4) halo del valor activo y onda al cambiar de valor
    // el radio cabe en el ancho del lienzo: si no, el brillo se corta en recto en los bordes
    const rad = ancho * 0.48, g = cx2.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, rgba(col, 0.16)); g.addColorStop(1, rgba(col, 0));
    cx2.fillStyle = g; cx2.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    const t = (ahora - onda) / 900;
    if (t >= 0 && t < 1) {
      cx2.strokeStyle = rgba(col, 0.7 * (1 - t)); cx2.lineWidth = 2;
      cx2.beginPath(); cx2.ellipse(cx, cy, A * (0.6 + 1.1 * t), A * (0.18 + 0.33 * t), 0, 0, Math.PI * 2); cx2.stroke();
    }
  }

  const sinGiro = () => quieto || R.classList.contains('ligero');
  function bucle(ahora) {
    const dt = previo ? Math.min(ahora - previo, 50) : 16; previo = ahora;
    if (!sinGiro()) idle += dt * 0.00035;
    dibujar(ahora);
    frame = visible && !D.hidden ? requestAnimationFrame(bucle) : 0;
  }
  const despertar = () => { if (!frame && visible) { previo = 0; frame = requestAnimationFrame(bucle); } };

  leerColores(); medir(); dibujar(performance.now());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) despertar(); }, { rootMargin: '100px 0px' }).observe(rueda);
  new MutationObserver(() => { leerColores(); dibujar(performance.now()); }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(() => { medir(); dibujar(performance.now()); }).observe(cv);
  // con giro propio el bucle ya redibuja; sin él, se redibuja al hacer scroll
  W.addEventListener('scroll', () => { if (sinGiro() && visible) dibujar(performance.now()); }, { passive: true });
  D.addEventListener('visibilitychange', () => { if (!D.hidden) despertar(); });
})();
