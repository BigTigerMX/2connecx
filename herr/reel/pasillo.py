# Pasillo de centro de datos para el reel de 2ConnecX (Cycles). Todo procedural, sin texturas descargadas:
# - piso técnico de losetas de 60 cm, reflejante, con losetas perforadas y juntas;
# - dos filas de racks de metal oscuro; el frente de cada rack con unidades de 1U, malla perforada y LEDs que
#   parpadean (ruido 4D animado con el número de cuadro), en cian, azul, verde y ámbar;
# - tiras de luz blanca fría en el techo, LEDs cian al pie de los racks, charolas de cable;
# - neblina volumétrica ligera para que las luces hagan haces; fondo del pasillo con luz azul.
# La cámara camina por el pasillo. Uso: python3.13 pasillo.py <carpeta>   (PRUEBA=n para un cuadro de prueba)
import bpy, math, os, sys
from mathutils import Vector

SALIDA = sys.argv[-1].rstrip('/')
PRUEBA = os.environ.get('PRUEBA')
CUADROS = 108

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene
esc.render.fps = 30
esc.frame_start, esc.frame_end = 1, CUADROS


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


class Nodos:
    def __init__(self, dueno):
        dueno.use_nodes = True
        self.t = dueno.node_tree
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


def mat_simple(nombre, color, metal=0.0, rug=0.5):
    m = bpy.data.materials.new(nombre)
    N = Nodos(m)
    p = N.n('ShaderNodeBsdfPrincipled', i_Metallic=metal, i_Roughness=rug); p.inputs['Base Color'].default_value = color
    N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    return m


def mat_emision(nombre, color, fuerza):
    m = bpy.data.materials.new(nombre)
    N = Nodos(m)
    e = N.n('ShaderNodeEmission', i_Strength=fuerza); e.inputs['Color'].default_value = color
    N.l(e.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    return m


def mat_piso():
    m = bpy.data.materials.new('piso')
    N = Nodos(m)
    tc = N.n('ShaderNodeTexCoord')
    # losetas de 60 cm (la textura de ladrillo sin desfase da una retícula)
    lo = N.n('ShaderNodeTexBrick', offset=0.0, squash=1.0, i_Scale=1.0, i_Mortar_Size=0.006, i_Brick_Width=0.6, i_Row_Height=0.6, i_Bias=0.0)
    lo.inputs['Color1'].default_value = (0.012, 0.014, 0.02, 1); lo.inputs['Color2'].default_value = (0.018, 0.02, 0.028, 1)
    lo.inputs['Mortar'].default_value = (0.01, 0.01, 0.012, 1)
    N.l(tc.outputs['Object'], lo.inputs['Vector'])
    # perforaciones: puntos finos sólo en una de cada tres hileras de losetas
    pun = N.n('ShaderNodeTexVoronoi', i_Scale=90.0, i_Randomness=0.0); N.l(tc.outputs['Object'], pun.inputs['Vector'])
    hoyo = N.n('ShaderNodeMapRange', i_From_Min=0.16, i_From_Max=0.12); N.l(pun.outputs['Distance'], hoyo.inputs['Value'])
    sep = N.n('ShaderNodeSeparateXYZ'); N.l(tc.outputs['Object'], sep.inputs[0])
    fila = N.n('ShaderNodeMath', operation='DIVIDE'); N.l(sep.outputs['Y'], fila.inputs[0]); fila.inputs[1].default_value = 1.8
    fr = N.n('ShaderNodeMath', operation='FRACT'); N.l(fila.outputs[0], fr.inputs[0])
    sel = N.n('ShaderNodeMath', operation='LESS_THAN'); N.l(fr.outputs[0], sel.inputs[0]); sel.inputs[1].default_value = 0.333
    perf = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(hoyo.outputs['Result'], perf.inputs[0]); N.l(sel.outputs[0], perf.inputs[1])
    # rugosidad: losetas pulidas, juntas y perforaciones mate, con manchas suaves de uso
    uso = N.n('ShaderNodeTexNoise', i_Scale=3.0, i_Detail=8.0); N.l(tc.outputs['Object'], uso.inputs['Vector'])
    rug_base = N.n('ShaderNodeMapRange', i_To_Min=0.08, i_To_Max=0.26); N.l(uso.outputs['Fac'], rug_base.inputs['Value'])
    junta = N.n('ShaderNodeMath', operation='MAXIMUM'); N.l(lo.outputs['Fac'], junta.inputs[0]); N.l(perf.outputs[0], junta.inputs[1])
    rug = N.n('ShaderNodeMix', data_type='FLOAT'); N.l(junta.outputs[0], rug.inputs['Factor']); N.l(rug_base.outputs['Result'], rug.inputs['A']); rug.inputs['B'].default_value = 0.9
    col = N.n('ShaderNodeMix', data_type='RGBA'); N.l(perf.outputs[0], col.inputs['Factor']); N.l(lo.outputs['Color'], col.inputs['A']); col.inputs['B'].default_value = (0.004, 0.004, 0.005, 1)
    bump = N.n('ShaderNodeBump', i_Strength=0.35, i_Distance=0.002); N.l(junta.outputs[0], bump.inputs['Height'])
    p = N.n('ShaderNodeBsdfPrincipled', i_Metallic=0.55)
    N.l(col.outputs['Result'], p.inputs['Base Color']); N.l(rug.outputs['Result'], p.inputs['Roughness']); N.l(bump.outputs['Normal'], p.inputs['Normal'])
    N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    return m


def mat_frente_rack():
    m = bpy.data.materials.new('frente')
    N = Nodos(m)
    tc = N.n('ShaderNodeTexCoord')
    sep = N.n('ShaderNodeSeparateXYZ'); N.l(tc.outputs['Object'], sep.inputs[0])
    # plano del frente: «ancho» = Y (a lo largo del pasillo) y «alto» = Z
    ancho_alto = N.n('ShaderNodeCombineXYZ'); N.l(sep.outputs['Y'], ancho_alto.inputs['X']); N.l(sep.outputs['Z'], ancho_alto.inputs['Y'])
    # unidades de servidor: filas de 2U con junta oscura
    u = N.n('ShaderNodeTexBrick', offset=0.0, i_Scale=1.0, i_Mortar_Size=0.003, i_Brick_Width=0.62, i_Row_Height=0.089, i_Bias=0.3)
    u.inputs['Color1'].default_value = (0.018, 0.02, 0.024, 1); u.inputs['Color2'].default_value = (0.03, 0.032, 0.038, 1)
    u.inputs['Mortar'].default_value = (0.002, 0.002, 0.003, 1)
    N.l(ancho_alto.outputs[0], u.inputs['Vector'])
    # malla perforada de la puerta (relieve fino)
    malla = N.n('ShaderNodeTexVoronoi', i_Scale=260.0, i_Randomness=0.0); N.l(ancho_alto.outputs[0], malla.inputs['Vector'])
    bump = N.n('ShaderNodeBump', i_Strength=0.25, i_Distance=0.001); N.l(malla.outputs['Distance'], bump.inputs['Height'])
    # LEDs: retícula de puntos; cada punto escoge color y se prende o apaga con ruido 4D que avanza con el cuadro
    # LEDs: retícula fija de puntos (Voronoi 2D sin aleatoriedad). Cada punto toma su color del Voronoi y se prende
    # o apaga con un ruido 4D evaluado en el centro de su celda: el tiempo (W) cambia el parpadeo, no la forma.
    led = N.n('ShaderNodeTexVoronoi', voronoi_dimensions='2D', i_Scale=34.0, i_Randomness=0.0)
    N.l(ancho_alto.outputs[0], led.inputs['Vector'])
    punto = N.n('ShaderNodeMapRange', i_From_Min=0.11, i_From_Max=0.06); N.l(led.outputs['Distance'], punto.inputs['Value'])
    rnd = N.n('ShaderNodeSeparateColor'); N.l(led.outputs['Color'], rnd.inputs[0])
    parpadeo = N.n('ShaderNodeTexNoise', noise_dimensions='4D', i_Scale=60.0, i_Detail=0.0)
    N.l(led.outputs['Position'], parpadeo.inputs['Vector'])
    w = parpadeo.inputs['W']
    w.default_value = 0.0; w.keyframe_insert('default_value', frame=1)
    w.default_value = 0.14; w.keyframe_insert('default_value', frame=CUADROS)
    prende = N.n('ShaderNodeMath', operation='GREATER_THAN'); N.l(parpadeo.outputs['Fac'], prende.inputs[0]); prende.inputs[1].default_value = 0.47
    # sólo hay LEDs en la franja izquierda de cada unidad (como los indicadores reales)
    fx = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(sep.outputs['Y'], fx.inputs[0]); fx.inputs[1].default_value = 1 / 0.62
    fxr = N.n('ShaderNodeMath', operation='FRACT'); N.l(fx.outputs[0], fxr.inputs[0])
    zona = N.n('ShaderNodeMath', operation='LESS_THAN'); N.l(fxr.outputs[0], zona.inputs[0]); zona.inputs[1].default_value = 0.32
    m1 = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(punto.outputs['Result'], m1.inputs[0]); N.l(prende.outputs[0], m1.inputs[1])
    m2 = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(m1.outputs[0], m2.inputs[0]); N.l(zona.outputs[0], m2.inputs[1])
    paleta = N.n('ShaderNodeValToRGB', ); N.l(rnd.outputs['Red'], paleta.inputs['Fac'])
    cr = paleta.color_ramp; cr.interpolation = 'CONSTANT'
    cr.elements[0].position = 0.0; cr.elements[0].color = lin('#27C4E5')
    cr.elements[1].position = 0.45; cr.elements[1].color = lin('#3D6BFF')
    e3 = cr.elements.new(0.72); e3.color = lin('#39DDB2')
    e4 = cr.elements.new(0.9); e4.color = lin('#F2B544')
    fuerza = N.n('ShaderNodeMath', operation='MULTIPLY'); N.l(m2.outputs[0], fuerza.inputs[0]); fuerza.inputs[1].default_value = 30.0
    p = N.n('ShaderNodeBsdfPrincipled', i_Metallic=0.75, i_Roughness=0.38)
    N.l(u.outputs['Color'], p.inputs['Base Color']); N.l(bump.outputs['Normal'], p.inputs['Normal'])
    N.l(paleta.outputs['Color'], p.inputs['Emission Color']); N.l(fuerza.outputs[0], p.inputs['Emission Strength'])
    N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    return m


def caja(nombre, tam, pos, mat, arreglo=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.object; o.name = nombre; o.scale = tam
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    if arreglo:
        a = o.modifiers.new('arreglo', 'ARRAY'); a.count = arreglo[0]; a.use_relative_offset = False
        a.use_constant_offset = True; a.constant_offset_displace = (0, arreglo[1], 0)
    return o


LARGO, N_RACKS, PASO = 34.0, 52, 0.64
metal = mat_simple('metal', lin('#14171C'), 0.85, 0.32)
frente = mat_frente_rack()
techo = mat_simple('techo', lin('#0B0D12'), 0.0, 0.8)
charola = mat_simple('charola', lin('#2A2F38'), 0.9, 0.42)

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, LARGO / 2 - 3, 0))
piso = bpy.context.object; piso.scale = (6, LARGO + 6, 1); bpy.ops.object.transform_apply(scale=True); piso.data.materials.append(mat_piso())
caja('techo', (6, LARGO + 6, 0.1), (0, LARGO / 2 - 3, 3.35), techo)

for lado in (-1, 1):
    x = lado * 1.15
    # cuerpo del rack y su frente (el frente da al pasillo)
    caja(f'racks{lado}', (1.05, PASO - 0.02, 2.1), (x + lado * 0.55, 0, 1.05), metal, (N_RACKS, PASO))
    fr = caja(f'frentes{lado}', (0.01, PASO - 0.05, 1.98), (x + lado * 0.01, 0, 1.04), frente, (N_RACKS, PASO))
    # tira LED al pie del rack y charola de cables arriba
    caja(f'pie{lado}', (0.02, LARGO, 0.025), (x - lado * 0.02, LARGO / 2 - 0.3, 0.03), mat_emision(f'pie{lado}', lin('#27C4E5'), 6.0))
    caja(f'charola{lado}', (0.5, LARGO, 0.09), (x + lado * 0.45, LARGO / 2 - 0.3, 2.55), charola)
    # barra de luz vertical en cada cuarto rack
    for k in range(0, N_RACKS, 4):
        caja(f'barra{lado}{k}', (0.015, 0.02, 1.9), (x - lado * 0.012, k * PASO - PASO / 2 + 0.02, 1.05), mat_emision('barra', lin('#3D6BFF'), 5.0))

# tiras de luz en el techo (con su luz de área para que hagan haz en la neblina)
blanca = mat_emision('tira', (0.8, 0.9, 1.0, 1), 7.0)
for k in range(12):
    y = k * 3.0
    caja(f'tira{k}', (0.12, 1.6, 0.03), (0, y, 3.28), blanca)
    ld = bpy.data.lights.new(f'luz{k}', 'AREA'); ld.shape = 'RECTANGLE'; ld.size = 0.12; ld.size_y = 1.6
    ld.energy = 55; ld.color = (0.75, 0.88, 1.0)
    lo = bpy.data.objects.new(f'luz{k}', ld); esc.collection.objects.link(lo); lo.location = (0, y, 3.24)

# fondo del pasillo: pared con luz azul
caja('fondo', (6, 0.1, 3.4), (0, LARGO - 2.5, 1.7), mat_emision('fondo', lin('#3D6BFF'), 5.0))
fl = bpy.data.lights.new('contraluz', 'AREA'); fl.size = 2.5; fl.energy = 900; fl.color = (0.35, 0.55, 1.0)
fo = bpy.data.objects.new('contraluz', fl); esc.collection.objects.link(fo); fo.location = (0, LARGO - 3.2, 1.7); fo.rotation_euler = (math.radians(90), 0, 0)

# neblina: volumen homogéneo en el mundo (sin pasos de muestreo: barato) y fondo negro
mundo = bpy.data.worlds.new('mundo'); esc.world = mundo
N = Nodos(mundo)
bg = N.n('ShaderNodeBackground', i_Strength=0.0)
vol = N.n('ShaderNodeVolumePrincipled', i_Density=0.014, i_Anisotropy=0.6); vol.inputs['Color'].default_value = (0.55, 0.72, 1.0, 1)
out = N.n('ShaderNodeOutputWorld'); N.l(bg.outputs[0], out.inputs['Surface']); N.l(vol.outputs[0], out.inputs['Volume'])

# cámara: camina 3.6 m por el pasillo con un leve balanceo
cd = bpy.data.cameras.new('cam'); cd.lens = 18; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36
cam = bpy.data.objects.new('cam', cd); esc.collection.objects.link(cam); esc.camera = cam
for f, y, rol in ((1, -2.2, -0.6), (CUADROS, 1.4, 0.6)):
    cam.location = (0.0, y, 1.5); cam.rotation_euler = (math.radians(88.5), math.radians(rol), 0)
    cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)

r = esc.render
r.engine = 'CYCLES'
esc.cycles.device = 'CPU'
esc.cycles.samples = 14
esc.cycles.use_adaptive_sampling = True
esc.cycles.use_denoising = True
try:
    esc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception:
    pass
esc.cycles.max_bounces = 3
esc.cycles.volume_bounces = 0
r.resolution_x, r.resolution_y = 540, 960
esc.frame_step = 2          # cada 2 cuadros: el reel mezcla los vecinos (el paso de cámara es lento y parejo)
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGB'
esc.view_settings.view_transform = 'AgX'
try:
    esc.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass
if PRUEBA:
    esc.frame_set(int(PRUEBA)); r.resolution_percentage = 100
    r.filepath = f'{SALIDA}/prueba-pasillo.png'; bpy.ops.render.render(write_still=True)
else:
    r.filepath = f'{SALIDA}/pasillo_'; bpy.ops.render.render(animation=True)
print('LISTO')
