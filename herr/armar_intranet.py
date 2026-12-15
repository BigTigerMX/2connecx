"""Genera la intranet de 2ConnecX (sitio/intranet/*.html) con una sola cabecera, los datos del equipo y los
iconos del sitio. Uso: python3 herr/armar_intranet.py

Seguridad: estas páginas NO se protegen solas. En producción van detrás de un candado real (Cloudflare Access
o Supabase). Mientras tanto, la vista previa lleva un aviso de «demo» y sólo contenido que se puede ver.
"""
import json
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITIO = RAIZ / 'sitio'
DEST = SITIO / 'intranet'
ICO = json.loads((Path(__file__).parent / 'iconos-intranet.json').read_text())
SPRITE = (Path(__file__).parent / 'sprite.html').read_text()
V = 'i2'
WA = 'https://wa.me/525583303525'

# Datos del equipo. Correos: formato que pidió el cliente (inicial + apellido), provisionales hasta que existan.
# Teléfonos: pendientes (están en el grupo de WhatsApp; no se inventan).
# Liderazgo técnico va con Enrique, no con el CEO: lo corrigió el cliente el 14-dic-2026
# (en el PDF del kickoff venía en Christopher).
EQUIPO = [
    dict(id='cchan', nombre='Christopher Chan', iniciales='CC', puesto='CEO', puesto_largo='Director general',
         especialidad='Dirección general', nivel=1, reporta=None),
    dict(id='esandoval', nombre='Enrique Sandoval', iniciales='ES', puesto='CTO', puesto_largo='Director de tecnología',
         especialidad='Liderazgo técnico · Virtualización', nivel=2, reporta='cchan'),
    dict(id='mvaldes', nombre='Maurice Valdés', iniciales='MV', puesto='Especialista OpenShift', puesto_largo='Especialista OpenShift',
         especialidad='OpenShift', nivel=3, reporta='esandoval'),
    dict(id='grosales', nombre='Gabriel Rosales', iniciales='GR', puesto='Especialista OpenShift', puesto_largo='Especialista OpenShift',
         especialidad='OpenShift', nivel=3, reporta='esandoval'),
    dict(id='erosales', nombre='Eduardo Rosales', iniciales='ER', puesto='Especialista en respaldos y almacenamiento',
         puesto_largo='Especialista en respaldos y almacenamiento', especialidad='Respaldos y almacenamiento', nivel=3, reporta='esandoval'),
]
for p in EQUIPO:
    p['correo'] = f"{p['id']}@2connecx.com"
    p['telefono'] = None
POR_ID = {p['id']: p for p in EQUIPO}

PAGINAS = [('index.html', 'Inicio'), ('organigrama.html', 'Organigrama'), ('plantillas.html', 'Plantillas'), ('firma.html', 'Firma de correo')]


def esc(s):
    return (s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def cabeza(titulo, desc):
    return f'''<!doctype html>
<html lang="es" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(titulo)} | Intranet 2ConnecX</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#050A14">
<link rel="icon" href="../marca/logo.webp">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500..800&family=Manrope:wght@400;500;600;700&family=Rajdhani:wght@600;700&family=JetBrains+Mono:wght@500;700&display=swap">
<link rel="stylesheet" href="../css/sitio.css?v=v3-4">
<link rel="stylesheet" href="../css/vivo.css?v=v3-4">
<link rel="stylesheet" href="intranet.css?v={V}">
<script>document.documentElement.classList.add('js');try{{if(localStorage.getItem('2connecx-theme')==='light')document.documentElement.dataset.theme='light';}}catch(e){{}}</script>
</head>'''


def barra(actual):
    ACTUAL = ' aria-current="page"'
    nav = ''.join(f'<a href="{f}"{ACTUAL if f == actual else ""}>{t}</a>' for f, t in PAGINAS)
    return f'''<header class="barra solida">
  <div class="lienzo barra__fila">
    <a class="barra__logo" href="index.html" aria-label="Inicio de la intranet"><img src="../marca/logo.webp" width="263" height="96" alt="2ConnecX"></a>
    <span class="i-sello">Intranet</span>
    <nav class="barra__nav" id="nav" aria-label="Intranet">{nav}<a class="i-nav-sitio" href="../index.html">Sitio público ↗</a></nav>
    <div class="barra__acciones">
      <button class="pildora" type="button" id="tema" aria-label="Cambiar a modo claro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>
      <a class="pildora i-salir" href="entrar.html">Salir</a>
      <button class="barra__menu" type="button" id="menu" aria-controls="nav" aria-expanded="false" aria-label="Abrir menú"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>
<p class="i-demo" role="note"><b>Vista previa</b> · Todavía sin candado: en producción sólo entra quien inicia sesión con su correo y contraseña.</p>'''


def pie():
    return f'''<footer class="i-pie"><div class="lienzo"><span>Intranet 2ConnecX · uso interno</span><span>Actualizada {date.today().strftime('%d/%m/%Y')}</span></div></footer>
<script src="js/equipo.js?v={V}"></script>
<script src="intranet.js?v={V}"></script>
<script src="../js/aurora.js?v=v3-4"></script>
</body>
</html>'''


def pagina(nombre, titulo, desc, cuerpo):
    html = (cabeza(titulo, desc) + f'\n<body data-page="intranet" data-seccion="{nombre[:-5]}">\n<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>\n'
            + SPRITE + '\n<a class="saltar" href="#contenido">Saltar al contenido</a>\n' + barra(nombre)
            + f'\n<main id="contenido">\n{cuerpo}\n</main>\n' + pie())
    (DEST / nombre).write_text(html)


def avatar(p, clase=''):
    return f'<span class="i-avatar {clase}" aria-hidden="true"><span class="respira"><i></i><i></i><i></i></span><b>{p["iniciales"]}</b></span>'


# ------------------------------------------------------------------ inicio
def inicio():
    accesos = [
        ('organigrama.html', 'personas', 'Organigrama', 'Quién es quién en 2ConnecX: puestos, especialidades y cómo contactar a cada persona.'),
        ('plantillas.html', 'capas', 'Plantillas de presentación', 'PowerPoint en versión oscura y clara con el estilo de la marca, listas para usar.'),
        ('firma.html', 'mensaje', 'Firma de correo', 'Genera tu firma con tus datos, cópiala y sigue el paso a paso para tu correo.'),
        ('plantillas.html#marca', 'estrella', 'Recursos de marca', 'Logos, colores y tipografías oficiales para cualquier material.'),
    ]
    tarjetas = ''.join(f'<a class="i-acceso luz" href="{h}" style="--d:{k * 70}ms">{ICO[ic]}<h2>{t}</h2><p>{d}</p><span class="i-flecha" aria-hidden="true">→</span></a>'
                       for k, (h, ic, t, d) in enumerate(accesos))
    equipo = ''.join(f'<a class="i-mini" href="organigrama.html#{p["id"]}">{avatar(p, "i-avatar--chico")}<span><b>{esc(p["nombre"])}</b><small>{esc(p["puesto"])}</small></span></a>' for p in EQUIPO)
    cuerpo = f'''<section class="i-seccion i-hola">
  <div class="lienzo">
    <p class="etiqueta"><span>Intranet · 2ConnecX</span></p>
    <h1 class="i-titulo">Hola, <span class="i-grad">equipo.</span></h1>
    <p class="bajada">Todo lo interno en un solo lugar: quién es quién, plantillas para presentar y tu firma de correo.</p>
    <div class="i-accesos">{tarjetas}</div>
  </div>
</section>
<section class="i-seccion">
  <div class="lienzo">
    <div class="i-cabeza"><h2 class="titulo-3">El equipo</h2><a class="enlace" href="organigrama.html">Ver organigrama <span aria-hidden="true">→</span></a></div>
    <div class="i-equipo">{equipo}</div>
  </div>
</section>
<section class="i-seccion">
  <div class="lienzo i-dos">
    <div class="i-caja">
      <h2 class="titulo-3">Accesos rápidos</h2>
      <ul class="i-lista">
        <li><a href="../index.html">{ICO["web"]}<span>Sitio público 2connecx.com</span></a></li>
        <li><a href="{WA}" target="_blank" rel="noopener">{ICO["telefono"]}<span>WhatsApp de la empresa · +52 55 8330 3525</span></a></li>
        <li><a href="plantillas.html#referencia">{ICO["capas"]}<span>Presentaciones de referencia (kickoff OpenShift)</span></a></li>
      </ul>
    </div>
    <div class="i-caja">
      <h2 class="titulo-3">Avisos</h2>
      <p class="i-vacio">Aquí aparecerán los avisos internos del equipo. Por ahora no hay ninguno.</p>
    </div>
  </div>
</section>'''
    pagina('index.html', 'Inicio', 'Intranet de 2ConnecX: organigrama, plantillas de presentación y firma de correo.', cuerpo)


# ------------------------------------------------------------------ organigrama
def tarjeta(p):
    jefe = POR_ID.get(p['reporta'])
    return f'''<article class="i-persona" id="{p['id']}" tabindex="-1">
  {avatar(p)}
  <h3>{esc(p['nombre'])}</h3>
  <p class="i-puesto">{esc(p['puesto'])}</p>
  <p class="i-esp">{esc(p['especialidad'])}</p>
  <button class="i-ver" type="button" data-persona="{p['id']}" aria-haspopup="dialog">Ver perfil</button>
  <dl class="i-datos" hidden><dt>Puesto</dt><dd>{esc(p['puesto_largo'])}</dd><dt>Reporta a</dt><dd>{esc(jefe['nombre'] if jefe else '—')}</dd><dt>Correo</dt><dd>{p['correo']}</dd></dl>
</article>'''


def organigrama():
    n1 = [p for p in EQUIPO if p['nivel'] == 1]
    n2 = [p for p in EQUIPO if p['nivel'] == 2]
    n3 = [p for p in EQUIPO if p['nivel'] == 3]
    cuerpo = f'''<section class="i-seccion">
  <div class="lienzo">
    <p class="etiqueta"><span>Organigrama</span></p>
    <h1 class="i-titulo">Quién es <span class="i-grad">quién.</span></h1>
    <p class="bajada">Toca a cualquier persona para ver su perfil y copiar su correo.</p>
    <div class="i-org" aria-label="Organigrama de 2ConnecX">
      <div class="i-nivel i-nivel--1">{''.join(tarjeta(p) for p in n1)}</div>
      <div class="i-enlace" aria-hidden="true"><i></i></div>
      <div class="i-nivel i-nivel--2">{''.join(tarjeta(p) for p in n2)}</div>
      <div class="i-enlace i-enlace--reparte" aria-hidden="true"><i></i><span class="i-rama"><b></b><b></b></span></div>
      <div class="i-nivel i-nivel--3" style="--n:{len(n3)}">{''.join(tarjeta(p) for p in n3)}</div>
    </div>
    <p class="i-nota">Correos con el formato oficial (inicial + apellido). Siguen en proceso de alta: si uno rebota, usa WhatsApp. Los teléfonos se agregan en cuanto los tengamos.</p>
  </div>
</section>
<dialog class="i-perfil" id="perfil" aria-labelledby="perfil-nombre">
  <button class="i-cerrar" type="button" aria-label="Cerrar">×</button>
  <div class="i-perfil__cabeza"><span class="i-avatar" aria-hidden="true"><span class="respira"><i></i><i></i><i></i></span><b id="perfil-ini"></b></span><div><h2 id="perfil-nombre"></h2><p class="i-puesto" id="perfil-puesto"></p></div></div>
  <dl class="i-perfil__datos">
    <dt>Especialidad</dt><dd id="perfil-esp"></dd>
    <dt>Reporta a</dt><dd id="perfil-jefe"></dd>
    <dt>Correo</dt><dd><a id="perfil-correo" href="#"></a> <button class="i-copiar" type="button" data-copiar="" id="perfil-copiar">Copiar</button></dd>
    <dt>Teléfono</dt><dd id="perfil-tel">Pendiente</dd>
  </dl>
</dialog>'''
    pagina('organigrama.html', 'Organigrama', 'Organigrama de 2ConnecX.', cuerpo)


# ------------------------------------------------------------------ plantillas y marca
LAMINAS = ['Portada', 'Agenda', 'Equipo', 'Alcance', 'Métricas', 'Flujo', 'Matriz de horas', 'Desglose', 'Siguientes pasos', 'Tabla de anexo', 'Divisor de sección', 'Cierre']


def plantillas():
    def galeria(tema, nombre):
        miniaturas = ''.join(
            f'<figure><img src="plantillas/{tema}-{k + 1:02d}.jpg" width="480" height="270" alt="Lámina {k + 1}: {t}" loading="lazy" decoding="async"><figcaption><b>{k + 1:02d}</b> {t}</figcaption></figure>'
            for k, t in enumerate(LAMINAS))
        return f'''<div class="i-plantilla" id="{tema}">
      <div class="i-cabeza"><h2 class="titulo-3">{nombre}</h2><a class="boton boton--lleno" href="plantillas/2ConnecX_Plantilla_{tema.capitalize()}.pptx" download><span>Descargar PowerPoint <span aria-hidden="true">↓</span></span></a></div>
      <div class="i-laminas">{miniaturas}</div>
    </div>'''
    colores = [('Azul noche', '#050A14', 'Fondo oscuro'), ('Azul', '#3D6BFF', 'Acción'), ('Índigo', '#5146E5', 'Profundidad'),
               ('Cian', '#27C4E5', 'Conexión'), ('Menta', '#39DDB2', 'Acento'), ('Niebla', '#F4F7FB', 'Fondo claro')]
    paleta = ''.join(f'<li><span class="i-muestra" style="background:{h}"></span><b>{n}</b><code>{h}</code><small>{u}</small><button class="i-copiar" type="button" data-copiar="{h}">Copiar</button></li>' for n, h, u in colores)
    cuerpo = f'''<section class="i-seccion">
  <div class="lienzo">
    <p class="etiqueta"><span>Plantillas de presentación</span></p>
    <h1 class="i-titulo">Presenta con <span class="i-grad">la marca.</span></h1>
    <p class="bajada">Doce láminas con el estilo de la presentación de kickoff: portada, agenda, equipo, alcance, métricas, flujo, tablas y cierre. Versión oscura y clara, editables en PowerPoint y en Google Slides.</p>
    <ol class="i-pasos">
      <li><b>Descarga</b> la versión que vas a usar.</li>
      <li><b>Tipografías:</b> ábrela en Google Slides (ya las trae) o instala <a href="https://fonts.google.com/specimen/Unbounded" target="_blank" rel="noopener">Unbounded</a>, <a href="https://fonts.google.com/specimen/Manrope" target="_blank" rel="noopener">Manrope</a> y <a href="https://fonts.google.com/specimen/JetBrains+Mono" target="_blank" rel="noopener">JetBrains Mono</a> para PowerPoint.</li>
      <li><b>Duplica</b> la lámina que necesites y cambia los textos; las que no uses, bórralas.</li>
      <li><b>Exporta a PDF</b> para mandarla a clientes.</li>
    </ol>
    {galeria('oscura', 'Plantilla oscura')}
    {galeria('clara', 'Plantilla clara')}
    <div class="i-caja" id="referencia">
      <h2 class="titulo-3">Presentaciones de referencia</h2>
      <p>Kickoff de soporte especializado OpenShift (inglés, versión oscura y clara): el ejemplo completo de cómo se ve una presentación terminada.</p>
      <p class="i-vacio">Se publican aquí cuando la intranet tenga el candado activo: son documentos de un cliente y no deben quedar abiertos en la vista previa.</p>
    </div>
  </div>
</section>
<section class="i-seccion" id="marca">
  <div class="lienzo">
    <p class="etiqueta"><span>Recursos de marca</span></p>
    <h2 class="i-titulo i-titulo--2">Logos, colores y <span class="i-grad">tipografías.</span></h2>
    <div class="i-marca">
      <div class="i-caja">
        <h3 class="titulo-3">Logos</h3>
        <div class="i-logos">
          <a class="i-logo i-logo--oscuro" href="../firma/2connecx-logo.png" download><img src="../marca/logo.webp" width="263" height="96" alt="Logo 2CX"><span>Logo horizontal · PNG</span></a>
          <a class="i-logo i-logo--oscuro" href="../firma/2connecx-emblema.png" download><img src="../marca/emblema-intro.webp" width="380" height="264" alt="Emblema 2ConnecX"><span>Emblema · PNG</span></a>
        </div>
        <p class="i-vacio">Ambos logos tienen letras claras: úsalos sobre fondos oscuros o sobre la placa azul noche.</p>
      </div>
      <div class="i-caja">
        <h3 class="titulo-3">Colores</h3>
        <ul class="i-paleta">{paleta}</ul>
      </div>
      <div class="i-caja">
        <h3 class="titulo-3">Tipografías</h3>
        <ul class="i-tipos">
          <li><span style="font-family:var(--f-titulo);font-weight:700">Unbounded</span><small>Títulos</small></li>
          <li><span style="font-family:var(--f-texto)">Manrope</span><small>Texto</small></li>
          <li><span style="font-family:'JetBrains Mono',monospace">JetBrains Mono</span><small>Etiquetas y datos</small></li>
          <li><span style="font-family:var(--f-marca);font-weight:700;letter-spacing:.12em">RAJDHANI</span><small>Etiquetas del sitio</small></li>
        </ul>
      </div>
    </div>
  </div>
</section>'''
    pagina('plantillas.html', 'Plantillas', 'Plantillas de presentación y recursos de marca de 2ConnecX.', cuerpo)


# ------------------------------------------------------------------ firma de correo
def firma():
    opciones = ''.join(f'<option value="{p["id"]}">{esc(p["nombre"])} · {esc(p["puesto"])}</option>' for p in EQUIPO)
    guias = [
        ('gmail', 'Gmail', ['Abre Gmail en la computadora → engrane ⚙ → <b>Ver toda la configuración</b>.', 'En la pestaña <b>General</b>, baja a <b>Firma</b> → <b>Crear nueva</b> y ponle nombre (por ejemplo, «2ConnecX»).', 'En el cuadro de la firma pega con <b>Ctrl+V</b> (Mac: ⌘+V). Se ve igual que la vista previa.', 'Abajo, en <b>Valores predeterminados de firma</b>, elígela para correos nuevos y para respuestas.', 'Baja hasta el final y da clic en <b>Guardar cambios</b>.']),
        ('outlook', 'Outlook web y nuevo Outlook', ['Engrane ⚙ arriba a la derecha → <b>Cuentas</b> → <b>Firmas</b> (en algunas versiones: Correo → Redactar y responder).', 'Da clic en <b>+ Nueva firma</b>, ponle nombre y pega con <b>Ctrl+V</b>.', 'En <b>Seleccionar firmas predeterminadas</b> elígela para mensajes nuevos y para respuestas.', 'Da clic en <b>Guardar</b>.']),
        ('outlook-win', 'Outlook clásico (Windows)', ['<b>Archivo</b> → <b>Opciones</b> → <b>Correo</b> → botón <b>Firmas…</b>', 'Da clic en <b>Nueva</b>, ponle nombre y pega en el cuadro de edición con <b>Ctrl+V</b>.', 'A la derecha, en <b>Mensajes nuevos</b> y <b>Respuestas o reenvíos</b>, elige la firma.', 'Da clic en <b>Aceptar</b> dos veces.']),
        ('apple', 'Apple Mail (Mac)', ['<b>Mail</b> → <b>Ajustes</b> (o Preferencias) → pestaña <b>Firmas</b>.', 'Elige tu cuenta a la izquierda y da clic en <b>+</b>.', '<b>Desmarca</b> «Usar siempre mi tipo de letra predeterminado» y pega con <b>⌘+V</b>.', 'Cierra la ventana; se guarda sola.']),
        ('iphone', 'iPhone', ['<b>Ajustes</b> → <b>Apps</b> → <b>Mail</b> → <b>Firma</b>.', 'Abre esta página en el iPhone, toca <b>Copiar firma</b> y pégala en el cuadro de la firma.', 'Si el iPhone le quita el formato, agita el teléfono y elige <b>Deshacer</b>: así recupera el diseño.', 'En la app de Gmail o de Outlook para celular la firma sólo admite texto: ahí usa la versión de texto.']),
    ]
    FUERA = ' tabindex="-1"'
    pestañas = ''.join(f'<button type="button" role="tab" id="t-{g}" aria-controls="p-{g}" aria-selected="{"true" if k == 0 else "false"}"{"" if k == 0 else FUERA}>{n}</button>' for k, (g, n, _) in enumerate(guias))
    paneles = ''.join(f'<div role="tabpanel" id="p-{g}" aria-labelledby="t-{g}"{"" if k == 0 else " hidden"}><ol>{"".join(f"<li>{x}</li>" for x in pasos)}</ol></div>' for k, (g, n, pasos) in enumerate(guias))
    cuerpo = f'''<section class="i-seccion">
  <div class="lienzo">
    <p class="etiqueta"><span>Firma de correo</span></p>
    <h1 class="i-titulo">Tu firma, <span class="i-grad">en un minuto.</span></h1>
    <p class="bajada">Elige tu nombre, revisa tus datos, copia la firma y pégala en tu correo con el paso a paso de abajo.</p>
    <div class="i-firma">
      <form class="i-caja i-form" id="firma-form" autocomplete="off">
        <label>Persona<select id="f-persona"><option value="">Otra persona…</option>{opciones}</select></label>
        <label>Nombre<input id="f-nombre" type="text" required></label>
        <label>Puesto<input id="f-puesto" type="text"></label>
        <label>Correo<input id="f-correo" type="email"></label>
        <label>Teléfono o celular <small>(opcional)</small><input id="f-telefono" type="tel" placeholder="+52 55 0000 0000"></label>
        <label class="i-check"><input id="f-wa" type="checkbox" checked> Incluir WhatsApp de la empresa</label>
      </form>
      <div class="i-caja i-vista">
        <p class="i-vista__titulo">Vista previa <small>(así se ve en el correo)</small></p>
        <div class="i-vista__lienzo" id="firma-vista"></div>
        <div class="i-vista__botones">
          <button class="boton boton--lleno" type="button" id="firma-copiar"><span>Copiar firma</span></button>
          <button class="boton boton--linea" type="button" id="firma-texto"><span>Copiar versión de texto</span></button>
          <button class="boton boton--linea" type="button" id="firma-html"><span>Copiar HTML</span></button>
        </div>
        <p class="i-estado" id="firma-estado" role="status" aria-live="polite"></p>
      </div>
    </div>
    <div class="i-caja i-guias">
      <h2 class="titulo-3">Cómo configurarla</h2>
      <div class="i-tabs" role="tablist" aria-label="Programa de correo">{pestañas}</div>
      {paneles}
      <p class="i-vacio">Consejo: después de configurarla, mándate un correo de prueba a ti mismo y ábrelo en el celular.</p>
    </div>
  </div>
</section>'''
    pagina('firma.html', 'Firma de correo', 'Generador de firma de correo de 2ConnecX y guía para configurarla.', cuerpo)


# ------------------------------------------------------------------ entrar (diseño de la pantalla de acceso)
def entrar():
    html = cabeza('Entrar', 'Acceso a la intranet de 2ConnecX.') + f'''
<body data-page="intranet" data-seccion="entrar">
<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>
<main id="contenido" class="i-entrar">
  <div class="i-entrar__marca" aria-hidden="true"><span class="respira"><i></i><i></i><i></i></span><img src="../marca/emblema-intro.webp" width="380" height="264" alt=""></div>
  <form class="i-entrar__caja" id="entrar" action="index.html" method="get">
    <p class="etiqueta"><span>Intranet 2ConnecX</span></p>
    <h1>Inicia sesión</h1>
    <label>Correo<input type="email" autocomplete="username" placeholder="nombre@2connecx.com" required></label>
    <label>Contraseña<input type="password" autocomplete="current-password" required></label>
    <button class="boton boton--lleno" type="submit"><span>Entrar</span></button>
    <p class="i-demo i-demo--caja"><b>Vista previa del diseño.</b> Esta pantalla todavía no valida nada: cualquier dato entra. En producción la contraseña la revisa el servidor, no la página.</p>
    <a class="i-volver" href="../index.html">← Volver a 2connecx.com</a>
  </form>
</main>
<script src="intranet.js?v={V}"></script>
<script src="../js/aurora.js?v=v3-4"></script>
</body>
</html>'''
    (DEST / 'entrar.html').write_text(html)


def datos_js():
    publico = [{k: p[k] for k in ('id', 'nombre', 'iniciales', 'puesto', 'puesto_largo', 'especialidad', 'reporta', 'correo', 'telefono')} for p in EQUIPO]
    (DEST / 'js').mkdir(exist_ok=True)
    (DEST / 'js' / 'equipo.js').write_text('/* Equipo de 2ConnecX: lo genera herr/armar_intranet.py (cambiar los datos allá). */\nwindow.EQUIPO = '
                                          + json.dumps(publico, ensure_ascii=False, indent=1) + ';\n')


if __name__ == '__main__':
    DEST.mkdir(exist_ok=True)
    datos_js(); inicio(); organigrama(); plantillas(); firma(); entrar()
    print('intranet lista:', sorted(x.name for x in DEST.glob('*.html')))
