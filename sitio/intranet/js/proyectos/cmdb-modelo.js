/* Proyectos 2ConnecX — CMDB: el inventario de lo que tiene un cliente y cómo se sostiene una cosa con otra. Aquí están los
   tipos de componente, sus datos, las relaciones, la cuenta de «si falla, a quién afecta» y la lectura de un Excel. No toca
   la pantalla: se prueba en node. */
import { sinAcentos } from './util.js';
import { hoy, diasEntre, corta, masDias, esDia } from './modelo.js';
import { fechaSuelta } from './csv.js';

/* de arriba (lo que usa la gente) hacia abajo (lo que lo sostiene): así se acomoda el mapa */
export const CAPAS = [
  { n: 'Servicios', c: 'azul' }, { n: 'Aplicaciones', c: 'azul' }, { n: 'Datos y middleware', c: 'violeta' }, { n: 'Clústeres, máquinas virtuales y nube', c: 'cian' },
  { n: 'Servidores', c: 'menta' }, { n: 'Almacenamiento, respaldo y red', c: 'oro' }, { n: 'Licencias, equipos y otros', c: 'indigo' },
];
/* cada tipo pide sus propios datos; los que son iguales para todos (estado, ambiente, responsable…) van aparte */
export const CLASES = {
  servicio: { n: 'Servicio', nn: 'Servicios', capa: 0, campos: ['url', 'horario', 'contacto'], ej: 'Portal de trámites' },
  aplicacion: { n: 'Aplicación', nn: 'Aplicaciones', capa: 1, campos: ['producto', 'version', 'url', 'puerto', 'contacto'], ej: 'Sistema de nómina' },
  basedatos: { n: 'Base de datos', nn: 'Bases de datos', capa: 2, campos: ['producto', 'version', 'instancia', 'ip', 'puerto', 'capacidad'], ej: 'ORCLPROD' },
  middleware: { n: 'Middleware', nn: 'Middleware', capa: 2, campos: ['producto', 'version', 'ip', 'puerto', 'url'], ej: 'WebLogic producción' },
  cluster: { n: 'Clúster', nn: 'Clústeres', capa: 3, campos: ['producto', 'version', 'nodos', 'url', 'ip'], ej: 'OpenShift producción' },
  virtual: { n: 'Máquina virtual', nn: 'Máquinas virtuales', capa: 3, campos: ['host', 'ip', 'so', 'cpu', 'memoria', 'disco'], ej: 'vm-app-01' },
  nube: { n: 'Recurso de nube', nn: 'Recursos de nube', capa: 3, campos: ['nube', 'producto', 'region', 'cuenta', 'ip'], ej: 'Instancia de reportes' },
  servidor: { n: 'Servidor', nn: 'Servidores', capa: 4, campos: ['marca', 'modelo', 'serie', 'host', 'ip', 'so', 'cpu', 'memoria', 'disco'], ej: 'srv-db-01' },
  almacenamiento: { n: 'Almacenamiento', nn: 'Almacenamiento', capa: 5, campos: ['marca', 'modelo', 'serie', 'capacidad', 'ip'], ej: 'SAN principal' },
  respaldo: { n: 'Respaldo', nn: 'Respaldos', capa: 5, campos: ['producto', 'version', 'frecuencia', 'retencion', 'destino'], ej: 'Respaldo diario de bases' },
  red: { n: 'Red y seguridad', nn: 'Red y seguridad', capa: 5, campos: ['marca', 'modelo', 'serie', 'ip', 'version', 'puertos'], ej: 'Firewall perimetral' },
  licencia: { n: 'Licencia o contrato', nn: 'Licencias y contratos', capa: 6, campos: ['producto', 'contrato', 'cantidad'], ej: 'Soporte Oracle Database', vence: 'Vence' },
  equipo: { n: 'Equipo de usuario', nn: 'Equipos de usuario', capa: 6, campos: ['marca', 'modelo', 'serie', 'usuario', 'so', 'ip'], ej: 'Laptop de recepción' },
  otro: { n: 'Otro', nn: 'Otros', capa: 6, campos: ['marca', 'modelo', 'serie', 'version'], ej: 'UPS del centro de datos' },
};
export const CAMPOS = {
  producto: 'Producto', version: 'Versión', marca: 'Marca', modelo: 'Modelo', serie: 'Número de serie', host: 'Hostname', ip: 'Dirección IP', puerto: 'Puerto', puertos: 'Puertos', so: 'Sistema operativo', cpu: 'Procesador', memoria: 'Memoria', disco: 'Disco',
  url: 'Dirección web', instancia: 'Instancia', capacidad: 'Capacidad', nodos: 'Nodos', nube: 'Proveedor de nube', region: 'Región', cuenta: 'Cuenta o suscripción', frecuencia: 'Cada cuándo', retencion: 'Cuánto se conserva', destino: 'Dónde se guarda',
  contrato: 'Contrato o folio', cantidad: 'Cantidad', usuario: 'Quién lo usa', horario: 'Horario de servicio', contacto: 'Contacto del cliente',
};
export const COMUNES = { nombre: 'Nombre', clase: 'Tipo', estado: 'Estado', ambiente: 'Ambiente', nivel: 'Criticidad', dueno: 'Responsable', ubicacion: 'Ubicación', proveedor: 'Proveedor', vence: 'Vence el soporte', desc: 'Notas' };
export const nombreVence = (clase) => CLASES[clase]?.vence || COMUNES.vence;
export const ESTADOS = {
  operacion: { n: 'En operación', i: 'listo', c: 'es-hecho' }, planeado: { n: 'Planeado', i: 'reloj', c: '' }, mantenimiento: { n: 'En mantenimiento', i: 'ajustes', c: 'es-ojo' },
  falla: { n: 'Con falla', i: 'alerta', c: 'es-falla' }, baja: { n: 'Dado de baja', i: 'cerrar', c: 'es-baja' },
};
export const AMBIENTES = { produccion: 'Producción', pruebas: 'Pruebas', desarrollo: 'Desarrollo', contingencia: 'Contingencia (DRP)' };
export const NIVELES = { critica: { n: 'Crítica', v: 4 }, alta: { n: 'Alta', v: 3 }, media: { n: 'Media', v: 2 }, baja: { n: 'Baja', v: 1 } };
/* [como se dice de ida, como se dice de regreso]. Sólo las tres primeras pasan la falla de una cosa a la otra. */
export const RELACIONES = {
  corre: ['Corre en', 'Aquí corre'], usa: ['Depende de', 'Dependen de esto'], parte: ['Es parte de', 'Se compone de'],
  conecta: ['Conectado a', 'Conectado a'], respalda: ['Respalda a', 'Lo respalda'], cubre: ['Cubre a', 'Lo cubre'],
};
export const PASAN = new Set(['corre', 'usa', 'parte']);

/* ---------- si falla, a quién afecta. arriba: id → quién se cae con él; abajo: id → qué lo sostiene. Lo dado de baja no cuenta. */
export function grafo(l){
  const por = new Map(l.filter((c) => c.estado !== 'baja').map((c) => [c.id, c])), arriba = new Map(), abajo = new Map();
  const une = (a, b) => { for(const [m, k, v] of [[arriba, b, a], [abajo, a, b]]){ const x = m.get(k); if(!x) m.set(k, new Set([v])); else x.add(v); } };   // a se sostiene en b
  for(const c of por.values()) for(const r of c.relaciones || []){ if(r.a === c.id || !por.has(r.a)) continue; if(r.t === 'corre' || r.t === 'usa') une(c.id, r.a); else if(r.t === 'parte') une(r.a, c.id); }
  return { arriba, abajo };
}
/* todo lo que se alcanza desde ahí, con a cuántos pasos queda. Aguanta vueltas (A depende de B y B de A). */
export function alcance(m, id){
  const r = new Map(), fila = [[id, 0]], ya = new Set([id]);
  while(fila.length){ const [x, n] = fila.shift(); for(const y of m.get(x) || []) if(!ya.has(y)){ ya.add(y); r.set(y, n + 1); fila.push([y, n + 1]); } }
  return r;
}

/* ---------- vencimientos: soporte, garantía, licencia, certificado. Se avisa con 90 días, que es lo que tarda una compra. */
export const AVISO = 90;
export function venceEn(c){
  if(!c.vence || c.estado === 'baja') return null;
  const d = diasEntre(hoy(), c.vence);
  return { d, c: d < 0 ? 'es-tarde' : d <= AVISO ? 'es-hoy' : '', t: d < 0 ? `Venció hace ${-d} d` : d === 0 ? 'Vence hoy' : d <= AVISO ? `Vence en ${d} d` : corta(c.vence) };
}
/* el dato que más sirve para reconocerlo de un vistazo */
export const datoClave = (c) => [c.ip || c.host || c.url?.replace(/^https?:\/\//, ''), [c.producto || [c.marca, c.modelo].filter(Boolean).join(' ') || c.nube, c.version].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
export const textoDe = (c) => [c.nombre, c.desc, c.ubicacion, c.proveedor, CLASES[c.clase]?.n, ESTADOS[c.estado]?.n, AMBIENTES[c.ambiente], ...Object.keys(CAMPOS).map((k) => c[k]), ...(c.extras || []).flatMap((x) => [x.n, x.v])].filter(Boolean).join(' ');

/* ---------- leer un inventario de Excel. Lo que no se reconoce no se pierde: queda como dato extra del componente. */
const COLS = {
  folio: ['folio', 'id cmdb'], nombre: ['nombre', 'componente', 'nombre del componente', 'nombre del equipo', 'nombre del activo', 'activo', 'name', 'ci', 'ci name', 'configuration item', 'elemento'],
  clase: ['tipo', 'tipo de componente', 'tipo de activo', 'tipo de equipo', 'clase', 'categoria', 'type', 'class', 'category', 'object type'], estado: ['estado', 'estatus', 'status', 'situacion'], ambiente: ['ambiente', 'entorno', 'environment', 'env'], nivel: ['criticidad', 'nivel', 'importancia', 'prioridad', 'criticality', 'impacto'],
  dueno: ['responsable', 'asignado', 'dueno', 'owner', 'administrador'], ubicacion: ['ubicacion', 'sitio', 'location', 'site', 'centro de datos', 'data center', 'datacenter', 'localidad'], proveedor: ['proveedor', 'vendor', 'supplier'],
  vence: ['vence', 'vence el soporte', 'vencimiento', 'fecha de vencimiento', 'fin de soporte', 'fin de garantia', 'garantia', 'vigencia', 'vigencia de soporte', 'fecha fin', 'expira', 'expiration', 'expiry date', 'warranty', 'warranty expiration', 'end of support', 'support end date'], desc: ['notas', 'nota', 'descripcion', 'comentarios', 'observaciones', 'description', 'notes'],
  producto: ['producto', 'software', 'motor', 'product', 'servicio de nube', 'plataforma'], version: ['version', 'firmware'], marca: ['marca', 'fabricante', 'brand', 'manufacturer'], modelo: ['modelo', 'model'], serie: ['numero de serie', 'serie', 'no de serie', 'num serie', 'n/s', 's/n', 'serial', 'serial number', 'service tag'],
  host: ['hostname', 'host name', 'nombre de host', 'fqdn'], ip: ['direccion ip', 'ip', 'ip address', 'ips', 'ip de gestion', 'ip de administracion'], puerto: ['puerto', 'port'], puertos: ['puertos', 'ports'], so: ['sistema operativo', 'so', 's.o', 'os', 'operating system'], cpu: ['procesador', 'cpu', 'vcpu', 'cores', 'nucleos', 'procesadores'], memoria: ['memoria', 'ram', 'memoria ram', 'memory'], disco: ['disco', 'discos', 'almacenamiento', 'storage', 'disk'],
  url: ['direccion web', 'url', 'liga', 'link', 'pagina'], instancia: ['instancia', 'instance', 'sid'], capacidad: ['capacidad', 'capacity', 'tamano', 'size'], nodos: ['nodos', 'nodes'], nube: ['proveedor de nube', 'nube', 'cloud', 'cloud provider'], region: ['region', 'zona'], cuenta: ['cuenta o suscripcion', 'cuenta', 'suscripcion', 'account', 'subscription'],
  frecuencia: ['cada cuando', 'frecuencia', 'frequency'], retencion: ['cuanto se conserva', 'retencion', 'retention'], destino: ['donde se guarda', 'destino', 'target'], contrato: ['contrato o folio', 'contrato', 'numero de contrato', 'contract', 'csi'], cantidad: ['cantidad', 'quantity', 'licencias'], usuario: ['quien lo usa', 'usuario', 'user', 'asignado a'], horario: ['horario de servicio', 'horario'], contacto: ['contacto del cliente', 'contacto', 'contact'],
  corre: ['corre en', 'alojado en', 'hospedado en', 'servidor fisico', 'runs on', 'hosted on'], usa: ['depende de', 'dependencias', 'depends on', 'usa'], parte: ['es parte de', 'parte de', 'cluster', 'part of', 'member of'], conecta: ['conectado a', 'conexiones', 'connected to'], respalda: ['respalda a', 'respalda', 'backs up'], cubre: ['cubre a', 'cubre', 'covers'],
};
/* aquí no se guardan contraseñas, aunque vengan en el Excel: la intranet se abre con una clave que comparte todo el equipo */
export const esSecreto = (n) => /contrasen|passw|\bpass\b|\bpwd\b|credencial|\bsecret|\btoken\b|api ?key|llave privada|private key|^claves?$|clave de acceso/.test(sinAcentos(n).replace(/[_-]+/g, ' ').trim());
const CLASE_DE = [
  [/^servidor(?!.*(virtual|aplicaci))/, 'servidor'], [/servidor de aplicaci|middleware|weblogic|websphere|jboss|tomcat|\bmq\b|\biis\b|nginx|apache|\besb\b/, 'middleware'], [/cluster|openshift|kubernetes|\brac\b|vcenter/, 'cluster'], [/virtual|\bvms?\b|\blpar\b/, 'virtual'],
  [/base de datos|bases de datos|\bbd\b|database|\bdb\b|\bdb2\b|\bsql\b|postgres|mongo|mysql|oracle/, 'basedatos'], [/respaldo|backup|veeam|netbackup/, 'respaldo'], [/storage|almacen|\bsan\b|\bnas\b|cabina/, 'almacenamiento'], [/nube|cloud|\baws\b|azure|\bgcp\b|\boci\b/, 'nube'],
  [/licencia|contrato|certificado|license|poliza/, 'licencia'], [/switch|router|firewall|balancead|\bred\b|network|access point|\bwaf\b|\bvpn\b|seguridad|\bids\b/, 'red'], [/laptop|desktop|\bpc\b|impresora|monitor|telefono|tablet|usuario|escritorio|workstation/, 'equipo'],
  [/aplicaci|\bapp\b|application|sistema|software|portal/, 'aplicacion'], [/servicio|service/, 'servicio'], [/server|blade|\bhost\b|fisico/, 'servidor'],
];
export function claseDe(s){
  const n = sinAcentos(s).trim(); if(!n) return null;
  for(const [k, x] of Object.entries(CLASES)) if([k, x.n, x.nn].some((y) => sinAcentos(y) === n)) return k;
  return CLASE_DE.find(([r]) => r.test(n))?.[1] || null;
}
const ESTADO_DE = [[/baja|retirad|inactiv|apagad|fuera de (uso|servicio)|obsolet|decommission|retired|disposed/, 'baja'], [/falla|danad|caid|down|averi|broken/, 'falla'], [/manten|maint|repara/, 'mantenimiento'], [/plan|stock|por instalar|pendiente|nuevo|almacen|pedido|ordered/, 'planeado'], [/oper|activ|uso|produc|online|\bup\b|running|encendid|\bok\b|servicio/, 'operacion']];
const AMBIENTE_DE = [[/conting|\bdrp?\b|disaster|alterno/, 'contingencia'], [/desa|\bdev/, 'desarrollo'], [/prueb|\bqa\b|\btest|\buat\b|stag|preprod|calidad/, 'pruebas'], [/prod|\bprd\b/, 'produccion']];
const NIVEL_DE = [[/crit|muy alt|\b1\b/, 'critica'], [/alt|high|\b2\b/, 'alta'], [/med|\b3\b/, 'media'], [/baj|low|\b4\b/, 'baja']];
const deTabla = (t, s) => { const n = sinAcentos(s).trim(); return n ? t.find(([r]) => r.test(n))?.[1] || null : null; };
/* «31/12/2027», sólo el año, o el número con que Excel guarda los días por dentro */
const fechaDe = (s) => (/^(19|20)\d\d$/.test(s) ? `${s}-12-31` : /^[3-6]\d{4}$/.test(s) ? masDias('1899-12-30', +s) : /\d/.test(s) ? ((d) => (esDia(d) && d > '1990' && d < '2100' ? d : null))(fechaSuelta(s)) : null);
/* con comas no se parte todavía: puede ser parte del nombre («SRV, dos»). Se decide al buscarlo */
const nombres = (s) => String(s).split(/[;\n|]/).map((x) => x.trim()).filter(Boolean);

/* de filas (la primera son los encabezados) a componentes entendidos. No crea nada: sirve para enseñar qué se va a importar. */
export function entenderInventario(filas){
  if(!filas.length) return { error: 'No encontré nada que importar.' };
  const cab = filas[0].map((x) => sinAcentos(x).replace(/[:.*]+$/, '').replace(/\s+/g, ' ').trim()), col = {}, usadas = new Set();
  for(const [k, l] of Object.entries(COLS)) for(const n of l){ const i = cab.findIndex((c, j) => c === n && !usadas.has(j)); if(i >= 0){ col[k] = i; usadas.add(i); break; } }
  if(col.nombre == null) for(const k of ['host', 'instancia', 'producto', 'modelo', 'serie']) if(col[k] != null){ col.nombre = col[k]; break; }
  if(col.nombre == null) return { error: 'No encontré la columna del nombre. La primera fila debe traer los encabezados, y uno debe llamarse «Nombre».' };
  const secretas = cab.map((c, i) => (esSecreto(c) ? i : -1)).filter((i) => i >= 0), sobran = cab.map((c, i) => (c && !usadas.has(i) && !secretas.includes(i) ? i : -1)).filter((i) => i >= 0);
  const reng = filas.slice(1).map((f) => {
    const limpio = (x) => { const y = String(x ?? '').trim().replace(/^'(?=[=+\-@])/, ''); return /^(n\/?a|no aplica|ningun[oa]?|-+|\.)$/i.test(y) ? '' : y; }, v = (k) => (col[k] == null || secretas.includes(col[k]) ? '' : limpio(f[col[k]])), r = { nombre: v('nombre').replace(/\s+/g, ' ').slice(0, 160), folio: v('folio'), extras: [], rel: [] };
    if(!r.nombre) return null;
    r.clase = claseDe(v('clase')); r.estado = deTabla(ESTADO_DE, v('estado')); r.ambiente = deTabla(AMBIENTE_DE, v('ambiente')); r.nivel = deTabla(NIVEL_DE, v('nivel')); r.vence = fechaDe(v('vence')); r.dueno = v('dueno');
    // si el valor no se entendió, se guarda como venía: mejor un dato extra que un dato perdido
    for(const [k, ok] of [['clase', r.clase], ['estado', r.estado], ['ambiente', r.ambiente], ['nivel', r.nivel], ['vence', r.vence]]) if(v(k) && !ok) r.extras.push({ n: String(filas[0][col[k]]).trim(), v: v(k) });
    for(const k of ['desc', 'ubicacion', 'proveedor', ...Object.keys(CAMPOS)]) if(v(k) && (col[k] !== col.nombre || k === 'host')) r[k] = v(k).slice(0, k === 'desc' ? 5000 : 200);
    for(const t of Object.keys(RELACIONES)) for(const n of nombres(v(t))) r.rel.push({ t, n });
    for(const i of sobran){ const x = limpio(f[i]); if(x) r.extras.push({ n: String(filas[0][i]).trim().slice(0, 60), v: x.slice(0, 300) }); }
    r.clase ||= r.serie || r.modelo ? 'servidor' : null;
    return r;
  }).filter(Boolean);
  return { reng, sobran: sobran.map((i) => String(filas[0][i]).trim()), secretas: secretas.map((i) => String(filas[0][i]).trim()), sinTipo: reng.filter((r) => !r.clase).length };
}
/* encabezados y filas para Excel. Lo que sale se puede corregir allá y volver a importar: el folio dice cuál es cuál. */
export function tablaInventario(l, { folio, persona, comp }){
  const usados = Object.keys(CAMPOS).filter((k) => l.some((c) => c[k])), extras = [...new Set(l.flatMap((c) => (c.extras || []).map((x) => x.n)))], rels = Object.keys(RELACIONES);
  return [
    ['Folio', 'Nombre', 'Tipo', 'Estado', 'Ambiente', 'Criticidad', 'Responsable', 'Ubicación', 'Proveedor', 'Vence', ...usados.map((k) => CAMPOS[k]), ...rels.map((t) => RELACIONES[t][0]), ...extras, 'Notas'],
    ...l.map((c) => [folio(c), c.nombre, CLASES[c.clase]?.n, ESTADOS[c.estado]?.n, AMBIENTES[c.ambiente] || '', NIVELES[c.nivel]?.n || '', persona(c.dueno) || '', c.ubicacion, c.proveedor, c.vence || '', ...usados.map((k) => c[k]), ...rels.map((t) => (c.relaciones || []).filter((r) => r.t === t).map((r) => comp(r.a)?.nombre).filter(Boolean).join('; ')), ...extras.map((n) => (c.extras || []).find((x) => x.n === n)?.v || ''), c.desc || '']),
  ];
}
