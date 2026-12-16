// Render cuadro por cuadro: dibujar(t) en el canvas → captura PNG → ffmpeg (sin archivos intermedios)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const salida = process.argv[2] || 'reel-video.mp4', FPS = 30;
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
  const errores = []; p.on('pageerror', (e) => errores.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await p.goto('http://localhost:8790/reel.html', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => window.listo, null, { timeout: 30000 });
  const dur = await p.evaluate(() => window.DUR), total = Math.round(dur * FPS);
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', salida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < total; f++) {
    await p.evaluate((t) => window.dibujar(t), f / FPS);
    const png = await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 }, type: 'png' });
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 60 === 0) console.log(`cuadro ${f}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('errores:', errores.length ? errores : 'ninguno');
  await b.close();
})();
