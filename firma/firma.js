/* Intranet 2ConnecX — tema, menú, perfiles del organigrama, copiar, pestañas y generador de firma de correo.
   Sin librerías. Los datos del equipo vienen de js/equipo.js (los genera herr/armar_intranet.py). */
(() => {
  const D = document, W = window, R = D.documentElement;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const EQUIPO = W.EQUIPO || [];
  const porId = Object.fromEntries(EQUIPO.map((p) => [p.id, p]));

  /* ---------- tema (misma preferencia que el sitio público) */
  const tema = $('#tema');
  const pintarTema = () => { if(tema) tema.setAttribute('aria-label', R.dataset.theme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'); };
  if(tema) tema.addEventListener('click', () => {
    R.dataset.theme = R.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('2connecx-theme', R.dataset.theme); } catch (_) {}
    pintarTema();
  });
  pintarTema();

  /* ---------- menú en celular */
  const nav = $('#nav'), menu = $('#menu');
  if(nav && menu){
    const pintar = () => { const ab = nav.classList.contains('abierta'); menu.setAttribute('aria-expanded', String(ab)); menu.setAttribute('aria-label', ab ? 'Cerrar menú' : 'Abrir menú'); };
    menu.addEventListener('click', () => { nav.classList.toggle('abierta'); pintar(); });
    D.addEventListener('keydown', (e) => { if(e.key === 'Escape' && nav.classList.contains('abierta')){ nav.classList.remove('abierta'); pintar(); menu.focus(); } });
  }

  /* ---------- copiar al portapapeles */
  const estado = $('#firma-estado');
  async function copiarTexto(txt){
    try { await navigator.clipboard.writeText(txt); return true; }
    catch (_) { const t = D.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; D.body.appendChild(t); t.select(); const ok = D.execCommand('copy'); t.remove(); return ok; }
  }
  D.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copiar]');
    if(!b) return;
    const ok = await copiarTexto(b.dataset.copiar);
    const antes = b.textContent; b.textContent = ok ? 'Copiado' : 'No se pudo'; setTimeout(() => { b.textContent = antes; }, 1400);
  });

  /* ---------- organigrama: perfil en un diálogo */
  const dlg = $('#perfil');
  if(dlg){
    const abrir = (id) => {
      const p = porId[id]; if(!p) return;
      const jefe = porId[p.reporta];
      $('#perfil-foto').src = p.foto;
      $('#perfil-codigo').textContent = p.codigo || '';
      $('#perfil-codigo').hidden = !p.codigo;
      $('#perfil-nombre').textContent = p.nombre;
      $('#perfil-puesto').textContent = p.puesto;
      $('#perfil-area').textContent = p.area;
      $('#perfil-jefe').textContent = jefe ? `${jefe.nombre}${jefe.codigo ? ` (${jefe.codigo})` : ''}` : '—';
      const a = $('#perfil-correo'); a.textContent = p.correo || 'En alta'; a.hidden = false;
      if(p.correo) a.href = `mailto:${p.correo}`; else a.removeAttribute('href');
      $('#perfil-copiar').dataset.copiar = p.correo || ''; $('#perfil-copiar').hidden = !p.correo;
      $('#perfil-tel').textContent = p.telefono || 'Pendiente';
      $('#perfil-firma').href = `firma.html?p=${encodeURIComponent(p.id)}`;
      if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    };
    $$('.i-abre').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.persona)));
    $('.i-cerrar', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if(e.target === dlg) dlg.close(); });
  }

  /* ---------- pestañas (guías de la firma) */
  const tabs = $$('.i-tabs [role="tab"]');
  const elegir = (t) => {
    tabs.forEach((x) => { const sel = x === t; x.setAttribute('aria-selected', String(sel)); x.tabIndex = sel ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !sel; });
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => elegir(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if(!d) return; e.preventDefault(); const n = tabs[(k + d + tabs.length) % tabs.length]; elegir(n); n.focus();
    });
  });

  /* ---------- generador de firma
     HTML «de correo»: tablas y estilos en línea, Arial (las tipografías web no viajan por correo) e imágenes PNG
     con esquinas ya redondeadas (Outlook no respeta border-radius). La placa es oscura para que el logo, que
     tiene letras claras, se vea igual con el correo en modo claro u oscuro.
     Parte de la firma que ya usaba el CEO (logo, raya vertical, nombre, «puesto | 2ConnecX», teléfono, correo) y
     la ordena: etiquetas T/E/W en lugar de emojis (cada programa los dibuja distinto), web y LinkedIn, y el lema.
     Las imágenes tienen que estar publicadas en internet: Zoho, Gmail y Outlook las descargan de esa dirección. */
  const form = $('#firma-form');
  if(form){
    const BASE = /2connecx\.com$/.test(location.hostname) ? 'https://www.2connecx.com/firma/' : new URL('../firma/', location.href).href;
    const WA = '+52 55 8330 3525', WA_URL = 'https://wa.me/525583303525', LINKEDIN = 'https://www.linkedin.com/company/2connecx/';
    const campos = { persona: $('#f-persona'), nombre: $('#f-nombre'), puesto: $('#f-puesto'), correo: $('#f-correo'), telefono: $('#f-telefono'), wa: $('#f-wa') };
    const vista = $('#firma-vista');
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const telUrl = (t) => 'tel:' + t.replace(/[^\d+]/g, '');
    const datos = () => ({ nombre: campos.nombre.value.trim() || 'Tu nombre', puesto: campos.puesto.value.trim(), correo: campos.correo.value.trim(), telefono: campos.telefono.value.trim(), wa: campos.wa.checked });

    function html(d){
      const F = 'font-family:Arial,Helvetica,sans-serif;';
      const enlace = (href, txt, color = '#0B1426', peso = 'normal') => `<a href="${esc(href)}" style="color:${color};text-decoration:none;font-weight:${peso};">${esc(txt)}</a>`;
      const fila = (et, contenido) => `<tr><td style="padding:0 10px 0 0;${F}font-size:11px;line-height:20px;font-weight:bold;color:#0B8BAE;vertical-align:top;">${et}</td><td style="padding:0;${F}font-size:13px;line-height:20px;color:#0B1426;">${contenido}</td></tr>`;
      const contacto = [
        d.telefono && fila('T', enlace(telUrl(d.telefono), d.telefono)),
        d.wa && fila('WA', enlace(WA_URL, WA)),
        d.correo && fila('E', enlace('mailto:' + d.correo, d.correo)),
        fila('W', `${enlace('https://www.2connecx.com', '2connecx.com', '#0B8BAE', 'bold')}<span style="color:#9AA8BC;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>${enlace(LINKEDIN, 'LinkedIn', '#0A66C2', 'bold')}`),
      ].filter(Boolean).join('');
      return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0;">
<tr>
<td style="padding:0 20px 0 0;vertical-align:middle;"><a href="https://www.2connecx.com" style="text-decoration:none;"><img src="${BASE}2connecx-placa.png" width="88" height="88" alt="2ConnecX" style="display:block;border:0;outline:none;width:88px;height:88px;"></a></td>
<td style="padding:2px 0 2px 20px;vertical-align:middle;border-left:3px solid #27C4E5;">
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">
<tr><td colspan="2" style="padding:0;${F}font-size:18px;line-height:23px;font-weight:bold;color:#0B1426;">${esc(d.nombre)}</td></tr>
<tr><td colspan="2" style="padding:0 0 9px;${F}font-size:13px;line-height:19px;color:#2B55E6;font-weight:bold;">${d.puesto ? `${esc(d.puesto)}<span style="color:#9AA8BC;font-weight:normal;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>` : ''}2ConnecX</td></tr>
${contacto}
<tr><td colspan="2" style="padding:8px 0 0;${F}font-size:11px;line-height:16px;letter-spacing:1px;text-transform:uppercase;color:#7A889D;">Connecting people. Empowering business.</td></tr>
</table>
</td>
</tr>
</table>`;
    }
    const texto = (d) => [d.nombre, [d.puesto, '2ConnecX'].filter(Boolean).join(' | '), d.telefono && `T ${d.telefono}`, d.wa && `WA ${WA}`, d.correo && `E ${d.correo}`, 'W 2connecx.com'].filter(Boolean).join('\n');

    const pintar = () => { vista.innerHTML = html(datos()); };
    // El selector de persona sólo existe en la intranet; la página pública (/firma/) no carga datos del equipo.
    if(campos.persona) campos.persona.addEventListener('change', () => {
      const p = porId[campos.persona.value];
      campos.nombre.value = p ? p.firma_nombre : ''; campos.puesto.value = p ? p.puesto_en : ''; campos.correo.value = p ? p.correo : '';
      campos.telefono.value = p ? p.telefono_firma || '' : '';
      campos.wa.checked = !campos.telefono.value;   // sin teléfono propio, va el WhatsApp de la empresa
      pintar();
    });
    form.addEventListener('input', pintar);
    // Arranca con los datos del enlace: ?p=esandoval (intranet) o ?nombre=…&puesto=…&correo=…&telefono=… (cualquiera).
    // Sin nada, la intranet arranca con la primera persona para que la vista previa no salga vacía.
    const q = new URLSearchParams(location.search), pedida = q.get('p');
    if(!porId[pedida] && (q.get('nombre') || !campos.persona)){
      if(campos.persona) campos.persona.value = '';
      campos.nombre.value = q.get('nombre') || ''; campos.correo.value = q.get('correo') || ''; campos.puesto.value = q.get('puesto') || '';
      campos.telefono.value = q.get('telefono') || ''; campos.wa.checked = !campos.telefono.value; pintar();
    } else {
      campos.persona.value = porId[pedida] ? pedida : (EQUIPO[0] ? EQUIPO[0].id : ''); campos.persona.dispatchEvent(new Event('change'));
    }

    const avisar = (m) => { estado.textContent = m; clearTimeout(avisar.t); avisar.t = setTimeout(() => { estado.textContent = ''; }, 4000); };
    $('#firma-copiar').addEventListener('click', async () => {
      const d = datos(), h = html(d);
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([texto(d)], { type: 'text/plain' }) })]);
        avisar('Firma copiada. Ahora pégala en la configuración de tu correo.');
      } catch (_) {
        // navegadores sin ClipboardItem: se selecciona la vista previa y se copia tal cual se ve
        const r = D.createRange(); r.selectNodeContents(vista); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        const ok = D.execCommand('copy'); s.removeAllRanges();
        avisar(ok ? 'Firma copiada. Ahora pégala en la configuración de tu correo.' : 'No se pudo copiar: selecciona la vista previa y cópiala a mano.');
      }
    });
    $('#firma-texto').addEventListener('click', async () => avisar((await copiarTexto(texto(datos()))) ? 'Versión de texto copiada (para apps de celular).' : 'No se pudo copiar.'));
    $('#firma-html').addEventListener('click', async () => avisar((await copiarTexto(html(datos()))) ? 'HTML copiado (para programas que piden el código).' : 'No se pudo copiar.'));
  }

  /* ---------- pantalla de entrada (diseño): no manda nada por la dirección */
  const entrar = $('#entrar');
  if(entrar) entrar.addEventListener('submit', (e) => { e.preventDefault(); location.href = 'index.html'; });
})();
