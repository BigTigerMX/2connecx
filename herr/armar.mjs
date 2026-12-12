// Arma index.html y technology.html con el mismo encabezado, pie e íconos.
// El texto inicial va en inglés (idioma por defecto del sitio original); i18n.js lo cambia a español.
import { readFileSync, writeFileSync } from 'node:fs';
import { sprite, icono, iconoEn } from './iconos.mjs';
const RAIZ = new URL('../sitio/', import.meta.url).pathname;
const TX = JSON.parse(readFileSync(new URL('./textos.json', import.meta.url), 'utf8'));
const URL_SITIO = process.env.URL_SITIO || 'https://www.2connecx.com/';
const WA = 'https://wa.me/525583303525';
const V = process.env.VERSION || '2';

const en = (k) => { if(!TX[k]) throw new Error('falta texto ' + k); return TX[k].en; };
const tx = (k, tag = 'span', attrs = '') => `<${tag} data-i18n="${k}"${attrs ? ' ' + attrs : ''}>${en(k)}</${tag}>`;
const at = (attr, k) => `${attr}="${en(k).replace(/"/g, '&quot;')}" data-i18n-${attr}="${k}"`;
const foto = (n, alt, { cls = '', sizes = '100vw', carga = 'lazy', prioridad = '' } = {}) => `<img class="${cls}" src="img/${n}.webp" srcset="img/${n}-m.webp 800w, img/${n}.webp 1600w" sizes="${sizes}" alt="${alt}" loading="${carga}" decoding="async"${prioridad ? ' fetchpriority="high"' : ''}>`;
const flecha = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
const petalo = `<span class="petalo" aria-hidden="true"><svg viewBox="-50 -50 100 100"><defs><linearGradient id="gp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--azul)"/><stop offset=".55" style="stop-color:var(--cian)"/><stop offset="1" style="stop-color:var(--menta)"/></linearGradient></defs>${[0, 90, 180, 270].map((r) => `<path d="M0 0 L0 -46 A46 46 0 0 1 32 -32z" fill="url(#gp)" transform="rotate(${r})"/>`).join('')}</svg></span>`;

function cabeza({ pagina, titulo, desc }){
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titulo}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#050A14">${process.env.PREVIA ? '\n<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="canonical" href="${URL_SITIO}${pagina === 'technology' ? 'technology.html' : ''}">
<meta property="og:type" content="website"><meta property="og:locale" content="en_US">
<meta property="og:title" content="${titulo}"><meta property="og:description" content="${desc}">
<meta property="og:url" content="${URL_SITIO}${pagina === 'technology' ? 'technology.html' : ''}"><meta property="og:image" content="${URL_SITIO}marca/og-image-gold-v1.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${titulo}"><meta name="twitter:description" content="${desc}">
<link rel="icon" href="marca/logo.webp">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Manrope:wght@400;500;600;700&family=Rajdhani:wght@600;700&display=swap">
<link rel="stylesheet" href="css/sitio.css?v=${V}">
<script>document.documentElement.classList.add('js');try{if(localStorage.getItem('2connecx-theme')==='light')document.documentElement.dataset.theme='light';}catch(e){}</script>
</head>
<body data-page="${pagina}">
${sprite()}
<a class="saltar" href="#contenido">${en('skip')}</a>
<header class="barra">
  <div class="lienzo barra__fila">
    <a class="barra__logo" href="index.html#home" ${at('aria-label', 'homeLabel')}><img src="marca/logo.webp" width="263" height="96" alt="2ConnecX"></a>
    <nav class="barra__nav" id="nav" ${at('aria-label', 'navLabel')}>
      ${pagina === 'home' ? `<a href="#home" aria-current="location">${tx('navHome')}</a><a href="#about">${tx('navAbout')}</a><a href="technology.html">${tx('navTechnology')}</a><a href="#values">${tx('navValues')}</a><a href="#contact">${tx('navContact')}</a>`
        : `<a href="index.html">${tx('navHome')}</a><a href="#managed">${tx('managedNav')}</a><a href="#migrations">${tx('migrationsNav')}</a><a href="#implementations">${tx('implementationsNav')}</a><a href="#contact">${tx('navContact')}</a>`}
    </nav>
    <div class="barra__acciones">
      <button class="pildora" type="button" data-language-toggle><span data-language="en" class="selected">EN</span>/<span data-language="es">ES</span></button>
      <button class="pildora" type="button" id="tema" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span class="tema-txt">Light mode</span></button>
      <a class="boton boton--lleno barra__wa" href="${WA}" target="_blank" rel="noopener" ${at('aria-label', 'whatsappLabel')}>WhatsApp ${flecha}</a>
      <button class="barra__menu" type="button" id="menu" aria-controls="nav" aria-expanded="false" ${at('aria-label', 'menuOpen')}><span></span><span></span><span></span></button>
    </div>
  </div>
  <span class="progreso" aria-hidden="true"></span>
</header>
<main id="contenido">`;
}

const pie = `</main>
<footer class="pie">
  <div class="lienzo">
    <div class="pie__fila">
      <div><a class="pie__logo" href="index.html#home" ${at('aria-label', 'homeLabel')}><img src="marca/logo.webp" width="263" height="96" alt="2ConnecX"></a>${tx('description', 'p')}</div>
      <div><h4>${tx('navTechnology')}</h4><ul><li><a href="technology.html#managed">${tx('managedTitle')}</a></li><li><a href="technology.html#migrations">${tx('migrationsTitle')}</a></li><li><a href="technology.html#implementations">${tx('implementationsTitle')}</a></li></ul></div>
      <div><h4>${tx('navContact')}</h4><ul><li><a href="${WA}" target="_blank" rel="noopener">WhatsApp ↗</a></li><li><a href="tel:+525583303525">+52 55 8330 3525</a></li><li><a href="index.html#values">${tx('navValues')}</a></li></ul></div>
    </div>
    <div class="pie__bajo">${tx('footer')}${tx('photoCredit')}</div>
  </div>
</footer>
<script src="js/i18n.js?v=${V}"></script>
<script src="js/sitio.js?v=${V}"></script>
</body>
</html>
`;

const final = (foto_) => `<section class="final" id="contact" aria-labelledby="final-t">
  <div class="final__foto">${foto(foto_, '')}</div>
  <canvas class="final__flujo" data-flujo="barras" aria-hidden="true"></canvas>
  <div class="lienzo">
    <p class="etiqueta revela">${tx('contactKicker')}</p>
    <h2 id="final-t" class="revela" data-i18n="closingTitle">${en('closingTitle')}</h2>
    <p class="revela" data-i18n="closingDescription">${en('closingDescription')}</p>
    <div class="final__acciones revela"><a class="boton boton--lleno" href="${WA}" target="_blank" rel="noopener" ${at('aria-label', 'whatsappLabel')}><span data-i18n="closingCta">${en('closingCta')}</span></a></div>
    <a class="final__tel" href="tel:+525583303525"><span data-i18n="phoneLabel">${en('phoneLabel')}</span> · +52 55 8330 3525</a>
  </div>
</section>`;

// ================= INICIO =================
const PILARES = [['people', 'peopleText', 'personas', 'control'], ['business', 'businessText', 'negocios', 'ciudad-4'], ['technology', 'technologyText', 'nube', 'racks-2'], ['ai', 'aiText', 'ia', 'amanecer'], ['opportunity', 'opportunityText', 'rayo', 'tierra-3']];
const VALORES = [['innovation', 'innovationText', 'rayo'], ['trust', 'trustText', 'escudo'], ['connection', 'connectionText', 'enlace'], ['excellence', 'excellenceText', 'estrella'], ['collaboration', 'collaborationText', 'personas'], ['responsibility', 'responsibilityText', 'hoja']];
const TECNOS = ['Oracle Database', 'Solaris', 'Oracle Linux', 'Kubernetes', 'OpenShift', 'Cloud', 'LAN / WAN', 'Virtualization', 'Storage', 'Backup', 'Videoconferencing', 'Telephony', 'P2V · V2V'];
const GAL1 = ['ciudad-1', 'tierra-1', 'ciudad-3', 'racks-3', 'ciudad-5', 'tierra-4'];
const GAL2 = ['ciudad-2', 'racks-4', 'ciudad-6', 'satelites', 'cintas-2', 'tierra-2'];
const SERV = [['managed', 'service0Number', 'service0Title', 'service0Description', 'racks-1'], ['migrations', 'service1Number', 'service1Title', 'service1Description', 'cintas-2'], ['implementations', 'service2Number', 'service2Title', 'service2Description', 'satelites']];

const inicio = cabeza({ pagina: 'home', titulo: en('homeTitle'), desc: en('description') }) + `
<section class="heroe" id="home" aria-labelledby="heroe-t">
  <div class="heroe__foto">${foto('tierra-5', '', { carga: 'eager', prioridad: 1 })}</div>
  <canvas class="heroe__flujo" data-flujo="barras" aria-hidden="true"></canvas>
  <div class="lienzo heroe__grid">
    <div>
      <p class="etiqueta">${tx('eyebrow')}</p>
      <h1 id="heroe-t"><span class="kin l1" data-kin data-i18n="headlineFirst">${en('headlineFirst')}</span>${petalo}<span class="kin l2 degradado" data-kin data-i18n="headlineSecond" style="--base:420ms">${en('headlineSecond')}</span></h1>
      ${tx('lead', 'p', 'class="heroe__bajada"')}
      <div class="heroe__acciones">
        <a class="boton boton--lleno" href="#about"><span data-i18n="learnMore">${en('learnMore')}</span></a>
        <a class="boton boton--linea" href="${WA}" target="_blank" rel="noopener" ${at('aria-label', 'whatsappLabel')}>WhatsApp ${flecha}</a>
      </div>
    </div>
    <div class="heroe__emblema">
      <svg class="orbitas" viewBox="-260 -260 520 520" aria-hidden="true">
        <g class="o1"><circle r="248"/><circle class="nodo" cx="248" cy="0" r="5"/><circle class="nodo-b" cx="-175" cy="175" r="4"/></g>
        <g class="o2"><circle r="200" stroke-dasharray="4 10"/><circle class="nodo-b" cx="0" cy="-200" r="4"/><circle class="nodo" cx="141" cy="141" r="3"/></g>
        <circle r="150" opacity=".5"/>
      </svg>
      <img src="marca/emblema.webp" srcset="marca/emblema-m.webp 736w, marca/emblema.webp 1473w" sizes="(min-width: 980px) 40vw, 90vw" width="1473" height="1024" ${at('alt', 'logoAlt')} fetchpriority="high">
    </div>
  </div>
  <p class="heroe__desliza" aria-hidden="true">SCROLL<i></i></p>
</section>

<div class="cinta" aria-hidden="true"><div class="cinta__pista">${[...TECNOS, ...TECNOS].map((x) => `<span class="cinta__item">${x}</span>`).join('')}</div></div>

<section class="seccion" id="pillars" aria-labelledby="pilares-t">
  <div class="lienzo">
    <div class="cabeza cabeza--centro">
      <p class="etiqueta revela">${tx('pillarsKicker')}</p>
      <h2 class="titulo-2 revela" id="pilares-t" data-i18n="pillarsTitle">${en('pillarsTitle')}</h2>
    </div>
    <ul class="pilares" role="list" style="list-style:none;padding:0;margin:0">
      ${PILARES.map(([t_, d, ic, img], k) => `<li class="pilar luz con-ico revela" data-inclina style="--d:${k * 90}ms">
        <div class="pilar__foto" data-franjas="10">${foto(img, '', { sizes: '150px' })}</div>${icono(ic)}
        <h3 data-i18n="${t_}">${en(t_)}</h3>${tx(d, 'p')}
        ${t_ === 'technology' ? `<a class="enlace" href="technology.html" ${at('aria-label', 'portfolioLinkLabel')}><span data-i18n="exploreTech">${en('exploreTech')}</span></a>` : ''}
      </li>`).join('')}
    </ul>
  </div>
</section>

<section class="seccion seccion--alt" id="about" aria-labelledby="mision-t">
  <div class="lienzo">
    <div class="mitad" id="mission">
      <div class="mitad__foto">
        <div class="marco" data-franjas="22" data-paralaje="50">${foto('racks-2', 'Rows of server racks lit in blue inside a data center', { sizes: '(min-width: 940px) 50vw, 100vw' })}</div>
        <p class="mitad__ficha">${icono('capas')}<span data-i18n="visualCaption">${en('visualCaption')}</span></p>
      </div>
      <div>
        <p class="etiqueta revela">${tx('aboutKicker')}</p>
        <h2 class="titulo-2 revela" id="mision-t" data-i18n="aboutTitle">${en('aboutTitle')}</h2>
        <p class="etiqueta revela" style="margin-top:34px">${tx('mission')}</p>
        ${tx('missionText', 'p', 'class="texto-largo revela"')}
      </div>
    </div>
    <div class="mitad mitad--inv" id="vision">
      <div class="mitad__foto">
        <div class="marco" data-franjas="22" data-paralaje="50">${foto('amanecer', 'Sunrise over the curve of the Earth seen from orbit', { sizes: '(min-width: 940px) 50vw, 100vw' })}</div>
        <p class="mitad__ficha">${icono('ia')}<span data-i18n="purpose">${en('purpose')}</span></p>
      </div>
      <div>
        <p class="etiqueta revela">${tx('vision')}</p>
        ${tx('visionText', 'p', 'class="texto-largo revela"')}
      </div>
    </div>
  </div>
</section>

<section class="frase" aria-label="2ConnecX">
  <div class="frase__foto" data-paralaje="90">${foto('ciudad-5', '')}</div>
  <div class="lienzo">
    <p data-frase data-i18n="world">${en('world')}</p>
    <small data-i18n="purpose">${en('purpose')}</small>
  </div>
</section>

<section class="rueda" id="values" data-rueda aria-labelledby="valores-t">
  <div class="rueda__fija">
    <div class="rueda__circulo" aria-hidden="true">
      ${VALORES.map(([t_], k) => `<div class="rueda__item"><span class="rueda__punto"></span><div><span class="num">${String(k + 1).padStart(2, '0')}</span><h3 data-i18n="${t_}">${en(t_)}</h3></div></div>`).join('')}
    </div>
    <div class="rueda__texto">
      <p class="etiqueta">${tx('values')}</p>
      <h2 class="titulo-2" id="valores-t" data-i18n="valuesTitle" style="font-size:clamp(1.8rem,3vw,2.6rem)">${en('valuesTitle')}</h2>
      <div class="rueda__desc">
        ${VALORES.map(([t_, d, ic], k) => `<div class="con-ico${k === 0 ? ' activo' : ''}">${icono(ic)}<h3 class="titulo-3"><span class="sr">${String(k + 1).padStart(2, '0')} · </span><span data-i18n="${t_}">${en(t_)}</span></h3>${tx(d, 'p')}</div>`).join('')}
      </div>
      <div class="rueda__barra" aria-hidden="true"><i></i></div>
      <p class="rueda__pista" aria-hidden="true" data-i18n="valuesHint">${en('valuesHint')}</p>
    </div>
  </div>
</section>

<section class="seccion" id="services" aria-labelledby="serv-t">
  <div class="lienzo">
    <div class="cabeza">
      <p class="etiqueta revela">${tx('servicesKicker')}</p>
      <h2 class="titulo-2 revela" id="serv-t" data-i18n="servicesTitle" style="max-width:24ch">${en('servicesTitle')}</h2>
    </div>
    <div class="servicios">
      ${SERV.map(([id, n, t_, d, img], k) => `<a class="servicio luz revela" data-inclina href="technology.html#${id}" style="--d:${k * 110}ms">
        <div class="servicio__foto">${foto(img, '', { sizes: '(min-width: 1000px) 33vw, 100vw' })}<span class="servicio__barrido" aria-hidden="true"></span></div>
        <div class="servicio__cuerpo"><p class="servicio__num" data-i18n="${n}">${en(n)}</p><h3 class="titulo-3" data-i18n="${t_}">${en(t_)}</h3>${tx(d, 'p')}<span class="enlace"><span data-i18n="seeService">${en('seeService')}</span></span></div>
      </a>`).join('')}
    </div>
  </div>
</section>

<section class="seccion seccion--alt" aria-labelledby="exp-t">
  <div class="lienzo exp">
    <div class="exp__foto" data-franjas="16" data-paralaje="40">${foto('cdmx-vertical', 'Mexico City lights at night seen from the International Space Station', { sizes: '(min-width: 940px) 40vw, 100vw' })}</div>
    <div>
      <p class="etiqueta revela">${tx('experienceKicker')}</p>
      <h2 class="exp__cita revela" id="exp-t" data-i18n="service1Note">${en('service1Note')}</h2>
      <div class="exp__chips revela"><span class="chip con-ico">${icono('sitio')}<span data-i18n="experienceClients">${en('experienceClients')}</span></span></div>
      <a class="boton boton--linea revela" style="margin-top:30px" href="technology.html#migrations"><span data-i18n="service1Cta">${en('service1Cta')}</span></a>
    </div>
  </div>
</section>

<section class="seccion" aria-labelledby="gal-t" style="padding-bottom:40px">
  <div class="lienzo cabeza cabeza--centro">
    <p class="etiqueta revela">${tx('galleryKicker')}</p>
    <h2 class="titulo-2 revela" id="gal-t" data-i18n="world" style="max-width:22ch">${en('world')}</h2>
  </div>
  <div class="galeria" aria-hidden="true">
    <div class="carril">${[...GAL1, ...GAL1].map((g) => `<figure>${foto(g, '', { sizes: '30vw' })}</figure>`).join('')}</div>
    <div class="carril carril--rev">${[...GAL2, ...GAL2].map((g) => `<figure>${foto(g, '', { sizes: '30vw' })}</figure>`).join('')}</div>
  </div>
</section>
` + final('estelas') + pie;

// ================= TECNOLOGÍA =================
const PLAT = [['service0Item0', 'red'], ['service0Item1', 'servidores'], ['service0Item2', 'contenedores'], ['service0Item3', 'nube'], ['service0Item4', 'almacen'], ['service0Item5', 'respaldo'], ['service0Item6', 'basedatos'], ['service0Item7', 'web']];
const MIG = [['service1Item0', 'p2v'], ['service1Item1', 'v2v'], ['service1Item2', 'sitio'], ['service1Item3', 'subir'], ['service1Item4', 'actualizar'], ['service1Item5', 'terminal']];
const IMPL = [['service2Item0', 'capas', 'racks-5'], ['service2Item1', 'video', 'tierra-3'], ['service2Item2', 'telefono', 'satelites']];

const svcCabeza = (id, num, titulo, desc) => `<div class="svc__cabeza"><div><p class="svc__num revela" data-i18n="${num}">${en(num)}</p><h2 class="svc__titulo revela" id="${id}-t" data-i18n="${titulo}">${en(titulo)}</h2></div>${tx(desc, 'p', 'class="bajada revela" style="margin:0"')}</div>`;

const tecnologia = cabeza({ pagina: 'technology', titulo: en('portfolioTitle'), desc: en('portfolioDescription') }) + `
<section class="tec-heroe" id="portfolio-content" aria-labelledby="tec-t">
  <div class="lienzo tec-heroe__grid">
    <div>
      <nav class="migas" ${at('aria-label', 'breadcrumbLabel')}><a href="index.html" data-i18n="breadcrumbHome">${en('breadcrumbHome')}</a><span aria-hidden="true">/</span><span aria-current="page" data-i18n="breadcrumbTechnology">${en('breadcrumbTechnology')}</span></nav>
      <p class="etiqueta">${tx('portfolioKicker')}</p>
      <h1 id="tec-t" data-i18n="portfolioHeadline">${en('portfolioHeadline')}</h1>
      ${tx('portfolioLead', 'p', 'class="bajada"')}
      <div class="heroe__acciones">
        <a class="boton boton--lleno" href="${WA}" target="_blank" rel="noopener" ${at('aria-label', 'whatsappLabel')}><span data-i18n="portfolioCta">${en('portfolioCta')}</span></a>
        <a class="boton boton--linea" href="#managed"><span data-i18n="viewServices">${en('viewServices')}</span></a>
      </div>
    </div>
    <figure class="codigo-barras" style="margin:0">
      <canvas data-flujo="marco" aria-hidden="true"></canvas>
      <div class="codigo-barras__foto" data-franjas="16">${foto('cintas-1', 'Automated tape library storage with rows of cartridges lit in blue', { sizes: '(min-width: 980px) 32vw, 80vw', carga: 'eager' })}</div>
      <figcaption data-i18n="visualCaption">${en('visualCaption')}</figcaption>
    </figure>
  </div>
</section>

<nav class="subnav" ${at('aria-label', 'serviceNavLabel')}><div class="lienzo"><ol>
  <li><a href="#managed"><b>01</b><span data-i18n="managedTitle">${en('managedTitle')}</span></a></li>
  <li><a href="#migrations"><b>02</b><span data-i18n="migrationsTitle">${en('migrationsTitle')}</span></a></li>
  <li><a href="#implementations"><b>03</b><span data-i18n="implementationsTitle">${en('implementationsTitle')}</span></a></li>
</ol></div></nav>

<section class="seccion svc" id="managed" aria-labelledby="managed-t">
  <div class="lienzo">
    ${svcCabeza('managed', 'service0Number', 'service0Title', 'service0Description')}
    <div class="svc__foto" data-franjas="26" data-paralaje="60">${foto('racks-1', '', { sizes: '100vw' })}</div>
    <p class="svc__scope" data-i18n="service0Scope">${en('service0Scope')}</p>
    <ul class="rejilla">${PLAT.map(([k, ic], i) => `<li class="con-ico revela" style="--d:${(i % 4) * 70}ms">${icono(ic)}<span data-i18n="${k}">${en(k)}</span></li>`).join('')}</ul>
    <div class="detalles">
      <article class="detalle luz con-ico revela" data-inclina>${icono('basedatos')}<h3 class="titulo-3" data-i18n="oracleTitle">${en('oracleTitle')}</h3>${tx('oracleDetail', 'p')}</article>
      <article class="detalle luz con-ico revela" data-inclina style="--d:120ms">${icono('terminal')}<h3 class="titulo-3" data-i18n="osTitle">${en('osTitle')}</h3>${tx('osDetail', 'p')}</article>
    </div>
    <a class="boton boton--lleno svc__cta" href="${WA}" target="_blank" rel="noopener"><span data-i18n="service0Cta">${en('service0Cta')}</span></a>
  </div>
</section>

<section class="seccion seccion--alt svc" id="migrations" aria-labelledby="migrations-t">
  <div class="lienzo">
    ${svcCabeza('migrations', 'service1Number', 'service1Title', 'service1Description')}
    <div class="flujo-mig revela">
      <h3 class="titulo-3" data-i18n="flowTitle">${en('flowTitle')}</h3>
      <svg viewBox="0 0 900 230" role="img" aria-label="P2V · V2V · Cloud">
        <path id="via1" class="via" d="M150 115 C 260 40, 340 40, 450 115"/>
        <path id="via2" class="via" d="M450 115 C 560 190, 640 190, 750 115"/>
        <path id="via3" class="via" d="M150 115 C 300 230, 600 230, 750 115"/>
        <circle class="paquete" r="6"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#via1"/></animateMotion></circle>
        <circle class="paquete-b" r="5"><animateMotion dur="2.6s" begin="1.3s" repeatCount="indefinite"><mpath href="#via2"/></animateMotion></circle>
        <circle class="paquete" r="5"><animateMotion dur="4s" begin=".6s" repeatCount="indefinite"><mpath href="#via3"/></animateMotion></circle>
        <g transform="translate(150 115)"><rect class="caja" x="-70" y="-46" width="140" height="92" rx="18"/>${iconoEn('servidores', -18, -36, 36)}<text y="26" text-anchor="middle" data-i18n="flowPhysical">${en('flowPhysical')}</text></g>
        <g transform="translate(450 115)"><rect class="caja" x="-70" y="-46" width="140" height="92" rx="18"/>${iconoEn('p2v', -18, -36, 36)}<text y="26" text-anchor="middle" data-i18n="flowVirtual">${en('flowVirtual')}</text></g>
        <g transform="translate(750 115)"><rect class="caja" x="-70" y="-46" width="140" height="92" rx="18"/>${iconoEn('nube', -18, -36, 36)}<text y="26" text-anchor="middle" data-i18n="flowCloud">${en('flowCloud')}</text></g>
        <text class="sub" x="300" y="34" text-anchor="middle">P2V</text><text class="sub" x="600" y="214" text-anchor="middle">V2V</text>
      </svg>
      <svg class="flujo-mig__v" viewBox="0 0 300 560" role="img" aria-label="P2V · V2V · Cloud">
        <path id="via1v" class="via" d="M150 126 C 70 160, 70 200, 150 234"/>
        <path id="via2v" class="via" d="M150 326 C 70 360, 70 400, 150 434"/>
        <path id="via3v" class="via" d="M220 80 C 320 170, 320 390, 220 480"/>
        <circle class="paquete" r="6"><animateMotion dur="2.2s" repeatCount="indefinite"><mpath href="#via1v"/></animateMotion></circle>
        <circle class="paquete-b" r="5"><animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite"><mpath href="#via2v"/></animateMotion></circle>
        <circle class="paquete" r="5"><animateMotion dur="3.6s" begin=".5s" repeatCount="indefinite"><mpath href="#via3v"/></animateMotion></circle>
        <g transform="translate(150 80)"><rect class="caja" x="-70" y="-46" width="140" height="92" rx="18"/>${iconoEn('servidores', -18, -36, 36)}<text y="26" text-anchor="middle" data-i18n="flowPhysical">${en('flowPhysical')}</text></g>
        <g transform="translate(150 280)"><rect class="caja" x="-70" y="-46" width="140" height="92" rx="18"/>${iconoEn('p2v', -18, -36, 36)}<text y="26" text-anchor="middle" data-i18n="flowVirtual">${en('flowVirtual')}</text></g>
        <g transform="translate(150 480)"><rect class="caja" x="-70" y="-46" width="140" height="92" rx="18"/>${iconoEn('nube', -18, -36, 36)}<text y="26" text-anchor="middle" data-i18n="flowCloud">${en('flowCloud')}</text></g>
        <text class="sub" x="44" y="185" text-anchor="middle">P2V</text><text class="sub" x="44" y="385" text-anchor="middle">V2V</text>
      </svg>
    </div>
    <p class="svc__scope" data-i18n="service1Scope">${en('service1Scope')}</p>
    <ul class="rejilla">${MIG.map(([k, ic], i) => `<li class="con-ico revela" style="--d:${(i % 3) * 70}ms">${icono(ic)}<span data-i18n="${k}">${en(k)}</span></li>`).join('')}</ul>
    ${tx('oracleMigrationNote', 'p', 'class="nota revela"')}
    <div class="mitad" style="margin-top:60px">
      <div class="marco" data-franjas="18" data-paralaje="40">${foto('cdmx', 'Mexico City at night seen from orbit', { sizes: '(min-width: 940px) 50vw, 100vw' })}</div>
      <div><p class="etiqueta revela">${tx('experienceKicker')}</p><p class="exp__cita revela" data-i18n="service1Note">${en('service1Note')}</p><a class="boton boton--lleno revela" style="margin-top:28px" href="${WA}" target="_blank" rel="noopener"><span data-i18n="service1Cta">${en('service1Cta')}</span></a></div>
    </div>
  </div>
</section>

<section class="seccion svc" id="implementations" aria-labelledby="implementations-t">
  <div class="lienzo">
    ${svcCabeza('implementations', 'service2Number', 'service2Title', 'service2Description')}
    <p class="svc__scope" data-i18n="service2Scope">${en('service2Scope')}</p>
    <div class="impl">${IMPL.map(([k, ic, img], i) => `<article class="impl__item luz con-ico revela" data-inclina style="--d:${i * 110}ms"><div class="marco" data-franjas="12">${foto(img, '', { sizes: '(min-width: 1000px) 33vw, 100vw' })}</div><div class="txt">${icono(ic)}<h3 data-i18n="${k}">${en(k)}</h3></div></article>`).join('')}</div>
    <a class="boton boton--lleno svc__cta" href="${WA}" target="_blank" rel="noopener"><span data-i18n="service2Cta">${en('service2Cta')}</span></a>
  </div>
</section>
` + final('tierra-3') + pie;

writeFileSync(RAIZ + 'index.html', inicio);
writeFileSync(RAIZ + 'technology.html', tecnologia);
console.log('index', (inicio.length / 1024).toFixed(0), 'KB · technology', (tecnologia.length / 1024).toFixed(0), 'KB');
