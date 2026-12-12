import { createRequire } from 'module'; const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path';
const RAIZ = process.env.RAIZ || new URL('../sitio/', import.meta.url).pathname;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if(p.endsWith('/')) p += 'index.html'; try { const b = await readFile(path.join(RAIZ, p)); r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const B = `http://127.0.0.1:${srv.address().port}/`;
const [pagina, ancho, alto, salida, lista, extra] = process.argv.slice(2);
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: +ancho, height: +alto }, deviceScaleFactor: 1 });
if(extra === 'es') await ctx.addInitScript(() => { try { localStorage.setItem('2connecx-language', 'es'); } catch {} });
if(extra === 'claro') await ctx.addInitScript(() => { try { localStorage.setItem('2connecx-theme', 'light'); } catch {} });
const pg = await ctx.newPage(); const err = [];
pg.on('pageerror', (e) => err.push('ERR ' + e.message)); pg.on('console', (m) => { if(m.type() === 'error') err.push(m.text()); }); pg.on('response', (r) => { if(r.status() >= 400) err.push(r.status() + ' ' + r.url()); });
await pg.goto(B + pagina, { waitUntil: 'networkidle' }); await pg.waitForTimeout(1800);
const info = await pg.evaluate(() => ({ alto: document.documentElement.scrollHeight, desborde: document.documentElement.scrollWidth - innerWidth }));
console.log(JSON.stringify(info));
for(const sel of (lista || '').split(',').filter(Boolean)){
  if(sel.startsWith('y=')) await pg.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, +sel.slice(2));
  else await pg.evaluate((s) => { document.documentElement.style.scrollBehavior = 'auto'; const e = document.querySelector(s.replace(/^el:/, '')); if(e) e.scrollIntoView({ block: 'start' }); }, sel);
  await pg.waitForTimeout(1600);
  const ruta = `capturas/${salida}-${sel.replace(/[^a-z0-9]/gi, '')}.png`;
  if(sel.startsWith('el:')){ const e = await pg.$(sel.slice(3)); if(e) await e.screenshot({ path: ruta }); }
  else await pg.screenshot({ path: ruta });
}
console.log(err.slice(0, 8).join('\n') || 'sin errores');
await b.close(); srv.close();
