/* utilidades comunes de los 9 videos: todo sale de t, así cada cuadro es idéntico siempre */
const W = 1080, H = 1920, C = document.getElementById('c'), g = C ? C.getContext('2d') : null;
const c01 = (x) => Math.max(0, Math.min(1, x)), tr = (t, a, b) => c01((t - a) / (b - a)), mix = (a, b, x) => a + (b - a) * x;
const E = { out: (x) => 1 - Math.pow(1 - x, 3), out5: (x) => 1 - Math.pow(1 - x, 5), in: (x) => x * x * x, io: (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, expo: (x) => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x), back: (x, s = 1.7) => x <= 0 ? 0 : 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2), el: (x) => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -9 * x) * Math.sin((x * 8 - .75) * 2.0944) + 1, bounce: (x) => { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375; } };
const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h1 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ruido1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(h1(i), h1(i + 1), u) * 2 - 1; };
const ruido2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), k = (p, q) => h1(p * 1.31 + q * 57.7); return mix(mix(k(i, j), k(i + 1, j), u), mix(k(i, j + 1), k(i + 1, j + 1), u), v) * 2 - 1; };
const img = (s) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('falta ' + s)); i.src = s; });
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const fuentes = (...l) => Promise.all(l.map((f) => document.fonts.load(f, 'AÁÑñ¿¡0x→')));
const letra = (c, f, sp = 0) => { c.font = f; c.letterSpacing = sp + 'px'; };
const partir = (c, txt, ancho) => { const r = []; for (const p of txt.split('\n')) { let l = ''; for (const w of p.split(' ')) { const n = l ? l + ' ' + w : w; if (l && c.measureText(n).width > ancho) { r.push(l); l = w; } else l = n; } r.push(l); } return r; };
const caber = (c, txt, ancho, fuente, max) => { let s = max; do { c.font = fuente(s); if (c.measureText(txt).width <= ancho) break; s -= 2; } while (s > 10); return s; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/* bpm → segundos */
const compas = (bpm) => ({ b: (n) => n * 60 / bpm, c: (n, p = 0) => (n * 4 + p) * 60 / bpm });
