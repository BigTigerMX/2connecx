/* 2ConnecX — «Nuestro ADN»: doble hélice en la sección de valores.
   La hebra lleva escritos los seis valores: cada uno es un «gen» (7 pares de bases) con su color, separados por
   tramos neutros. Las proporciones son de ADN-B de verdad, que es lo que hace que no parezca una escalera torcida:
   10.5 pares por vuelta, una subida por par de 0.34 veces el radio y las dos hebras a ~137° una de otra (no a 180°),
   que es lo que dibuja el surco mayor y el menor.
   - Con la rueda (hay movimiento): la cámara baja por la hebra con el scroll y la hélice gira. El gen del valor activo
     queda a media altura, a la misma altura que su nombre en la rueda; al llegar se «transcribe» par por par y una
     línea punteada lo une con el punto de ese valor.
   - En celular la rueda ocupa la mitad de arriba y no le queda orilla libre a la hélice (el nombre más largo,
     «Responsabilidad», llega al borde): ahí la hebra se acuesta en una tira dentro del panel de texto, justo encima
     de la barra de avance, y hace lo mismo — corre y gira con el scroll, con el gen activo al centro.
   - Sin rueda («reducir movimiento»: la rueda se vuelve rejilla): la hebra completa, quieta, como banda entre el
     título y los valores, con los seis genes en el mismo orden. Al pasar el cursor por un valor se enciende su gen.
   Dibujo: canvas 2D. Esferas pre-renderizadas con luz y sombra, y todo (esqueleto, pares, esferas, motas) ordenado
   por profundidad cada cuadro, así lo de atrás queda de verdad detrás. Las orillas se desvanecen con una máscara
   de CSS, no aquí. Un solo requestAnimationFrame, sólo mientras la sección está a la vista, topado a ~60 cps. */
(() => {
  const D = document, W = window, R = D.documentElement;
  const rueda = D.querySelector('[data-rueda]');
  const cv = rueda && rueda.querySelector('.adn');
  if (!cv || !cv.getContext) return;
  const g = cv.getContext('2d');
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const descs = [...rueda.querySelectorAll('.rueda__desc > div')];
  const N = descs.length || 6;
  const TAU = Math.PI * 2;
  const VUELTA = TAU / 10.5;      // giro por par de bases
  const SURCO = 2.4;              // separación angular entre las dos hebras (~137°)
  const SUBIDA = 0.34;            // subida por par, en radios
  const F = 5;                    // distancia de la cámara, en radios (perspectiva suave)
  const INCLINA = 0.2;            // la cámara mira un poco desde arriba: lo de enfrente cae un poco
  const SUB = 4;                  // tramos de esqueleto entre un par y el siguiente

  const azar = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const rgb = (hex) => { let h = String(hex).trim().replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;

  // sin movimiento no hay rueda: la hélice pasa al flujo, entre el título y la rejilla de valores
  const banda = quieto;
  if (banda) {
    const desc = rueda.querySelector('.rueda__desc');
    if (desc) desc.parentNode.insertBefore(cv, desc);
    cv.classList.add('adn--banda');
  }
  // horiz: la hebra va acostada (banda quieta, o tira del celular que sí se mueve)
  const mqMovil = W.matchMedia('(max-width: 860px)');
  let horiz = banda;
  function ubicar() {
    if (banda) return;
    horiz = mqMovil.matches;
    const fija = rueda.querySelector('.rueda__fija'), barra = rueda.querySelector('.rueda__barra');
    if (horiz && barra) { if (cv.nextElementSibling !== barra) barra.parentNode.insertBefore(cv, barra); }
    else if (fija && cv.parentNode !== fija) fija.insertBefore(cv, fija.firstChild);
    cv.classList.toggle('adn--tira', horiz && !!barra);
  }
  ubicar();

  let ancho = 0, alto = 0, dpr = 1, visible = false, frame = 0, ultimo = 0;
  let GEN = 7, PUENTE = 3, BLOQUE = 10, A = 40, S = 14, cx = 0, cy = 0, conector = false, motasSi = true;
  let activo = -1, cambio = -1e9, encima = -1, idle = 0, pal = null;
  const luz = new Float32Array(N);
  const motas = Array.from({ length: 26 }, (_, i) => ({ u: azar(i, 1), ang: azar(i, 2) * TAU, rad: 1.4 + azar(i, 3) * 0.9, vel: 0.5 + azar(i, 4), tam: 0.6 + azar(i, 5) * 1.1 }));

  /* ---------- paleta y sprites del tema actual */
  function esfera(c) {
    const e = D.createElement('canvas'); e.width = e.height = 64;
    const x = e.getContext('2d'), gr = x.createRadialGradient(23, 21, 1, 32, 32, 31);
    gr.addColorStop(0, css(mezcla(c, [255, 255, 255], 0.8)));
    gr.addColorStop(0.3, css(mezcla(c, [255, 255, 255], 0.22)));
    gr.addColorStop(0.72, css(c));
    gr.addColorStop(1, css(mezcla(c, [0, 0, 0], 0.5)));
    x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 31, 0, TAU); x.fill();
    return e;
  }
  function halo(c) {
    const e = D.createElement('canvas'); e.width = e.height = 64;
    const x = e.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, css(c, 0.85)); gr.addColorStop(0.3, css(c, 0.28)); gr.addColorStop(1, css(c, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return e;
  }
  function paleta() {
    const cs = getComputedStyle(R), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    const claro = R.dataset.theme === 'light';
    // un color por valor: innovación, confianza, conexión, excelencia, colaboración, responsabilidad
    const genes = [v('--cian', '#27C4E5'), v('--azul', '#3D6BFF'), v('--menta', '#39DDB2'),
      claro ? '#B7791F' : v('--oro', '#F2B544'), claro ? '#6A4FD6' : '#A38AFB', claro ? '#1E8C4E' : '#62E08E'].map(rgb);
    const neutro = rgb(claro ? '#8794A8' : '#A9BCD8');
    pal = {
      claro, neutro, genes,
      dim: genes.map((c) => mezcla(c, neutro, claro ? 0.5 : 0.6)),
      tono: genes.map((c) => mezcla(c, claro ? [11, 20, 38] : [255, 255, 255], claro ? 0.22 : 0.4)),
      sNeutro: esfera(neutro), sGen: genes.map(esfera), halo: genes.map(halo),
    };
    if (activo >= 0 && !banda) rueda.style.setProperty('--gen', css(genes[activo % genes.length]));
  }

  /* ---------- medidas */
  function medir() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, W.devicePixelRatio || 1);
    ancho = Math.max(1, Math.round(r.width)); alto = Math.max(1, Math.round(r.height));
    cv.width = Math.round(ancho * dpr); cv.height = Math.round(alto * dpr);
    if (banda) {
      // la hebra entera tiene que caber a lo ancho con al menos 12 px por par: en celular cada gen se acorta
      const puente = (n) => (n >= 6 ? 3 : n >= 4 ? 2 : 1);
      for (GEN = 7; GEN > 3; GEN--) if (ancho * 0.92 / (N * (GEN + puente(GEN)) + puente(GEN)) >= 12) break;
      PUENTE = puente(GEN);
      S = ancho * 0.92 / (N * (GEN + PUENTE) + PUENTE);
      A = Math.min(S / SUBIDA, alto / 2.9);
      cy = alto / 2; conector = false; motasSi = true;
    } else if (horiz) {                          // tira del celular
      GEN = 7; PUENTE = 3;
      A = Math.min(26, alto / 2.9); S = A * SUBIDA;
      cx = ancho / 2; cy = alto / 2; conector = false; motasSi = true;
    } else {
      GEN = 7; PUENTE = 3;
      A = Math.min(68, ancho * 0.15); S = A * SUBIDA;
      cx = ancho * 0.42; cy = alto / 2; conector = true; motasSi = true;
    }
    BLOQUE = GEN + PUENTE;
  }

  const avance = () => parseFloat(rueda.style.getPropertyValue('--p')) || 0;
  const genDe = (k) => { const b = Math.floor(k / BLOQUE), m = k - b * BLOQUE; return m >= PUENTE && b >= 0 && b < N ? b : -1; };
  const indiceDe = (k) => k - Math.floor(k / BLOQUE) * BLOQUE - PUENTE;
  const objetivo = (j) => (banda ? (encima < 0 ? 0.62 : j === encima ? 1 : 0.2) : j === activo ? 1 : 0);

  // proyección de un punto de la hélice: u = posición a lo largo del eje (px), fi = ángulo, rad = radio relativo
  function proy(u, fi, rad) {
    const z = Math.cos(fi) * rad, s = F / (F - z), t = Math.sin(fi) * rad * A * s, ua = u + z * A * INCLINA;
    return horiz ? { x: ua, y: cy + t, z, s } : { x: cx + t, y: ua, z, s };
  }
  // lo de atrás se apaga: es lo que da la profundidad sin tener que desenfocar nada
  const prof = (z) => { const f = (z + 1) / 2; return pal.claro ? 0.32 + 0.68 * Math.pow(f, 1.2) : 0.2 + 0.8 * Math.pow(f, 1.3); };

  /* ---------- dibujo */
  function dibujar(ahora) {
    if (!pal || ancho < 2) return;
    const P = pal, nG = P.genes.length;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, ancho, alto);

    let k0, k1, u0, giro;
    if (banda) {
      const T = N * BLOQUE + PUENTE;
      k0 = 0; k1 = T - 1; u0 = (ancho - (T - 1) * S) / 2; giro = 0.9;
    } else {
      const kc = PUENTE + (GEN - 1) / 2 + avance() * (N - 1) * BLOQUE;   // el par que queda al centro
      const c = horiz ? cx : cy, largo = horiz ? ancho : alto;
      giro = avance() * TAU * 1.25 + idle;
      k0 = Math.floor(kc - c / S) - 2; k1 = Math.ceil(kc + (largo - c) / S) + 2; u0 = c - kc * S;
    }
    const enc = (j, i) => {
      if (j < 0) return 0;
      let v = luz[j];
      if (!banda && j === activo) v *= c01((ahora - cambio - i * 45) / 200);    // se transcribe par por par
      return v;
    };

    // halo detrás del gen activo
    if (!banda && activo >= 0 && luz[activo] > 0.01) {
      const rad = Math.min(A * 2.6, cx, ancho - cx, horiz ? cy : 1e9), c = P.genes[activo % nG];
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, css(c, (P.claro ? 0.1 : 0.16) * luz[activo])); gr.addColorStop(1, css(c, 0));
      g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    const items = [];
    for (let k = k0; k <= k1; k++) {
      const u = u0 + k * S, fi = k * VUELTA + giro;
      const j = genDe(k), a = enc(j, indiceDe(k));
      const j2 = genDe(k + 1), a2 = enc(j2, indiceDe(k + 1));
      const pa = proy(u, fi, 1), pb = proy(u, fi + SURCO, 1);
      items.push({ t: 0, x: pa.x, y: pa.y, z: pa.z + 0.02, s: pa.s, j, a });
      items.push({ t: 0, x: pb.x, y: pb.y, z: pb.z + 0.02, s: pb.s, j, a });
      // el par de bases: dos medias barras que casi se tocan al centro (ahí van los puentes de hidrógeno)
      const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2, mz = (pa.z + pb.z) / 2;
      items.push({ t: 1, x: pa.x, y: pa.y, x2: mx, y2: my, z: (pa.z + mz) / 2, s: (pa.s + 1) / 2, j, a, lado: 0 });
      items.push({ t: 1, x: pb.x, y: pb.y, x2: mx, y2: my, z: (pb.z + mz) / 2, s: (pb.s + 1) / 2, j, a, lado: 1 });
      if (k === k1) continue;
      for (const d of [0, SURCO]) {   // esqueleto de azúcar-fosfato hasta el par siguiente
        let pr = d ? pb : pa;
        for (let q = 1; q <= SUB; q++) {
          const f = q / SUB, nx = proy(u + S * f, fi + VUELTA * f + d, 1), mitad = f <= 0.5;
          items.push({ t: 2, x: pr.x, y: pr.y, x2: nx.x, y2: nx.y, z: (pr.z + nx.z) / 2, s: (pr.s + nx.s) / 2, j: mitad ? j : j2, a: mitad ? a : a2 });
          pr = nx;
        }
      }
    }
    if (motasSi) {
      const lar = horiz ? ancho : alto, lim = horiz ? cy - 3 : Math.min(cx, ancho - cx) - 3;
      for (const m of motas) {
        const u = ((m.u * lar + (banda ? 0 : -idle * 900 * m.vel)) % lar + lar) % lar;
        const ang = m.ang + giro * (0.35 + 0.3 * m.vel), p = proy(u, ang, Math.min(m.rad, lim / A));
        items.push({ t: 3, x: p.x, y: p.y, z: Math.cos(ang), s: p.s, tam: m.tam });
      }
    }

    // brillo de los genes encendidos (sólo en oscuro: sobre claro la luz aditiva ensucia)
    if (!P.claro) {
      g.globalCompositeOperation = 'lighter';
      for (const it of items) {
        if (it.t !== 0 || it.j < 0 || it.a < 0.04) continue;
        const r = Math.max(2.2, A * 0.07) * it.s * 5.5;
        g.globalAlpha = 0.32 * it.a * prof(it.z);
        g.drawImage(P.halo[it.j % nG], it.x - r, it.y - r, r * 2, r * 2);
      }
      g.globalCompositeOperation = 'source-over';
    }

    items.sort((p, q) => p.z - q.z);
    const wEsq = Math.max(1.6, A * 0.056), rEsf = Math.max(2.2, A * 0.07), wPar = Math.max(1.3, A * 0.042);
    g.lineCap = 'round';
    for (const it of items) {
      const pz = prof(it.z);
      if (it.t === 2) {
        const c = it.j >= 0 ? mezcla(P.neutro, P.genes[it.j % nG], it.a * 0.85) : P.neutro;
        g.globalAlpha = 1; g.strokeStyle = css(c, pz * 0.92); g.lineWidth = wEsq * it.s;
        g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(it.x2, it.y2); g.stroke();
      } else if (it.t === 1) {
        let x2 = it.x2, y2 = it.y2;
        const dx = x2 - it.x, dy = y2 - it.y, l = Math.hypot(dx, dy), hueco = 1.3 * it.s;
        if (l <= hueco + 0.5) continue;
        x2 -= dx / l * hueco; y2 -= dy / l * hueco;
        const c = it.j >= 0 ? mezcla(P.dim[it.j % nG], it.lado ? P.tono[it.j % nG] : P.genes[it.j % nG], it.a) : P.neutro;
        g.globalAlpha = 1; g.strokeStyle = css(c, pz * (it.j >= 0 ? 0.6 + 0.4 * it.a : 0.42)); g.lineWidth = wPar * it.s;
        g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(x2, y2); g.stroke();
      } else if (it.t === 0) {
        const r = rEsf * it.s * (1 + 0.18 * it.a);
        g.globalAlpha = pz; g.drawImage(P.sNeutro, it.x - r, it.y - r, r * 2, r * 2);
        if (it.j >= 0 && it.a > 0.02) { g.globalAlpha = pz * it.a; g.drawImage(P.sGen[it.j % nG], it.x - r, it.y - r, r * 2, r * 2); }
      } else {
        g.globalAlpha = pz * (P.claro ? 0.35 : 0.55); g.fillStyle = css(P.neutro);
        g.beginPath(); g.arc(it.x, it.y, it.tam * it.s, 0, TAU); g.fill();
      }
    }
    g.globalAlpha = 1;

    // línea punteada del gen activo al punto de su valor en la rueda, con un pulso que viaja
    if (conector && activo >= 0 && luz[activo] > 0.02) {
      const c = P.genes[activo % nG], a = luz[activo], x0 = cx + A * 1.55, x1 = ancho - 2;
      if (x1 - x0 > 24) {
        const gr = g.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, css(c, 0)); gr.addColorStop(0.35, css(c, 0.55 * a)); gr.addColorStop(1, css(c, 0.9 * a));
        g.strokeStyle = gr; g.lineWidth = 1; g.setLineDash([2, 5]);
        g.beginPath(); g.moveTo(x0, cy + 0.5); g.lineTo(x1, cy + 0.5); g.stroke(); g.setLineDash([]);
        if (!R.classList.contains('ligero')) {
          const t = (ahora % 1700) / 1700, x = x0 + (x1 - x0) * t;
          g.globalAlpha = Math.sin(Math.PI * t) * a; g.fillStyle = css(c);
          g.beginPath(); g.arc(x, cy + 0.5, 2.2, 0, TAU); g.fill(); g.globalAlpha = 1;
        }
      }
    }
  }

  /* ---------- ciclo */
  function revisar(ahora) {
    if (banda) return;
    const a = Math.round(avance() * (N - 1));
    if (a !== activo) {
      if (activo >= 0) cambio = ahora;
      activo = a;
      if (pal) rueda.style.setProperty('--gen', css(pal.genes[a % pal.genes.length]));
    }
  }
  function bucle(ahora) {
    frame = 0;
    if (!visible || D.hidden) return;
    const dt = ultimo ? ahora - ultimo : 16;
    if (dt < 15) { frame = requestAnimationFrame(bucle); return; }     // pantallas de 120/144 Hz: basta con ~60
    ultimo = ahora;
    const paso = Math.min(dt, 50);
    let sigue = false;
    if (!banda && !R.classList.contains('ligero')) { idle += paso * 0.00022; sigue = true; }
    revisar(ahora);
    for (let j = 0; j < N; j++) {
      const d = objetivo(j) - luz[j];
      if (Math.abs(d) > 0.003) { luz[j] += d * Math.min(1, paso / 150); sigue = true; } else luz[j] = objetivo(j);
    }
    if (!banda && ahora - cambio < GEN * 45 + 400) sigue = true;
    dibujar(ahora);
    if (sigue) frame = requestAnimationFrame(bucle);
  }
  const pedir = () => { if (!frame && visible && !D.hidden) { ultimo = 0; frame = requestAnimationFrame(bucle); } };

  paleta(); medir(); revisar(performance.now());
  for (let j = 0; j < N; j++) luz[j] = objetivo(j);
  dibujar(performance.now());

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }, { rootMargin: '120px 0px' }).observe(banda ? cv : rueda);
  new MutationObserver(() => { paleta(); dibujar(performance.now()); }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(() => { medir(); dibujar(performance.now()); }).observe(cv);
  mqMovil.addEventListener('change', () => { ubicar(); medir(); dibujar(performance.now()); });
  if (!banda) W.addEventListener('scroll', pedir, { passive: true });
  D.addEventListener('visibilitychange', pedir);
  if (banda) descs.forEach((el, j) => {
    el.addEventListener('pointerenter', () => { encima = j; pedir(); });
    el.addEventListener('pointerleave', () => { if (encima === j) { encima = -1; pedir(); } });
  });
})();
