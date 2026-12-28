// Arma «Proyectos» en un solo archivo HTML para la vista privada en claude.ai: el mismo código de la intranet, con los
// estilos, las fotos y el logo adentro. Allá guarda en la base compartida de esa vista, no en Cloudflare. Al publicarla se
// declaran db, downloads, ui y assets (este último es el de los archivos adjuntos).
//   ESBUILD=ruta/a/esbuild node herr/armar_vista_privada.mjs salida.html      (sin ESBUILD usa npx)
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import vm from 'node:vm';
const R = new URL('../sitio/', import.meta.url).pathname, salida = process.argv[2];
if(!salida) throw new Error('falta el archivo de salida');
const esbuild = (args, input) => process.env.ESBUILD ? execFileSync(process.env.ESBUILD, args, { input, maxBuffer: 5e7 }).toString() : execFileSync('npx', ['--yes', 'esbuild@0.25.0', ...args], { input, maxBuffer: 5e7 }).toString();
const leer = (f) => readFileSync(R + f, 'utf8'), datos = (f) => `data:image/webp;base64,${readFileSync(R + f).toString('base64')}`;

/* El sitio es oscuro salvo que alguien elija claro. En claude.ai, quien no ha elegido manda su sistema: cada regla de
   :root[data-theme="light"] se repite para «el sistema está en claro y nadie eligió oscuro». */
function conSistema(css){
  let sal = '', i = 0;
  while(i < css.length){
    let j = i, pre = '';
    while(j < css.length && css[j] !== '{' && css[j] !== ';' && css[j] !== '}'){
      if(css.startsWith('/*', j)){ const f = css.indexOf('*/', j) + 2; pre += css.slice(j, f); j = f; continue; }
      if(css[j] === '"' || css[j] === "'"){ const f = css.indexOf(css[j], j + 1) + 1; pre += css.slice(j, f); j = f; continue; }
      pre += css[j++];
    }
    if(css[j] !== '{'){ sal += pre + (css[j] || ''); i = j + 1; continue; }
    let n = 1, k = j + 1;
    while(n){ if(css.startsWith('/*', k)){ k = css.indexOf('*/', k) + 2; continue; } if(css[k] === '"' || css[k] === "'"){ k = css.indexOf(css[k], k + 1) + 1; continue; } if(css[k] === '{') n++; else if(css[k] === '}') n--; k++; }
    const cuerpo = css.slice(j + 1, k - 1), sel = pre.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if(/^@(media|supports|container|layer)/.test(sel)) sal += `${pre}{${conSistema(cuerpo)}}`;
    else {
      sal += `${pre}{${cuerpo}}`;
      const claros = sel.startsWith('@') ? [] : sel.split(/,(?![^(]*\))/).filter((x) => x.includes('[data-theme="light"]'));
      if(claros.length) sal += `@media (prefers-color-scheme: light){${claros.map((x) => x.replace(/(:root)?\[data-theme="light"\]/, ':root:not([data-theme="dark"])')).join(',')}{${cuerpo}}}`;
    }
    i = k;
  }
  return sal;
}
const propio = `
html{ height:100%; box-sizing:border-box; background:var(--fondo); }
body[data-seccion="proyectos"]{ height:100%; margin:0; }
body[data-seccion="proyectos"] main{ padding-top:0; }
.pv{ flex:none; display:flex; align-items:center; gap:12px; min-height:52px; padding:0 16px 0 22px; border-bottom:1px solid var(--borde); --claude-color:var(--texto); --claude-background:transparent; --claude-radius:10px; --claude-height:36px; --claude-font-family:var(--f-texto); }
.pv img{ height:30px; width:auto; } .pv__h{ flex:1; }
@media (max-width: 760px){ .pv{ padding:0 8px 0 14px; } .px-avisos{ top:calc(60px + env(safe-area-inset-top, 0px)); } }`;
const css = esbuild(['--loader=css', '--minify', '--target=chrome110,safari16.4,firefox121'], conSistema(['css/sitio.css', 'css/vivo.css', 'intranet/intranet.css', 'intranet/proyectos.css'].map(leer).join('\n')) + propio);
const js = esbuild([`${R}intranet/js/proyectos/app.js`, '--bundle', '--minify', '--format=iife', '--target=es2022', '--charset=utf8']).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const caja = { window: {} }; vm.runInNewContext(leer('intranet/js/equipo.js'), caja);
const equipo = caja.window.EQUIPO.map((p) => ({ id: p.id, nombre: p.nombre, codigo: p.codigo, puesto: p.puesto, correo: p.correo, foto: p.foto && datos(`intranet/${p.foto}`) }));

writeFileSync(salida, `<title>Proyectos 2ConnecX</title>
<meta name="claude:search" content="Tablero de tareas de un equipo, parecido a Jira o Trello. Se crean proyectos y tareas con responsable, fecha, prioridad y comentarios, y se arrastran entre columnas. También tiene backlog con sprints, lista con búsqueda avanzada, cronograma, calendario y reportes. En español, con tema oscuro y claro.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500..800&family=Manrope:wght@400;500;600;700&family=Rajdhani:wght@600;700&family=JetBrains+Mono:wght@500;700&display=swap">
<style>${css}</style>
<script>document.documentElement.lang = 'es'; document.body.dataset.page = 'intranet'; document.body.dataset.seccion = 'proyectos';</script>
<claude-header class="pv"><img src="${datos('marca/logo.webp')}" width="263" height="96" alt="2ConnecX"><span class="i-sello">Privado</span><span class="pv__h"></span></claude-header>
<main id="contenido"><div class="px"><noscript><p style="padding:40px">Proyectos necesita JavaScript para funcionar.</p></noscript></div></main>
<script>window.EQUIPO = ${JSON.stringify(equipo).replace(/</g, '\\u003c')};</script>
<script>${js}</script>
`);
console.log(`listo: ${salida} (${Math.round(readFileSync(salida).length / 1024)} KB)`);
