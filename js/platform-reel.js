/* Carrusel de plataformas: cada tarjeta es un átomo.
   - El riel se mueve con transform (lo resuelve la tarjeta gráfica) y da la vuelta sin costura: hay dos copias.
     Antes cambiaba scrollLeft en cada cuadro (recalcula la página y se nota trabado) y al tocarlo salía la barra.
   - Las plataformas de cada tarjeta (VMware, Nutanix…) orbitan alrededor del núcleo, repartidas a la misma distancia
     para que nunca se encimen y siempre derechas para leerse. Las de enfrente se ven un poco más grandes y pasan
     por delante del núcleo; las de atrás, por detrás. Sólo se calculan las tarjetas que están a la vista.
   - Tocar una tarjeta (o «Ver servicios») la voltea: atrás dice qué administramos, migramos e implementamos de esa
     tecnología. Mientras hay una volteada el riel se detiene.
   - Se arrastra con el mouse o el dedo, con inercia; el scroll vertical del dedo no se bloquea. Flechas y teclado.
   - Fuera de pantalla no corre nada. «Reducir movimiento»: no avanza solo y las órbitas se quedan quietas. */
(() => {
  const reel = document.querySelector('.platform-reel');
  if (!reel) return;
  const view = reel.querySelector('.platform-reel__view');
  const track = reel.querySelector('.platform-reel__track');
  const group = reel.querySelector('.platform-reel__group');
  const controls = reel.querySelector('.platform-reel__controls');
  const toggle = reel.querySelector('.platform-reel__toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!view || !track || !group) return;

  reel.classList.add('platform-reel--js');
  // Copias para el giro sin costura. No llevan inert (no se podrían tocar con el dedo): se esconden del lector de
  // pantalla y sus botones y ligas salen del orden de tabulación.
  for (let i = 0; i < 2; i++) {
    const copia = group.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    copia.querySelectorAll('a, button').forEach((e) => { e.tabIndex = -1; });
    track.appendChild(copia);
  }

  const VEL = 0.034;          // px por milisegundo: ~34 px/s, se lee sin perseguirlo
  const ESPERA = 3500;        // tras tocarlo, ms antes de volver a avanzar solo
  const ORBITA = { rx: 86, ry: 44, giro: -14 * Math.PI / 180, vel: 0.00034 };   // la elipse .atomo__ruta del SVG
  let x = 0, ciclo = 1, ancho = 0, auto = !motion.matches, visible = false, encima = false, foco = false;
  let arrastre = null, inercia = 0, tween = null, frame = 0, previo = 0, reanudar = 0, recienArrastrado = false;

  // ---------------------------------------------------------------- tarjetas y sus órbitas
  const tarjetas = [...track.querySelectorAll('.platform-orbit')].map((el, n) => {
    const chips = [...el.querySelectorAll('.platform-orbit__labels li')];
    const k = n % group.children.length;
    return { el, chips, izq: 0, fase: k * 0.9, sentido: k % 2 ? -1 : 1,
             cara: el.querySelector('.platform-orbit__cara'), dorso: el.querySelector('.platform-orbit__dorso'),
             ver: el.querySelector('.platform-orbit__ver'), copia: n >= group.children.length };
  });
  tarjetas.forEach((t) => { if (t.dorso) t.dorso.inert = true; });

  function colocar(t, ahora) {
    const n = t.chips.length;
    const base = t.fase + (motion.matches ? 0 : ahora * ORBITA.vel * t.sentido);
    const c = Math.cos(ORBITA.giro), s = Math.sin(ORBITA.giro);
    for (let i = 0; i < n; i++) {
      const a = base + (i * 2 * Math.PI) / n;
      const x0 = ORBITA.rx * Math.cos(a), y0 = ORBITA.ry * Math.sin(a);
      const px = x0 * c - y0 * s, py = x0 * s + y0 * c;
      const prof = Math.sin(a);                       // 1 = enfrente, -1 = atrás
      const esc = 0.86 + 0.14 * (prof + 1) / 2;
      const chip = t.chips[i];
      chip.style.transform = `translate(-50%,-50%) translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scale(${esc.toFixed(3)})`;
      const delante = prof > 0.15;
      if (chip._delante !== delante) { chip._delante = delante; chip.classList.toggle('delante', delante); }
    }
  }

  const medir = () => {
    ciclo = Math.max(1, group.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0));
    ancho = view.clientWidth;
    tarjetas.forEach((t) => {
      t.izq = t.el.offsetLeft; t.w = t.el.offsetWidth;
      // la órbita de las plataformas se centra en el núcleo real del átomo (el título de arriba cambia de alto)
      const at = t.el.querySelector('.atomo'), ul = t.el.querySelector('.platform-orbit__labels');
      if (at && ul) ul.style.top = `${at.offsetTop + at.offsetHeight / 2}px`;
    });
  };
  const paso = () => { const [a, b] = group.children; return b ? b.offsetLeft - a.offsetLeft : 300; };
  const pintar = () => { x = ((x % ciclo) + ciclo) % ciclo; track.style.transform = `translate3d(${-x.toFixed(2)}px,0,0)`; };
  const hayVolteada = () => tarjetas.some((t) => t.el.classList.contains('volteada'));
  const avanzaSolo = () => auto && !encima && !foco && !hayVolteada() && performance.now() > reanudar;

  function bucle(t) {
    const dt = previo ? Math.min(t - previo, 50) : 16;
    previo = t;
    if (tween) {
      const p = Math.min(1, (t - tween.t0) / tween.dur), e = 1 - Math.pow(1 - p, 3);
      x = tween.de + (tween.a - tween.de) * e;
      if (p >= 1) tween = null;
    } else if (!arrastre && Math.abs(inercia) > .005) {
      x += inercia * dt;
      inercia *= Math.pow(.93, dt / 16);
    } else if (!arrastre && avanzaSolo()) {
      x += VEL * dt;
    }
    pintar();
    // sólo las tarjetas a la vista (las copias también cuentan: son las que se ven al dar la vuelta)
    for (const c of tarjetas) {
      const izq = c.izq - x;
      if (izq + c.w > -40 && izq < ancho + 40) colocar(c, t);
    }
    frame = visible && !document.hidden && !motion.matches ? requestAnimationFrame(bucle) : 0;
  }
  const despertar = () => { if (!frame && visible) { previo = 0; frame = requestAnimationFrame(bucle); } };
  const pausaCorta = () => { reanudar = performance.now() + ESPERA; despertar(); };

  function ir(dir) {
    medir();
    const de = tween ? tween.a : x;
    tween = { de: x, a: de + paso() * dir, t0: performance.now(), dur: motion.matches ? 1 : 620 };
    inercia = 0;
    pausaCorta();
    if (motion.matches) { x = tween.a; tween = null; pintar(); }
  }

  function setAuto(on) {
    auto = on;
    if (toggle) toggle.setAttribute('aria-pressed', String(on));
    reanudar = 0;
    despertar();
  }

  // ---------------------------------------------------------------- voltear
  function voltear(t, abrir) {
    for (const o of tarjetas) if (o !== t && o.el.classList.contains('volteada')) voltear(o, false);
    t.el.classList.toggle('volteada', abrir);
    if (t.ver) t.ver.setAttribute('aria-expanded', String(abrir));
    if (t.cara) t.cara.inert = abrir;
    if (t.dorso) t.dorso.inert = !abrir;
    if (!abrir) pausaCorta();
  }
  track.addEventListener('click', (e) => {
    if (recienArrastrado) return;
    const el = e.target.closest('.platform-orbit'); if (!el) return;
    const t = tarjetas.find((o) => o.el === el);
    if (e.target.closest('.platform-orbit__ver')) { voltear(t, true); if (!t.copia) t.dorso.querySelector('a, button')?.focus({ preventScroll: true }); }
    else if (e.target.closest('.platform-orbit__volver')) { voltear(t, false); if (!t.copia) t.ver?.focus({ preventScroll: true }); }
  });
  reel.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const t = tarjetas.find((o) => o.el.classList.contains('volteada'));
    if (t) { voltear(t, false); if (!t.copia) t.ver?.focus({ preventScroll: true }); }
  });

  // ---------------------------------------------------------------- arrastre con inercia
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    arrastre = { x0: e.clientX, base: x, ultX: e.clientX, ultT: e.timeStamp, vel: 0, movido: false, id: e.pointerId };
    tween = null; inercia = 0;
    despertar();
  });
  view.addEventListener('pointermove', (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const dx = e.clientX - arrastre.x0;
    if (!arrastre.movido) {
      if (Math.abs(dx) < 6) return;
      arrastre.movido = true;
      view.classList.add('arrastrando');
      try { view.setPointerCapture(e.pointerId); } catch (_) {}
    }
    x = arrastre.base - dx;
    const dt = e.timeStamp - arrastre.ultT;
    if (dt > 0) arrastre.vel = .8 * (-(e.clientX - arrastre.ultX) / dt) + .2 * arrastre.vel;
    arrastre.ultX = e.clientX; arrastre.ultT = e.timeStamp;
    pintar();
  });
  view.addEventListener('pointerup', (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    if (arrastre.movido) {
      inercia = Math.max(-2.2, Math.min(2.2, arrastre.vel));
      recienArrastrado = true;
      setTimeout(() => { recienArrastrado = false; }, 0);
    } else if (!e.target.closest('a, button')) {
      // un toque sin arrastrar en cualquier parte de la tarjeta la voltea (las ligas y botones hacen lo suyo)
      const el = e.target.closest('.platform-orbit');
      if (el) { const t = tarjetas.find((o) => o.el === el); voltear(t, !el.classList.contains('volteada')); }
    }
    view.classList.remove('arrastrando');
    arrastre = null;
    pausaCorta();
  });
  view.addEventListener('pointercancel', () => { if (arrastre) { view.classList.remove('arrastrando'); arrastre = null; pausaCorta(); } });
  view.addEventListener('click', (e) => { if (recienArrastrado) { e.preventDefault(); e.stopPropagation(); } }, true);

  // ---------------------------------------------------------------- mouse, foco y teclado
  view.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') encima = true; });
  view.addEventListener('pointerleave', () => { encima = false; despertar(); });
  reel.addEventListener('focusin', () => { foco = view.contains(document.activeElement); });
  reel.addEventListener('focusout', () => { foco = false; despertar(); });
  view.addEventListener('keydown', (e) => {
    if (e.target !== view) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
  });

  if (controls) {
    controls.hidden = false;
    for (const b of controls.querySelectorAll('[data-platform-step]')) b.addEventListener('click', () => ir(Number(b.dataset.platformStep)));
  }
  if (toggle) toggle.addEventListener('click', () => setAuto(!auto));
  motion.addEventListener('change', () => { setAuto(!motion.matches); tarjetas.forEach((t) => colocar(t, performance.now())); });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    reel.classList.toggle('en-pausa', !visible);
    if (visible) despertar();
  }, { rootMargin: '80px 0px' }).observe(reel);
  new ResizeObserver(() => { medir(); pintar(); tarjetas.forEach((t) => colocar(t, performance.now())); }).observe(group);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) despertar(); });
  window.addEventListener('languagechange', () => { medir(); tarjetas.forEach((t) => colocar(t, performance.now())); });

  medir();
  tarjetas.forEach((t) => colocar(t, performance.now()));
  setAuto(auto);
})();
