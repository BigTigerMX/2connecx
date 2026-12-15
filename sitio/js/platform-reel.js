/* Carrusel de plataformas. Antes se movía cambiando scrollLeft en cada cuadro (eso recalcula la página y se
   nota trabado) y al tocarlo aparecía la barra de desplazamiento abajo. Ahora:
   - El riel se mueve con transform (lo resuelve la tarjeta gráfica) y da la vuelta sin costura: hay dos copias.
   - Se arrastra con el mouse o el dedo y al soltarlo sigue con inercia; el scroll vertical del dedo no se bloquea.
   - Flechas: avanzan una tarjeta con aceleración suave. Teclado: ← → cuando el carrusel tiene el foco.
   - Tocar una tarjeta la «excita» (órbitas más grandes y una onda); se detiene mientras el mouse está encima.
   - Después de tocarlo vuelve a avanzar solo a los pocos segundos, salvo que lo hayan pausado con el botón.
   - Fuera de pantalla no corre nada, ni el riel ni los electrones. «Reducir movimiento»: no avanza solo. */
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
  for (let i = 0; i < 2; i++) {
    const copia = group.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    copia.inert = true;
    track.appendChild(copia);
  }

  const VEL = 0.034;          // px por milisegundo: ~34 px/s, se lee sin perseguirlo
  const ESPERA = 3500;        // tras tocarlo, ms antes de volver a avanzar solo
  let x = 0, ciclo = 1, auto = !motion.matches, visible = false, encima = false, foco = false;
  let arrastre = null, inercia = 0, tween = null, frame = 0, previo = 0, reanudar = 0, recienArrastrado = false;

  const medir = () => { ciclo = Math.max(1, group.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0)); };
  const paso = () => { const [a, b] = group.children; return b ? b.offsetLeft - a.offsetLeft : 300; };
  const pintar = () => { x = ((x % ciclo) + ciclo) % ciclo; track.style.transform = `translate3d(${-x.toFixed(2)}px,0,0)`; };
  const avanzaSolo = () => auto && !encima && !foco && performance.now() > reanudar;
  const ocupado = () => tween || arrastre || Math.abs(inercia) > .005 || avanzaSolo() || performance.now() < reanudar;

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
    frame = visible && !document.hidden && ocupado() ? requestAnimationFrame(bucle) : 0;
  }
  const despertar = () => { if (!frame && visible) { previo = 0; frame = requestAnimationFrame(bucle); } };
  const pausaCorta = () => { reanudar = performance.now() + ESPERA; despertar(); };

  function ir(dir) {
    medir();
    const de = tween ? tween.a : x;
    tween = { de: x, a: de + paso() * dir, t0: performance.now(), dur: motion.matches ? 1 : 620 };
    inercia = 0;
    pausaCorta();
  }

  function setAuto(on) {
    auto = on;
    if (toggle) toggle.setAttribute('aria-pressed', String(on));
    reanudar = 0;
    despertar();
  }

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
  const soltar = (e) => {
    if (!arrastre || (e && e.pointerId !== arrastre.id)) return;
    if (arrastre.movido) {
      inercia = Math.max(-2.2, Math.min(2.2, arrastre.vel));
      recienArrastrado = true;
      setTimeout(() => { recienArrastrado = false; }, 0);
    } else if (e && e.type === 'pointerup') {
      // un toque sin arrastrar: excita la tarjeta tocada
      const t = e.target.closest && e.target.closest('.platform-orbit');
      if (t) excitar(t);
    }
    view.classList.remove('arrastrando');
    arrastre = null;
    pausaCorta();
  };
  view.addEventListener('pointerup', soltar);
  view.addEventListener('pointercancel', () => { if (arrastre) { view.classList.remove('arrastrando'); arrastre = null; pausaCorta(); } });
  view.addEventListener('click', (e) => { if (recienArrastrado) { e.preventDefault(); e.stopPropagation(); } }, true);

  function excitar(t) {
    for (const o of track.querySelectorAll('.platform-orbit.activa')) if (o !== t) o.classList.remove('activa');
    t.classList.remove('activa');
    void t.offsetWidth;            // reinicia la onda aunque ya estuviera activa
    t.classList.add('activa');
    clearTimeout(t._fin);
    t._fin = setTimeout(() => t.classList.remove('activa'), 2600);
  }

  // ---------------------------------------------------------------- mouse, foco y teclado
  view.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { encima = true; } });
  view.addEventListener('pointerleave', () => { encima = false; despertar(); });
  reel.addEventListener('focusin', () => { foco = view.contains(document.activeElement); });
  reel.addEventListener('focusout', () => { foco = false; despertar(); });
  view.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
  });

  if (controls) {
    controls.hidden = false;
    for (const b of controls.querySelectorAll('[data-platform-step]')) b.addEventListener('click', () => ir(Number(b.dataset.platformStep)));
  }
  if (toggle) toggle.addEventListener('click', () => setAuto(!auto));
  motion.addEventListener('change', () => setAuto(!motion.matches));

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    reel.classList.toggle('en-pausa', !visible);
    if (visible) despertar();
  }, { rootMargin: '80px 0px' }).observe(reel);
  new ResizeObserver(() => { medir(); pintar(); }).observe(group);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) despertar(); });

  medir();
  setAuto(auto);
})();
