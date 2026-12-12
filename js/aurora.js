/* 2ConnecX — fondo «aurora»: seda de luz que fluye detrás del contenido.
   Lo pinta la tarjeta gráfica con un shader (WebGL), así que va a la frecuencia de la pantalla sin quitarle
   tiempo al scroll: el procesador sólo manda una orden por cuadro. Antes eran hebras dibujadas con canvas 2D,
   limitadas a 30 cuadros (y a 12 durante el scroll): por eso se veían trabadas.
   - Se dibuja a media resolución: la imagen es suave por diseño y así cuesta cuatro veces menos.
   - El scroll desplaza el campo y el cursor enciende una luz tenue; ambos con inercia.
   - Pestaña oculta → se detiene. «Reducir movimiento» → un solo cuadro quieto.
   - Sin WebGL queda el degradado fijo de CSS (.fondo-vivo::before). */
(() => {
  const D = document, W = window, R = D.documentElement;
  const capa = D.querySelector('.fondo-vivo');
  if(!capa) return;
  const cv = capa.querySelector('canvas');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if(!gl) return;
  const quieto = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const movil = W.matchMedia('(max-width: 760px)').matches;
  let ESC = movil ? .5 : .55;

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision mediump float;
uniform vec2 r; uniform float t, sc, claro; uniform vec2 m;
uniform vec3 c0, c1, c2, c3;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(vec2(i, 1.7)), h(vec2(i + 1., 1.7)), f); }
float g(vec2 p, vec2 c, float k){ vec2 d = p - c; return exp(-dot(d, d) * k); }
// en oscuro la luz se suma; en claro se tiñe (sumar luz sobre blanco no se ve)
vec3 luz(vec3 col, vec3 c, float a){ return mix(col + c * a, mix(col, c, clamp(a * 1.05, 0., 1.)), claro); }
void main(){
  float asp = r.x / r.y;
  vec2 p = gl_FragCoord.xy / r.y;
  float T = t * .16;
  vec3 indigo = mix(c1, vec3(.32, .27, .9), .6);
  // en pantallas verticales las manchas cubren todo: se atenúan
  float A = mix(.5, 1., smoothstep(.55, 1.4, asp));
  // fondo tipo «mesh gradient»: manchas grandes que derivan despacio, sobre el azul noche de la marca
  vec3 col = c0;
  col = luz(col, c1, .17 * A * g(p, vec2(asp * (.8 + .1 * sin(T * .7)), .9 + .06 * cos(T * .5)), 2.4));
  col = luz(col, indigo, .12 * A * g(p, vec2(asp * (.1 + .08 * cos(T * .6)), .18 + .08 * sin(T * .45)), 3.));
  col = luz(col, c2, .055 * A * g(p, vec2(asp * (.5 + .22 * sin(T * .33)), .5 + .14 * sin(T * .41 + 1.)), 4.5));
  col = luz(col, c1, .07 * A * g(vec2(p.x, p.y * .7), vec2(m.x * asp, m.y * .7), 6.));
  // listones de luz: curvas largas y suaves que cruzan la pantalla y suben con el scroll
  for(int i = 0; i < 3; i++){
    float fi = float(i);
    float y0 = fract(.18 + fi * .31 - sc * .11) * 1.5 - .25;
    float x = p.x;
    float yc = y0 + .085 * sin(x * 1.25 + T * (1. + fi * .35) + fi * 2.1) + .035 * sin(x * 3.2 - T * 1.6 + fi * 1.3) + .05 * (n(x * 1.4 + T * .8 + fi * 9.) - .5);
    float d = p.y - yc;
    float halo = exp(-d * d * 60.);
    float nucleo = exp(-d * d * 5200.);
    float brillo = .6 + .4 * sin(x * 4.5 - T * 3.2 + fi * 1.9);
    float borde = smoothstep(0., .25, x) * smoothstep(asp, asp - .25, x);
    vec3 rc = mix(c1, c2, smoothstep(.1, asp * .8, x + .25 * sin(T * .7 + fi)));
    rc = mix(rc, c3, smoothstep(.55, 1., sin(x * .9 + T * .5 + fi * 2.) * .5 + .5) * .7);
    col = luz(col, rc, (halo * .06 + nucleo * .5 * brillo) * borde * (.75 + .25 * float(i == 1)));
  }
  col += (h(gl_FragCoord.xy + fract(t)) - .5) / 160.;
  gl_FragColor = vec4(col, 1.);
}`;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
  catch (e) { console.warn('aurora:', e.message); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['r', 't', 'sc', 'claro', 'm', 'c0', 'c1', 'c2', 'c3'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });

  const hex = (v) => { v = v.trim().replace('#', ''); if(v.length === 3) v = v.replace(/./g, '$&$&'); const x = parseInt(v, 16); return [(x >> 16 & 255) / 255, (x >> 8 & 255) / 255, (x & 255) / 255]; };
  function colores(){
    const cs = getComputedStyle(R);
    gl.uniform3fv(U.c0, hex(cs.getPropertyValue('--fondo'))); gl.uniform3fv(U.c1, hex(cs.getPropertyValue('--azul')));
    gl.uniform3fv(U.c2, hex(cs.getPropertyValue('--cian'))); gl.uniform3fv(U.c3, hex(cs.getPropertyValue('--menta')));
    gl.uniform1f(U.claro, R.dataset.theme === 'light' ? 1 : 0);
  }
  function medir(){
    const w = Math.max(1, Math.round(W.innerWidth * ESC)), h = Math.max(1, Math.round(W.innerHeight * ESC));
    if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(U.r, w, h); }
  }
  let sc = 0, scMeta = 0, mx = .7, my = .7, mxMeta = .7, myMeta = .7;
  const t0 = performance.now() - 20000 * Math.random();
  function cuadro(ahora){
    sc += (scMeta - sc) * .06; mx += (mxMeta - mx) * .05; my += (myMeta - my) * .05;
    gl.uniform1f(U.t, (ahora - t0) / 1000); gl.uniform1f(U.sc, sc); gl.uniform2f(U.m, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  colores(); medir();
  new MutationObserver(() => { colores(); if(quieto) cuadro(performance.now()); }).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
  W.addEventListener('resize', () => { medir(); if(quieto) cuadro(performance.now()); });
  W.addEventListener('scroll', () => { scMeta = W.scrollY / W.innerHeight; }, { passive: true });
  W.addEventListener('pointermove', (e) => { mxMeta = e.clientX / W.innerWidth; myMeta = 1 - e.clientY / W.innerHeight; }, { passive: true });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); capa.classList.remove('lista'); });
  scMeta = sc = W.scrollY / W.innerHeight;
  /* calidad automática: si en los primeros segundos un equipo no sostiene ~45 cuadros por segundo, primero baja la
     resolución del fondo y, si aún no alcanza, lo dibuja en cuadros alternos. Así el fondo nunca traba la página. */
  let muestras = [], previo = 0, nivel = 0, par = false;
  function calidad(a){
    if(previo) muestras.push(a - previo); previo = a;
    if(muestras.length < 90) return;
    const med = muestras.sort((x, y) => x - y)[muestras.length >> 1]; muestras = [];
    if(med > 22 && nivel < 2){ nivel++; if(nivel === 1){ ESC = Math.max(.32, ESC * .65); medir(); } }
    else if(med <= 22) previo = -1;   // va bien: deja de medir
  }
  if(quieto) cuadro(performance.now());
  else {
    const bucle = (a) => {
      if(!D.hidden){
        if(previo !== -1) calidad(a);
        par = !par;
        if(nivel < 2 || par) cuadro(a);
      } else previo = 0;
      requestAnimationFrame(bucle);
    };
    requestAnimationFrame(bucle);
  }
  capa.classList.add('lista');
})();
