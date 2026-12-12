/* Textos del sitio en inglés y español (los originales de 2ConnecX más los de las secciones nuevas). */
(() => {
  const messages = {
  "skip": {
    "en": "Skip to content",
    "es": "Saltar al contenido"
  },
  "navHome": {
    "en": "HOME",
    "es": "INICIO"
  },
  "navAbout": {
    "en": "ABOUT",
    "es": "NOSOTROS"
  },
  "navMission": {
    "en": "MISSION",
    "es": "MISIÓN"
  },
  "navVision": {
    "en": "VISION",
    "es": "VISIÓN"
  },
  "navValues": {
    "en": "VALUES",
    "es": "VALORES"
  },
  "navContact": {
    "en": "CONTACT",
    "es": "CONTACTO"
  },
  "eyebrow": {
    "en": "TECHNOLOGY · PEOPLE · BUSINESS",
    "es": "TECNOLOGÍA · PERSONAS · NEGOCIOS"
  },
  "headlineFirst": {
    "en": "Connecting people.",
    "es": "Conectamos personas."
  },
  "headlineSecond": {
    "en": "Empowering business.",
    "es": "Potenciamos negocios."
  },
  "lead": {
    "en": "We connect businesses and people through technology.",
    "es": "Conectamos empresas y seres humanos a través de la tecnología."
  },
  "learnMore": {
    "en": "LEARN MORE <span aria-hidden=\"true\">→</span>",
    "es": "CONOCE MÁS <span aria-hidden=\"true\">→</span>"
  },
  "people": {
    "en": "PEOPLE",
    "es": "PERSONAS"
  },
  "business": {
    "en": "BUSINESS",
    "es": "NEGOCIOS"
  },
  "technology": {
    "en": "TECHNOLOGY",
    "es": "TECNOLOGÍA"
  },
  "ai": {
    "en": "AI",
    "es": "IA"
  },
  "opportunity": {
    "en": "OPPORTUNITY",
    "es": "OPORTUNIDAD"
  },
  "peopleText": {
    "en": "Technology that connects people.",
    "es": "Tecnología que conecta personas."
  },
  "businessText": {
    "en": "We optimize processes to drive growth.",
    "es": "Optimizamos procesos para impulsar el crecimiento."
  },
  "technologyText": {
    "en": "Oracle databases, Solaris and Linux, infrastructure and cloud platforms.",
    "es": "Bases de datos Oracle, Solaris y Linux, infraestructura y plataformas cloud."
  },
  "aiText": {
    "en": "Artificial intelligence that amplifies potential.",
    "es": "Inteligencia artificial que multiplica el potencial."
  },
  "opportunityText": {
    "en": "We turn challenges into opportunities.",
    "es": "Convertimos desafíos en oportunidades."
  },
  "mission": {
    "en": "MISSION",
    "es": "MISIÓN"
  },
  "missionText": {
    "en": "To connect people and organizations through innovative, intelligent, and reliable technology solutions, integrating <em>artificial intelligence</em> to turn challenges into opportunities for growth. We are a <em>technology partner that understands your business and delivers solutions from start to finish.</em>",
    "es": "Conectar personas y organizaciones mediante soluciones tecnológicas innovadoras, inteligentes y confiables, integrando la <em>inteligencia artificial</em> para transformar desafíos en oportunidades de crecimiento. Somos un <em>socio tecnológico que entiende el negocio y ejecuta soluciones de principio a fin.</em>"
  },
  "vision": {
    "en": "VISION",
    "es": "VISIÓN"
  },
  "visionText": {
    "en": "To be a leading technology company in the integration of <em>platforms, infrastructure, innovation, and artificial intelligence</em>, building connections that drive organizational growth and amplify human potential.",
    "es": "Ser una empresa tecnológica referente en la integración de <em>plataformas, infraestructura, innovación e inteligencia artificial</em>, construyendo conexiones que impulsen el crecimiento de las organizaciones y amplifiquen el potencial de las personas."
  },
  "world": {
    "en": "A more connected world creates more opportunities.",
    "es": "Un mundo más conectado crea más oportunidades."
  },
  "purpose": {
    "en": "Technology with purpose.<br>People at the center.",
    "es": "Tecnología con propósito.<br>Las personas en el centro."
  },
  "values": {
    "en": "OUR VALUES",
    "es": "NUESTROS VALORES"
  },
  "innovation": {
    "en": "Innovation",
    "es": "Innovación"
  },
  "innovationText": {
    "en": "Solutions that anticipate the future.",
    "es": "Soluciones que anticipan el futuro."
  },
  "trust": {
    "en": "Trust",
    "es": "Confianza"
  },
  "trustText": {
    "en": "Relationships built on integrity and results.",
    "es": "Relaciones basadas en integridad y resultados."
  },
  "connection": {
    "en": "Connection",
    "es": "Conexión"
  },
  "connectionText": {
    "en": "Technology that brings people and organizations together.",
    "es": "Tecnología que une personas y organizaciones."
  },
  "excellence": {
    "en": "Excellence",
    "es": "Excelencia"
  },
  "excellenceText": {
    "en": "Quality in every detail.",
    "es": "Calidad en cada detalle."
  },
  "collaboration": {
    "en": "Collaboration",
    "es": "Colaboración"
  },
  "collaborationText": {
    "en": "We achieve more together.",
    "es": "Lo logramos juntos."
  },
  "responsibility": {
    "en": "Responsibility",
    "es": "Responsabilidad"
  },
  "responsibilityText": {
    "en": "Sustainable growth with a positive impact.",
    "es": "Un crecimiento sostenible y con impacto positivo."
  },
  "footer": {
    "en": "© 2026 2ConnecX · Connecting people. Empowering business.",
    "es": "© 2026 2ConnecX · Conectamos personas. Potenciamos negocios."
  },
  "homeLabel": {
    "en": "2ConnecX home",
    "es": "2ConnecX inicio"
  },
  "navLabel": {
    "en": "Main navigation",
    "es": "Navegación principal"
  },
  "whatsappLabel": {
    "en": "Contact us on WhatsApp at +52 55 8330 3525 (opens in a new tab)",
    "es": "Contactar por WhatsApp al +52 55 8330 3525 (abre en otra pestaña)"
  },
  "logoAlt": {
    "en": "2ConnecX — circuit tree with a gold chip",
    "es": "2ConnecX — árbol de circuitos con chip dorado"
  },
  "menuOpen": {
    "en": "Open menu",
    "es": "Abrir menú"
  },
  "menuClose": {
    "en": "Close menu",
    "es": "Cerrar menú"
  },
  "lightAction": {
    "en": "Switch to light mode",
    "es": "Activar modo claro"
  },
  "darkAction": {
    "en": "Switch to dark mode",
    "es": "Activar modo oscuro"
  },
  "lightMode": {
    "en": "Light mode",
    "es": "Modo claro"
  },
  "darkMode": {
    "en": "Dark mode",
    "es": "Modo oscuro"
  },
  "description": {
    "en": "We connect businesses and people through technology.",
    "es": "Conectamos empresas y seres humanos a través de la tecnología."
  },
  "navTechnology": {
    "en": "TECHNOLOGY",
    "es": "TECNOLOGÍA"
  },
  "exploreTech": {
    "en": "Explore services <span aria-hidden=\"true\">↗</span>",
    "es": "Explora los servicios <span aria-hidden=\"true\">↗</span>"
  },
  "portfolioLinkLabel": {
    "en": "Explore our technology services",
    "es": "Explora nuestros servicios de tecnología"
  },
  "managedNav": {
    "en": "MANAGED SERVICES",
    "es": "SERVICIOS ADMINISTRADOS"
  },
  "migrationsNav": {
    "en": "MIGRATIONS",
    "es": "MIGRACIONES"
  },
  "implementationsNav": {
    "en": "IMPLEMENTATIONS",
    "es": "IMPLEMENTACIONES"
  },
  "portfolioTitle": {
    "en": "Technology services | 2ConnecX",
    "es": "Servicios de tecnología | 2ConnecX"
  },
  "portfolioDescription": {
    "en": "Oracle database upgrades and migrations, Solaris and Oracle Linux administration, managed services and infrastructure implementation with 2ConnecX.",
    "es": "Actualización y migración de bases de datos Oracle, administración de Solaris y Oracle Linux, servicios administrados e infraestructura con 2ConnecX."
  },
  "breadcrumbHome": {
    "en": "Home",
    "es": "Inicio"
  },
  "breadcrumbTechnology": {
    "en": "Technology",
    "es": "Tecnología"
  },
  "portfolioKicker": {
    "en": "OUR TECHNOLOGY PORTFOLIO",
    "es": "NUESTRO PORTAFOLIO DE TECNOLOGÍA"
  },
  "portfolioHeadline": {
    "en": "Technology that moves <span>your business forward.</span>",
    "es": "Tecnología que impulsa <span>tu negocio.</span>"
  },
  "portfolioLead": {
    "en": "We manage, migrate, and implement the platforms your business depends on. Infrastructure, cloud, and communications—with people who understand technology and your business.",
    "es": "Administramos, migramos e implementamos las plataformas que tu negocio necesita. Infraestructura, nube y comunicaciones, con un equipo que entiende la tecnología y tu negocio."
  },
  "portfolioCta": {
    "en": "Let’s talk technology <span aria-hidden=\"true\">↗</span>",
    "es": "Hablemos de tecnología <span aria-hidden=\"true\">↗</span>"
  },
  "viewServices": {
    "en": "Explore our services <span aria-hidden=\"true\">↓</span>",
    "es": "Conoce nuestros servicios <span aria-hidden=\"true\">↓</span>"
  },
  "visualCaption": {
    "en": "INFRASTRUCTURE · PLATFORMS · CONNECTIONS",
    "es": "INFRAESTRUCTURA · PLATAFORMAS · CONEXIONES"
  },
  "breadcrumbLabel": {
    "en": "Breadcrumb",
    "es": "Ruta de navegación"
  },
  "serviceNavLabel": {
    "en": "Technology services",
    "es": "Servicios de tecnología"
  },
  "managedTitle": {
    "en": "Managed services",
    "es": "Servicios administrados"
  },
  "migrationsTitle": {
    "en": "Migrations",
    "es": "Migraciones"
  },
  "implementationsTitle": {
    "en": "Implementations",
    "es": "Implementaciones"
  },
  "portfolioLabel": {
    "en": "Service portfolio",
    "es": "Portafolio de servicios"
  },
  "service0Alt": {
    "en": "Connected servers, storage, cloud and container platforms",
    "es": "Servidores, almacenamiento, nube y plataformas de contenedores conectados"
  },
  "service0Number": {
    "en": "01 / OPERATE",
    "es": "01 / ADMINISTRAR"
  },
  "service0Title": {
    "en": "Managed services",
    "es": "Servicios administrados"
  },
  "service0Description": {
    "en": "Your platforms, expertly managed. We take care of the technology behind your operation so your team can focus on the business—from LAN/WAN networks and servers to cloud platforms, databases, and applications.",
    "es": "Tus plataformas, en manos expertas. Nos encargamos de la tecnología que sostiene tu operación para que tu equipo se concentre en el negocio: desde redes LAN/WAN y servidores hasta plataformas cloud, bases de datos y aplicativos."
  },
  "service0Scope": {
    "en": "Platforms we manage",
    "es": "Plataformas que administramos"
  },
  "service0Item0": {
    "en": "LAN/WAN infrastructure",
    "es": "Infraestructura LAN/WAN"
  },
  "service0Item1": {
    "en": "Servers and virtualization",
    "es": "Servidores y virtualización"
  },
  "service0Item2": {
    "en": "Kubernetes and OpenShift containers",
    "es": "Contenedores Kubernetes y OpenShift"
  },
  "service0Item3": {
    "en": "Cloud platforms",
    "es": "Plataformas cloud"
  },
  "service0Item4": {
    "en": "Storage systems",
    "es": "Sistemas de almacenamiento"
  },
  "service0Item5": {
    "en": "Backup tools",
    "es": "Herramientas de backup"
  },
  "service0Item6": {
    "en": "Oracle databases and operating systems: Solaris and Linux",
    "es": "Bases de datos Oracle y sistemas operativos: Solaris y Linux"
  },
  "service0Item7": {
    "en": "Web servers and applications",
    "es": "Servidores web y aplicativos"
  },
  "service0Cta": {
    "en": "Let’s discuss your platforms <span aria-hidden=\"true\">↗</span>",
    "es": "Conversemos sobre tus plataformas <span aria-hidden=\"true\">↗</span>"
  },
  "service1Alt": {
    "en": "Physical servers migrating to virtual environments and the cloud",
    "es": "Servidores físicos migrando a entornos virtuales y a la nube"
  },
  "service1Number": {
    "en": "02 / MODERNIZE",
    "es": "02 / MODERNIZAR"
  },
  "service1Title": {
    "en": "Migrations",
    "es": "Migraciones"
  },
  "service1Description": {
    "en": "Take the next step for your infrastructure. We migrate physical and virtual environments to the platform your business needs, whether at your current site or in the cloud.",
    "es": "Da el siguiente paso con tu infraestructura. Migramos entornos físicos y virtuales hacia la plataforma que tu negocio necesita, ya sea en tu sitio actual o hacia la nube."
  },
  "service1Scope": {
    "en": "Migration capabilities",
    "es": "Alcance de las migraciones"
  },
  "service1Item0": {
    "en": "Physical-to-virtual migrations (P2V)",
    "es": "Migraciones de físico a virtual (P2V)"
  },
  "service1Item1": {
    "en": "Virtual-to-virtual migrations (V2V)",
    "es": "Migraciones de virtual a virtual (V2V)"
  },
  "service1Item2": {
    "en": "On-site migrations",
    "es": "Migraciones en el mismo sitio"
  },
  "service1Item3": {
    "en": "Migrations to the cloud",
    "es": "Migraciones hacia la nube"
  },
  "service1Note": {
    "en": "Experience with Mexican government organizations and private-sector businesses.",
    "es": "Contamos con experiencia con clientes del gobierno de México y de la industria privada."
  },
  "service1Cta": {
    "en": "Let’s plan your migration <span aria-hidden=\"true\">↗</span>",
    "es": "Hablemos de tu migración <span aria-hidden=\"true\">↗</span>"
  },
  "service2Alt": {
    "en": "Systems infrastructure connected to videoconferencing and telephony",
    "es": "Infraestructura de sistemas conectada a videoconferencia y telefonía"
  },
  "service2Number": {
    "en": "03 / IMPLEMENT",
    "es": "03 / IMPLEMENTAR"
  },
  "service2Title": {
    "en": "Implementations",
    "es": "Implementaciones"
  },
  "service2Description": {
    "en": "Turn your technology plans into working solutions. We implement systems infrastructure, videoconferencing, and telephony to support the way your organization works and connects.",
    "es": "Convierte tus planes tecnológicos en soluciones que funcionan. Implementamos infraestructura de sistemas, videoconferencia y telefonía para acompañar la forma en que tu organización trabaja y se conecta."
  },
  "service2Scope": {
    "en": "What we implement",
    "es": "Qué implementamos"
  },
  "service2Item0": {
    "en": "Systems infrastructure",
    "es": "Infraestructura de sistemas"
  },
  "service2Item1": {
    "en": "Videoconferencing solutions",
    "es": "Soluciones de videoconferencia"
  },
  "service2Item2": {
    "en": "Telephony solutions",
    "es": "Soluciones de telefonía"
  },
  "service2Cta": {
    "en": "Tell us about your project <span aria-hidden=\"true\">↗</span>",
    "es": "Cuéntanos sobre tu proyecto <span aria-hidden=\"true\">↗</span>"
  },
  "closingTitle": {
    "en": "Let’s talk about your next technology move.",
    "es": "Hablemos de tu siguiente paso tecnológico."
  },
  "closingDescription": {
    "en": "Tell us what you need to manage, migrate, or implement. Let’s connect your technology plans with your business goals.",
    "es": "Cuéntanos qué necesitas administrar, migrar o implementar. Conectemos tus planes tecnológicos con los objetivos de tu negocio."
  },
  "closingCta": {
    "en": "Talk to us on WhatsApp <span aria-hidden=\"true\">↗</span>",
    "es": "Hablemos por WhatsApp <span aria-hidden=\"true\">↗</span>"
  },
  "oracleTitle": {
    "en": "Oracle database services",
    "es": "Servicios de bases de datos Oracle"
  },
  "oracleDetail": {
    "en": "Administration, diagnosis and upgrade planning for Oracle databases. We assess the current environment, application compatibility and the target version’s support lifecycle, then define backups, recovery tests and a rollback plan before migration.",
    "es": "Administración, diagnóstico y planeación de actualizaciones de bases de datos Oracle. Evaluamos el entorno actual, la compatibilidad de los aplicativos y el ciclo de soporte de la versión destino, y definimos respaldos, pruebas de recuperación y un plan de reversión antes de la migración."
  },
  "osTitle": {
    "en": "Solaris and Linux operating systems",
    "es": "Sistemas operativos Solaris y Linux"
  },
  "osDetail": {
    "en": "Administration and updates for Solaris and Linux environments, including Oracle Linux. We assess the operating system, hardware and database combination to plan compatible, supported target platforms, security updates and operational validation.",
    "es": "Administración y actualización de entornos Solaris y Linux, incluido Oracle Linux. Evaluamos la combinación de sistema operativo, hardware y base de datos para planear plataformas destino compatibles y soportadas, actualizaciones de seguridad y validación operativa."
  },
  "service1Item4": {
    "en": "Oracle database upgrades to newer, supported versions",
    "es": "Actualización de bases de datos Oracle a versiones más nuevas y soportadas"
  },
  "service1Item5": {
    "en": "Migration from Solaris to Oracle Linux, subject to compatibility assessment",
    "es": "Migración de Solaris a Oracle Linux, sujeta a evaluación de compatibilidad"
  },
  "oracleMigrationNote": {
    "en": "Each Oracle modernization project includes an assessment of source and target compatibility, a test migration, data validation and a planned cutover window to minimize operational impact. The final scope and support requirements are defined for each environment.",
    "es": "Cada proyecto de modernización Oracle contempla evaluación de compatibilidad entre origen y destino, migración de prueba, validación de datos y una ventana de cambio planeada para minimizar el impacto operativo. El alcance final y los requisitos de soporte se definen para cada entorno."
  },
  "navServices": {
    "en": "SERVICES",
    "es": "SERVICIOS"
  },
  "aboutKicker": {
    "en": "ABOUT US",
    "es": "NOSOTROS"
  },
  "aboutTitle": {
    "en": "A technology partner that understands your business.",
    "es": "Un socio tecnológico que entiende tu negocio."
  },
  "pillarsKicker": {
    "en": "WHAT MOVES US",
    "es": "LO QUE NOS MUEVE"
  },
  "pillarsTitle": {
    "en": "Four connections, one purpose.",
    "es": "Cuatro conexiones, un solo propósito."
  },
  "servicesKicker": {
    "en": "WHAT WE DO",
    "es": "QUÉ HACEMOS"
  },
  "servicesTitle": {
    "en": "We manage, migrate and implement the platforms your business depends on.",
    "es": "Administramos, migramos e implementamos las plataformas de las que depende tu negocio."
  },
  "seeService": {
    "en": "See details <span aria-hidden=\"true\">→</span>",
    "es": "Ver detalle <span aria-hidden=\"true\">→</span>"
  },
  "valuesHint": {
    "en": "Scroll to turn the wheel",
    "es": "Desliza para girar la rueda"
  },
  "valuesTitle": {
    "en": "What we stand for.",
    "es": "Lo que nos define."
  },
  "experienceKicker": {
    "en": "EXPERIENCE",
    "es": "EXPERIENCIA"
  },
  "experienceClients": {
    "en": "Mexican government · Private sector",
    "es": "Gobierno de México · Iniciativa privada"
  },
  "galleryKicker": {
    "en": "A CONNECTED WORLD",
    "es": "UN MUNDO CONECTADO"
  },
  "contactKicker": {
    "en": "CONTACT",
    "es": "CONTACTO"
  },
  "phoneLabel": {
    "en": "Call or message us",
    "es": "Llámanos o escríbenos"
  },
  "photoCredit": {
    "en": "Photography: NASA (public domain). Images of Earth taken from the International Space Station.",
    "es": "Fotografía: NASA (dominio público). Imágenes de la Tierra tomadas desde la Estación Espacial Internacional."
  },
  "stackKicker": {
    "en": "PLATFORMS WE WORK WITH",
    "es": "PLATAFORMAS CON LAS QUE TRABAJAMOS"
  },
  "flowTitle": {
    "en": "From where you are to where you need to be.",
    "es": "De donde estás a donde necesitas estar."
  },
  "flowPhysical": {
    "en": "Physical server",
    "es": "Servidor físico"
  },
  "flowVirtual": {
    "en": "Hypervisor",
    "es": "Hipervisor"
  },
  "flowCloud": {
    "en": "Cloud",
    "es": "Nube"
  },
  "flowSite": {
    "en": "Same site",
    "es": "Mismo sitio"
  },
  "backTop": {
    "en": "Back to top",
    "es": "Volver arriba"
  },
  "progressLabel": {
    "en": "Progress",
    "es": "Avance"
  },
  "homeTitle": {
    "en": "2ConnecX — Connecting people. Empowering business.",
    "es": "2ConnecX — Conectamos personas. Potenciamos negocios."
  },
  "orbitHeadline": {
    "en": "One connection.<span>Every technology possibility.</span>",
    "es": "Una conexión.<span>Todas tus posibilidades tecnológicas.</span>"
  },
  "orbitLead": {
    "en": "Explore the services that connect your platforms, your people, and your next step.",
    "es": "Explora los servicios que conectan tus plataformas, tu equipo y tu siguiente paso."
  },
  "orbitLabel": {
    "en": "Interactive technology services",
    "es": "Servicios de tecnología interactivos"
  },
  "orbitHint": {
    "en": "Select a service to explore",
    "es": "Selecciona un servicio para explorarlo"
  },
  "orbitReset": {
    "en": "← All services",
    "es": "← Todos los servicios"
  },
  "orbitCore": {
    "en": "Your technology partner",
    "es": "Tu socio tecnológico"
  },
  "orbitDetails": {
    "en": "View service →",
    "es": "Conoce el servicio →"
  },
  "orbitCaption": {
    "en": "MANAGE. MODERNIZE. CONNECT.",
    "es": "ADMINISTRAR. MODERNIZAR. CONECTAR."
  },
  "orbitList": {
    "en": "View full portfolio ↓",
    "es": "Ver portafolio completo ↓"
  },
  "orbitAction0": {
    "en": "OPERATE",
    "es": "ADMINISTRAR"
  },
  "orbitAction1": {
    "en": "MODERNIZE",
    "es": "MODERNIZAR"
  },
  "orbitAction2": {
    "en": "CONNECT",
    "es": "CONECTAR"
  },
  "orbitTags0": {
    "en": "Oracle · Linux · OpenShift",
    "es": "Oracle · Linux · OpenShift"
  },
  "orbitTags1": {
    "en": "P2V · V2V · Cloud",
    "es": "P2V · V2V · Nube"
  },
  "orbitTags2": {
    "en": "Infrastructure · Video · Voice",
    "es": "Infraestructura · Video · Voz"
  },
  "orbitSummary0": {
    "en": "Management of networks, servers, databases, and enterprise platforms.",
    "es": "Administración de redes, servidores, bases de datos y plataformas empresariales."
  },
  "orbitSummary1": {
    "en": "Modernize physical and virtual environments, databases, and cloud platforms.",
    "es": "Modernización de entornos físicos y virtuales, bases de datos y plataformas cloud."
  },
  "orbitSummary2": {
    "en": "Systems infrastructure, videoconferencing, and telephony for your organization.",
    "es": "Infraestructura de sistemas, videoconferencia y telefonía para tu organización."
  },
  "pillarsLabel": {
    "en": "Our four connections",
    "es": "Nuestras cuatro conexiones"
  },
  "flowKicker": {
    "en": "CONNECTED PLATFORMS",
    "es": "PLATAFORMAS CONECTADAS"
  },
  "flowSummary": {
    "en": "Physical infrastructure, virtual environments, and the cloud. Clear paths for your next technology move.",
    "es": "Infraestructura física, entornos virtuales y nube. Rutas claras para tu siguiente paso tecnológico."
  },
  "flowPhysicalDetail": {
    "en": "Hardware · Compute",
    "es": "Hardware · Cómputo"
  },
  "flowVirtualDetail": {
    "en": "Virtual machines · V2V",
    "es": "Máquinas virtuales · V2V"
  },
  "flowCloudDetail": {
    "en": "Connected infrastructure",
    "es": "Infraestructura conectada"
  },
  "flowCloudPath": {
    "en": "TO CLOUD",
    "es": "A LA NUBE"
  },
  "flowContainerKicker": {
    "en": "PLATFORM ECOSYSTEM",
    "es": "ECOSISTEMA DE PLATAFORMAS"
  },
  "flowContainers": {
    "en": "Containers",
    "es": "Contenedores"
  },
  "flowContainersDetail": {
    "en": "Kubernetes · OpenShift",
    "es": "Kubernetes · OpenShift"
  },
  "flowContainerBadge": {
    "en": "Application platforms",
    "es": "Plataformas de aplicaciones"
  }
};
  const root = document.documentElement;
  const valid = (v) => (v === 'es' ? 'es' : 'en');
  let language = 'en';
  const t = (k) => (messages[k] ? messages[k][language] : k);
  function apply(value){
    language = valid(value);
    root.lang = language === 'es' ? 'es-MX' : 'en';
    const tech = document.body.dataset.page === 'technology';
    document.title = t(tech ? 'portfolioTitle' : 'homeTitle');
    document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]').forEach(m => m.content = document.title);
    document.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').forEach((m) => { m.content = t(tech ? 'portfolioDescription' : 'description'); });
    const loc = document.querySelector('meta[property="og:locale"]'); if(loc) loc.content = language === 'es' ? 'es_MX' : 'en_US';
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    for(const a of ['aria-label', 'alt', 'title']) document.querySelectorAll(`[data-i18n-${a}]`).forEach((el) => el.setAttribute(a, t(el.getAttribute(`data-i18n-${a}`))));
    document.querySelectorAll('[data-language-toggle]').forEach((b) => {
      const accion = language === 'en' ? 'Cambiar a español' : 'Switch to English';
      b.setAttribute('aria-label', accion); b.title = accion;
      b.querySelectorAll('[data-language]').forEach((s) => s.classList.toggle('selected', s.dataset.language === language));
    });
    window.dispatchEvent(new Event('languagechange'));
  }
  window.siteI18n = { t, apply, get language(){ return language; } };
  try { language = valid(localStorage.getItem('2connecx-language')); } catch (_) {}
  apply(language);
  document.querySelectorAll('[data-language-toggle]').forEach((b) => b.addEventListener('click', () => {
    apply(language === 'en' ? 'es' : 'en');
    try { localStorage.setItem('2connecx-language', language); } catch (_) {}
  }));
  window.addEventListener('storage', (e) => { if(e.key === '2connecx-language' || e.key === null) apply(e.newValue); });
})();

