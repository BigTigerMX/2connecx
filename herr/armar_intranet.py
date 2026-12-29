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
V = 'i8'
WA = 'https://wa.me/525583303525'

# Datos del equipo: organigrama que mandó el cliente el 15-dic-2026 (versión en inglés y en español).
# - Puestos en español tal como vienen en su versión «Equipo CIO»; los que no venían, traducidos de la inglesa.
# - puesto_en va en la firma de correo (él firma en inglés: «CEO & Founder»).
# - Correos: SÓLO los que existen. Se revisaron en la consola de Zoho Mail (organización it.2connecx.com) el
#   15-dic-2026: Eduardo, Gabriel y Maurice tienen buzón; cchan@2connecx.com es el de Christopher (lo usa en su firma).
#   Janeth Sanchez (jsanchez@) también tiene buzón, pero no está en el organigrama: falta saber su puesto.
#   tiger@it.2connecx.com es un alias del buzón de Christopher, no un buzón aparte. Quien no tiene buzón todavía
#   queda con correo=None y la página dice «Correo en alta»: no se inventan direcciones.
# - Teléfonos: NO van en el organigrama mientras la vista previa no tenga candado (sería publicarlos).
#   telefono_firma sólo es el valor inicial del generador de firma: el de Christopher ya es público en la suya.
# - Fotos: recortadas de la imagen del cliente (sitio/intranet/fotos/).
EQUIPO = [
    dict(id='cchan', nombre='Christopher Chan', firma_nombre='Christopher Chan Soto', codigo='CEO', puesto='Director general',
         puesto_en='CEO & Founder', nivel=1, reporta=None, color='oro', telefono_firma='+52 723 118 2610', correo='cchan@2connecx.com'),
    dict(id='esandoval', nombre='Enrique Sandoval', codigo='CIO', puesto='Director de tecnología e información',
         puesto_en='Chief Information Officer', nivel=2, reporta='cchan', color='cian'),
    dict(id='amontes', nombre='Alejandro Montes', codigo='CCO', puesto='Director comercial',
         puesto_en='Chief Commercial Officer', nivel=2, reporta='cchan', color='coral'),
    dict(id='kcastellanos', nombre='Karen Castellanos', codigo='CMO', puesto='Directora de marketing',
         puesto_en='Chief Marketing Officer', nivel=2, reporta='cchan', color='violeta'),
    dict(id='lrincon', nombre='Laura Rincón', codigo='PPL', puesto='Líder de personas, cultura y voluntariado',
         puesto_en='People, Culture & Volunteering Lead', nivel=2, reporta='cchan', color='menta'),
    dict(id='tiger', nombre='Tiger', puesto='Becario', puesto_en='Intern', nivel=3, reporta='esandoval',
         grupo='directo', correo=None),
    dict(id='erosales', nombre='Eduardo Rosales', puesto='Especialista de almacenamiento y respaldos',
         puesto_en='Storage & Backup Specialist', nivel=3, reporta='esandoval', grupo='operaciones', correo='erosales@it.2connecx.com'),
    dict(id='grosales', nombre='Gabriel Rosales', puesto='Especialista OpenShift',
         puesto_en='OpenShift Specialist', nivel=3, reporta='esandoval', grupo='arquitectura', correo='grosales@it.2connecx.com'),
    # En la imagen del cliente decía «Santiago Valdés»: era Maurice (lo aclaró el 15-dic-2026). Entra a Zoho con mvales@, pero su buzón es mvaldes@ (carta de bienvenida del 18-dic).
    dict(id='mvaldes', nombre='Maurice Valdés', puesto='Especialista OpenShift',
         puesto_en='OpenShift Specialist', nivel=3, reporta='esandoval', grupo='arquitectura', correo='mvaldes@it.2connecx.com'),
]
GRUPOS = [('directo', 'Reporte directo del CIO', '', 'oro'), ('operaciones', 'Operaciones de TI', '', 'cian'),
          ('arquitectura', 'Arquitectura y plataformas', 'Contenedores', 'violeta')]
COLOR_GRUPO = {g: c for g, _, _, c in GRUPOS}
for p in EQUIPO:
    p.setdefault('codigo', None)
    p.setdefault('grupo', None)
    p.setdefault('correo', None)
    p.setdefault('firma_nombre', p['nombre'])
    p.setdefault('telefono_firma', '')
    p.setdefault('color', COLOR_GRUPO.get(p['grupo'], 'cian'))
    p['foto'] = f"fotos/{p['id']}.webp"
    p['telefono'] = None
POR_ID = {p['id']: p for p in EQUIPO}

PAGINAS = [('index.html', 'Inicio'), ('proyectos.html', 'Proyectos'), ('organigrama.html', 'Organigrama'), ('plantillas.html', 'Plantillas'), ('firma.html', 'Firma de correo')]


def esc(s):
    return (s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def cabeza(titulo, desc, extra=''):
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
<link rel="stylesheet" href="../css/sitio.css?v=20261215">
<link rel="stylesheet" href="../css/vivo.css?v=20261215">
<link rel="stylesheet" href="intranet.css?v={V}">{extra}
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
</header>'''
# Ya no lleva el aviso de «vista previa sin candado»: la intranet salió de la vista pública (15-dic) y en el repo de
# Cris vive detrás de la contraseña de Cloudflare, que es a donde la copia su GPT tal cual.


def pie():
    return f'''<footer class="i-pie"><div class="lienzo"><span>Intranet 2ConnecX · uso interno</span><span>Actualizada {date.today().strftime('%d/%m/%Y')}</span></div></footer>
<script src="js/equipo.js?v={V}"></script>
<script src="intranet.js?v={V}"></script>
<script src="../js/red.js?v=20261215"></script>
</body>
</html>'''


def pagina(nombre, titulo, desc, cuerpo):
    html = (cabeza(titulo, desc) + f'\n<body data-page="intranet" data-seccion="{nombre[:-5]}">\n<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>\n'
            + SPRITE + '\n<a class="saltar" href="#contenido">Saltar al contenido</a>\n' + barra(nombre)
            + f'\n<main id="contenido">\n{cuerpo}\n</main>\n' + pie())
    (DEST / nombre).write_text(html)


def avatar(p, clase=''):
    return f'<img class="i-foto {clase}" src="{p["foto"]}" width="88" height="88" alt="" loading="lazy" decoding="async">'


# ------------------------------------------------------------------ inicio
def inicio():
    accesos = [
        ('proyectos.html', 'hoja', 'Proyectos', 'Las tareas del equipo y los componentes de cada cliente (CMDB): tablero, sprints, calendario y reportes.'),
        ('organigrama.html', 'personas', 'Organigrama', 'Quién es quién en 2ConnecX: dirección, equipo del CIO y el correo de cada persona.'),
        ('plantillas.html', 'capas', 'Plantillas de presentación', 'PowerPoint en versión oscura y clara con el estilo de la marca, listas para usar.'),
        ('firma.html', 'mensaje', 'Firma de correo', 'Genera tu firma con tus datos, cópiala y sigue el paso a paso para tu correo.'),
        ('plantillas.html#marca', 'estrella', 'Recursos de marca', 'Logos, colores y tipografías oficiales para cualquier material.'),
    ]
    tarjetas = ''.join(f'<a class="i-acceso luz{" i-acceso--ancho" if h == "proyectos.html" else ""}" href="{h}" style="--d:{k * 70}ms">{ICO[ic]}<h2>{t}</h2><p>{d}</p><span class="i-flecha" aria-hidden="true">→</span></a>'
                       for k, (h, ic, t, d) in enumerate(accesos))
    equipo = ''.join(f'<a class="i-mini i-c-{p["color"]}" href="organigrama.html#{p["id"]}">{avatar(p, "i-foto--chica")}<span><b>{esc(p["nombre"])}</b><small>{esc(p["codigo"] + " · " if p["codigo"] else "")}{esc(p["puesto"])}</small></span></a>' for p in EQUIPO)
    cuerpo = f'''<section class="i-seccion i-hola">
  <div class="lienzo">
    <p class="etiqueta"><span>Intranet · 2ConnecX</span></p>
    <h1 class="i-titulo">Hola, <span class="i-grad">equipo.</span></h1>
    <p class="bajada">Todo lo interno en un solo lugar: los proyectos del equipo, quién es quién, plantillas para presentar y tu firma de correo.</p>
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
    pagina('index.html', 'Inicio', 'Intranet de 2ConnecX: proyectos, organigrama, plantillas de presentación y firma de correo.', cuerpo)


# ------------------------------------------------------------------ proyectos (tablero de tareas)
# La herramienta vive en js/proyectos/ y proyectos.css; aquí sólo se arma la página. Sin fondo animado: es una pantalla
# para trabajar todo el día. Los datos se guardan con functions/intranet/api/proyectos.js (Cloudflare D1) y los archivos con archivos.js (R2).
def proyectos():
    html = (cabeza('Proyectos', 'Proyectos y tareas del equipo de 2ConnecX.', f'\n<link rel="stylesheet" href="proyectos.css?v={V}">') + f'''
<body data-page="intranet" data-seccion="proyectos">
<a class="saltar" href="#contenido">Saltar al contenido</a>
{barra('proyectos.html')}
<main id="contenido"><div class="px"><noscript><p style="padding:40px">Proyectos necesita JavaScript para funcionar.</p></noscript></div></main>
<script src="js/equipo.js?v={V}"></script>
<script src="intranet.js?v={V}"></script>
<script type="module" src="js/proyectos/app.js?v={V}"></script>
</body>
</html>''')
    (DEST / 'proyectos.html').write_text(html)


# ------------------------------------------------------------------ organigrama
# Misma estructura que el organigrama del cliente: CEO arriba; CIO, CCO, CMO y PPL debajo; y bajo el CIO sus tres
# grupos. Directores y grupos comparten la retícula de 4 columnas: la línea que baja del CIO cae justo en su primer
# grupo y el último grupo (dos personas) ocupa dos columnas.
def correo(p):
    if not p['correo']:
        return '<span class="i-correo i-correo--pend">Correo en alta</span>'
    # si no cabe, que se corte en la arroba y no a media palabra («...2connecx.co / m»)
    return f'<a class="i-correo" href="mailto:{p["correo"]}">{p["correo"].replace("@", "<wbr>@")}</a>'


def abre(p):
    return f'<button class="i-abre" type="button" data-persona="{p["id"]}" aria-haspopup="dialog">{esc(p["nombre"])}</button>'


def directivo(p, tag='li', extra=''):
    # el CEO y el CIO llevan un pulso que baja por su línea hacia quienes les reportan
    pulso = '<i class="i-pulso" aria-hidden="true"></i>' if p['id'] in ('cchan', 'esandoval') else ''
    return f'''<{tag} class="i-dir{extra} i-c-{p['color']}" id="{p['id']}" tabindex="-1">{pulso}
  {avatar(p)}
  <div class="i-dir__txt">
    <p class="i-codigo">{p['codigo']}</p>
    <h3>{abre(p)}</h3>
    <p class="i-cargo">{esc(p['puesto'])}</p>
    {correo(p)}
  </div>
</{tag}>'''


def miembro(p):
    return f'''<li class="i-miembro i-c-{p['color']}" id="{p['id']}" tabindex="-1">
  {avatar(p, 'i-foto--grande')}
  <h4>{abre(p)}</h4>
  <p class="i-cargo">{esc(p['puesto'])}</p>
  {correo(p)}
</li>'''


def organigrama():
    ceo = [p for p in EQUIPO if p['nivel'] == 1][0]
    dirs = [p for p in EQUIPO if p['nivel'] == 2]
    grupos = ''.join(
        f'<section class="i-grupo i-c-{c} i-grupo--{g}" aria-labelledby="g-{g}">'
        f'<h3 class="i-grupo__titulo" id="g-{g}">{t}' + (f'<small>{sub}</small>' if sub else '') + '</h3>'
        f'<ul class="i-grupo__gente" role="list">' + ''.join(miembro(p) for p in EQUIPO if p['grupo'] == g) + '</ul></section>'
        for g, t, sub, c in GRUPOS)
    cuerpo = f'''<section class="i-seccion">
  <div class="lienzo">
    <p class="etiqueta"><span>Organigrama</span></p>
    <h1 class="i-titulo">Quién es <span class="i-grad">quién.</span></h1>
    <p class="bajada">Dirección y equipo de tecnología. Toca un nombre para ver su perfil o escríbele directo a su correo.</p>
    <div class="i-org">
      <h2 class="oculto">Dirección</h2>
      {directivo(ceo, 'div', ' i-dir--ceo')}
      <ul class="i-org__dirs" role="list">{''.join(directivo(p) for p in dirs)}</ul>
      <h2 class="oculto i-org__sub">Equipo del CIO<small>Reportan a Enrique Sandoval</small></h2>
      <div class="i-org__grupos">{grupos}</div>
    </div>
  </div>
</section>
<dialog class="i-perfil" id="perfil" aria-labelledby="perfil-nombre">
  <button class="i-cerrar" type="button" aria-label="Cerrar">×</button>
  <div class="i-perfil__cabeza"><img class="i-foto" id="perfil-foto" src="fotos/cchan.webp" width="88" height="88" alt=""><div><p class="i-codigo" id="perfil-codigo"></p><h2 id="perfil-nombre"></h2><p class="i-cargo" id="perfil-puesto"></p></div></div>
  <dl class="i-perfil__datos">
    <dt>Área</dt><dd id="perfil-area"></dd>
    <dt>Reporta a</dt><dd id="perfil-jefe"></dd>
    <dt>Correo</dt><dd><a id="perfil-correo" href="#"></a> <button class="i-copiar" type="button" data-copiar="" id="perfil-copiar">Copiar</button></dd>
    <dt>Teléfono</dt><dd id="perfil-tel">Pendiente</dd>
  </dl>
  <a class="boton boton--linea i-perfil__firma" id="perfil-firma" href="firma.html"><span>Ver su firma de correo</span></a>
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
def firma(publica=False):
    # publica=True: /firma/index.html, el generador abierto al público SIN datos del equipo (se llena a mano o con
    # ?nombre=&puesto=&correo=&telefono= en la liga). La intranet ya no se publica en la vista previa.
    opciones = ''.join(f'<option value="{p["id"]}">{esc(p["nombre"])} · {esc(p["codigo"] or p["puesto"])}</option>' for p in EQUIPO)
    # Zoho primero: es el correo de la empresa. Pasos de la ayuda oficial de Zoho Mail (Configuración → Firmas →
    # Insertar HTML → Asociar dirección); la ruta de administrador es la de la captura que mandó el cliente.
    guias = [
        ('zoho', 'Zoho Mail', ['Entra a <b>mail.zoho.com</b> y da clic en el engrane <b>⚙ Configuración</b>, arriba a la derecha.', 'Abre <b>Firmas</b> (Signatures) y da clic en <b>+</b> para agregar una nueva. Ponle nombre, por ejemplo «2ConnecX».', 'Arriba, da clic en <b>Copiar HTML</b>. En el editor de Zoho abre <b>Insertar HTML</b> (icono <b>&lt;/&gt;</b> o en el menú <b>…</b> de la barra), pega con <b>Ctrl+V</b> y da clic en <b>Insertar</b>.', 'En <b>Asociar dirección de correo</b> elige tu correo de 2ConnecX para que la firma salga sola en cada correo nuevo.', 'Guarda. Para que también salga al responder: en <b>Firmas</b>, activa <b>Agregar la firma a todas mis respuestas</b>.']),
        ('zoho-admin', 'Zoho · administrador', ['Para poner la firma de todos desde una sola cuenta: entra a la <b>Consola de administración</b> de Zoho Mail (<b>mailadmin.zoho.com</b>).', 'Ve a <b>Usuarios</b> y elige a la persona.', 'Abre <b>Configuración del buzón</b> (Mailbox Settings) → <b>Firma</b> (Signature).', ('Aquí arriba llena los datos de esa persona' if publica else 'Aquí arriba elige a esa persona en <b>Persona</b>') + ', da clic en <b>Copiar HTML</b> y en Zoho pégalo con <b>Insertar HTML</b>. Guarda.', 'Repite con cada persona. Ojo: si la firma la pone el administrador, la persona ya no la puede editar desde su correo.']),
        ('gmail', 'Gmail', ['Abre Gmail en la computadora → engrane ⚙ → <b>Ver toda la configuración</b>.', 'En la pestaña <b>General</b>, baja a <b>Firma</b> → <b>Crear nueva</b> y ponle nombre (por ejemplo, «2ConnecX»).', 'En el cuadro de la firma pega con <b>Ctrl+V</b> (Mac: ⌘+V). Se ve igual que la vista previa.', 'Abajo, en <b>Valores predeterminados de firma</b>, elígela para correos nuevos y para respuestas.', 'Baja hasta el final y da clic en <b>Guardar cambios</b>.']),
        ('outlook', 'Outlook web y nuevo Outlook', ['Engrane ⚙ arriba a la derecha → <b>Cuentas</b> → <b>Firmas</b> (en algunas versiones: Correo → Redactar y responder).', 'Da clic en <b>+ Nueva firma</b>, ponle nombre y pega con <b>Ctrl+V</b>.', 'En <b>Seleccionar firmas predeterminadas</b> elígela para mensajes nuevos y para respuestas.', 'Da clic en <b>Guardar</b>.']),
        ('outlook-win', 'Outlook clásico (Windows)', ['<b>Archivo</b> → <b>Opciones</b> → <b>Correo</b> → botón <b>Firmas…</b>', 'Da clic en <b>Nueva</b>, ponle nombre y pega en el cuadro de edición con <b>Ctrl+V</b>.', 'A la derecha, en <b>Mensajes nuevos</b> y <b>Respuestas o reenvíos</b>, elige la firma.', 'Da clic en <b>Aceptar</b> dos veces.']),
        ('apple', 'Apple Mail (Mac)', ['<b>Mail</b> → <b>Ajustes</b> (o Preferencias) → pestaña <b>Firmas</b>.', 'Elige tu cuenta a la izquierda y da clic en <b>+</b>.', '<b>Desmarca</b> «Usar siempre mi tipo de letra predeterminado» y pega con <b>⌘+V</b>.', 'Cierra la ventana; se guarda sola.']),
        ('iphone', 'iPhone', ['<b>Ajustes</b> → <b>Apps</b> → <b>Mail</b> → <b>Firma</b>.', 'Abre esta página en el iPhone, toca <b>Copiar firma</b> y pégala en el cuadro de la firma.', 'Si el iPhone le quita el formato, agita el teléfono y elige <b>Deshacer</b>: así recupera el diseño.', 'En las apps de Zoho Mail, Gmail y Outlook para celular la firma sólo admite texto: ahí usa <b>Copiar versión de texto</b>.']),
    ]
    FUERA = ' tabindex="-1"'
    pestañas = ''.join(f'<button type="button" role="tab" id="t-{g}" aria-controls="p-{g}" aria-selected="{"true" if k == 0 else "false"}"{"" if k == 0 else FUERA}>{n}</button>' for k, (g, n, _) in enumerate(guias))
    paneles = ''.join(f'<div role="tabpanel" id="p-{g}" aria-labelledby="t-{g}"{"" if k == 0 else " hidden"}><ol>{"".join(f"<li>{x}</li>" for x in pasos)}</ol></div>' for k, (g, n, pasos) in enumerate(guias))
    cuerpo = f'''<section class="i-seccion">
  <div class="lienzo">
    <p class="etiqueta"><span>Firma de correo</span></p>
    <h1 class="i-titulo">Tu firma, <span class="i-grad">en un minuto.</span></h1>
    <p class="bajada">{'Escribe tus datos' if publica else 'Elige tu nombre, revisa tus datos'}, copia la firma y pégala en tu correo con el paso a paso de abajo. En Zoho Mail se pega con «Insertar HTML».</p>
    <div class="i-firma">
      <form class="i-caja i-form" id="firma-form" autocomplete="off">
        {'' if publica else f'<label>Persona<select id="f-persona"><option value="">Otra persona…</option>{opciones}</select></label>'}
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
    if not publica:
        pagina('firma.html', 'Firma de correo', 'Generador de firma de correo de 2ConnecX y guía para configurarla.', cuerpo)
        return
    destino = SITIO / 'firma'
    # misma hoja y mismo script que la intranet, copiados aquí: la carpeta intranet/ no se publica
    (destino / 'firma.css').write_text((DEST / 'intranet.css').read_text())
    (destino / 'firma.js').write_text((DEST / 'intranet.js').read_text())
    html = (cabeza('Firma de correo', 'Generador de firma de correo de 2ConnecX y guía para configurarla.')
            .replace('href="intranet.css?v=', 'href="firma.css?v=').replace(' | Intranet 2ConnecX', ' | 2ConnecX') + f'''
<body data-page="intranet" data-seccion="firma">
<div class="fondo-vivo" aria-hidden="true"><canvas></canvas></div>
{SPRITE}
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="barra solida">
  <div class="lienzo barra__fila">
    <a class="barra__logo" href="../index.html" aria-label="2ConnecX"><img src="../marca/logo.webp" width="263" height="96" alt="2ConnecX"></a>
    <span class="i-sello">Firma de correo</span>
    <div class="barra__acciones">
      <button class="pildora" type="button" id="tema" aria-label="Cambiar a modo claro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>
    </div>
  </div>
</header>
<main id="contenido" style="padding-top:78px">
{cuerpo}
</main>
<footer class="i-pie"><div class="lienzo"><span>2ConnecX · Connecting people. Empowering business.</span><a href="../index.html">2connecx.com</a></div></footer>
<script src="firma.js?v={V}"></script>
<script src="../js/red.js?v=20261215"></script>
</body>
</html>''')
    (destino / 'index.html').write_text(html)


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
<script src="../js/red.js?v=20261215"></script>
</body>
</html>'''
    (DEST / 'entrar.html').write_text(html)


def datos_js():
    areas = {g: t for g, t, _, _ in GRUPOS}
    publico = [dict({k: p[k] for k in ('id', 'nombre', 'firma_nombre', 'codigo', 'puesto', 'puesto_en', 'reporta', 'correo', 'telefono', 'telefono_firma', 'foto')},
                    area=areas.get(p['grupo'], 'Dirección')) for p in EQUIPO]
    (DEST / 'js').mkdir(exist_ok=True)
    (DEST / 'js' / 'equipo.js').write_text('/* Equipo de 2ConnecX: lo genera herr/armar_intranet.py (cambiar los datos allá). */\nwindow.EQUIPO = '
                                          + json.dumps(publico, ensure_ascii=False, indent=1) + ';\n')


if __name__ == '__main__':
    DEST.mkdir(exist_ok=True)
    datos_js(); inicio(); proyectos(); organigrama(); plantillas(); firma(); firma(publica=True); entrar()
    print('intranet lista:', sorted(x.name for x in DEST.glob('*.html')))
