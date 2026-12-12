/* 2ConnecX — movimiento e interacción. Sin librerías: un solo bucle de requestAnimationFrame
   reparte el trabajo de scroll (rueda de valores, frase, paralaje, barra de avance) y los lienzos
   sólo se dibujan cuando están en pantalla. Con «reducir movimiento» todo queda quieto y completo. */
(() => {
  'use strict';
  const D = document, R = D.documentElement, W = window;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = W.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const t = (k) => (W.siteI18n ? W.siteI18n.t(k) : k);

  /* ---------- tema claro / oscuro (mismas llaves que el sitio original) */
  const temaBtn = $('#tema');
  function pintarTema(){
    const claro = R.dataset.theme === 'light';
    if(!temaBtn) return;
    temaBtn.setAttribute('aria-pressed', String(claro));
    const accion = t(claro ? 'darkAction' : 'lightAction');
    temaBtn.setAttribute('aria-label', accion); temaBtn.title = accion;
    const txt = $('.tema-txt', temaBtn); if(txt) txt.textContent = t(claro ? 'darkMode' : 'lightMode');
    const m = $('meta[name="theme-color"]'); if(m) m.content = claro ? '#F4F7FB' : '#050A14';
  }
  if(temaBtn) temaBtn.addEventListener('click', () => {
    const tema = R.dataset.theme === 'light' ? 'dark' : 'light';
    R.dataset.theme = tema; try { localStorage.setItem('2connecx-theme', tema); } catch (_) {}
    pintarTema();
  });

  W.addEventListener('storage', e => {
    if(e.key === '2connecx-theme' || e.key === null) {
      R.dataset.theme = e.newValue === 'light' ? 'light' : 'dark'; pintarTema();
    }
  });
  if(quieto) D.querySelectorAll('svg').forEach(svg => { if(svg.pauseAnimations) svg.pauseAnimations(); });
  /* ---------- menú móvil */
  const nav = $('#nav'), menuBtn = $('#menu');
  function pintarMenu(){ if(!menuBtn) return; const ab = nav.classList.contains('abierta'); menuBtn.setAttribute('aria-expanded', String(ab)); menuBtn.setAttribute('aria-label', t(ab ? 'menuClose' : 'menuOpen')); }
  if(menuBtn){
    menuBtn.addEventListener('click', () => { nav.classList.toggle('abierta'); pintarMenu(); });
    nav.addEventListener('click', (e) => { if(e.target.closest('a')){ nav.classList.remove('abierta'); pintarMenu(); } });
    D.addEventListener('keydown', (e) => { if(e.key === 'Escape' && nav.classList.contains('abierta')){ nav.classList.remove('abierta'); pintarMenu(); menuBtn.focus(); } });
  }
  D.addEventListener('click', e => { if(nav && menuBtn && !nav.contains(e.target) && !menuBtn.contains(e.target)) { nav.classList.remove('abierta'); pintarMenu(); } });
  W.matchMedia('(min-width: 1100px)').addEventListener('change', () => { if(nav) nav.classList.remove('abierta'); pintarMenu(); });
  W.addEventListener('languagechange', () => { pintarTema(); pintarMenu(); partirTodo(); partirFrase(); });

  /* ---------- texto cinético: letras dentro de palabras con máscara */
  function partir(el){
    const fuente = el.dataset.fuente ? $(el.dataset.fuente) : null;
    const texto = (fuente || el).textContent.trim();
    if(!el.dataset.original) el.dataset.original = el.innerHTML;
    const sr = `<span class="sr">${texto}</span>`;
    let i = 0;
    const html = texto.split(' ').map((p) => `<span class="pal">${[...p].map((c) => `<span class="car" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
    el.innerHTML = sr + `<span aria-hidden="true">${html}</span>`;
    if(el.classList.contains('degradado')){ const cs = $$('.car', el), n = Math.max(cs.length - 1, 1); cs.forEach((c, k) => c.style.setProperty('--pos', `${(k / n * 100).toFixed(1)}%`)); el.style.setProperty('--bw', `${Math.max(cs.length, 2) * 100}%`); }
    el.classList.remove('listo');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('listo')));
  }
  function partirTodo(){ if(quieto) return; $$('[data-kin]').forEach((el) => { const k = el.dataset.i18nKin; if(k) el.textContent = t(k); partir(el); }); }
  partirTodo();

  /* ---------- franjas tipo código de barras (destapan fotos) */
  function franjas(contenedor, n = 18){
    const f = D.createElement('div'); f.className = 'franjas'; f.setAttribute('aria-hidden', 'true');
    for(let k = 0; k < n; k++){
      const i = D.createElement('i'), centro = Math.abs(k - (n - 1) / 2) / ((n - 1) / 2);
      i.style.setProperty('--g', (0.4 + Math.abs(Math.sin(k * 1.7)) * 1.8).toFixed(2));
      i.style.setProperty('--d', `${Math.round(centro * 150 + (k % 3) * 20)}ms`);
      i.style.setProperty('--o', k % 2 ? '0%' : '100%');
      f.appendChild(i);
    }
    contenedor.appendChild(f);
  }
  $$('[data-franjas]').forEach((el) => franjas(el, +el.dataset.franjas || 18));
  $$('.servicio__barrido').forEach((b) => { for(let k = 0; k < 12; k++){ const i = D.createElement('i'); i.style.setProperty('--g', (0.5 + Math.abs(Math.cos(k * 2.3)) * 1.6).toFixed(2)); i.style.setProperty('--d', `${k * 35}ms`); b.appendChild(i); } });

  /* ---------- aparecer al entrar */
  const io = 'IntersectionObserver' in W ? new IntersectionObserver((es) => { for(const e of es) if(e.isIntersecting){ e.target.classList.add('visto'); io.unobserve(e.target); } }, { threshold: 0, rootMargin: '0px 0px 12% 0px' }) : null;
  $$('.revela, [data-franjas]').forEach((el) => io ? io.observe(el) : el.classList.add('visto'));

  /* ---------- botones magnéticos, luz que sigue al cursor e inclinación 3D */
  if(fino && !quieto){
    $$('.boton').forEach((b) => {
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
    $$('.luz').forEach((c) => c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }));
    $$('[data-inclina]').forEach((c) => {
      c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`; });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  /* ---------- lienzos: flujo de datos como código de barras (referencia Voelkel) */
  const lienzos = [];
  function flujo(cv, modo){
    const c = cv.getContext('2d'); let w = 0, h = 0, dpr = 1, barras = [], visible = true;
    function medir(){
      dpr = Math.min(W.devicePixelRatio || 1, 1.5); w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      barras = []; let x = 0, k = 0;
      while(x < w + 40){ const g = 1 + ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1 * 7; barras.push({ x, g, f: k * 0.37 }); x += g + 3 + (k % 4 === 0 ? 4 : 0); k++; }
    }
    function dibujar(tt){
      c.clearRect(0, 0, w, h);
      const claro = R.dataset.theme === 'light';
      const cols = claro ? ['rgb(43,85,230)', 'rgb(11,139,174)', 'rgb(12,154,119)'] : ['rgb(61,107,255)', 'rgb(39,196,229)', 'rgb(57,221,178)'];
      // por color: un solo fillStyle y la transparencia con globalAlpha (crear una cadena rgba por barra y por cuadro ensuciaba la memoria)
      for(let g = 0; g < 3; g++){
        c.fillStyle = cols[g];
        for(const b of barras){
          if((b.f * 10 | 0) % 3 !== g) continue;
          const ola = 0.5 + 0.5 * Math.sin(b.x * 0.012 - tt * 1.4) * Math.cos(b.x * 0.004 + tt * 0.6);
          c.globalAlpha = modo === 'marco' ? 0.12 + 0.6 * ola : 0.2 + 0.7 * ola;
          if(modo === 'marco') c.fillRect(b.x, 0, b.g * (0.4 + ola), h);
          else { const alto = h * (0.15 + 0.85 * Math.pow(ola, 1.6)); c.fillRect(b.x, h - alto, b.g, alto); }
        }
      }
      c.globalAlpha = 1;
    }
    medir(); W.addEventListener('resize', medir);
    const obj = { dibujar, get visible(){ return visible; } };
    if(io) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(cv);
    lienzos.push(obj);
    dibujar(1.3);
  }
  $$('canvas[data-flujo]').forEach((cv) => flujo(cv, cv.dataset.flujo));

  /* ---------- frase que se ilumina palabra por palabra */
  const frase = $('[data-frase]');
  function partirFrase(){ if(!frase) return; const txt = frase.textContent.trim(); frase.innerHTML = `<span class="sr">${txt}</span><span aria-hidden="true">${txt.split(/\s+/).map((p) => `<span class="w">${p}</span>`).join(' ')}</span>`; }
  partirFrase();

  /* ---------- rueda de valores (referencia Wove) */
  const rueda = $('[data-rueda]');
  let items = [], descs = [], paso = 0;
  if(rueda){
    items = $$('.rueda__item', rueda); descs = $$('.rueda__desc > div', rueda);
    paso = 360 / Math.max(items.length * 2.4, 1);
    items.forEach((it, k) => it.style.setProperty('--a', `${k * paso}deg`));
  }

  /* ---------- paralaje en fotos */
  const paralaje = $$('[data-paralaje]');

  /* ---------- subnavegación de servicios */
  const subLinks = $$('.subnav a'), secciones = subLinks.map((a) => $(a.hash));

  /* ---------- barra superior: sólida al bajar, se esconde al bajar rápido y vuelve al subir */
  const barra = $('.barra'), progreso = $('.progreso');
  let ultimoY = W.scrollY, sucio = true;
  W.addEventListener('scroll', () => { sucio = true; }, { passive: true });
  W.addEventListener('resize', () => { sucio = true; });

  function scroll(){
    const y = W.scrollY, vh = W.innerHeight;
    if(barra){
      barra.classList.toggle('solida', y > 40);
      const abierto = nav && nav.classList.contains('abierta');
      barra.classList.toggle('oculta', !abierto && y > 500 && y > ultimoY + 4);
      if(y < ultimoY - 4) barra.classList.remove('oculta');
      D.body.classList.toggle('sin-barra', barra.classList.contains('oculta'));
    }
    ultimoY = y;
    if(progreso){ const tot = R.scrollHeight - vh; progreso.style.setProperty('--avance', tot > 0 ? (y / tot).toFixed(4) : 0); }
    if(frase){
      const r = frase.getBoundingClientRect(), p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.25)));
      const ws = $$('.w', frase); const n = Math.round(p * ws.length * 1.15);
      ws.forEach((w, i) => w.classList.toggle('on', i < n));
    }
    if(rueda){
      const r = rueda.getBoundingClientRect(), largo = r.height - vh, p = Math.min(1, Math.max(0, -r.top / Math.max(largo, 1)));
      const total = (items.length - 1) * paso, giro = -p * total;
      rueda.style.setProperty('--p', p.toFixed(4));
      $('.rueda__circulo', rueda).style.setProperty('--giro', `${giro.toFixed(2)}deg`);
      const activo = Math.round(p * (items.length - 1));
      items.forEach((it, k) => { const dist = Math.abs(k * paso + giro); it.classList.toggle('activo', k === activo); it.style.setProperty('--op', Math.max(0.08, 1 - dist / (paso * 2.6)).toFixed(2)); });
      descs.forEach((d, k) => d.classList.toggle('activo', k === activo));
    }
    if(!quieto) for(const el of paralaje){
      const r = el.getBoundingClientRect(); if(r.bottom < -100 || r.top > vh + 100) continue;
      const p = (r.top + r.height / 2 - vh / 2) / vh; const img = el.querySelector('img');
      if(img) img.style.transform = `translate3d(0, ${(-p * (+el.dataset.paralaje || 60) - 8).toFixed(1)}px, 0)`;
    }
    if(subLinks.length){
      let act = -1; secciones.forEach((s, k) => { if(s && s.getBoundingClientRect().top < vh * 0.4) act = k; });
      subLinks.forEach((a, k) => {
        const era = a.classList.contains('activo');
        a.classList.toggle('activo', k === act);
        // en celular la subnavegación se desliza de lado: la pestaña activa se trae a la vista
        if(k === act && !era){ const ul = a.closest('ol'); if(ul && ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left:a.parentElement.offsetLeft - 16, behavior:'smooth' }); }
      });
    }
  }

  let previo = 0;
  function cuadro(ahora){
    if(sucio){ sucio = false; scroll(); }
    // las barras van a la frecuencia de la pantalla (a 30 cuadros se veían entrecortadas)
    if(!quieto && ahora - previo > 12){ previo = ahora; for(const l of lienzos) if(l.visible) l.dibujar(ahora / 1000); }
    requestAnimationFrame(cuadro);
  }
  pintarTema(); pintarMenu(); scroll(); requestAnimationFrame(cuadro);

  /* ciclo de personas y procesos: la etapa encendida sigue al paquete que recorre el anillo.
     Se lee el reloj del propio SVG (las animaciones CSS arrancan a otro tiempo y se desfasan). */
  const ciclo = $('.ciclo__svg');
  if(ciclo && ciclo.getCurrentTime){
    const nodos = $$('.ciclo__nodo', ciclo), etapas = $$('.ciclo__etapas li');
    let etapa = -1;
    const marcar = () => {
      const k = Math.floor((ciclo.getCurrentTime() % 10) / 2) % 5;
      if(k === etapa) return; etapa = k;
      nodos.forEach((n, i) => n.classList.toggle('activo', i === k));
      etapas.forEach((e, i) => e.classList.toggle('activo', i === k));
    };
    marcar(); if(!quieto) setInterval(marcar, 200);
  }

  /* año del pie */
  $$('[data-anio]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
