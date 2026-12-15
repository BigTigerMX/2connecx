/* 2ConnecX — fondo «red viva»: una retícula de puntos por la que corren pulsos de señal, como corriente por las
   pistas de un circuito (las del logo). Cada pulso es de un color de la marca y deja una estela corta; al pasar
   enciende los puntos que toca. El cursor ilumina la retícula a su alrededor y la retícula sube más lento que el
   contenido al hacer scroll, para dar profundidad.
   Sustituye a la aurora (aurora.js) con el mismo contrato:
   - Lo pinta la tarjeta gráfica con un solo shader (WebGL): una orden por cuadro, nada en el procesador.
   - Cada píxel sólo mira SU fila y SU columna de la retícula: el costo no crece con el número de pulsos.
   - Sin tarjeta gráfica real (emulación por software) → no se anima y la página entra en «modo ligero».
   - Pestaña oculta → se detiene. «Reducir movimiento» → un solo cuadro quieto.
   - Calidad automática: si el equipo no sostiene ~45 cuadros, baja resolución y luego dibuja en cuadros alternos.
   Para probar en un equipo sin tarjeta gráfica: ?aurora=forzar (mismo parámetro que antes). */
(() => {
  const D = document, W = window, R = D.documentElement;
  const capa = D.querySelector('.fondo-vivo');
  if(!capa) return;
  const cv = capa.querySelector('canvas');
  const forzar = /aurora=forzar/.test(location.search);
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: !forzar });
  W.auroraInfo = { motor: 'sin WebGL', estado: 'apagado' };   // lo lee el panel ?diag
  const ligero = () => R.classList.add('ligero');
  if(!gl){ ligero(); return; }
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const motor = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  W.auroraInfo = { motor: motor || 'desconocido', estado: 'apagado (sin tarjeta gráfica)' };
  if(!forzar && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(motor)){ ligero(); return; }
  W.auroraInfo.estado = 'animado';
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // los puntos miden 1–2 px: a media resolución parpadean. Se dibuja a resolución CSS (sin multiplicar por el dpr)
  let ESC = 1;

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r; uniform float k, t, sc, claro; uniform vec2 m;
uniform vec3 c0, c1, c2, c3, c4, c5, cp;
const float G = 34.;            // separación de la retícula, en px CSS
float h1(float n){ return fract(sin(n * 127.1 + 1.7) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float g(vec2 p, vec2 c, float s){ vec2 d = (p - c) / s; return exp(-dot(d, d)); }
// en oscuro la luz se suma; en claro se tiñe (sumar luz sobre blanco no se ve)
vec3 luz(vec3 col, vec3 c, float a){ return mix(col + c * a, mix(col, c, clamp(a, 0., 1.)), claro); }
vec3 paleta(float x){ return x < .34 ? c2 : x < .6 ? c3 : x < .82 ? c4 : c5; }
// un pulso que corre por una línea: estela detrás de la cabeza y un halo en la cabeza
// a = distancia a lo largo de la línea detrás de la cabeza (px), b = distancia perpendicular a la línea (px)
vec2 pulso(float a, float b){
  float estela = step(0., a) * exp(-a / 150.) * exp(-b * b / 1.1);
  float halo = exp(-(a * a + b * b) / 130.);
  return vec2(estela, halo);
}
void main(){
  vec2 V = r / k;                                              // ventana en px CSS
  vec2 px = vec2(gl_FragCoord.x, r.y - gl_FragCoord.y) / k;   // píxel en px CSS, origen arriba a la izquierda
  vec2 w = px + vec2(0., sc * .35);                            // la retícula sube a un tercio de la velocidad del contenido
  float T = t * .05;
  vec3 col = c0;
  // nebulosas: dan color y profundidad sin competir con el texto
  float A = mix(.55, 1., smoothstep(.6, 1.4, V.x / V.y));
  col = luz(col, c1, .15 * A * g(px, V * vec2(.84 + .05 * sin(T * 3.), .14 + .06 * cos(T * 2.3)), V.x * .42));
  col = luz(col, c4, .085 * A * g(px, V * vec2(.08 + .06 * cos(T * 2.6), .9 + .05 * sin(T * 1.9)), V.x * .38));
  col = luz(col, c2, .045 * A * g(px, V * vec2(.5 + .2 * sin(T * 1.4), .55 + .12 * sin(T * 1.7 + 1.)), V.x * .3));

  vec2 celda = floor(w / G);
  vec2 f = w - (celda + .5) * G;                               // distancia al centro del punto más cercano
  // cursor: los puntos cercanos crecen y se encienden
  vec2 dm = px - m;
  float cerca = exp(-dot(dm, dm) / 26000.);
  col = luz(col, c2, .05 * cerca);

  // pulsos horizontales: ~1 de cada 3 filas lleva uno, con su color, velocidad y sentido
  float hf = h1(celda.y * 1.37 + 3.1);
  float vaH = step(hf, .34);
  float dirH = hf < .17 ? 1. : -1.;
  float LH = V.x + 700.;
  float xH = mod(t * (70. + 110. * h1(celda.y * 7.7)) + h1(celda.y * 3.3) * LH, LH) - 350.;
  xH = dirH > 0. ? xH : V.x - xH;
  vec2 pH = vaH * pulso((xH - px.x) * dirH, f.y);
  vec3 colH = paleta(h1(celda.y * 5.1));

  // pulsos verticales: menos, para que domine la lectura horizontal
  float hc = h1(celda.x * 2.71 + 9.2);
  float vaV = step(hc, .2);
  float dirV = hc < .1 ? 1. : -1.;
  float LV = V.y + 700.;
  float yV = mod(t * (55. + 90. * h1(celda.x * 4.1)) + h1(celda.x * 8.8) * LV, LV) - 350.;
  yV = dirV > 0. ? yV : V.y - yV;
  vec2 pV = vaV * pulso((yV - px.y) * dirV, f.x);
  vec3 colV = paleta(h1(celda.x * 6.3 + 2.));

  // puntos: base tenue, más grandes cerca del cursor y encendidos donde pasa un pulso
  float d = length(f);
  float paso = max(pH.y, pV.y) + .5 * max(pH.x, pV.x) * step(abs(f.x), 3.) * step(abs(f.y), 3.);
  float radio = 1.15 + 1.1 * cerca + 1.4 * paso;
  float punto = smoothstep(radio + .9, radio - .4, d);
  float titila = .75 + .25 * sin(t * (.6 + h2(celda)) + h2(celda + 7.) * 6.28);
  col = luz(col, mix(cp, c2, cerca), punto * (.16 * titila + .42 * cerca) * (1. - claro * .35));
  col = luz(col, colH, pH.x * .5 + pH.y * .95);
  col = luz(col, colV, pV.x * .5 + pV.y * .95);

  col += (h2(gl_FragCoord.xy + fract(t)) - .5) / 170.;       // grano: evita bandas en los degradados
  gl_FragColor = vec4(col, 1.);
}`;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
  catch (e) { console.warn('red:', e.message); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['r', 'k', 't', 'sc', 'claro', 'm', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'cp'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });

  const hex = (v) => { v = (v || '').trim().replace('#', ''); if(v.length === 3) v = v.replace(/./g, '$&$&'); const x = parseInt(v || '0', 16); return [(x >> 16 & 255) / 255, (x >> 8 & 255) / 255, (x & 255) / 255]; };
  function colores(){
    const cs = getComputedStyle(R), claro = R.dataset.theme === 'light', v = (n) => hex(cs.getPropertyValue(n));
    gl.uniform3fv(U.c0, v('--fondo')); gl.uniform3fv(U.c1, v('--azul'));
    gl.uniform3fv(U.c2, v('--cian')); gl.uniform3fv(U.c3, v('--menta'));
    // violeta y oro: en claro, versiones más oscuras para que se lean sobre blanco
    gl.uniform3fv(U.c4, hex(claro ? '#6A4FD6' : '#A38AFB')); gl.uniform3fv(U.c5, hex(claro ? '#C27C0E' : (cs.getPropertyValue('--oro') || '#F2B544')));
    gl.uniform3fv(U.cp, claro ? v('--tenue') : hex('#8FA6C8'));
    gl.uniform1f(U.claro, claro ? 1 : 0);
  }
  const MAXPX = 1600000;   // ~1600×1000 px CSS; más grande se dibuja un poco más chico y el navegador lo estira
  function medir(){
    const k = Math.min(ESC, Math.sqrt(MAXPX / Math.max(1, W.innerWidth * W.innerHeight)));
    const w = Math.max(1, Math.round(W.innerWidth * k)), h = Math.max(1, Math.round(W.innerHeight * k));
    if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(U.r, w, h); gl.uniform1f(U.k, w / W.innerWidth); }
  }
  let sc = 0, scMeta = 0, mx = -2000, my = -2000, mxMeta = -2000, myMeta = -2000;
  const t0 = performance.now() - 40000 * Math.random();
  function cuadro(ahora){
    sc += (scMeta - sc) * .12; mx += (mxMeta - mx) * .14; my += (myMeta - my) * .14;
    // el tiempo da la vuelta cada hora: con números enormes el shader pierde precisión y los pulsos tiemblan
    gl.uniform1f(U.t, ((ahora - t0) / 1000) % 3600); gl.uniform1f(U.sc, sc); gl.uniform2f(U.m, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  colores(); medir();
  new MutationObserver(() => { colores(); if(quieto) cuadro(performance.now()); }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
  W.addEventListener('resize', () => { medir(); if(quieto) cuadro(performance.now()); });
  W.addEventListener('scroll', () => { scMeta = W.scrollY; }, { passive: true });
  W.addEventListener('pointermove', (e) => { if(e.pointerType !== 'mouse') return; mxMeta = e.clientX; myMeta = e.clientY; if(mx < -1000){ mx = mxMeta; my = myMeta; } }, { passive: true });
  D.addEventListener('pointerleave', () => { mxMeta = myMeta = -2000; });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); capa.classList.remove('lista'); });
  scMeta = sc = W.scrollY;

  let muestras = [], previo = 0, nivel = 0, par = false, ultimo = 0;
  function calidad(a){
    if(previo) muestras.push(a - previo); previo = a;
    if(muestras.length < 60) return;
    const med = muestras.sort((x, y) => x - y)[muestras.length >> 1]; muestras = [];
    if(med > 24 && nivel < 2){ nivel++; W.auroraInfo.estado = 'animado, calidad ' + (nivel === 1 ? 'reducida' : 'mínima'); if(nivel === 1){ ESC = .7; medir(); } }
    else if(med <= 24) previo = -1;
  }
  function arrancar(){
    if(quieto){ cuadro(performance.now()); capa.classList.add('lista'); return; }
    const bucle = (a) => {
      requestAnimationFrame(bucle);
      if(D.hidden){ previo = 0; return; }
      if(a - ultimo < 12) return;   // tope ~60-72 cuadros aunque el monitor sea de 120/144 Hz
      ultimo = a;
      if(previo !== -1) calidad(a);
      par = !par;
      if(nivel < 2 || par) cuadro(a);
    };
    requestAnimationFrame(bucle);
    capa.classList.add('lista');
  }
  const libre = () => ('requestIdleCallback' in W ? W.requestIdleCallback(arrancar, { timeout: 800 }) : setTimeout(arrancar, 200));
  if(D.readyState === 'complete') libre(); else W.addEventListener('load', libre, { once: true });
})();
