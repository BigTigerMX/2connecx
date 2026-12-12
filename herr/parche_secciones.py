"""Secciones nuevas de Tecnología, a pedido del cliente: 04 Inteligencia artificial (portafolio de
ingeniería de IA, propuesta) y 05 Personas y procesos (metodología, propuesta).
Corre sobre el sitio ya parchado por parche_mig.py (reusa las clases .mig-* del mapa).
Uso: python3 parche_secciones.py <carpeta del sitio>"""
import json, re, sys
from pathlib import Path

R = Path(sys.argv[1])
ICO = json.loads((Path(__file__).parent / 'iconos-nuevos.json').read_text())
WA = 'https://wa.me/525583303525'
FLECHA = ' <span aria-hidden="true">↗</span>'

# ---------------------------------------------------------------- textos (en, es)
T = {
    'aiNav': ('AI', 'IA'),
    'aiNumber': ('04 / AMPLIFY', '04 / POTENCIAR'),
    'aiTitle': ('Artificial intelligence', 'Inteligencia artificial'),
    'aiDescription': ('We help you put AI to work inside your business: we connect models to your systems and data, build assistants and agents that do real work, and run them with the same discipline as your infrastructure.',
                      'Te ayudamos a poner la IA a trabajar dentro de tu negocio: conectamos los modelos con tus sistemas y datos, construimos asistentes y agentes que hacen trabajo real, y los operamos con la misma disciplina que tu infraestructura.'),
    'aiFlowKicker': ('HOW IT CONNECTS', 'CÓMO SE CONECTA'),
    'aiFlowTitle': ('AI that works with your systems, not beside them.', 'IA que trabaja con tus sistemas, no a un lado.'),
    'aiFlowSummary': ('A connector built on the Model Context Protocol (MCP) gives the model controlled access to your data and tools: assistants answer with your information and agents act inside your processes.',
                      'Un conector basado en el Model Context Protocol (MCP) le da al modelo acceso controlado a tus datos y herramientas: los asistentes responden con tu información y los agentes actúan dentro de tus procesos.'),
    'aiNode0': ('Your systems', 'Tus sistemas'), 'aiNode0Detail': ('ERP · CRM · Databases', 'ERP · CRM · Bases de datos'),
    'aiNode1': ('MCP connector', 'Conector MCP'), 'aiNode1Detail': ('Controlled access', 'Acceso controlado'),
    'aiNode2': ('AI model', 'Modelo de IA'), 'aiNode2Detail': ('Leading and open models', 'Modelos líderes y abiertos'),
    'aiNode3': ('Assistants & agents', 'Asistentes y agentes'), 'aiNode3Detail': ('Answers · Actions', 'Respuestas · Acciones'),
    'aiPath0': ('SECURE ACCESS', 'ACCESO SEGURO'), 'aiPath1': ('CONTEXT', 'CONTEXTO'), 'aiPath2': ('ACTION', 'ACCIÓN'),
    'aiScope': ('Our AI engineering portfolio', 'Nuestro portafolio de ingeniería de IA'),
    'aiItem0': ('AI readiness and roadmap', 'Diagnóstico y hoja de ruta'),
    'aiItem0Text': ('We find the use cases with measurable return, assess your data and systems, and define where to start.',
                    'Encontramos los casos de uso con retorno medible, evaluamos tus datos y sistemas, y definimos por dónde empezar.'),
    'aiItem1': ('Assistants on your data (RAG)', 'Asistentes con tu información (RAG)'),
    'aiItem1Text': ('Assistants that answer from your manuals, documents and databases, and cite the source.',
                    'Asistentes que responden con tus manuales, documentos y bases de datos, y citan la fuente.'),
    'aiItem2': ('AI agents and automation', 'Agentes y automatización'),
    'aiItem2Text': ('Agents that carry out tasks inside your workflows (tickets, reports, follow-ups) with human approval where it matters.',
                    'Agentes que ejecutan tareas dentro de tus flujos (tickets, reportes, seguimientos) con aprobación humana donde importa.'),
    'aiItem3': ('Tool integration with MCP', 'Integración de herramientas con MCP'),
    'aiItem3Text': ('We build MCP servers and APIs that connect AI models to your ERP, CRM, databases and internal tools.',
                    'Construimos servidores MCP y APIs que conectan los modelos de IA con tu ERP, CRM, bases de datos y herramientas internas.'),
    'aiItem4': ('AI operations (LLMOps)', 'Operación de IA (LLMOps)'),
    'aiItem4Text': ('Evaluation, monitoring, cost control and versioning, so AI runs in production as reliably as the rest of your platform.',
                    'Evaluación, monitoreo, control de costos y versiones, para que la IA opere en producción con la misma confiabilidad que el resto de tu plataforma.'),
    'aiItem5': ('Governance and security', 'Gobierno y seguridad'),
    'aiItem5Text': ('Access control, usage policies, auditing and care for the personal data your AI handles.',
                    'Control de acceso, políticas de uso, auditoría y cuidado de los datos personales que maneja tu IA.'),
    'aiCta': ('Let’s talk about AI for your business' + FLECHA, 'Platiquemos de IA para tu negocio' + FLECHA),

    'ppNav': ('People & process', 'Personas y procesos'),
    'ppNumber': ('05 / ALIGN', '05 / ALINEAR'),
    'ppTitle': ('People & process', 'Personas y procesos'),
    'ppDescription': ('Technology only pays off when people and processes move with it. We map how your organization works today, design how it should work, and walk your team through the change.',
                      'La tecnología sólo rinde cuando las personas y los procesos avanzan con ella. Mapeamos cómo trabaja hoy tu organización, diseñamos cómo debería trabajar y acompañamos a tu equipo en el cambio.'),
    'ppCycleKicker': ('HOW WE WORK', 'CÓMO TRABAJAMOS'),
    'ppCycleTitle': ('A cycle, not a one-time project.', 'Un ciclo, no un proyecto de una sola vez.'),
    'ppCycleCenter1': ('Continuous', 'Mejora'), 'ppCycleCenter2': ('improvement', 'continua'),
    'ppStage0': ('Diagnose', 'Diagnosticar'), 'ppStage0Text': ('How work flows today: steps, handoffs, bottlenecks.', 'Cómo fluye hoy el trabajo: pasos, entregas y cuellos de botella.'),
    'ppStage1': ('Design', 'Diseñar'), 'ppStage1Text': ('The target process, documented in BPMN and agreed with your team.', 'El proceso objetivo, documentado en BPMN y acordado con tu equipo.'),
    'ppStage2': ('Implement', 'Implementar'), 'ppStage2Text': ('Tools, roles and automation put into practice.', 'Herramientas, roles y automatización puestos en marcha.'),
    'ppStage3': ('Adopt', 'Adoptar'), 'ppStage3Text': ('Training and follow-up so the change sticks.', 'Capacitación y acompañamiento para que el cambio se quede.'),
    'ppStage4': ('Measure & improve', 'Medir y mejorar'), 'ppStage4Text': ('Indicators that show what improved and what comes next.', 'Indicadores que muestran qué mejoró y qué sigue.'),
    'ppMethods': ('Methodologies we draw on', 'Metodologías en las que nos apoyamos'),
    'ppScope': ('What we do', 'Qué hacemos'),
    'ppItem0': ('Process mapping', 'Mapeo de procesos'),
    'ppItem0Text': ('We document how work really flows (BPMN 2.0), find delays and duplicated effort, and design the target process.',
                    'Documentamos cómo fluye de verdad el trabajo (BPMN 2.0), encontramos demoras y esfuerzo duplicado, y diseñamos el proceso objetivo.'),
    'ppItem1': ('Process optimization', 'Optimización de procesos'),
    'ppItem1Text': ('Lean and Six Sigma (DMAIC) to remove waste and variation with data: fewer steps, fewer errors, shorter cycle times.',
                    'Lean y Six Sigma (DMAIC) para eliminar desperdicio y variación con datos: menos pasos, menos errores y ciclos más cortos.'),
    'ppItem2': ('IT service management', 'Gestión de servicios de TI'),
    'ppItem2Text': ('ITIL 4 practices for incidents, changes and service levels, so technology operates predictably.',
                    'Prácticas de ITIL 4 para incidentes, cambios y niveles de servicio, para que la tecnología opere de forma predecible.'),
    'ppItem3': ('Agile delivery', 'Proyectos ágiles'),
    'ppItem3Text': ('Scrum and Kanban for technology projects: short, visible iterations with clear priorities.',
                    'Scrum y Kanban para proyectos de tecnología: iteraciones cortas y visibles, con prioridades claras.'),
    'ppItem4': ('Change management and adoption', 'Gestión del cambio y adopción'),
    'ppItem4Text': ('The ADKAR model guides communication, training and follow-up, so people adopt new tools instead of working around them.',
                    'Con el modelo ADKAR guiamos la comunicación, la capacitación y el seguimiento, para que la gente adopte las herramientas nuevas en vez de rodearlas.'),
    'ppItem5': ('Process automation', 'Automatización de procesos'),
    'ppItem5Text': ('Once the process is clear, we automate it: workflows, integrations, and AI where it adds value.',
                    'Cuando el proceso está claro, lo automatizamos: flujos, integraciones e IA donde aporta valor.'),
    'ppCta': ('Let’s review your processes' + FLECHA, 'Revisemos tus procesos' + FLECHA),

    'peopleLink': ('How we work' + FLECHA, 'Cómo trabajamos' + FLECHA),
    'aiLink': ('Explore AI' + FLECHA, 'Explorar IA' + FLECHA),
}


def en(k):
    return T[k][0]


def tx(k, tag='span', attrs=''):
    return f'<{tag}{" " + attrs if attrs else ""} data-i18n="{k}">{en(k)}</{tag}>'


# ---------------------------------------------------------------- iconos del flujo de IA
# mismo lenguaje que los iconos del cliente en el mapa de migraciones: relleno con degradado, trazo cian, acentos menta
AI_DEFS = ('<linearGradient id="ia-metal" x1="16" y1="12" x2="104" y2="100" gradientUnits="userSpaceOnUse">'
           '<stop stop-color="#1c506d"/><stop offset="1" stop-color="#0a2138"/></linearGradient>')
AI_ICONOS = [
    # tus sistemas: base de datos + documento
    '<path d="M16 26v50c0 5 12 9 28 9s28-4 28-9V26" fill="url(#ia-metal)" stroke="#72dbf3" stroke-width="2.2"/>'
    '<path d="M16 43c0 5 12 9 28 9s28-4 28-9M16 60c0 5 12 9 28 9s28-4 28-9" fill="none" stroke="#4ca4c8" stroke-width="1.8"/>'
    '<ellipse cx="44" cy="26" rx="28" ry="9" fill="#0a2b42" stroke="#86efef" stroke-width="2.2"/>'
    '<g fill="#53f4c2"><circle cx="26" cy="49" r="2.6"/><circle cx="26" cy="66" r="2.6"/></g>'
    '<rect x="68" y="44" width="36" height="48" rx="6" fill="url(#ia-metal)" stroke="#72dbf3" stroke-width="2.2"/>'
    '<path d="M76 57h20M76 66h20M76 75h12" fill="none" stroke="#96c4e0" stroke-width="2" stroke-linecap="round"/>',
    # conector MCP: módulo con puertos a los dos lados
    '<path d="M14 38h22M14 55h22M14 72h22M84 38h22M84 55h22M84 72h22" fill="none" stroke="#62cddd" stroke-width="2.2" stroke-linecap="round"/>'
    '<g fill="#53f4c2" stroke="#113b4c" stroke-width="1.5"><circle cx="12" cy="38" r="4.5"/><circle cx="12" cy="55" r="4.5"/><circle cx="12" cy="72" r="4.5"/>'
    '<circle cx="108" cy="38" r="4.5"/><circle cx="108" cy="55" r="4.5"/><circle cx="108" cy="72" r="4.5"/></g>'
    '<rect x="34" y="22" width="52" height="66" rx="12" fill="url(#ia-metal)" stroke="#72dbf3" stroke-width="2.4"/>'
    '<circle cx="60" cy="55" r="13" fill="#0a2b42" stroke="#86efef" stroke-width="2.2"/>'
    '<path d="M54 55h12M60 49v12" fill="none" stroke="#53f4c2" stroke-width="2.6" stroke-linecap="round"/>',
    # modelo de IA: chip con red neuronal
    '<path d="M44 12v12M60 12v12M76 12v12M44 86v12M60 86v12M76 86v12M18 40h12M18 55h12M18 70h12M90 40h12M90 55h12M90 70h12" fill="none" stroke="#548ebc" stroke-width="2.2" stroke-linecap="round"/>'
    '<rect x="30" y="24" width="60" height="62" rx="11" fill="url(#ia-metal)" stroke="#72dbf3" stroke-width="2.4"/>'
    '<path d="M46 42 74 42 60 68Z M46 42 60 55 74 42M60 55v13" fill="none" stroke="#96c4e0" stroke-width="1.8" stroke-linejoin="round"/>'
    '<g fill="#43dfcd" stroke="#0a2b42" stroke-width="1.5"><circle cx="46" cy="42" r="5.5"/><circle cx="74" cy="42" r="5.5"/><circle cx="60" cy="68" r="5.5"/></g>'
    '<circle cx="60" cy="55" r="4.5" fill="#53f4c2"/>',
    # asistentes y agentes: globo de diálogo con chispa
    '<path d="M22 22h58a10 10 0 0 1 10 10v32a10 10 0 0 1-10 10H50L34 88V74H22a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10Z" fill="url(#ia-metal)" stroke="#72dbf3" stroke-width="2.4" stroke-linejoin="round"/>'
    '<path d="M26 40h46M26 52h30" fill="none" stroke="#96c4e0" stroke-width="2.4" stroke-linecap="round"/>'
    '<path d="M96 14l4.5 11 11 4.5-11 4.5L96 45l-4.5-11L80.5 29.5l11-4.5Z" fill="#53f4c2" stroke="#113b4c" stroke-width="1.6" stroke-linejoin="round"/>'
    '<circle cx="62" cy="52" r="3.2" fill="#53f4c2"/>',
]

W, H = 130, 119


def nodo(pref, k, cx, top, claves):
    cy = top + H / 2
    t, d = claves[k]
    return (f'<g class="mig-nodo" style="--k:{k}">'
            f'<circle class="mig-halo" cx="{cx}" cy="{cy:.1f}" r="74"/>'
            f'<circle class="mig-onda" cx="{cx}" cy="{cy:.1f}" r="70"/>'
            f'<use class="mig-ico" href="#{pref}-ico-{k}" x="{cx - W / 2:.1f}" y="{top}" width="{W}" height="{H}"/>'
            f'<text class="mig-t" x="{cx}" y="{top + H + 34}" text-anchor="middle" data-i18n="{t}">{en(t)}</text>'
            f'<text class="mig-d" x="{cx}" y="{top + H + 58}" text-anchor="middle" data-i18n="{d}">{en(d)}</text></g>')


def paquetes(ruta, dur, inicio, clase='mig-paq'):
    return ''.join(
        f'<circle class="{c}" r="{r}"><animateMotion dur="{dur}s" begin="{inicio + atraso:.2f}s" repeatCount="indefinite" '
        f'keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .25 1"><mpath href="#{ruta}"/></animateMotion></circle>'
        for c, r, atraso in ((clase, 6, 0), (clase + ' estela', 3.5, .14)))


def mapa(pref, nodos, etiquetas, aria):
    """Mismo dibujo que el mapa de migraciones: horizontal + vertical. La ruta larga regresa del
    último nodo al primero (lo que hace la IA vuelve a escribirse en tus sistemas)."""
    cxs, top = [110, 370, 630, 890], 70
    h = [f'<svg class="mig-mapa mig-mapa--h" viewBox="0 0 1000 372" role="img" aria-label="{aria}">']
    for i, clave in enumerate(etiquetas):
        a, b = cxs[i] + 68, cxs[i + 1] - 68
        h.append(f'<path id="{pref}-h{i}" class="mig-via" d="M{a} 112 C {a + 38} 34, {b - 38} 34, {b} 112"/>')
        h.append(f'<text class="mig-l" x="{(a + b) / 2}" y="36" text-anchor="middle" data-i18n="{clave}">{en(clave)}</text>')
    h.append(f'<path id="{pref}-h3" class="mig-via mig-via--larga" d="M{cxs[3]} 284 C 700 366, 300 366, {cxs[0]} 284"/>')
    h += [paquetes(f'{pref}-h0', 2.4, 0), paquetes(f'{pref}-h1', 2.4, .8, 'mig-paq mig-paq--b'),
          paquetes(f'{pref}-h2', 2.4, 1.6), paquetes(f'{pref}-h3', 4.8, 2.4, 'mig-paq mig-paq--b')]
    h += [nodo(pref, k, cx, top, nodos) for k, cx in enumerate(cxs)]
    h.append('</svg>')
    paso, cx = 272, 170
    v = [f'<svg class="mig-mapa mig-mapa--v" viewBox="0 0 340 1035" role="img" aria-label="{aria}">']
    for i, clave in enumerate(etiquetas):
        y0, y1 = 20 + paso * i + H + 76, 20 + paso * (i + 1) - 8
        v.append(f'<path id="{pref}-v{i}" class="mig-via" d="M{cx} {y0} L {cx} {y1}"/>')
        v.append(f'<text class="mig-l" x="{cx + 16}" y="{(y0 + y1) / 2 + 5:.0f}" data-i18n="{clave}">{en(clave)}</text>')
    v.append(f'<path id="{pref}-v3" class="mig-via mig-via--larga" d="M{cx + 68} {20 + paso * 3 + 60} C 336 {20 + paso * 2}, 336 {20 + paso}, {cx + 68} 80"/>')
    v += [paquetes(f'{pref}-v0', 1.8, 0), paquetes(f'{pref}-v1', 1.8, .6, 'mig-paq mig-paq--b'),
          paquetes(f'{pref}-v2', 1.8, 1.2), paquetes(f'{pref}-v3', 4.2, 1.8, 'mig-paq mig-paq--b')]
    v += [nodo(pref, k, cx, 20 + paso * k, nodos) for k in range(4)]
    v.append('</svg>')
    return ''.join(h) + '\n      ' + ''.join(v)


def cabeza_svc(id_, num, titulo, desc):
    return (f'<div class="svc__cabeza"><div><p class="svc__num revela" data-i18n="{num}">{en(num)}</p>'
            f'<h2 class="svc__titulo revela" id="{id_}-t" data-i18n="{titulo}">{en(titulo)}</h2></div>'
            f'<p data-i18n="{desc}" class="bajada revela" style="margin:0">{en(desc)}</p></div>')


def tarjetas(pref, iconos):
    return '<div class="detalles detalles--3">' + ''.join(
        f'<article class="detalle luz con-ico revela" data-inclina style="--d:{(k % 3) * 90}ms">{ICO[ic]}'
        f'<h3 class="titulo-3" data-i18n="{pref}{k}">{en(f"{pref}{k}")}</h3>'
        f'<p data-i18n="{pref}{k}Text">{en(f"{pref}{k}Text")}</p></article>'
        for k, ic in enumerate(iconos)) + '</div>'


# ---------------------------------------------------------------- 04 IA
sprite_ia = ('<svg class="mig-sprite" width="0" height="0" aria-hidden="true" focusable="false">'
             f'<defs>{AI_DEFS}</defs>' + ''.join(f'<symbol id="ia-ico-{k}" viewBox="0 0 120 110">{s}</symbol>' for k, s in enumerate(AI_ICONOS)) + '</svg>')
NODOS_IA = [(f'aiNode{k}', f'aiNode{k}Detail') for k in range(4)]
SEC_IA = f'''
<section class="seccion seccion--alt svc" id="ai" aria-labelledby="ai-t">
  <div class="lienzo">
    {cabeza_svc('ai', 'aiNumber', 'aiTitle', 'aiDescription')}
    <div class="flujo-mig revela" role="group" aria-labelledby="ai-map-title">
      <div class="migration-map-heading">{tx('aiFlowKicker', 'span', 'class="migration-map-kicker"')}<h3 class="titulo-3" id="ai-map-title" data-i18n="aiFlowTitle">{en('aiFlowTitle')}</h3>{tx('aiFlowSummary', 'p', 'class="migration-map-summary"')}</div>
      {sprite_ia}
      {mapa('ia', NODOS_IA, ['aiPath0', 'aiPath1', 'aiPath2'], 'MCP · AI · Agents')}
    </div>
    {tx('aiScope', 'p', 'class="svc__scope"')}
    {tarjetas('aiItem', ['capas', 'basedatos', 'rayo', 'enlace', 'actualizar', 'escudo'])}
    <a class="boton boton--lleno svc__cta" href="{WA}" target="_blank" rel="noopener">{tx('aiCta')}</a>
  </div>
</section>'''

# ---------------------------------------------------------------- 05 Personas y procesos
cx0, cy0, rr = 200, 200, 150
import math
nodos_ciclo = []
for k in range(5):
    ang = math.radians(-90 + 72 * k)
    x, y = cx0 + rr * math.cos(ang), cy0 + rr * math.sin(ang)
    nodos_ciclo.append(f'<g class="ciclo__nodo" style="--k:{k}"><circle cx="{x:.1f}" cy="{y:.1f}" r="31"/>'
                       f'<text x="{x:.1f}" y="{y + 6:.1f}" text-anchor="middle">0{k + 1}</text></g>')
ANILLO = f'M{cx0} {cy0 - rr} A{rr} {rr} 0 1 1 {cx0} {cy0 + rr} A{rr} {rr} 0 1 1 {cx0} {cy0 - rr}'
CICLO_SVG = (f'<svg class="ciclo__svg" viewBox="0 0 400 400" role="img" aria-labelledby="pp-cycle-title">'
             f'<circle class="ciclo__giro" cx="{cx0}" cy="{cy0}" r="{rr + 32}"/>'
             f'<path id="pp-anillo" class="ciclo__anillo" d="{ANILLO}"/>'
             '<circle class="mig-paq" r="7"><animateMotion dur="10s" repeatCount="indefinite"><mpath href="#pp-anillo"/></animateMotion></circle>'
             '<circle class="mig-paq estela" r="4"><animateMotion dur="10s" begin="-.18s" repeatCount="indefinite"><mpath href="#pp-anillo"/></animateMotion></circle>'
             + ''.join(nodos_ciclo) +
             f'<text class="ciclo__centro" x="{cx0}" y="{cy0 - 4}" text-anchor="middle" data-i18n="ppCycleCenter1">{en("ppCycleCenter1")}</text>'
             f'<text class="ciclo__centro" x="{cx0}" y="{cy0 + 24}" text-anchor="middle" data-i18n="ppCycleCenter2">{en("ppCycleCenter2")}</text>'
             '</svg>')
ETAPAS = ''.join(f'<li style="--k:{k}"><b>0{k + 1}</b><div><h4 data-i18n="ppStage{k}">{en(f"ppStage{k}")}</h4>'
                 f'<p data-i18n="ppStage{k}Text">{en(f"ppStage{k}Text")}</p></div></li>' for k in range(5))
METODOS = ''.join(f'<li>{m}</li>' for m in ['BPMN 2.0', 'Lean', 'Six Sigma · DMAIC', 'ITIL 4', 'Scrum', 'Kanban', 'ADKAR'])
SEC_PP = f'''
<section class="seccion svc" id="people-process" aria-labelledby="people-process-t">
  <div class="lienzo">
    {cabeza_svc('people-process', 'ppNumber', 'ppTitle', 'ppDescription')}
    <div class="ciclo flujo-mig revela">
      <div class="migration-map-heading">{tx('ppCycleKicker', 'span', 'class="migration-map-kicker"')}<h3 class="titulo-3" id="pp-cycle-title" data-i18n="ppCycleTitle">{en('ppCycleTitle')}</h3></div>
      <div class="ciclo__cuerpo">
        <div class="ciclo__dibujo">{CICLO_SVG}</div>
        <ol class="ciclo__etapas">{ETAPAS}</ol>
      </div>
      <div class="ciclo__metodos">{tx('ppMethods', 'p', 'class="migration-map-kicker"')}<ul>{METODOS}</ul></div>
    </div>
    {tx('ppScope', 'p', 'class="svc__scope"')}
    {tarjetas('ppItem', ['red', 'estrella', 'servidores', 'infinito', 'personas', 'ia'])}
    <a class="boton boton--lleno svc__cta" href="{WA}" target="_blank" rel="noopener">{tx('ppCta')}</a>
  </div>
</section>'''

# ---------------------------------------------------------------- technology.html
tec = (R / 'technology.html').read_text()
assert 'id="ai"' not in tec, 'ya estaba parchado'
i = tec.index('<section class="seccion svc" id="implementations"')
j = tec.index('</section>', i) + len('</section>')
tec = tec[:j] + SEC_IA + SEC_PP + tec[j:]
sub_viejo = '<li><a href="#implementations"><b>03</b><span data-i18n="implementationsTitle">Implementations</span></a></li>'
assert tec.count(sub_viejo) == 1
tec = tec.replace(sub_viejo, sub_viejo + f'\n  <li><a href="#ai"><b>04</b>{tx("aiNav")}</a></li>\n  <li><a href="#people-process"><b>05</b>{tx("ppNav")}</a></li>')

PIE_VIEJO = '<li><a href="technology.html#implementations"><span data-i18n="implementationsTitle">Implementations</span></a></li>'
PIE_NUEVO = PIE_VIEJO + f'<li><a href="technology.html#ai">{tx("aiTitle")}</a></li><li><a href="technology.html#people-process">{tx("ppNav")}</a></li>'


def pie(html):
    assert html.count(PIE_VIEJO) == 1
    return html.replace(PIE_VIEJO, PIE_NUEVO)


(R / 'technology.html').write_text(pie(tec))

# ---------------------------------------------------------------- index.html: pilares con enlace
ind = (R / 'index.html').read_text()
for clave_p, destino, enlace in (('peopleText', 'technology.html#people-process', 'peopleLink'), ('aiText', 'technology.html#ai', 'aiLink')):
    m = re.search(rf'(<p data-i18n="{clave_p}">.*?</p>)(\s*)(</li>)', ind, re.S)
    assert m, clave_p
    ind = ind[:m.end(1)] + f'\n        <a class="enlace" href="{destino}">{tx(enlace)}</a>' + ind[m.end(1):]
(R / 'index.html').write_text(pie(ind))

# ---------------------------------------------------------------- i18n.js
js = (R / 'js' / 'i18n.js').read_text()
cierre = js.index('\n};', js.index('const messages = {'))
nuevos = ''.join(f',\n  {json.dumps(k)}: {{\n    "en": {json.dumps(a, ensure_ascii=False)},\n    "es": {json.dumps(b, ensure_ascii=False)}\n  }}'
                 for k, (a, b) in T.items() if f'"{k}":' not in js)
js = js[:cierre] + nuevos + js[cierre:]
(R / 'js' / 'i18n.js').write_text(js)

# ---------------------------------------------------------------- CSS
CSS = '''
/* 04 IA y 05 Personas y procesos (propuesta). El mapa de IA reusa las clases .mig-* del de migraciones. */
.detalles--3{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}
.detalles--3 .detalle .ico{width:52px;height:52px}
.detalles--3 .detalle h3{font-size:1.28rem}
.ciclo__cuerpo{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:48px;align-items:center;margin-top:10px}
.ciclo__svg{display:block;width:100%;height:auto;overflow:visible}
.ciclo__anillo{fill:none;stroke:color-mix(in srgb,var(--cian) 40%,var(--borde-2));stroke-width:2;stroke-dasharray:6 8;animation:hormigas 1.2s linear infinite}
.ciclo__giro{fill:none;stroke:var(--borde);stroke-width:1;stroke-dasharray:2 10;transform-box:fill-box;transform-origin:center;animation:ciclo-gira 60s linear infinite}
.ciclo__nodo circle{fill:var(--fondo-3);stroke:var(--borde-2);stroke-width:2;transform-box:fill-box;transform-origin:center;animation:ciclo-nodo 10s infinite;animation-delay:calc(var(--k) * 2s)}
.ciclo__nodo text{fill:var(--texto);font:700 19px var(--f-marca);letter-spacing:.06em}
.ciclo__centro{fill:var(--texto);font:600 25px var(--f-titulo);letter-spacing:-.01em}
.ciclo__etapas{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.ciclo__etapas li{display:grid;grid-template-columns:44px 1fr;gap:14px;align-items:start;padding:14px 18px;border-radius:var(--radio);border:1px solid var(--borde);background:var(--fondo-3);animation:ciclo-etapa 10s infinite;animation-delay:calc(var(--k) * 2s)}
.ciclo__etapas b{font:700 1.15rem var(--f-marca);color:var(--cian);padding-top:2px}
.ciclo__etapas h4{font:700 1.15rem/1.25 var(--f-marca);margin:0 0 4px;color:var(--texto)}
.ciclo__etapas p{margin:0;color:var(--suave);font-size:.92rem;line-height:1.5}
.ciclo__metodos{margin-top:30px;padding-top:24px;border-top:1px solid var(--borde)}
.ciclo__metodos ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:10px}
.ciclo__metodos li{padding:8px 14px;border-radius:999px;border:1px solid color-mix(in srgb,var(--menta) 30%,var(--borde));background:color-mix(in srgb,var(--menta) 6%,transparent);color:var(--texto);font:600 .92rem var(--f-marca);letter-spacing:.06em}
@keyframes ciclo-gira{to{transform:rotate(360deg)}}
@keyframes ciclo-nodo{0%,16%{stroke:var(--menta);fill:color-mix(in srgb,var(--menta) 16%,var(--fondo-3));transform:scale(1.14)}22%,100%{stroke:var(--borde-2);fill:var(--fondo-3);transform:none}}
@keyframes ciclo-etapa{0%,16%{border-color:color-mix(in srgb,var(--menta) 55%,var(--borde));background:color-mix(in srgb,var(--menta) 8%,var(--fondo-3));transform:translateX(6px)}22%,100%{border-color:var(--borde);background:var(--fondo-3);transform:none}}
@media(max-width:900px){.ciclo__cuerpo{grid-template-columns:1fr;gap:28px}.ciclo__dibujo{max-width:340px;margin:0 auto;width:100%}}
@media(prefers-reduced-motion:reduce){.ciclo__anillo,.ciclo__giro,.ciclo__nodo circle,.ciclo__etapas li{animation:none}}
'''
css = (R / 'css' / 'sitio.css').read_text()
assert '.ciclo__cuerpo' not in css
(R / 'css' / 'sitio.css').write_text(css.rstrip() + '\n' + CSS)
print('ok', len(T), 'textos')
