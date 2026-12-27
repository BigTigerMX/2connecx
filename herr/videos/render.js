// node render.js pagina.html salida.mp4 [fps] [procesos] [desde] [hasta]  → video sin audio
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const [, , pag, sal, F = '30', N = '4', A = '0', Z = ''] = process.argv, FPS = +F, D = __dirname, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/${pag}`, err = new Set(), t0 = Date.now();
  const abre = async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage(); p.on('pageerror', (e) => err.add(String(e.stack || e).slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') err.add(m.text().slice(0, 300)); }); await p.goto(U); await p.waitForFunction(() => window.listo, null, { timeout: 60000 }).catch(() => { throw new Error('no cargó: ' + [...err].join(' | ')); }); return [b, p]; };
  const cuadro = (p, t) => p.evaluate(async (t) => { await window.dibujar(t); return document.getElementById('c').toDataURL('image/jpeg', 1).slice(23); }, t);
  if (sal.endsWith('.jpg')) { const [b, p] = await abre(), ts = F.split(',').map(Number); for (const t of ts) fs.writeFileSync(sal.replace('.jpg', `-${t}.jpg`), Buffer.from(await cuadro(p, t), 'base64')); console.log('errores:', [...err], `${((Date.now() - t0) / ts.length / 1000).toFixed(2)} s/cuadro`); await b.close(); return srv.close(); }
  const [b0, p0] = await abre(), dur = await p0.evaluate(() => window.DUR); await b0.close(); const i0 = Math.round(+A * FPS), i1 = Math.round((Z ? +Z : dur) * FPS), n = +N, seg = Math.ceil((i1 - i0) / n), partes = [];
  await Promise.all(Array.from({ length: n }, async (_, k) => {
    const a = i0 + k * seg, z = Math.min(i1, a + seg); if (a >= z) return; const f = `${sal}.p${k}.mp4`; partes[k] = f; const [b, p] = await abre();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-threads', '1', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = a; i < z; i++) { if (!ff.stdin.write(Buffer.from(await cuadro(p, i / FPS), 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); if (k === 0 && (i - a) % 40 === 0) console.log(`${pag} ${i - a}/${z - a} ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
  }));
  fs.writeFileSync(sal + '.txt', partes.filter(Boolean).map((f) => `file '${path.resolve(f)}'`).join('\n')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', sal + '.txt', '-c', 'copy', sal]); partes.filter(Boolean).forEach((f) => fs.unlinkSync(f)); fs.unlinkSync(sal + '.txt');
  console.log(`${sal} listo en ${((Date.now() - t0) / 1000).toFixed(0)} s, errores:`, [...err]); srv.close();
})().catch((e) => { console.log('FALLÓ', e.message); process.exit(1); });
