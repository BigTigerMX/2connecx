/* Proyectos 2ConnecX — arrastrar y soltar con ratón, dedo o pluma (un solo camino: Pointer Events; el arrastre nativo de
   HTML no existe en el celular). Con el dedo hay que dejar presionado un momento: si no, se desplaza la pantalla.
   Arrastra:  [data-arr="id"]      Recibe:  [data-zona] con sus datos (estado, sprint, día…)
   data-zona="lista" enseña la línea de en dónde va a caer; data-zona="celda" sólo se ilumina. */
export function arrastrable(raiz, { alEmpezar, alSoltar, alTerminar }){
  let a = null;
  const linea = document.createElement('div'); linea.className = 'px-caida'; linea.hidden = true;

  raiz.addEventListener('pointerdown', (e) => {
    if(e.button || !e.isPrimary || a) return;
    const el = e.target.closest('[data-arr]');
    if(!el || e.target.closest('input, select, textarea, a, [data-noarr]')) return;
    a = { el, id: el.dataset.arr, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, p: e.pointerId, dedo: e.pointerType !== 'mouse', vivo: false };
    if(a.dedo) a.t = setTimeout(() => a && empezar(), 280);
  });
  addEventListener('pointermove', (e) => {
    if(!a || e.pointerId !== a.p) return;
    a.x = e.clientX; a.y = e.clientY;
    const d = Math.hypot(a.x - a.x0, a.y - a.y0);
    if(!a.vivo){ if(a.dedo){ if(d > 9) soltar(false); } else if(d > 5) empezar(); if(!a || !a.vivo) return; }
    e.preventDefault(); mover();
  }, { passive: false });
  addEventListener('pointerup', (e) => { if(a && e.pointerId === a.p) soltar(true); });
  addEventListener('pointercancel', (e) => { if(a && e.pointerId === a.p) soltar(false); });
  addEventListener('keydown', (e) => { if(e.key === 'Escape' && a?.vivo){ e.preventDefault(); e.stopPropagation(); soltar(false); } }, true);
  // en celular: mientras se arrastra no se desplaza la página ni sale el menú de «copiar»
  raiz.addEventListener('touchmove', (e) => { if(a?.vivo) e.preventDefault(); }, { passive: false });
  raiz.addEventListener('contextmenu', (e) => { if(a?.dedo) e.preventDefault(); });

  function empezar(){
    const r = a.el.getBoundingClientRect(), c = a.el.cloneNode(true);
    a.vivo = true; a.dx = a.x0 - r.left; a.dy = a.y0 - r.top;
    c.classList.add('px-fantasma'); c.removeAttribute('data-arr'); c.removeAttribute('data-k'); c.setAttribute('aria-hidden', 'true');
    c.style.width = `${r.width}px`; c.style.height = `${r.height}px`;
    a.clon = c; (raiz.closest('.px') || document.body).append(c, linea);
    a.el.classList.add('es-origen'); document.documentElement.classList.add('px-arrastrando');
    getSelection()?.removeAllRanges(); navigator.vibrate?.(12);
    alEmpezar?.(a.id); mover(); a.giro = requestAnimationFrame(correr);
  }
  function mover(){
    a.clon.style.transform = `translate3d(${a.x - a.dx}px, ${a.y - a.dy}px, 0) rotate(1.6deg)`;
    const bajo = document.elementFromPoint(a.x, a.y), zona = bajo?.closest('[data-zona]');
    if(a.zona && a.zona !== zona) a.zona.classList.remove('es-destino');
    a.zona = zona || null; linea.hidden = true;
    if(!zona) return;
    zona.classList.add('es-destino');
    if(zona.dataset.zona !== 'lista') return;
    const l = [...zona.querySelectorAll('[data-arr]')].filter((x) => x !== a.el && x.closest('[data-zona]') === zona);
    let i = l.findIndex((x) => { const r = x.getBoundingClientRect(); return a.y < r.top + r.height / 2; }); if(i < 0) i = l.length;
    a.i = i; a.antes = l[i - 1]?.dataset.arr || null; a.despues = l[i]?.dataset.arr || null;
    const z = zona.getBoundingClientRect(), ref = l[i]?.getBoundingClientRect(), pre = l[i - 1]?.getBoundingClientRect();
    const y = ref ? (pre ? (pre.bottom + ref.top) / 2 : ref.top - 4) : pre ? pre.bottom + 4 : z.top + 6;
    if(y < z.top - 12 || y > z.bottom + 12) return;
    linea.hidden = false; linea.style.transform = `translate3d(${z.left + 4}px, ${y - 1.5}px, 0)`; linea.style.width = `${z.width - 8}px`;
  }
  /* al acercarse a la orilla, lo que se pueda desplazar se desplaza solo */
  function correr(){
    if(!a?.vivo) return;
    for(let n = document.elementFromPoint(a.x, a.y); n && n !== document.body; n = n.parentElement){
      const r = n.getBoundingClientRect(), s = getComputedStyle(n), M = 54;
      if(/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2){ const v = a.y < r.top + M ? a.y - r.top - M : a.y > r.bottom - M ? a.y - r.bottom + M : 0; if(v){ n.scrollTop += v * .28; mover(); } }
      if(/(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 2){ const v = a.x < r.left + M ? a.x - r.left - M : a.x > r.right - M ? a.x - r.right + M : 0; if(v){ n.scrollLeft += v * .28; mover(); } }
    }
    a.giro = requestAnimationFrame(correr);
  }
  function soltar(vale){
    const b = a; a = null; clearTimeout(b.t); if(!b.vivo) return;
    cancelAnimationFrame(b.giro); b.clon.remove(); linea.remove(); linea.hidden = true;
    b.el.classList.remove('es-origen'); b.zona?.classList.remove('es-destino'); document.documentElement.classList.remove('px-arrastrando');
    // el clic que manda el navegador al soltar no debe abrir la tarjeta
    addEventListener('click', tragar, true); setTimeout(() => removeEventListener('click', tragar, true), 60);
    alTerminar?.();
    if(vale && b.zona) alSoltar(b.id, { ...b.zona.dataset }, { i: b.i ?? 0, antes: b.antes, despues: b.despues });
  }
  const tragar = (e) => { e.preventDefault(); e.stopPropagation(); };
}
