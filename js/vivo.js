/* 2ConnecX — capa «viva»: fondo de fibras ópticas, títulos que suben palabra por palabra, etiquetas que se
   decodifican, numerales gigantes con profundidad, teletipo del portafolio y cinta de tecnologías en marcha.
   También cuida el rendimiento: todo lo animado que queda fuera de pantalla se pausa (en iPhone era lo que
   trababa la página). Con «reducir movimiento» no se anima nada y todo queda completo y quieto. */
(() => {
  const D = document, W = window, R = D.documentElement;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const movil = W.matchMedia('(max-width: 760px)').matches;
  const t = (k) => (W.siteI18n ? W.siteI18n.t(k) : k);

  /* ---------------------------------------------------------------- fondo: fibras ópticas
     Hebras que cruzan la pantalla siguiendo un campo de flujo que cambia con el tiempo y con el scroll; cada una
     lleva un pulso de luz. Se dibuja a media resolución (el brillo se ve igual y cuesta cuatro veces menos),
     a ~30 cuadros por segundo, y se detiene con la pestaña oculta. */
  const capa = $('.fondo-vivo');
  if(capa){
    const cv = capa.querySelector('canvas'), ctx = cv.getContext('2d', { alpha: false });
    const ESC = movil ? .45 : .6, N = movil ? 18 : 40, PASOS = movil ? 26 : 40;
    let ultimoScroll = 0, brillo = null;
    let ancho = 0, alto = 0, fibras = [], col = null, desliz = 0, deslizMeta = 0;
    const raton = { x: -1e4, y: -1e4, mx: -1e4, my: -1e4 };
    const hex = (h) => { h = h.trim().replace('#', ''); if(h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    function colores(){
      const cs = getComputedStyle(R), claro = R.dataset.theme === 'light';
      col = { claro, fondo: cs.getPropertyValue('--fondo'), azul: hex(cs.getPropertyValue('--azul')), cian: hex(cs.getPropertyValue('--cian')), menta: hex(cs.getPropertyValue('--menta')) };
    }
    // el resplandor se pinta una vez en un lienzo aparte y luego sólo se copia (crear degradados en cada cuadro cuesta)
    function pintarBrillo(){
      const r = Math.round(Math.max(ancho, alto) * .6); brillo = D.createElement('canvas'); brillo.width = brillo.height = r * 2;
      const b = brillo.getContext('2d'), g = b.createRadialGradient(r, r, 0, r, r, r);
      g.addColorStop(0, `rgba(${col.azul},${col.claro ? .10 : .16})`); g.addColorStop(1, `rgba(${col.azul},0)`);
      b.fillStyle = g; b.fillRect(0, 0, r * 2, r * 2);
    }
    const tono = (k) => k < .5 ? mezcla(col.azul, col.cian, k * 2) : mezcla(col.cian, col.menta, (k - .5) * 2);
    // campo de flujo: suma de senos, suave, barato y sin tablas de ruido
    const campo = (x, y, s) => Math.sin(x * 1.7 + s * .33) * .55 + Math.sin(y * 2.3 - s * .26 + x * .8) * .45 + Math.sin((x - y) * 1.15 + s * .17) * .35;
    let pts = null;
    function medir(){
      ancho = cv.width = Math.round(W.innerWidth * ESC); alto = cv.height = Math.round(W.innerHeight * ESC);
      fibras = Array.from({ length: N }, (_, i) => ({ y0: (i + .5) / N, fase: Math.random() * 6.28, vel: .05 + Math.random() * .07, pulso: Math.random(), rapidez: .08 + Math.random() * .1, k: i / (N - 1) }));
      pts = new Float32Array((PASOS + 1) * 2); brillo = null;
    }
    function dibujar(s, dt){
      desliz += (deslizMeta - desliz) * .08;
      raton.x += (raton.mx - raton.x) * .12; raton.y += (raton.my - raton.y) * .12;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = col.fondo; ctx.fillRect(0, 0, ancho, alto);
      // resplandor que deriva despacio
      const gx = ancho * (.72 + Math.sin(s * .07) * .12), gy = alto * (.28 + Math.cos(s * .05) * .1);
      if(!brillo) pintarBrillo();
      ctx.drawImage(brillo, gx - brillo.width / 2, gy - brillo.height / 2);
      const paso = ancho * 1.16 / PASOS, rr = 150 * ESC, rr2 = rr * rr;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for(const f of fibras){
        let x = -ancho * .08, y = (f.y0 + Math.sin(s * f.vel + f.fase) * .045) * alto;
        for(let p = 0; p <= PASOS; p++){
          pts[p * 2] = x; pts[p * 2 + 1] = y;
          const a = campo(x / ancho * 2.1, y / alto * 2.1 + desliz + f.k * .25, s) * .44;
          x += Math.cos(a) * paso; y += Math.sin(a) * paso;
          const dx = x - raton.x, dy = y - raton.y, d2 = dx * dx + dy * dy;
          if(d2 < rr2){ const d = Math.sqrt(d2) || 1, emp = (1 - d / rr) * 22 * ESC; x += dx / d * emp * .4; y += dy / d * emp; }
        }
        const c = tono(f.k);
        ctx.strokeStyle = `rgba(${c},${col.claro ? .15 : .11})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
        for(let p = 1; p <= PASOS; p++) ctx.lineTo(pts[p * 2], pts[p * 2 + 1]);
        ctx.stroke();
        // pulso de luz recorriendo la hebra
        f.pulso = (f.pulso + dt * f.rapidez) % 1.25;
        const cab = Math.floor(f.pulso * PASOS), largo = 7;
        if(cab > 1 && cab - largo < PASOS){
          const ini = Math.max(0, cab - largo), fin = Math.min(PASOS, cab);
          ctx.globalCompositeOperation = col.claro ? 'source-over' : 'lighter';
          for(const [w, al] of [[5, col.claro ? .07 : .08], [1.4, col.claro ? .42 : .55]]){
            ctx.strokeStyle = `rgba(${c},${al})`; ctx.lineWidth = w;
            ctx.beginPath(); ctx.moveTo(pts[ini * 2], pts[ini * 2 + 1]);
            for(let p = ini + 1; p <= fin; p++) ctx.lineTo(pts[p * 2], pts[p * 2 + 1]);
            ctx.stroke();
          }
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    }
    colores(); medir();
    new MutationObserver(() => { colores(); brillo = null; if(quieto) dibujar(3, 0); }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
    let tmr; W.addEventListener('resize', () => { clearTimeout(tmr); tmr = setTimeout(() => { medir(); if(quieto) dibujar(3, 0); }, 150); });
    W.addEventListener('scroll', () => { deslizMeta = W.scrollY / W.innerHeight * .32; ultimoScroll = performance.now(); }, { passive: true });
    if(!movil) W.addEventListener('pointermove', (e) => { raton.mx = e.clientX * ESC; raton.my = e.clientY * ESC; }, { passive: true });
    if(quieto) dibujar(3, 0);
    else {
      let previo = 0, ultimo = 0;
      const cuadro = (ahora) => {
        // mientras se hace scroll el fondo baja a ~12 cuadros: la página tiene prioridad
        const espera = ahora - ultimoScroll < 160 ? 80 : 33;
        if(!D.hidden && ahora - previo > espera){ const dt = Math.min(.1, (ahora - (ultimo || ahora)) / 1000); ultimo = ahora; previo = ahora; dibujar(ahora / 1000, dt); }
        requestAnimationFrame(cuadro);
      };
      requestAnimationFrame(cuadro);
    }
    capa.classList.add('lista');
  }

  /* ---------------------------------------------------------------- pausa fuera de pantalla
     Los mapas (SVG con animateMotion) y los paneles con borde de luz sólo corren mientras se ven. */
  if('IntersectionObserver' in W){
    const io = new IntersectionObserver((es) => {
      for(const e of es){
        const el = e.target, ve = e.isIntersecting && !quieto;
        if(el.pauseAnimations) ve ? el.unpauseAnimations() : el.pauseAnimations();
        else el.classList.toggle('en-pausa', !ve);
      }
    }, { rootMargin: '120px 0px' });
    $$('svg').filter((s) => s.querySelector('animate, animateMotion, animateTransform')).forEach((s) => io.observe(s));
    $$('.flujo-mig, .cinta, .heroe, .final').forEach((el) => io.observe(el));
  }
  if(quieto) return;

  /* ---------------------------------------------------------------- cinta de tecnologías en marcha
     (se duplica el contenido para que el ciclo no tenga costura; la copia no la lee el lector de pantalla) */
  $$('.cinta__pista').forEach((p) => {
    if(p.dataset.doble) return;
    [...p.children].forEach((n) => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); p.appendChild(c); });
    p.dataset.doble = '1'; p.closest('.cinta').classList.add('cinta--viva');
  });

  /* ---------------------------------------------------------------- títulos que suben palabra por palabra */
  const titulos = $$('.svc__titulo, .fusion-intro h1, .flujo-mig h3, .titulo-2, .final h2');
  function partirPalabras(el){
    let i = 0;
    const recorrer = (nodo) => {
      for(const n of [...nodo.childNodes]){
        if(n.nodeType === 1){ recorrer(n); continue; }
        if(n.nodeType !== 3 || !n.textContent.trim()) continue;
        const grad = getComputedStyle(n.parentElement).backgroundClip === 'text' || getComputedStyle(n.parentElement).webkitBackgroundClip === 'text';
        const fr = D.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if(!w) return;
          if(/^\s+$/.test(w)){ fr.appendChild(D.createTextNode(w)); return; }
          const a = D.createElement('span'), b = D.createElement('span');
          a.className = 'pal'; b.textContent = w; b.style.setProperty('--i', i++); if(grad) b.className = 'pal--grad';
          a.appendChild(b); fr.appendChild(a);
        });
        n.replaceWith(fr);
      }
    };
    el._original = el.innerHTML; recorrer(el); el.classList.add('palabras');
  }
  // cuando terminan de subir, el título vuelve a ser texto normal: cientos de piezas sueltas encarecían cada cuadro de scroll
  const soltar = (el) => setTimeout(() => { if(el.querySelector('.pal') && el._original){ el.innerHTML = el._original; el.classList.remove('palabras'); } }, 1300 + el.querySelectorAll('.pal').length * 55);
  const ioT = new IntersectionObserver((es) => { for(const e of es) if(e.isIntersecting){ e.target.classList.add('sube'); soltar(e.target); ioT.unobserve(e.target); } }, { threshold: .2 });
  titulos.forEach((el) => { partirPalabras(el); ioT.observe(el); });
  // al cambiar de idioma i18n reescribe los títulos con texto normal (ya visibles); los que aún no subían se vuelven a partir
  W.addEventListener('languagechange', () => titulos.forEach((el) => { if(!el.classList.contains('sube')) partirPalabras(el); }));

  /* ---------------------------------------------------------------- etiquetas que se decodifican */
  const GLIFOS = 'ABCDEFGHKMNPRSTUVXZ0123456789<>/#=+';
  const etiquetas = $$('.svc__num, .etiqueta > span, .migration-map-kicker, .svc__scope, .orbit-caption > span[data-i18n]').filter((el) => !el.children.length);
  function decodificar(el){
    const final = el.textContent, turno = (el._dec = (el._dec || 0) + 1), ini = performance.now(), dur = 650 + final.length * 18;
    let previo = 0;
    const paso = (ahora) => {
      if(el._dec !== turno) return;
      // 25 cambios por segundo bastan para el efecto y cuestan la mitad de recálculos que 60
      if(ahora - previo < 40 && ahora - ini < dur){ requestAnimationFrame(paso); return; }
      previo = ahora;
      const p = Math.min(1, (ahora - ini) / dur);
      let s = '';
      for(let i = 0; i < final.length; i++){
        const c = final[i];
        s += (c === ' ' || i / final.length < p * 1.15 - .15) ? c : GLIFOS[(Math.random() * GLIFOS.length) | 0];
      }
      el.textContent = p < 1 ? s : final;
      if(p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  const ioE = new IntersectionObserver((es) => { for(const e of es) if(e.isIntersecting){ decodificar(e.target); ioE.unobserve(e.target); } }, { threshold: .6 });
  etiquetas.forEach((el) => ioE.observe(el));
  // si cambia el idioma a media decodificación, gana el texto nuevo
  W.addEventListener('languagechange', () => etiquetas.forEach((el) => { el._dec = (el._dec || 0) + 1; }), true);

  /* ---------------------------------------------------------------- numerales gigantes con profundidad */
  const gigantes = $$('.svc__gigante');
  let sucio = true;
  W.addEventListener('scroll', () => { sucio = true; }, { passive: true });
  const mover = () => {
    if(sucio){
      sucio = false;
      // primero se leen todas las posiciones y después se escribe: intercalarlas obligaba a recalcular la página
      const vh = W.innerHeight, rects = gigantes.map((g) => g.parentElement.getBoundingClientRect());
      gigantes.forEach((g, n) => {
        const r = rects[n];
        if(r.bottom < -200 || r.top > vh + 200) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        g.style.transform = `translate3d(0, ${(p * (movil ? 36 : 140)).toFixed(1)}px, 0)`;
        // el relleno sólo se repinta cuando cambia de escalón (cada 5 %), no en cada cuadro
        const luz = Math.round(Math.max(0, 1 - Math.abs(p) * 1.6) * 20) / 20;
        if(g._luz !== luz){ g._luz = luz; g.style.setProperty('--luz', luz); }
      });
    }
    requestAnimationFrame(mover);
  };
  if(gigantes.length) requestAnimationFrame(mover);

  /* ---------------------------------------------------------------- teletipo del portafolio */
  const tele = $('.teletipo__txt');
  if(tele){
    const CLAVES = ['managedTitle', 'migrationsTitle', 'implementationsTitle', 'aiTitle', 'ppNav'];
    let k = 0, n = 0, borrando = false;
    const tic = () => {
      const palabra = t(CLAVES[k]).replace(/<[^>]+>/g, '');
      if(!borrando){ n++; tele.textContent = palabra.slice(0, n); if(n >= palabra.length){ borrando = true; return setTimeout(tic, 1700); } return setTimeout(tic, 55 + Math.random() * 40); }
      n--; tele.textContent = palabra.slice(0, n);
      if(n <= 0){ borrando = false; k = (k + 1) % CLAVES.length; return setTimeout(tic, 260); }
      setTimeout(tic, 26);
    };
    setTimeout(tic, 900);
  }
})();
