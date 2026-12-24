/* Proyectos 2ConnecX — formato de descripciones y comentarios: **negrita**, *cursiva*, `código`, listas, casillas
   «- [ ]», títulos, ligas, @personas y claves de tarea (INT-12). Primero se escapa todo; después se da formato. */
import { esc, crudo } from './util.js';

function linea(s, { tareas, nombres }){
  const cod = [];
  let t = esc(s).replace(/`([^`]+)`/g, (_, c) => `\u0001${cod.push(c) - 1}\u0001`);
  const ligas = [];
  t = t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, n, u) => `\u0002${ligas.push(`<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`) - 1}\u0002`)
    .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]]/g, (u) => { const v = u.replace(/(&quot;|&#39;|&gt;).*$/, ''); return `\u0002${ligas.push(`<a href="${v}" target="_blank" rel="noopener noreferrer">${v.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}</a>`) - 1}\u0002${u.slice(v.length)}`; });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])[*_]([^*_\s][^*_]*)[*_](?=$|[\s).,;:!?])/g, '$1<i>$2</i>').replace(/~~([^~]+)~~/g, '<s>$1</s>');
  if(tareas) t = t.replace(/\b[A-Z][A-Z0-9]{1,9}-\d+\b/g, (k) => { const id = tareas.get(k); return id ? `<button type="button" class="px-ref" data-a="abrir" data-id="${esc(id)}">${k}</button>` : k; });
  if(nombres?.length) t = t.replace(/@([^\s@<][^@<]{0,40})/g, (m, x) => { const n = nombres.find((y) => x.toLowerCase().startsWith(y.toLowerCase())); return n ? `<span class="px-arroba">@${x.slice(0, n.length)}</span>${x.slice(n.length)}` : m; });
  return t.replace(/\u0002(\d+)\u0002/g, (_, i) => ligas[+i]).replace(/\u0001(\d+)\u0001/g, (_, i) => `<code>${cod[+i]}</code>`);
}

export function formato(s, op = {}){
  const l = String(s || '').replace(/[\u0001\u0002]/g, '').replace(/\r\n?/g, '\n').split('\n'); let html = '', tipo = '', cod = null, par = [], n = 0;
  const cerrarPar = () => { if(par.length){ html += `<p>${par.join('<br>')}</p>`; par = []; } };
  const cerrarLista = () => { if(tipo){ html += `</${tipo}>`; tipo = ''; } };
  for(const x of l){
    if(/^```/.test(x)){ if(cod){ html += `<pre><code>${cod.map(esc).join('\n')}</code></pre>`; cod = null; } else { cerrarPar(); cerrarLista(); cod = []; } continue; }
    if(cod){ cod.push(x); continue; }
    const casilla = /^\s*[-*] \[( |x|X)\] ?(.*)$/.exec(x), punto = /^\s*[-*•] (.+)$/.exec(x), num = /^\s*\d+[.)] (.+)$/.exec(x), tit = /^(#{1,3}) (.+)$/.exec(x), cita = /^> ?(.*)$/.exec(x);
    if(casilla || punto || num){
      cerrarPar(); const quiero = num ? 'ol' : 'ul'; if(tipo !== quiero){ cerrarLista(); html += `<${quiero}>`; tipo = quiero; }
      html += casilla ? `<li class="px-casilla"><label><input type="checkbox" data-c="casilla" data-n="${n++}"${casilla[1] !== ' ' ? ' checked' : ''}${op.casillas ? '' : ' disabled'}><span>${linea(casilla[2], op)}</span></label></li>` : `<li>${linea((punto || num)[1], op)}</li>`;
      continue;
    }
    cerrarLista();
    if(tit){ cerrarPar(); html += `<h4>${linea(tit[2], op)}</h4>`; } else if(cita){ cerrarPar(); html += `<blockquote>${linea(cita[1], op)}</blockquote>`; } else if(!x.trim()) cerrarPar(); else par.push(linea(x, op));
  }
  if(cod) html += `<pre><code>${cod.map(esc).join('\n')}</code></pre>`;
  cerrarPar(); cerrarLista();
  return crudo(html);
}
/* marca o desmarca la casilla número n dentro del texto original */
export function tocarCasilla(s, n){ let k = 0; return String(s).split('\n').map((x) => x.replace(/^(\s*[-*] \[)( |x|X)(\])/, (m, a, b, c) => (k++ === n ? a + (b === ' ' ? 'x' : ' ') + c : m))).join('\n'); }
export const contarCasillas = (s) => { const m = String(s || '').match(/^\s*[-*] \[( |x|X)\]/gm) || []; return m.length ? { n: m.length, si: m.filter((x) => !/\[ \]/.test(x)).length } : null; };
