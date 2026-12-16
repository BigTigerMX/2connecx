# Tierra realista para el reel de 2ConnecX (Cycles).
# Texturas de la NASA, dominio público: superficie «Blue Marble» y luces de ciudades DMSP 1994-95.
# Material de la Tierra: color de día con océano brillante (máscara sacada del azul del mapa), luces de ciudades que
# sólo encienden en el lado de noche (producto punto de la normal con la dirección del Sol), relieve suave.
# Nubes procedurales en una capa aparte (ruido fBm con distorsión), atmósfera en otra capa: borde azul de día,
# naranja en la línea del amanecer. Fondo con estrellas procedurales. Arcos de luz entre ciudades con un paquete
# en la punta.
# Modos (último argumento):
#   orbita        -> un cuadro fijo, alta calidad: órbita baja sobre México de noche, amanecer en el horizonte
#   orbita_arcos  -> la misma cámara, sólo los arcos animados (la Tierra en negro) para sumarlos encima
#   globo         -> animación: el planeta completo girando, conexiones de México al mundo
import bpy, math, sys, os
from mathutils import Vector, Matrix

MODO = sys.argv[-2]
SALIDA = sys.argv[-1].rstrip('/')
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
PRUEBA = os.environ.get('PRUEBA')

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene
esc.render.fps = 30


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


CIAN, AZUL, MENTA, ORO = lin('#27C4E5'), lin('#3D6BFF'), lin('#39DDB2'), lin('#F2B544')


def punto(lat, lon, r=1.0):
    la, lo = math.radians(lat), math.radians(lon)
    return Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))) * r


# Sol: 16 de diciembre, declinación -23°. En la órbita el Sol está a punto de salir por el este de México.
SOL = {'orbita': punto(-23.3, 6), 'orbita_arcos': punto(-23.3, 6), 'globo': punto(-23.3, -12)}[MODO].normalized()


class Nodos:
    def __init__(self, mat):
        mat.use_nodes = True
        self.t = mat.node_tree
        self.t.nodes.clear()

    def n(self, tipo, **kw):
        nd = self.t.nodes.new(tipo)
        for k, v in kw.items():
            if k.startswith('i_'):
                nd.inputs[k[2:].replace('_', ' ')].default_value = v
            else:
                setattr(nd, k, v)
        return nd

    def l(self, a, b):
        self.t.links.new(a, b)


def coord_equirect(N):
    # coordenadas de textura equirrectangulares a partir de la posición del objeto: u = lon, v = lat
    tc = N.n('ShaderNodeTexCoord')
    sep = N.n('ShaderNodeSeparateXYZ'); N.l(tc.outputs['Object'], sep.inputs[0])
    lon = N.n('ShaderNodeMath', operation='ARCTAN2'); N.l(sep.outputs['Y'], lon.inputs[0]); N.l(sep.outputs['X'], lon.inputs[1])
    u = N.n('ShaderNodeMath', operation='MULTIPLY_ADD'); N.l(lon.outputs[0], u.inputs[0]); u.inputs[1].default_value = 1 / (2 * math.pi); u.inputs[2].default_value = 0.5
    largo = N.n('ShaderNodeVectorMath', operation='LENGTH'); N.l(tc.outputs['Object'], largo.inputs[0])
    sz = N.n('ShaderNodeMath', operation='DIVIDE'); N.l(sep.outputs['Z'], sz.inputs[0]); N.l(largo.outputs['Value'], sz.inputs[1])
    lat = N.n('ShaderNodeMath', operation='ARCSINE'); N.l(sz.outputs[0], lat.inputs[0])
    v = N.n('ShaderNodeMath', operation='MULTIPLY_ADD'); N.l(lat.outputs[0], v.inputs[0]); v.inputs[1].default_value = 1 / math.pi; v.inputs[2].default_value = 0.5
    uv = N.n('ShaderNodeCombineXYZ'); N.l(u.outputs[0], uv.inputs['X']); N.l(v.outputs[0], uv.inputs['Y'])
    return uv.outputs[0]


def lado_sol(N, a, b):
    # 0 en la noche, 1 de día, con la franja de transición entre a y b (producto punto normal·Sol)
    geo = N.n('ShaderNodeNewGeometry')
    sol = N.n('ShaderNodeCombineXYZ', i_X=SOL.x, i_Y=SOL.y, i_Z=SOL.z)
    dot = N.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); N.l(geo.outputs['Normal'], dot.inputs[0]); N.l(sol.outputs[0], dot.inputs[1])
    mr = N.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', i_From_Min=a, i_From_Max=b)
    N.l(dot.outputs['Value'], mr.inputs['Value'])
    return mr.outputs['Result'], dot.outputs['Value']


def material_tierra(negra=False):
    m = bpy.data.materials.new('tierra')
    N = Nodos(m)
    out = N.n('ShaderNodeOutputMaterial')
    if negra:
        e = N.n('ShaderNodeEmission', i_Strength=0.0); N.l(e.outputs[0], out.inputs[0]); return m
    uv = coord_equirect(N)
    dia = N.n('ShaderNodeTexImage', interpolation='Cubic'); dia.image = bpy.data.images.load(os.path.join(TEX, 'dia2048.jpg')); N.l(uv, dia.inputs[0])
    noche = N.n('ShaderNodeTexImage', interpolation='Cubic'); noche.image = bpy.data.images.load(os.path.join(TEX, 'luces.jpg')); N.l(uv, noche.inputs[0])
    # color de día un poco más profundo y saturado (el mapa viene lavado)
    hsv = N.n('ShaderNodeHueSaturation', i_Saturation=1.15, i_Value=0.85); N.l(dia.outputs['Color'], hsv.inputs['Color'])
    gam = N.n('ShaderNodeGamma', i_Gamma=1.25); N.l(hsv.outputs['Color'], gam.inputs['Color'])
    # máscara de océano: el azul le gana al rojo y al verde
    sep = N.n('ShaderNodeSeparateColor'); N.l(dia.outputs['Color'], sep.inputs[0])
    mx = N.n('ShaderNodeMath', operation='MAXIMUM'); N.l(sep.outputs['Red'], mx.inputs[0]); N.l(sep.outputs['Green'], mx.inputs[1])
    dif = N.n('ShaderNodeMath', operation='SUBTRACT'); N.l(sep.outputs['Blue'], dif.inputs[0]); N.l(mx.outputs[0], dif.inputs[1])
    mar = N.n('ShaderNodeMapRange', i_From_Min=0.02, i_From_Max=0.12); N.l(dif.outputs[0], mar.inputs['Value'])
    rug = N.n('ShaderNodeMapRange', i_To_Min=0.82, i_To_Max=0.28); N.l(mar.outputs['Result'], rug.inputs['Value'])
    # luces: sólo lo brillante del mapa (el mapa trae la tierra en azul oscuro), en tono sodio, y sólo de noche
    lum = N.n('ShaderNodeRGBToBW'); N.l(noche.outputs['Color'], lum.inputs[0])
    umbral = N.n('ShaderNodeMapRange', i_From_Min=0.16, i_From_Max=1.0); N.l(lum.outputs[0], umbral.inputs['Value'])
    pot = N.n('ShaderNodeMath', operation='POWER')
    N.l(umbral.outputs['Result'], pot.inputs[0]); pot.inputs[1].default_value = 3.0
    dianoche, _ = lado_sol(N, 0.06, -0.12)
    fuerza = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(pot.outputs[0], fuerza.inputs[0]); N.l(dianoche, fuerza.inputs[1])
    tcg = N.n('ShaderNodeTexCoord')
    grano = N.n('ShaderNodeTexNoise', i_Scale=1400.0, i_Detail=2.0, i_Roughness=0.5); N.l(tcg.outputs['Object'], grano.inputs['Vector'])
    gr = N.n('ShaderNodeMapRange', i_From_Min=0.35, i_From_Max=0.7, i_To_Min=0.15, i_To_Max=1.6); N.l(grano.outputs['Fac'], gr.inputs['Value'])
    racimo = N.n('ShaderNodeTexNoise', i_Scale=520.0, i_Detail=3.0, i_Roughness=0.6); N.l(tcg.outputs['Object'], racimo.inputs['Vector'])
    rc = N.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', i_From_Min=0.42, i_From_Max=0.6, i_To_Min=0.08, i_To_Max=1.0); N.l(racimo.outputs['Fac'], rc.inputs['Value'])
    fg0 = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(fuerza.outputs[0], fg0.inputs[0]); N.l(rc.outputs['Result'], fg0.inputs[1])
    fg = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(fg0.outputs[0], fg.inputs[0]); N.l(gr.outputs['Result'], fg.inputs[1])
    fuerza2 = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(fg.outputs[0], fuerza2.inputs[0]); fuerza2.inputs[1].default_value = 10.0
    bump = N.n('ShaderNodeBump', i_Strength=0.08, i_Distance=0.002); N.l(lum.outputs[0], bump.inputs['Height'])
    p = N.n('ShaderNodeBsdfPrincipled')
    N.l(gam.outputs['Color'], p.inputs['Base Color'])
    N.l(rug.outputs['Result'], p.inputs['Roughness'])
    p.inputs['Emission Color'].default_value = (1.0, 0.55, 0.2, 1)
    N.l(fuerza2.outputs[0], p.inputs['Emission Strength'])
    N.l(bump.outputs['Normal'], p.inputs['Normal'])
    lw = N.n('ShaderNodeLayerWeight', i_Blend=0.3)
    pw = N.n('ShaderNodeMath', operation='POWER'); N.l(lw.outputs['Facing'], pw.inputs[0]); pw.inputs[1].default_value = 4.0
    dia_b, _ = lado_sol(N, -0.1, 0.35)
    neb = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(pw.outputs[0], neb.inputs[0]); N.l(dia_b, neb.inputs[1])
    em = N.n('ShaderNodeEmission', i_Strength=0.7); em.inputs['Color'].default_value = (0.3, 0.58, 1.0, 1)
    suma = N.n('ShaderNodeMixShader'); N.l(neb.outputs[0], suma.inputs[0]); N.l(p.outputs[0], suma.inputs[1]); N.l(em.outputs[0], suma.inputs[2])
    N.l(suma.outputs[0], out.inputs[0])
    return m


def material_nubes():
    m = bpy.data.materials.new('nubes')
    N = Nodos(m)
    out = N.n('ShaderNodeOutputMaterial')
    tc0 = N.n('ShaderNodeTexCoord')
    estira = N.n('ShaderNodeVectorMath', operation='MULTIPLY'); N.l(tc0.outputs['Object'], estira.inputs[0]); estira.inputs[1].default_value = (1.0, 1.0, 2.6)
    class _T: outputs = {'Object': estira.outputs[0]}
    tc = _T()
    # dos escalas de ruido: la grande decide dónde hay frentes, la chica da la textura del algodón
    grande = N.n('ShaderNodeTexNoise', i_Scale=2.2, i_Detail=5.0, i_Roughness=0.55, i_Distortion=0.9); N.l(tc.outputs['Object'], grande.inputs['Vector'])
    chica = N.n('ShaderNodeTexNoise', i_Scale=14.0, i_Detail=15.0, i_Roughness=0.68, i_Distortion=0.25); N.l(tc.outputs['Object'], chica.inputs['Vector'])
    mezcla = N.n('ShaderNodeMath', operation='MULTIPLY_ADD'); N.l(grande.outputs['Fac'], mezcla.inputs[0]); mezcla.inputs[1].default_value = 0.55; N.l(chica.outputs['Fac'], mezcla.inputs[2])
    rampa = N.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', i_From_Min=0.8, i_From_Max=1.02); N.l(mezcla.outputs[0], rampa.inputs['Value'])
    alfa = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(rampa.outputs['Result'], alfa.inputs[0]); alfa.inputs[1].default_value = 0.7
    p = N.n('ShaderNodeBsdfPrincipled', i_Roughness=1.0); p.inputs['Base Color'].default_value = (0.92, 0.94, 0.97, 1)
    tr = N.n('ShaderNodeBsdfTransparent')
    mx = N.n('ShaderNodeMixShader'); N.l(alfa.outputs[0], mx.inputs[0]); N.l(tr.outputs[0], mx.inputs[1]); N.l(p.outputs[0], mx.inputs[2])
    N.l(mx.outputs[0], out.inputs[0])
    return m


def material_atmosfera():
    m = bpy.data.materials.new('atmosfera')
    N = Nodos(m)
    out = N.n('ShaderNodeOutputMaterial')
    lw = N.n('ShaderNodeLayerWeight', i_Blend=0.2)
    b0 = N.n('ShaderNodeMath', operation='POWER'); N.l(lw.outputs['Facing'], b0.inputs[0]); b0.inputs[1].default_value = 3.0
    b1 = N.n('ShaderNodeMath', operation='POWER'); N.l(lw.outputs['Facing'], b1.inputs[0]); b1.inputs[1].default_value = 14.0
    b2 = N.n('ShaderNodeMath', operation='SUBTRACT'); b2.inputs[0].default_value = 1.0; N.l(b1.outputs[0], b2.inputs[1])
    borde = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(b0.outputs[0], borde.inputs[0]); N.l(b2.outputs[0], borde.inputs[1])
    luz, d = lado_sol(N, -0.2, 0.3)
    # color: azul de día, naranja en la franja del amanecer
    rampa = N.n('ShaderNodeValToRGB'); N.l(d, rampa.inputs['Fac'])
    cr = rampa.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (1.0, 0.36, 0.08, 1)
    cr.elements[1].position = 0.22; cr.elements[1].color = (0.18, 0.5, 1.0, 1)
    fuerza = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(borde.outputs[0], fuerza.inputs[0]); N.l(luz, fuerza.inputs[1])
    f2 = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(fuerza.outputs[0], f2.inputs[0]); f2.inputs[1].default_value = 5.0
    em = N.n('ShaderNodeEmission'); N.l(rampa.outputs['Color'], em.inputs['Color']); N.l(f2.outputs[0], em.inputs['Strength'])
    tr = N.n('ShaderNodeBsdfTransparent')
    suma = N.n('ShaderNodeAddShader'); N.l(tr.outputs[0], suma.inputs[0]); N.l(em.outputs[0], suma.inputs[1])
    N.l(suma.outputs[0], out.inputs[0])
    return m


def emisivo(nombre, col, fuerza):
    m = bpy.data.materials.new(nombre)
    N = Nodos(m)
    e = N.n('ShaderNodeEmission', i_Strength=fuerza); e.inputs['Color'].default_value = col
    N.l(e.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    return m


def cielo(estrellas=True):
    w = bpy.data.worlds.new('cielo')
    esc.world = w
    N = Nodos(w)
    out = N.n('ShaderNodeOutputWorld')
    bg = N.n('ShaderNodeBackground', i_Strength=1.0)
    if estrellas:
        tc = N.n('ShaderNodeTexCoord')
        vo = N.n('ShaderNodeTexVoronoi', i_Scale=420.0); N.l(tc.outputs['Generated'], vo.inputs['Vector'])
        mr = N.n('ShaderNodeMapRange', i_From_Min=0.045, i_From_Max=0.0); N.l(vo.outputs['Distance'], mr.inputs['Value'])
        brillo = N.n('ShaderNodeRGBToBW'); N.l(vo.outputs['Color'], brillo.inputs[0])
        pw = N.n('ShaderNodeMath', operation='POWER'); N.l(brillo.outputs[0], pw.inputs[0]); pw.inputs[1].default_value = 3.0
        mul = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(mr.outputs['Result'], mul.inputs[0]); N.l(pw.outputs[0], mul.inputs[1])
        mul2 = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(mul.outputs[0], mul2.inputs[0]); mul2.inputs[1].default_value = 14.0
        N.l(mul2.outputs[0], bg.inputs['Strength'])
        bg.inputs['Color'].default_value = (0.8, 0.88, 1.0, 1)
    else:
        bg.inputs['Color'].default_value = (0, 0, 0, 1)
    N.l(bg.outputs[0], out.inputs[0])


# ---------------------------------------------------------------- planeta
def esfera(nombre, r, mat, seg=256):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r)
    o = bpy.context.object
    o.name = nombre
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o


solo_arcos = MODO == 'orbita_arcos'
tierra = esfera('tierra', 1.0, material_tierra(negra=solo_arcos))
if not solo_arcos:
    nubes = esfera('nubes', 1.006, material_nubes())
    atm = esfera('atmosfera', 1.02 if MODO == 'globo' else 1.009, material_atmosfera(), 256)
    nubes.parent = tierra
cielo(estrellas=not solo_arcos)

sol = bpy.data.lights.new('sol', 'SUN')
sol.energy = 3.4
sol.angle = math.radians(0.6)
sol.color = (1.0, 0.97, 0.92)
so = bpy.data.objects.new('sol', sol)
esc.collection.objects.link(so)
so.rotation_euler = SOL.to_track_quat('Z', 'Y').to_euler()
if MODO != 'orbita_arcos':
    luna = bpy.data.lights.new('luna', 'SUN'); luna.energy = 0.09; luna.color = (0.62, 0.72, 1.0); luna.angle = math.radians(0.5)
    lo = bpy.data.objects.new('luna', luna); esc.collection.objects.link(lo)
    lo.rotation_euler = punto(30, -125).normalized().to_track_quat('Z', 'Y').to_euler()

# ---------------------------------------------------------------- arcos entre ciudades
CIUDADES = {
    'CDMX': (19.43, -99.13), 'GDL': (20.67, -103.35), 'MTY': (25.67, -100.31), 'QRO': (20.59, -100.39),
    'PUE': (19.04, -98.21), 'MID': (20.97, -89.62), 'TIJ': (32.51, -117.04), 'LEON': (21.12, -101.68),
    'CUU': (28.63, -106.07), 'VER': (19.17, -96.13), 'CUN': (21.16, -86.85), 'SLP': (22.15, -100.98),
    'LA': (34.05, -118.24), 'HOU': (29.76, -95.37), 'NY': (40.71, -74.0), 'BOG': (4.71, -74.07),
    'SAO': (-23.55, -46.63), 'MAD': (40.42, -3.7), 'TOR': (43.65, -79.38), 'MIA': (25.76, -80.19), 'PTY': (8.98, -79.52),
}
if MODO == 'globo':
    PARES = [('CDMX', d) for d in ('LA', 'HOU', 'NY', 'BOG', 'SAO', 'MAD', 'TOR', 'MIA', 'PTY', 'MTY', 'TIJ', 'CUN')]
    ALTO, GROSOR = 0.2, 0.0024
else:
    PARES = [('CDMX', 'GDL'), ('CDMX', 'MTY'), ('CDMX', 'QRO'), ('QRO', 'LEON'), ('CDMX', 'PUE'), ('PUE', 'VER'), ('CDMX', 'MID'),
             ('MID', 'CUN'), ('GDL', 'TIJ'), ('MTY', 'CUU'), ('QRO', 'SLP'), ('SLP', 'MTY'), ('GDL', 'LEON'), ('VER', 'MID')]
    ALTO, GROSOR = 0.011, 0.00045

COLS = [emisivo('arco-cian', CIAN, 4.5), emisivo('arco-menta', MENTA, 4.5), emisivo('arco-oro', ORO, 4)]
blanco = emisivo('paquete', (1, 1, 1, 1), 12)
ancla = emisivo('ciudad', (1, 0.85, 0.55, 1), 8)
CUADROS = {'orbita': 1, 'orbita_arcos': 180, 'globo': 96}[MODO]
esc.frame_start, esc.frame_end = 1, CUADROS
hechos = set()
for i, (a, b) in enumerate(PARES):
    A, B = punto(*CIUDADES[a]), punto(*CIUDADES[b])
    ang = A.angle(B)
    alto = ALTO * min(1.0, ang / (0.9 if MODO == 'globo' else 0.12)) + 0.004
    pts = []
    for k in range(72):
        t = k / 71
        p = (A * math.sin((1 - t) * ang) + B * math.sin(t * ang)) / math.sin(ang)
        pts.append(p.normalized() * (1.0 + alto * math.sin(math.pi * t)))
    cu = bpy.data.curves.new(f'arco{i}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = GROSOR; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for k, p in enumerate(pts):
        sp.points[k].co = (p.x, p.y, p.z, 1)
    ob = bpy.data.objects.new(cu.name, cu); esc.collection.objects.link(ob); ob.parent = tierra
    ob.data.materials.append(COLS[2] if i in (3, 9) else COLS[i % 2])
    # se dibuja escalonado (en el cuadro fijo de la órbita no hay arcos: van en su propia pasada)
    if MODO == 'orbita':
        ob.hide_render = True
    else:
        ini = (10 + i * 7) if MODO == 'orbita_arcos' else (4 + i * 4)
        dura = 26 if MODO == 'orbita_arcos' else 22
        cu.bevel_factor_end = 0.0; cu.keyframe_insert('bevel_factor_end', frame=ini)
        cu.bevel_factor_end = 1.0; cu.keyframe_insert('bevel_factor_end', frame=ini + dura)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=GROSOR * 3.2)
        pq = bpy.context.object; pq.data.materials.append(blanco); pq.parent = tierra
        for f in range(1, CUADROS + 1):
            u = min(1, max(0, (f - ini) / dura)); u = u * u * (3 - 2 * u)
            pq.location = pts[min(len(pts) - 1, int(u * (len(pts) - 1)))]
            pq.scale = (1, 1, 1) if 0 < u < 1 else (0.001, 0.001, 0.001)
            pq.keyframe_insert('location', frame=f); pq.keyframe_insert('scale', frame=f)
    for c in (a, b):                       # un punto de luz en cada ciudad conectada
        if c in hechos:
            continue
        hechos.add(c)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=GROSOR * 2.6)
        s = bpy.context.object; s.location = punto(*CIUDADES[c], 1.0005); s.data.materials.append(ancla); s.parent = tierra
        s.hide_render = MODO == 'orbita'

# ---------------------------------------------------------------- cámara
cam_d = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cam_d)
esc.collection.objects.link(cam)
esc.camera = cam
cam_d.sensor_fit = 'VERTICAL'
cam_d.sensor_height = 36
cam_d.clip_start = 0.001
cam_d.clip_end = 50


def mirar(desde, hacia, arriba):
    f = (hacia - desde).normalized(); r = f.cross(arriba).normalized(); u = r.cross(f)
    return Matrix(((r.x, u.x, -f.x, desde.x), (r.y, u.y, -f.y, desde.y), (r.z, u.z, -f.z, desde.z), (0, 0, 0, 1)))


if MODO in ('orbita', 'orbita_arcos'):
    C = punto(14.6, -106.8, 1.09)               # sobre el Pacífico, frente a Jalisco, a ~570 km de altura
    T = punto(24.0, -95.0, 1.0)                 # hacia el noreste: el Golfo y el amanecer
    arriba = C.normalized()
    frente = (T - C); frente = (frente - arriba * frente.dot(arriba)).normalized()
    inclina = math.radians(40)                  # deja el horizonte a ~30 % de la altura del cuadro
    mira = frente * math.cos(inclina) - arriba * math.sin(inclina)
    cam.matrix_world = mirar(C, C + mira, arriba)
    cam_d.lens = 19
else:
    eje = punto(17, -80).normalized()
    cam.matrix_world = mirar(eje * 3.45, Vector((0, 0, 0)), Vector((0, 0, 1)))
    cam_d.lens = 47
    tierra.rotation_euler = (0, 0, math.radians(-7))
    tierra.keyframe_insert('rotation_euler', frame=1)
    tierra.rotation_euler = (0, 0, math.radians(7))
    tierra.keyframe_insert('rotation_euler', frame=CUADROS)
    for fc in (tierra.animation_data.action.fcurves if hasattr(tierra.animation_data.action, 'fcurves') else []):
        for kp in fc.keyframe_points:
            kp.interpolation = 'LINEAR'
    cam.keyframe_insert('location', frame=1)
    cam.location = cam.location * 0.94
    cam.keyframe_insert('location', frame=CUADROS)

# ---------------------------------------------------------------- render
r = esc.render
r.engine = 'CYCLES'
esc.cycles.device = 'CPU'
esc.cycles.use_adaptive_sampling = True
esc.cycles.samples = {'orbita': 256, 'orbita_arcos': 6, 'globo': 14}[MODO]
esc.cycles.use_denoising = MODO != 'orbita_arcos'
try:
    esc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception:
    pass
esc.cycles.max_bounces = 2 if MODO == 'globo' else 4
esc.cycles.transparent_max_bounces = 12
r.film_transparent = False
r.resolution_x, r.resolution_y = 1080, 1920
r.resolution_percentage = 100
if MODO == 'orbita':
    r.resolution_x, r.resolution_y = 1350, 2400     # margen para el acercamiento lento que se hace en el reel
elif MODO == 'orbita_arcos':
    r.resolution_x, r.resolution_y = 675, 1200      # sólo líneas de luz: el reel las escala y les pone resplandor
    esc.frame_step = 2
elif MODO == 'globo':
    r.resolution_x, r.resolution_y = 800, 800       # sólo el planeta: el reel lo pone sobre su propio fondo
    esc.frame_step = 2                              # el reel mezcla los cuadros vecinos (gira lento y parejo)
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGB'
esc.view_settings.view_transform = 'Standard' if MODO == 'orbita_arcos' else 'AgX'   # los arcos con el color exacto de la marca
try:
    if MODO != 'orbita_arcos':
        esc.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass

if PRUEBA:
    esc.frame_set(int(PRUEBA))
    r.resolution_percentage = 40
    esc.cycles.samples = min(esc.cycles.samples, 32)
    r.filepath = f'{SALIDA}/prueba-{MODO}.png'
    bpy.ops.render.render(write_still=True)
elif MODO == 'orbita':
    r.filepath = f'{SALIDA}/orbita.png'
    bpy.ops.render.render(write_still=True)
else:
    r.filepath = f'{SALIDA}/{MODO}_'
    bpy.ops.render.render(animation=True)
print('LISTO')
