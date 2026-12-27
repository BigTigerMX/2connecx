# Cinco tomas fotorrealistas en Cycles. python3.13 cine.py <toma A-E> <desde> <hasta> <salto>   (24 cps; ANCHO, MUE por entorno)
import bpy, bmesh, math, os, sys, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'py'))
from mathutils import Vector, Matrix
D = os.path.dirname(os.path.abspath(__file__)); TOMA, F0, F1, SA = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); AN = int(os.environ.get('ANCHO', 612)); MUE = int(os.environ.get('MUE', 28))
bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; r = esc.render; r.engine = 'CYCLES'; c = esc.cycles
c.device = 'CPU'; c.samples = MUE; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 4; c.transmission_bounces = 5; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = .5
r.resolution_x, r.resolution_y, r.resolution_percentage = AN, round(AN * 16 / 9), 100; r.use_persistent_data = True; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 97; r.fps = 24
esc.view_settings.view_transform = 'AgX'; esc.view_settings.look = 'AgX - Medium High Contrast'
rnd = random.Random(7); mix = lambda a, b, x: a + (b - a) * x; c01 = lambda x: max(0., min(1., x)); io = lambda x: (lambda x: x * x * (3 - 2 * x))(c01(x))
def lin(h): return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))] + [1]
class No:
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.t.nodes.clear()
    def n(s, tipo, **k):
        q = s.t.nodes.new(tipo)
        for a, v in k.items():
            if a.startswith('i_'): q.inputs[a[2:].replace('_', ' ')].default_value = v
            else: setattr(q, a, v)
        return q
    def l(s, a, b): s.t.links.new(a, b)
    def m(s, op, a, b=0., cl=False):
        q = s.n('ShaderNodeMath', operation=op, use_clamp=cl)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: s.l(v, q.inputs[i])
        return q.outputs[0]
def pbr(nom, col, metal=0., rug=.5, emi=None, fu=0., **k):
    m = bpy.data.materials.new(nom); N = No(m); p = N.n('ShaderNodeBsdfPrincipled', i_Metallic=metal, i_Roughness=rug); p.inputs['Base Color'].default_value = lin(col)
    if emi: p.inputs['Emission Color'].default_value = lin(emi); p.inputs['Emission Strength'].default_value = fu
    for a, v in k.items(): p.inputs[a.replace('_', ' ')].default_value = v
    N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0]); m['p'] = p.name; return m
def emi(nom, col, f):
    m = bpy.data.materials.new(nom); N = No(m); e = N.n('ShaderNodeEmission', i_Strength=f); e.inputs['Color'].default_value = lin(col); N.l(e.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0]); m['e'] = e.name; return m
def fuerza(m, f): m.node_tree.nodes[m['e']].inputs['Strength'].default_value = f
def obj(n, me, m=None, pos=(0, 0, 0), rot=(0, 0, 0), esq=0, seg=3):
    o = bpy.data.objects.new(n, me); esc.collection.objects.link(o); o.location = pos; o.rotation_euler = rot
    if m and hasattr(me, 'materials') and not len(me.materials): me.materials.append(m)
    if esq: b = o.modifiers.new('b', 'BEVEL'); b.width = esq; b.segments = seg; b.limit_method = 'ANGLE'
    return o
def malla(fn, suave=True):
    me = bpy.data.meshes.new('m'); b = bmesh.new(); fn(b); b.to_mesh(me); b.free()
    if suave:
        for p in me.polygons: p.use_smooth = True
    return me
def caja(x, y, z, esq=0., sup=1.):
    def f(b):
        bmesh.ops.create_cube(b, size=1.)
        for v in b.verts:
            k = sup if v.co.z > 0 else 1.; v.co = Vector((v.co.x * x * k, v.co.y * y * k, v.co.z * z))
        if esq: bmesh.ops.bevel(b, geom=list(b.edges), offset=esq, segments=4, profile=.5, affect='EDGES')
    return malla(f, bool(esq))
def cil(ra, h, n=96, esq=0.):
    def f(b):
        bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=ra, radius2=ra, depth=h)
        if esq: bmesh.ops.bevel(b, geom=[e for e in b.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6], offset=esq, segments=3, profile=.5, affect='EDGES')
    me = malla(f, False)
    for p in me.polygons: p.use_smooth = abs(p.normal.z) < .99
    return me
def area(pos, mira, tx, ty, col, w):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = tx, ty; l.energy = w; l.color = lin(col)[:3]; o = obj('a', l); apunta(o, pos, mira); return o
def apunta(o, pos, mira): o.location = pos; o.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
def camara(lente, f): k = bpy.data.cameras.new('c'); k.lens = lente; k.sensor_fit = 'VERTICAL'; k.sensor_height = 36; k.dof.use_dof = True; k.dof.aperture_fstop = f; k.dof.aperture_blades = 0; k.clip_start = .01; o = obj('c', k); esc.camera = o; return o
def mundo(col, f): w = bpy.data.worlds.new('w'); esc.world = w; N = No(w); b = N.n('ShaderNodeBackground', i_Strength=f); b.inputs[0].default_value = lin(col); N.l(b.outputs[0], N.n('ShaderNodeOutputWorld').inputs[0])
AZ, CI, AM, VE = '#1E6BFF', '#18C8FF', '#FFB547', '#2BFF9A'

def toma_A():   # tecla que se hunde y suelta un pulso de luz
    mundo('#0a1020', .12); pl = pbr('pbt', '#101217', 0, .42, Coat_Weight=.25, Coat_Roughness=.3); me = caja(.94, .94, .62, .085, .80); la = caja(1.94, .94, .62, .085, .88); ley = emi('ley', '#9fd8ff', 2.2); leyC = emi('leyC', '#ffffff', 5.)
    dorada = pbr('clic', '#05070c', 0, .22, Coat_Weight=1., Coat_Roughness=.06); teclas = {}; filas = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM,.-', '          ']
    for j, fi in enumerate(filas):
        for i, ch in enumerate(fi):
            x, y = i - 4.5 + j * .24, 2 - j; q = obj('t', me.copy() if (i, j) == (5, 2) else me, dorada if (i, j) == (5, 2) else pl, (x, y, .1 - .03 * j)); q.rotation_euler = (.05 * (j - 2), 0, 0); teclas[(i, j)] = q
            if ch.strip():
                tx = bpy.data.curves.new('l', 'FONT'); tx.body = '' if (i, j) == (5, 2) else ch; tx.size = .34; tx.align_x = tx.align_y = 'CENTER'; tx.extrude = .002; tx.materials.append(ley); o = obj('l', tx); o.parent = q; o.location = (-.0, .0, .316)
    k = teclas[(5, 2)]; cu = [(-.10, .20), (-.10, -.16), (-.015, -.085), (.045, -.215), (.095, -.19), (.036, -.066), (.15, -.06)]   # flecha de cursor
    cv = bpy.data.curves.new('cur', 'CURVE'); cv.dimensions = '2D'; cv.fill_mode = 'BOTH'; cv.extrude = .004; s = cv.splines.new('POLY'); s.points.add(len(cu) - 1); s.use_cyclic_u = True
    for p, (x, y) in zip(s.points, cu): p.co = (x * 1.25, y * 1.25, 0, 1)
    cv.materials.append(leyC); o = obj('cur', cv); o.parent = k; o.location = (0, .01, .318)
    # base con onda de luz
    m = bpy.data.materials.new('base'); N = No(m); g = N.n('ShaderNodeNewGeometry'); d = N.n('ShaderNodeVectorMath', operation='DISTANCE'); N.l(g.outputs['Position'], d.inputs[0]); d.inputs[1].default_value = (k.location.x, k.location.y, -.25); R = N.n('ShaderNodeValue'); A = N.n('ShaderNodeValue'); an = N.m('SUBTRACT', 1., N.m('DIVIDE', N.m('ABSOLUTE', N.m('SUBTRACT', d.outputs['Value'], R.outputs[0])), 1.15), True); pu = N.m('MULTIPLY', N.m('POWER', an, 2.), A.outputs[0]); nu = N.m('MULTIPLY', N.m('POWER', N.m('SUBTRACT', 1., N.m('DIVIDE', d.outputs['Value'], 1.5), True), 2.), 9.); tot = N.m('ADD', N.m('ADD', pu, nu), .55); e = N.n('ShaderNodeEmission'); mc = N.n('ShaderNodeMix', data_type='RGBA'); mc.inputs[6].default_value = lin('#0b3cff'); mc.inputs[7].default_value = lin('#39e0ff'); N.l(an, mc.inputs[0]); N.l(mc.outputs[2], e.inputs[0]); N.l(tot, e.inputs[1]); N.l(e.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0]); obj('base', caja(30, 9, .02), m, (0, -.8, -.25))
    area((-3.2, 5.5, 4.2), (0, 0, 0), 5, 1.2, '#cfe3ff', 230); area((5, 1, 3), (0, 0, 0), .6, 4, '#ff9a4a', 60); ca = camara(70, .32); cl = k.location.copy()
    def cuadro(f):
        u = f / 80; pr = io((f - 33) / 3) * (1 - io((f - 41) / 6)); k.location.z = cl.z - .19 * pr; fuerza(leyC, 5 + 26 * pr); R.outputs[0].default_value = max(0, f - 36) * .30; A.outputs[0].default_value = 13 * c01((f - 34) / 2) * (1 - .75 * io((f - 40) / 40)); P = (mix(1.9, .95, io(u)) + cl.x, mix(-5.6, -4.7, u) + cl.y, mix(3.9, 4.6, u)); T = (cl.x, cl.y + .25, .15); apunta(ca, P, T); ca.data.dof.focus_distance = (Vector(P) - Vector((cl.x, cl.y - .2, .4))).length
    return cuadro

def toma_B():   # haz de fibras con pulsos que viajan
    mundo('#050a18', .05); m = bpy.data.materials.new('fibra'); N = No(m); uv = N.n('ShaderNodeUVMap'); sp = N.n('ShaderNodeSeparateXYZ'); N.l(uv.outputs[0], sp.inputs[0]); oi = N.n('ShaderNodeObjectInfo'); T = N.n('ShaderNodeValue'); fr = N.m('FRACT', N.m('SUBTRACT', N.m('ADD', N.m('MULTIPLY', sp.outputs['X'], 1.6), N.m('MULTIPLY', oi.outputs['Random'], 7.3)), T.outputs[0])); pu = N.m('POWER', fr, 26.); co = N.n('ShaderNodeValToRGB'); co.color_ramp.interpolation = 'CONSTANT'; el = co.color_ramp.elements; el[0].color = lin('#0f5bff'); el[1].position = .45; el[1].color = lin('#12c6ff'); x = el.new(.78); x.color = lin('#ffffff'); x = el.new(.88); x.color = lin('#ff9b2e'); N.l(oi.outputs['Random'], co.inputs[0]); p = N.n('ShaderNodeBsdfPrincipled', i_Roughness=.12); p.inputs['Base Color'].default_value = lin('#0b1a3a'); p.inputs['Coat Weight'].default_value = 1.; N.l(co.outputs[0], p.inputs['Emission Color']); N.l(N.m('ADD', N.m('MULTIPLY', pu, 34.), .16), p.inputs['Emission Strength']); N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    n = 58
    for i in range(n):
        a = rnd.random() * 6.283; ra = math.sqrt(rnd.random()); cv = bpy.data.curves.new('f', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = .034 + rnd.random() * .018; cv.bevel_resolution = 3; cv.resolution_u = 14; cv.use_fill_caps = True; s = cv.splines.new('BEZIER'); s.bezier_points.add(3); ox, oz = math.cos(a) * ra, math.sin(a) * ra; pts = [(-2.6 + ox * 2.2, -4.5, -2.2 + oz * 1.5), (-.35 + ox * .55, -.4, .0 + oz * .5), (.5 + ox * .38, 3.2, .7 + oz * .34), (-.7 + ox * 2.6, 10, 2.6 + oz * 2.6)]
        for b, q in zip(s.bezier_points, pts): b.co = q; b.handle_left_type = b.handle_right_type = 'AUTO'
        cv.materials.append(m); obj('f', cv)
    # abrazadera de metal
    br = pbr('metal', '#c9ccd4', 1, .24); 
    def anillo(b): bmesh.ops.create_cone(b, cap_ends=False, segments=96, radius1=.66, radius2=.66, depth=.5)
    o = obj('ani', malla(anillo), br, (.24, 1.85, .47)); o.rotation_euler = (math.radians(-78), 0, math.radians(-9)); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = -.07; bv = o.modifiers.new('b', 'BEVEL'); bv.width = .02; bv.segments = 3
    for i in range(46): obj('bo', cil(.09, .01, 20), emi('bo%d' % i, [AZ, CI, AM, '#ffffff', VE][i % 5], rnd.uniform(4, 16)), (rnd.uniform(-7, 7), rnd.uniform(10, 17), rnd.uniform(-7, 11)), (math.pi / 2, 0, 0))
    area((-4, -1, 4), (0, 1, 0), 3, 1, '#9cc4ff', 160); area((4, 3, 1), (0, 1.5, .4), .5, 4, '#ffb070', 90); ca = camara(62, .45)
    def cuadro(f):
        u = f / 80; T.outputs[0].default_value = f / 24 * .62; P = (mix(-2.3, -1.2, u), mix(-5.0, -3.6, u), mix(1.2, 2.3, io(u))); q = Vector((.05, mix(.5, 1.5, io(u)), mix(.15, .4, u))); apunta(ca, P, q); ca.data.dof.focus_distance = (Vector(P) - q).length - .25
    return cuadro

def toma_C():   # frente de servidores: la cámara sube pegada al metal
    mundo('#070c18', .06); cha = pbr('chasis', '#1a1d24', .85, .36); ace = pbr('acero', '#8d939e', 1, .28, Anisotropic=.6); neg = pbr('negro', '#05060a', .3, .5); ro = pbr('asa', '#c0361f', .1, .35); leds = []; ca_ = caja(.86, .16, .36, .02); re = caja(.78, .05, .028, .008); lt = caja(.05, .03, .05, .01); ch = caja(8.2, .9, 1.62, .03); mon = caja(.42, .7, 60, .03); tor = cil(.06, .06, 24, .012)
    for s in (-1, 1): obj('m', mon, ace, (s * 4.45, -.1, 0))
    mats = [emi('l%d' % i, [VE, CI, AZ, AM][i % 4 if i % 7 else 3], 1) for i in range(28)]; k = 0
    for u in range(-3, 9):
        z = u * 1.72; obj('ch', ch, cha, (0, 0, z)); 
        for s in (-1, 1): obj('o', caja(.34, .2, 1.4, .03) if u == -3 else bpy.data.meshes['oreja'], ace, (s * 3.92, -.5, z)).data.name = 'oreja'; obj('to', tor, neg, (s * 3.92, -.62, z + .5), (math.pi / 2, 0, 0)); obj('to', tor, neg, (s * 3.92, -.62, z - .5), (math.pi / 2, 0, 0))
        for fi in range(4):
            for co in range(8):
                x = -3.18 + co * .908; zz = z - .57 + fi * .382; obj('ba', ca_, neg, (x, -.5, zz)); 
                for q in range(3): obj('re', re, cha, (x - .03, -.585, zz - .09 + q * .075))
                obj('as', caja(.05, .05, .28, .01) if k == 0 else bpy.data.meshes['asa'], ro if u % 3 == 1 and False else ace, (x + .37, -.6, zz)).data.name = 'asa'; o = obj('le', lt.copy(), mats[(k * 11 + fi) % 28], (x - .37, -.59, zz + .11)); k += 1
    for i, m in enumerate(mats): leds.append((m, rnd.random() * 9, 3 + rnd.random() * 9))
    ti = area((-3.2, -6, 6), (0, 0, 2), .7, 7, '#dbe8ff', 1150); t2 = area((6, -4, -2), (0, 0, 2), .5, 7, '#1f6bff', 620); t3 = area((0, -5, 12), (0, 0, 6), 6, .4, '#ffffff', 420); cam = camara(52, .5)
    def cuadro(f):
        u = f / 80
        for m, fa, ve in leds: fuerza(m, 26 if math.sin(f / 24 * ve * 2.2 + fa) + .5 * math.sin(f / 24 * ve * 5 + fa * 3) > -.25 else .6)
        z = mix(.2, 7.4, io(u * .9 + .05)); P = (mix(-3.7, -1.5, u), mix(-3.6, -4.6, u), z - 1.3); q = Vector((mix(-.6, .5, u), -.55, z + .9)); apunta(cam, P, q); cam.data.dof.focus_distance = (Vector(P) - q).length; apunta(ti, (mix(-6, 3.5, u), -6, z + 3), (0, 0, z)); apunta(t2, (5, -4, z - 2), (0, 0, z))
    return cuadro

def toma_D():   # platos de disco pulidos y brazo lector
    mundo('#1a2438', .30); m = bpy.data.materials.new('plato'); N = No(m); g = N.n('ShaderNodeTexCoord'); w = N.n('ShaderNodeTexNoise', i_Scale=1., i_Detail=3.); se = N.n('ShaderNodeSeparateXYZ'); N.l(g.outputs['Object'], se.inputs[0]); le = N.n('ShaderNodeVectorMath', operation='LENGTH'); N.l(g.outputs['Object'], le.inputs[0]); cm = N.n('ShaderNodeCombineXYZ'); N.l(N.m('MULTIPLY', le.outputs['Value'], 60.), cm.inputs[0]); N.l(cm.outputs[0], w.inputs['Vector']); ta = N.n('ShaderNodeTangent', direction_type='RADIAL', axis='Z'); p = N.n('ShaderNodeBsdfPrincipled', i_Metallic=1.); p.inputs['Base Color'].default_value = lin('#d7dbe6'); p.inputs['Anisotropic'].default_value = .82; N.l(ta.outputs[0], p.inputs['Tangent']); N.l(N.m('ADD', N.m('MULTIPLY', w.outputs[0], .10), .10), p.inputs['Roughness']); N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0])
    ace = pbr('acero', '#aeb4c0', 1, .22); osc = pbr('osc', '#14171e', .9, .34); cob = pbr('cobre', '#d98a4a', 1, .25); disc = []
    def aro(b): 
        bmesh.ops.create_circle(b, cap_ends=False, segments=256, radius=3.); ed = b.edges[:]; q = bmesh.ops.extrude_edge_only(b, edges=ed); 
        for v in [x for x in q['geom'] if isinstance(x, bmesh.types.BMVert)]: v.co *= .82 / 3.
    for i in range(3): o = obj('pl', malla(aro), m, (0, 0, -i * .62)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .07; b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 3; disc.append(o)
    hub = obj('hub', cil(.86, 1.7, 128, .05), ace, (0, 0, -.55)); obj('h2', cil(.58, .12, 128, .03), osc, (0, 0, .33)); tor = []
    for i in range(6): a = i / 6 * 6.283; t = obj('t', cil(.085, .1, 6, .012), ace, (math.cos(a) * .42, math.sin(a) * .42, .42)); t.parent = hub; t.matrix_parent_inverse = Matrix.Translation((0, 0, .55)); tor.append(t)
    piv = bpy.data.objects.new('piv', None); esc.collection.objects.link(piv); piv.location = (3.9, -1.9, 0); obj('pi', cil(.42, 2.2, 96, .05), ace, (3.9, -1.9, -.4)); obj('pi2', cil(.2, .2, 48, .03), cob, (3.9, -1.9, .78))
    for i in range(3):
        z = .20 - i * .62
        def brazo(b, z=z):
            P = [(.1, .36), (-1.2, .24), (-2.9, .085), (-3.35, .06), (-3.35, -.06), (-2.9, -.085), (-1.2, -.24), (.1, -.36)]; vs = [b.verts.new((x, y, 0)) for x, y in P]; f = b.faces.new(vs); q = bmesh.ops.extrude_face_region(b, geom=[f]); [setattr(v.co, 'z', .055) for v in q['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(b, faces=b.faces)
        o = obj('br', malla(brazo, False), ace, (0, 0, z), esq=.012); o.parent = piv; h = obj('ca', caja(.2, .15, .05, .01), osc, (-3.32, 0, z - .035)); h.parent = piv
    led = emi('led', CI, 40); o = obj('led', caja(.07, .05, .02, .006), led, (-3.32, 0, .285)); o.parent = piv; obj('piso', caja(40, 40, .1), pbr('pi', '#0a0c12', .7, .3), (0, 0, -1.9))
    l1 = area((-4, 3, 5), (0, 0, 0), 2.2, 6, '#e6f0ff', 330); l2 = area((3, 7, 4), (0, 0, 0), 6, 1.6, '#1d6dff', 170); l3 = area((-5, -4, 2), (0, 0, 0), .4, 4, '#ff8f3a', 240); area((5.5, -4, 7), (2.4, -1.4, 0), 3, 2, '#dfeaff', 300); ca = camara(56, .5)
    def cuadro(f):
        u = f / 80; hub.rotation_euler[2] = -f * .21
        for o in disc: o.rotation_euler[2] = -f * .21
        t = f / 24; bz = .30 * math.sin(t * 1.3) + .10 * io((f % 20) / 5) * (1 if (f // 20) % 2 else -1); piv.rotation_euler[2] = -.42 + bz * .55; a = mix(-2.05, -1.35, u); P = (math.cos(a) * mix(9.0, 8.0, u), math.sin(a) * mix(9.0, 8.0, u), mix(5.8, 8.2, io(u))); q = Vector((mix(.75, .55, u), mix(-1.1, -.55, u), .0)); apunta(ca, P, q); ca.data.dof.focus_distance = (Vector(P) - Vector((.9, -1.6, .1))).length; apunta(l1, (mix(-6, 3, u), 4.5, 4.4), (0, 0, 0)); fuerza(led, 60 if (f // 3) % 3 else 6)
    return cuadro

def toma_E():   # el logo, extruido del PNG oficial
    import numpy as np; from PIL import Image, ImageFilter; from contourpy import contour_generator; from shapely.geometry import Polygon
    mundo('#060912', .05); im = Image.open(D + '/img/marca.png'); W, H = im.size; al = Image.new('L', (W + 40, H + 40)); al.paste(im.getchannel('A'), (20, 20)); a = np.asarray(al.filter(ImageFilter.GaussianBlur(1.6)), float) / 255; E = 4.6 / W
    cs = [Polygon(x) for x in contour_generator(z=a).lines(.5) if len(x) > 12]; cs = [x.simplify(.45) for x in cs if x.area > 60]; im2 = im.convert('RGBA'); bg = Image.new('RGB', im.size); px = im2.convert('RGB'); m0 = im2.getchannel('A').point(lambda v: 255 if v > 200 else 0); dil = px.copy()   # color extendido hacia afuera para que el canto no quede negro
    arr = np.asarray(px, float); ma = np.asarray(m0, float) / 255; ac = arr * ma[..., None]; me_ = ma.copy()
    for k in (3, 6, 12, 24): b1 = np.asarray(Image.fromarray(np.uint8(np.clip(ac, 0, 255))).filter(ImageFilter.GaussianBlur(k)), float); b2 = np.asarray(Image.fromarray(np.uint8(np.clip(me_ * 255, 0, 255))).filter(ImageFilter.GaussianBlur(k)), float) / 255; f = (me_ < .5) & (b2 > .02); ac[f] = np.clip(b1[f] / b2[f][:, None], 0, 255); me_[f] = 1
    Image.fromarray(np.uint8(ac)).save(D + '/cine/color.png'); cv = bpy.data.curves.new('logo', 'CURVE'); cv.dimensions = '2D'; cv.fill_mode = 'BOTH'; cv.extrude = .10; cv.bevel_depth = .016; cv.bevel_resolution = 3
    for q in cs:
        p = list(q.exterior.coords)[:-1]; s = cv.splines.new('POLY'); s.points.add(len(p) - 1); s.use_cyclic_u = True
        for t, (x, y) in zip(s.points, p): t.co = ((x - 20 - W / 2) * E, -(y - 20 - H / 2) * E, 0, 1)
    m = bpy.data.materials.new('logo'); N = No(m); g = N.n('ShaderNodeTexCoord'); mp = N.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / (W * E), 1 / (H * E), 1); mp.inputs['Location'].default_value = (.5, .5, 0); N.l(g.outputs['Object'], mp.inputs[0]); t = N.n('ShaderNodeTexImage', extension='EXTEND'); t.image = bpy.data.images.load(D + '/cine/color.png'); N.l(mp.outputs[0], t.inputs[0]); p = N.n('ShaderNodeBsdfPrincipled', i_Metallic=.88, i_Roughness=.2); p.inputs['Coat Weight'].default_value = .6; p.inputs['Coat Roughness'].default_value = .05; N.l(t.outputs[0], p.inputs['Base Color']); N.l(t.outputs[0], p.inputs['Emission Color']); EM = p.inputs['Emission Strength']; N.l(p.outputs[0], N.n('ShaderNodeOutputMaterial').inputs[0]); esc.view_settings.view_transform = 'Standard'; esc.view_settings.look = 'None'; cv.materials.append(m); lo = obj('logo', cv, None, (0, 0, .35), (math.pi / 2, 0, 0))
    obj('piso', caja(60, 60, .1), pbr('pi', '#06080d', .2, .16), (0, 0, -1.62)); l1 = area((-5, -5, 5), (0, 0, 0), .9, 7, '#ffffff', 500); l2 = area((5, 2.5, 2), (0, 0, 0), .6, 6, '#2a7bff', 700); l3 = area((-5, 3, 1), (0, 0, 0), .6, 6, '#ffa24a', 380); l4 = area((0, -7, 1.4), (0, 0, .4), 8, 3, '#dfe9ff', 260); ca = camara(50, 1.6)
    def cuadro(f):
        u = f / 98; s = io(f / 34); l1.data.energy = 620 * s; apunta(l1, (mix(-7, 6, io(f / 60)), -5.2, 3.6), (0, 0, .4)); l4.data.energy = 120 * io((f - 4) / 26); l2.data.energy = 700 * mix(.5, 1, s); EM.default_value = mix(.0, .42, io((f - 6) / 26)); b = mix(-.52, .10, 1 - (1 - c01(u)) ** 3); P = (math.sin(b) * 14.6, -math.cos(b) * mix(12.2, 15.2, 1 - (1 - c01(u)) ** 3), mix(-.1, .95, u)); q = Vector((0, 0, -.12)); apunta(ca, P, q); ca.data.dof.focus_distance = (Vector(P) - Vector((0, -.1, .3))).length
    return cuadro

cuadro = globals()['toma_' + TOMA]()
import time
for f in range(F0, F1, SA):
    s = f'{D}/cine/{TOMA}{f:03d}.jpg'
    if os.path.exists(s) and not os.environ.get('OTRA'): continue
    t = time.time(); cuadro(f); r.filepath = s; bpy.ops.render.render(write_still=True); print('LISTO', TOMA, f, f'{time.time() - t:.1f} s', flush=True)
