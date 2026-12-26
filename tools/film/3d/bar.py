"""A barbell sleeve with plates, drawn by Cycles. Millimetres are true: 50 mm sleeve, 450 mm plate.
   python 3d/bar.py <shot> <out folder> [every nth frame] [scale %] [samples] [first] [last]"""
import bpy, json, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
S = 0.01  # 1 unit = 100 mm
C = bpy.context
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
font = bpy.data.fonts.load(HERE + '/inter800.ttf')
polys = json.load(open(HERE + '/mark.json'))

def mat(name, colour, rough, metal=0, bump=0, brushed=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colour, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 55; t.inputs['Detail'].default_value = 6
        c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], t.inputs['Vector'])
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .01
        l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    if brushed: b.inputs['Anisotropic'].default_value = brushed
    return m
def srgb(h): return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5))
RUBBER = mat('rubber', (.017, .019, .023), .38, 0, .1)
PAINT = mat('white', (.78, .8, .83), .5)
STEEL = mat('steel', (.62, .64, .67), .24, 1, .015, .6)
DARK = mat('dark', (.05, .055, .06), .35, 1, .02)
BLUE = mat('blue', srgb('#1470d8'), .34, 0, .05, 0, .4)
BLUEM = mat('blue mark', srgb('#1f8fff'), .3, 0, 0, 0, .5)

def lathe(name, profile, material, parent, seg=160):
    """profile: (x along the bar, radius) in mm, closed."""
    v, f = [], []
    k = len(profile)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v += [(x * S, r * S * math.cos(a), r * S * math.sin(a)) for x, r in profile]
    for i in range(seg):
        for j in range(k):
            a, b = i * k, ((i + 1) % seg) * k
            f.append((a + j, a + (j + 1) % k, b + (j + 1) % k, b + j))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); me.update()
    o = bpy.data.objects.new(name, me); C.collection.objects.link(o); o.parent = parent
    me.materials.append(material)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = .5
    for p in me.polygons: p.use_smooth = True
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    return o
def text(body, size, x, y, z, turn, material, parent, depth=.8):
    cu = bpy.data.curves.new(body, 'FONT'); cu.body = body; cu.font = font; cu.size = size * S * 1.38
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth * S; cu.bevel_depth = .15 * S; cu.bevel_resolution = 2
    o = bpy.data.objects.new(body, cu); C.collection.objects.link(o); o.parent = parent; cu.materials.append(material)
    # Lettering stands on the outer face, which looks along +x; `turn` runs clockwise from the top.
    o.rotation_mode = 'XYZ'
    from mathutils import Matrix
    face = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))
    o.matrix_local = Matrix.Translation((x * S, y * S, z * S)) @ (Matrix.Rotation(-turn, 3, 'X') @ face).to_4x4()
    return o
def ring(body, size, r, x, material, parent, centre=0, gap=1.0, flip=False):
    import fontTools.ttLib as T
    global _adv
    if '_adv' not in globals():
        ft = T.TTFont(HERE + '/inter800.ttf'); cm = ft.getBestCmap(); _adv = lambda c: ft['hmtx'][cm[ord(c)]][0] / ft['head'].unitsPerEm
    w = [_adv(c) * size * 1.38 * gap for c in body]; total = sum(w); at = -total / 2
    for c, d in zip(body, w):
        mid = at + d / 2; at += d
        if c == ' ': continue
        a = centre + (-mid if flip else mid) / r
        text(c, size, x, r * math.sin(a), r * math.cos(a), a + (math.pi if flip else 0), material, parent)
def emblem(size, x, material, parent, depth=1.0):
    cu = bpy.data.curves.new('mark', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth * S; cu.bevel_depth = .12 * S
    for p in polys:
        s = cu.splines.new('POLY'); s.points.add(len(p) - 1); s.use_cyclic_u = True
        for q, (a, b) in zip(s.points, p): q.co = ((a - 256) / 340 * size * S, -(b - 248) / 340 * size * S, 0, 1)
    o = bpy.data.objects.new('mark', cu); C.collection.objects.link(o); o.parent = parent; cu.materials.append(material)
    from mathutils import Matrix
    o.matrix_local = Matrix.Translation((x * S, 0, 0)) @ Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_4x4()
    return o
def empty(name):
    o = bpy.data.objects.new(name, None); C.collection.objects.link(o); return o

def plate(label, d, t, material, lettering=PAINT):
    """A plate whose inner face lies at x = 0 of its own empty."""
    p = empty('plate ' + label); R = d / 2; big = d > 300
    lip = 26 if big else 9; hub = 62 if big else 38
    dip = 9 if big else 3
    lathe('body', [(0, 26), (0, R - 5), (5, R), (t - 5, R), (t, R - 5), (t, R - lip), (t - dip, R - lip - dip * .8), (t - dip, hub + dip * .8), (t, hub), (t, 26)], material, p, 220)
    lathe('ring', [(-.2, 25.4), (-.2, 33), (t + .6, 33), (t + .6, 25.4)], STEEL, p, 120)
    face = t - dip
    if big:
        ring('COLOSSUS', 40, 140, face, lettering, p, 0, 1.12)
        ring(label + ' KG', 40, 140, face, lettering, p, math.pi, 1.1, True)
        lathe('line', [(t - 1, R - 11), (t - 1, R - 8), (t + .5, R - 8), (t + .5, R - 11)], BLUEM, p, 220)
    else:
        r = (R - lip + hub) / 2
        ring(label + ' KG', (R - lip - hub) * .55, r, face, lettering, p, 0, 1.1)
        ring('COLOSSUS', (R - lip - hub) * .42, r, face, lettering, p, math.pi, 1.15, True)
    return p, t

def world():
    bar = empty('bar')
    lathe('sleeve', [(-4, 0.01), (-4, 24.6), (404, 24.6), (408, 21), (408, 0.01)], STEEL, bar, 200)
    lathe('collar', [(-34, 14), (-34, 38), (-30, 41), (-6, 41), (-2, 38), (-2, 24)], STEEL, bar, 200)
    lathe('shaft', [(-6000, .01), (-6000, 14.2), (-34, 14.2), (-34, .01)], DARK, bar, 120)
    lathe('cap ring', [(407, 17.4), (407, 21), (409.4, 21), (409.4, 17.4)], STEEL, bar, 200)
    lathe('cap', [(406, .01), (406, 17.4), (408.6, 17.4), (408.6, .01)], DARK, bar, 200)
    emblem(24, 409.2, BLUEM, bar, .5)
    return bar

def area(name, loc, target, size, power, colour=(1, 1, 1), y=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.size = size; l.color = colour
    if y: l.shape = 'RECTANGLE'; l.size_y = y
    o = bpy.data.objects.new(name, l); C.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.collection.objects.link(cam); C.scene.camera = cam
cam.data.sensor_width = 36
def look(at, to, lens, focus=None, f=None, roll=0):
    cam.location = at; d = Vector(to) - Vector(at)
    q = d.to_track_quat('-Z', 'Y')
    from mathutils import Quaternion
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = q @ Quaternion((0, 0, 1), roll)
    cam.data.lens = lens; cam.data.dof.use_dof = f is not None
    if f: cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (Vector(focus or to) - Vector(at)).length
clamp = lambda v, a=0, b=1: min(max(v, a), b)
mix = lambda a, b, t: a + (b - a) * t
io = lambda t: (lambda t: 8 * t**4 if t < .5 else 1 - (-2 * t + 2)**4 / 2)(clamp(t))
soft = lambda t: (lambda t: t * t * (3 - 2 * t))(clamp(t))
v = lambda a, b, t: tuple(mix(x, y, t) for x, y in zip(a, b))
def slide(t, start, long=.55):
    """A plate pushed along the sleeve: quick, then it stops against its neighbour and gives a little."""
    k = clamp((t - start) / long); p = 1 - (1 - k) ** 2.4
    s = t - start - long * .86
    return p, (math.exp(-s * 16) * math.sin(s * 62) * 1.3 if s > 0 else 0)

def stage(key=1.0):
    area('top', (1.5, -1, 9), (1.5, 0, 0), 7, 620 * key, (.93, .96, 1), 2.2)
    area('rim', (-3, 7, 4), (1, 0, 0), 3, 900 * key, (.35, .62, 1), 6)
    area('front', (9, -7, 3), (1, 0, 0), 2, 330 * key, (1, .97, .93), 6)
    area('graze', (3.5, 5.5, 5), (0, 0, .5), 1.2, 260 * key, (.75, .87, 1), 5)
    area('low', (6, 2, -6), (1, 0, 0), 5, 60 * key, (.3, .55, 1))
    w = bpy.data.worlds.new('w'); C.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.004, .006, .01, 1)

def shot_open():
    """75 is on the bar. A blue 1.25 arrives."""
    stage(); world()
    a, ta = plate('25', 450, 55, RUBBER); b, tb = plate('2.5', 200, 19, RUBBER); c, tc = plate('1.25', 160, 15, BLUE)
    def at(t):
        p, k = slide(t, 1.55, .6)
        a.location.x = 0; b.location.x = (ta + 1) * S
        c.location.x = (ta + tb + 2 + mix(400, 0, p) + abs(k)) * S; c.rotation_euler.x = mix(-1.1, .32, p); a.rotation_euler.x = -.22 + k * .002; b.rotation_euler.x = .5
        g = soft(t / 3.6); 
        look(v((5.6, -2.6, 1.25), (6.9, -5.4, 1.75), g), v((.8, 1.12, .28), (1.25, 1.42, .12), g), mix(60, 50, g), (.75, -.6, .3), 1.4)
    return at, 3.6, (1920, 1080), False
def shot_load():
    """80 typed: 25 and 5 a side. On nothing, to stand beside the phone."""
    stage(1.05); world()
    a, ta = plate('25', 450, 55, RUBBER); b, tb = plate('5', 230, 26, BLUE)
    def at(t):
        p, k = slide(t, .15, .62); q, j = slide(t, .75, .55)
        a.location.x = (mix(520, 0, p) + abs(k)) * S; b.location.x = (ta + 1 + mix(520, 0, q) + abs(j)) * S
        a.rotation_euler.x = mix(-.8, -.1, p); b.rotation_euler.x = mix(-1.4, .15, q)
        a.scale = (1,) * 3 if p > .01 else (0,) * 3; b.scale = (1,) * 3 if q > .01 else (0,) * 3
        g = soft(t / 3.2)
        look(v((9.6, -9.4, 3.2), (10.4, -8.4, 2.9), g), (1.35, .05, -.05), 74)
    return at, 3.2, (1100, 1000), True
def shot_end():
    """All the way round to the end of the bar, where the mark sits."""
    stage(); world()
    area('cap', (9, -2.5, 3), (4, 0, 0), 1.6, 90, (1, 1, 1))
    a, ta = plate('25', 450, 55, RUBBER); a2, _ = plate('20', 450, 46, RUBBER); b, tb = plate('5', 230, 26, RUBBER); c, tc = plate('1.25', 160, 15, BLUE)
    a.location.x = 0; a2.location.x = 56 * S; b.location.x = 103 * S; c.location.x = 130 * S
    a.rotation_euler.x = -.1; a2.rotation_euler.x = .12; b.rotation_euler.x = -.3; c.rotation_euler.x = .2
    def at(t):
        g = io((t - .5) / 4.5); s = t / 5
        far = v((7.4, -6.4, 2.2), (8.8, 0, 0), g)
        look(v((7.0 + s * .3, -6.6, 2.1), (5.35, 0, 0), g), v((1.6, 1.15, .05), (4.09, 0, 0), io((t - .5) / 4.1)), mix(42, 70, g), (mix(1.7, 4.09, g), mix(-.7, 0, g), 0), mix(2.0, 4, g))
    return at, 5.2, (1920, 1080), False

def shot_panel():
    """Store panel: the bar runs out of the dark towards us, tall."""
    stage(1.1); world()
    a, ta = plate('25', 450, 55, RUBBER); b, tb = plate('2.5', 200, 19, RUBBER); c, tc = plate('1.25', 160, 15, BLUE)
    b.location.x = (ta + 1) * S; c.location.x = (ta + tb + 2) * S
    a.rotation_euler.x = -.2; b.rotation_euler.x = .5; c.rotation_euler.x = .25
    def at(t): look((9.2, -5.6, 2.6), (1.5, .0, 1.35), 62, (.9, -.6, 0), 3)
    return at, 1 / 60, (1290, 2796), False
def shot_social():
    stage(1.1); world()
    a, ta = plate('25', 450, 55, RUBBER); b, tb = plate('2.5', 200, 19, RUBBER); c, tc = plate('1.25', 160, 15, BLUE)
    b.location.x = (ta + 1) * S; c.location.x = (ta + tb + 2) * S
    a.rotation_euler.x = -.2; b.rotation_euler.x = .5; c.rotation_euler.x = .25
    def at(t): look((8.6, -7.2, 2.4), (1.6, -2.35, .0), 45, (.9, -.6, 0), 3)
    return at, 1 / 60, (1280, 640), False

if __name__ == '__main__':
    name, out = sys.argv[1:3]
    nth, scale, spp = (int(x) for x in (sys.argv[3:6] + ['1', '100', '64'][len(sys.argv[3:6]):]))
    at, long, (w, h), clear = globals()['shot_' + name]()
    s = C.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = float(os.environ.get('TH', '.06')); s.cycles.max_bounces = 4; s.cycles.diffuse_bounces = 1; s.cycles.glossy_bounces = 3; s.cycles.denoising_quality = os.environ.get('DQ', 'BALANCED'); s.cycles.denoising_prefilter = 'FAST'; s.cycles.adaptive_min_samples = 8; s.cycles.caustics_reflective = False; s.cycles.seed = 3
    r.use_persistent_data = True; r.resolution_x, r.resolution_y = w, h; r.resolution_percentage = scale; r.film_transparent = clear
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .3
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if clear else 'RGB'; r.image_settings.compression = 15
    os.makedirs(out, exist_ok=True)
    first = int(sys.argv[6]) if len(sys.argv) > 6 else 0; last = int(sys.argv[7]) if len(sys.argv) > 7 else round(long * 60)
    for i in range(first, last, nth):
        path = f'{out}/{i:04d}.png'
        if os.path.exists(path): continue
        at(i / 60); r.filepath = path; bpy.ops.render.render(write_still=True)
