/* 2ConnecX — capa «viva» (el fondo animado vive en aurora.js): animación de inicio, títulos que suben palabra
   por palabra, etiquetas que se decodifican y cinta de tecnologías en marcha.
   También cuida el rendimiento: todo lo animado que queda fuera de pantalla se pausa (en iPhone era lo que
   trababa la página). Con «reducir movimiento» no se anima nada y todo queda completo y quieto. */
(() => {
  const D = document, W = window, R = D.documentElement;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- animación de inicio
     La cortina la pone un script en <head> (clase intro-on). Aquí se mide la carga de verdad —tipografías,
     la foto del encabezado y el evento load— y la barra avanza con eso; no es un adorno con tiempo fijo.
     Primera visita de la sesión: versión completa (mín. 1.9 s). Siguientes: sólo las franjas (mín. 0.35 s).
     Un clic o Escape la saltan. Al terminar se avisa con el evento «introfin». */
  const intro = $('.intro');
  const conIntro = !!intro && R.classList.contains('intro-on');
  if(conIntro){
    const corta = R.classList.contains('intro-corta'), t0 = performance.now();
    const minimo = corta ? 350 : 1900, maximo = corta ? 1600 : 4300;
    const barra = $('.intro__barra i', intro);
    const img = $('.heroe__foto img, .heroe__emblema img');
    const tareas = [
      D.fonts && D.fonts.ready,
      img && img.decode ? img.decode().catch(() => {}) : null,
      D.readyState === 'complete' ? null : new Promise((res) => W.addEventListener('load', res, { once: true })),
    ];
    let hechas = 0;
    const avanzar = () => { hechas++; if(barra) barra.style.transform = `scaleX(${Math.max(.05, hechas / tareas.length)})`; };
    const listas = Promise.all(tareas.map((p) => Promise.resolve(p).then(avanzar, avanzar)));
    let fin = false;
    const terminar = () => {
      if(fin) return; fin = true;
      if(barra) barra.style.transform = 'scaleX(1)';
      setTimeout(() => {
        R.classList.add('intro-fin'); W.dispatchEvent(new Event('introfin'));
        setTimeout(() => R.classList.add('intro-quitada'), 1700);
      }, corta ? 0 : 260);
    };
    Promise.race([
      listas.then(() => new Promise((res) => setTimeout(res, Math.max(0, minimo - (performance.now() - t0))))),
      new Promise((res) => setTimeout(res, maximo)),
    ]).then(terminar);
    intro.addEventListener('click', terminar);
    W.addEventListener('keydown', (e) => { if(e.key === 'Escape') terminar(); });
  }
  // lo que arranca «al entrar en pantalla» espera a que se vaya la cortina (si no, pasaría tapado)
  const trasIntro = (fn) => (conIntro && !R.classList.contains('intro-fin') ? W.addEventListener('introfin', fn, { once: true }) : fn());

  /* ---------------------------------------------------------------- pausa fuera de pantalla
     Los mapas (SVG con animateMotion) y los paneles animados sólo corren mientras se ven. */
  if('IntersectionObserver' in W){
    const io = new IntersectionObserver((es) => {
      for(const e of es){
        const el = e.target, ve = e.isIntersecting && !quieto;
        if(el.pauseAnimations) ve ? el.unpauseAnimations() : el.pauseAnimations();
        else el.classList.toggle('en-pausa', !ve);
      }
    }, { rootMargin: '120px 0px' });
    $$('svg').filter((s) => s.querySelector('animate, animateMotion, animateTransform')).forEach((s) => io.observe(s));
    $$('.flujo-mig, .cinta, .heroe, .final, .ecosystem, .pilares').forEach((el) => io.observe(el));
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
        const cs = getComputedStyle(n.parentElement), grad = cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text';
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
  const ioT = new IntersectionObserver((es) => { for(const e of es) if(e.isIntersecting){ e.target.classList.add('sube'); trasIntro(() => soltar(e.target)); ioT.unobserve(e.target); } }, { threshold: .2 });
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
  trasIntro(() => {
    const ioE = new IntersectionObserver((es) => { for(const e of es) if(e.isIntersecting){ decodificar(e.target); ioE.unobserve(e.target); } }, { threshold: .6 });
    etiquetas.forEach((el) => ioE.observe(el));
  });
  // si cambia el idioma a media decodificación, gana el texto nuevo
  W.addEventListener('languagechange', () => etiquetas.forEach((el) => { el._dec = (el._dec || 0) + 1; }), true);
})();
