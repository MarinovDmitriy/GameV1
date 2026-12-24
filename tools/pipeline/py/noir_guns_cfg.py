# What each uploaded gun becomes. Points are in the source file's own space (read off side views), see noir_gun.py.
import math, mathutils
V = mathutils.Vector
RED = (0.0, 0.0)
GUNS = {
 # Rattler (T1): Agram 2000 machine pistol, the ring under the barrel is its fore-grip
 'smg': dict(src='x/agram/scene.usdc', keep=r'^defaultMaterial(\.00[1-8]|\.010)?$', drop=r'\.00[23]$', C=(.38, .0075, .115), T=(-.127, .0075, .115), O=(.196, .0075, .03), scale=.75,
   parts={'mag': (r'defaultMaterial\.004', (.09, .0075, .02)), 'trigger': (r'defaultMaterial\.008', (.2, .0075, .06))}, empties={'eject': (.1, -.03, .12)}, grade=dict(gain=1.5, white=.4)),
 # Victoria (T4): heavy rifle with a grenade tube; name engraved on the receiver
 'victoria': dict(src='x/assaultrifle/source/枪.fbx', texdir='x/assaultrifle/textures', C=(4.5, 0, 3.114), T=(-4.81, 0, 3.114), O=(2.72, 0, 2.0), scale=.08,
   tex={'.': dict(base='BaseColor', rough='Roughness', metal='Metallic', nrm='Normal')}, dx=False,
   parts={'mag': (r'弹夹(白色)?', (1.5, 0, 1.9)), 'trigger': (r'扳机', (2.7, 0, 2.2))}, empties={'eject': (1.2, -.4, 2.65)}, size=2048, grade=dict(candy=(.98, .12), smin=.45, gain=.9, white=.34, glow='candy')),
 # Hexnail (T3 revolver, v0.31): the monster hunter's .666 with a Madonna in its grip; every nail in it has already been in somebody
 'hexnail': dict(src='x/hexrev/gun.glb', C=(200, 0, 52), T=(-481, 0, 52), O=(250, 2, -118), scale=.00036, parts={'cylinder': (r'drum_.*', (166.7, 4.2, 14.9)), 'hammer': (r'cock_.*', (290, 4, -30)), 'trigger': (r'trigger_.*', (250, 4, -90))},
   dec={'Sphere': .3}, gradeBy={'rosary': dict(gain=.55, white=.22, tint=(1, .55, .5))}, grade=dict(desat=.25, gain=.95, white=.42, tint=(1, .93, .86), ra=-.05)),
 # Requiem (T4): belt-fed M240 whose barrel became six organ pipes
 'organ': dict(src='x/m240/source/M240B_low.fbx', texdir='x/m240/textures', C=(4, 0, .78), T=(-4.86, 0, .78), O=(1.86, 0, .06), scale=.115, dx=True,
   tex={'^gun': dict(base='gun_Base', rough='gun_Rough', metal='gun_Metal', nrm='gun_Normal', ao='gun_Mixed'), '^bullet': dict(base='bullet_Base', rough='bullet_Rough', metal='bullet_Metal')},
   cut=[((-1.05, 0, 0), (1, 0, 0))], dec={'bullet': .16}, gradeBy={'bullet': dict(size=512, gain=.8, tint=(1, .8, .55))}, grade=dict(gain=1.2, white=.42), muzzle=(0, .62, .083), empties={'eject': (.4, .3, .6)}),
 # SAYONARA (T4, a pair): Leonel hand cannon
 'sayonara': dict(src='x/leonel/scene.usdc', C=(.32, 2, 2.2), T=(.32, -3.337, 2.2), O=(.32, 1.66, 1.2), scale=.068, 
   parts={'cylinder': (r'defaultMaterial\.005', (.32, .6, 1.95)), 'hammer': (r'defaultMaterial\.001', (.32, 2.05, 2.0)), 'trigger': (r'defaultMaterial\.002', (.32, 1.7, 1.35))},
   size=2048, grade=dict(candy=(.62, .95), smin=.3, gain=.75, white=.2, desat=.9, tint=(.93, .9, 1), glow='candy', glowk=.4)),
 # Cinderhail (T2): lever-action scattergun, embers behind its gills
 'cinder': dict(src='x/viper/source/Viper_Gun_LowPoly.fbx', texdir='x/viper/textures', C=(.3, 0, .069), T=(-.476, 0, .069), O=(.158, 0, .006), scale=.95,
   tex={'.': dict(base='BaseColor', rough='Roughness', metal='Metallic', nrm='Normal', emis='Emissive')},
   parts={'trigger': ('Trigger', (.155, 0, .025)), 'hammer': ('Flint', (.158, 0, .05))}, empties={'eject': (.06, -.02, .06)}, size=2048, grade=dict(gain=.8, white=.4, desat=.45, glow='emis')),
 # Longinus (T3): twin-rail rifle
 'rail': dict(src='x/peacemaker/source/scifi-gun_sketchfab.fbx', texdir='x/peacemaker/textures', keep=r'^(susturucu\.001|sayac\.001|nisangah\.001|Cube\.074|Cube\.063)$', C=(-.89, -3, .248), T=(-.89, 5.97, .248), O=(-.89, -1.38, -.14), scale=.092, dx=True,
   tex={'.': dict(base='Base_Base_color', rough='Base_Rough', metal='Base_Metal', nrm='Base_Normal', ao='Base_Mixed')}, dec={'Cube.074': .6}, size=2048, parts={'spear': (r'susturucu\.001', (-.89, 4.1, .248))}, grade=dict(gain=.62, white=.3, desat=.88, tint=(1, .93, .86), candy=(.0, .04), smin=.6, glow='candy')),
 # Monstrance (T3): the blood lamp
 'beam': dict(src='x/futsmg/source/model_u/model/model.FBX', texdir='x/futsmg/textures', C=(-.476, 0, 1.33), T=(-.476, 8.944, 1.33), O=(-.476, .78, .36), scale=.082,
   tex={'.': dict(base='basecolor', rough='roughness', metal='metallic', nrm='normal', emis='emissive', ao='_AO')}, cut=[((-.476, -.62, 0), (0, 1, 0))], dec={'.': .5}, size=2048, grade=dict(gain=1.0, white=.4, candy=(0, .999), smin=.5, glow='emis')),
 # Vesper (T2, new): MP5
 'vesper': dict(src='x/mp5/scene.usdc', C=(0, .2, .068), T=(0, -.326, .068), O=(0, -.007, -.008), scale=.93,
   parts={'mag': ('Mag_low_Maglow_0', (0, -.1, .03)), 'trigger': ('Trigger_low_low_0', (0, -.005, .005)), 'bolt': ('Bolt_low_low_0', (0, -.05, .086))}, empties={'eject': (-.02, -.05, .09)}, grade=dict(gain=1.4, white=.4)),
 # Absolver (T3, new): ACR with its owner's cross on the stock
 'absolver': dict(src='x/gun/source/083412fa5dba4c75a3bdc3bc77dd0ed5_u/Gun.obj', texdir='x/gun/textures', C=(0, 20, 2), T=(0, -43.77, 2), O=(0, 12.2, -3.7), scale=.0098,
   tex={'180': dict(base='Scope_Tex_A', rough='Scope_Tex_R', metal='Scope_Tex_M', ao='Scope_Tex_O', nrm='Map__8'), '183': dict(base='Gun_albedo', rough='Gun_rough', metal='Gun_metal', ao='Gun_occl', nrm='Map__9'), '184': dict(base='Grip_Tex_A', rough='Grip_Tex_R', metal='Grip_Tex_M', ao='Grip_Tex_O', nrm='Map__10')},
   size=2048, gradeBy={'180|184': dict(size=1024)}, grade=dict(gain=.55, white=.15, desat=.85, mmin=.35, rk=.8), empties={'eject': (-3, 3, 4)}),
 # Reaper (T3 blade): shaft up, blade forward. The arms of the dead climb it; the lowest ones are cut off where the living hands go
 'reaper': dict(src='x/scythe/scene.usdc', drop=r'Object_1[45]$', C=(.5, -.334, 2.13), T=(.5 - .8469, -.334 - .4364, 2.13 - .3039), U=(-.502, .462, .731), O=(.5 + .502 * .57, -.334 - .462 * .57, 2.13 - .731 * .57), scale=.27, blade=True, mirrorX=False,
   swap={'001': 'ivory', '011': 'iron', '012': 'iron'}, gradeBy={'003': dict(gain=1.5, white=.5, rough=.6, metal=.0), '005': dict(gain=.22, white=.2, rough=.42, metal=1.0, desat=1, size=512)}, grade={},
   cut=[((.5 - .502 * -.17, -.334 + .462 * -.17, 2.13 + .731 * -.17), (-.502, .462, .731), r'Object_(?!7|8|9)\d+$')], dec={r'Object_[0-9]$|Object_1\d$': .05}, decmin=4000, muzzle=(0, .5, .62), empties={}),
 'crossbow': dict(src='x/flintlock/scene.usdc', C=(0, 3, .1), T=(0, -7.3, .1), O=(0, 5.85, -.62), scale=.085, cut=[((0, 2.3, 0), (0, 1, 0))], dec={'Details': .5}, muzzle=(0, .47, .092), grade=dict(gain=.9, white=.4, desat=.35)),
 # long gun wrapped in hide: stock and lock for the crossbow and the censer
 'censer': dict(src='x/flintlock/scene.usdc', C=(0, 3, .1), T=(0, -7.3, .1), O=(0, 5.85, -.62), scale=.085, cut=[((0, .9, 0), (0, 1, 0))], dec={'Details': .5}, muzzle=(0, .5, .062), grade=dict(gain=1.0, white=.42, desat=.35)),
 # ---- v0.28: every gun of the collection that had been lying idle
 # The Midwife (T1): MP40 with an eye in its receiver. The magazine lies beside the gun in the file
 'midwife': dict(src='x/mp40/scene.usdc', drop=r'^bullet', C=(-.002, .1, .0795), T=(-.002, -.162, .0795), O=(-.002, .107, .045), scale=1.85, place=[(r'^Mag_MP40', (.0445, -.044, .005), (-.0445, .044, .005), (0, 0, 1), (-.002, -.017, .063), (-.002, -.013, -.062), (1, 0, 0))],
   parts={'mag': (r'Mag_MP40.*', (-.002, -.017, .04)), 'trigger': (r'trigger_MP40.*', (-.002, .107, .052)), 'bolt': (r'Bolt_MP40.*', (-.002, 0, .08))}, empties={'eject': (-.02, .09, .085)}, grade=dict(gain=1.3, white=.4)),
 # Black Sunday (T1): the drum gun
 'sunday': dict(src='x/thompson/source/Thompson Sub Machine Gun.glb', C=(0, .1, .217), T=(0, -.5, .217), O=(0, .012, .148), scale=.82, empties={'eject': (-.03, .02, .22)}, size=2048, grade=dict(gain=.95, white=.4, desat=.35)),
 # Widowmaker (T2): AR carbine
 'widow': dict(src='x/m4a1/source/Copilot3D-ad85c90b-3215-4133-bd33-4321b3f4bd96.glb', C=(-.1, 0, .063), T=(.5, 0, .063), O=(-.185, 0, -.005), scale=.85, dec={'.': .2}, empties={'eject': (-.11, -.03, .07)}, size=2048, grade=dict(gain=1.5, white=.4)),
 # Locust (T2): G32
 'locust': dict(src='x/g32/scene.usdc', drop=r'Glass|Sight', C=(0, .1, .246), T=(0, -.39, .246), O=(0, .03, .185), scale=.8,
   parts={'mag': (r'AmmoCartridgeModel.*', (0, .12, .12)), 'trigger': (r'GunTriggerModel.*', (0, .03, .198))}, empties={'eject': (-.03, .05, .26)}, grade=dict(gain=.55, white=.2, desat=.8, candy=(0, .16), smin=.45)),
 # The Butcher (T2): pump gun with a chainsaw bolted to its side
 'butcher': dict(src='x/shotgun/source/Shotgun.fbx', texdir='x/shotgun/textures', C=(-.01, 0, .0203), T=(.0552, 0, .0203), O=(-.0165, 0, .0143), scale=7.4,
   tex={n: dict(base='_%s_BaseColor' % f, metal='_%s_Metallic' % f) for n, f in (('PearlBrass', 'ShotgunMetal'), ('StockAndPump', 'ShotgunStockAndPump'), ('GasBracket', 'Brackets'), ('Hopper', 'Hopper'), ('Gearbox', 'Gearbox'), ('BrushedMetal', 'BrushedMetal'), ('ChainsawBody', 'ChainsawPlastic'), ('ChainsawGrip', 'ChainsawGrip'), ('BottleNeck', 'Regulator'), ('BottleBody', 'Bottle'), ('BottleGauge', 'Gauge'), ('MetalBrackets', 'Brackets'))},
   empties={'eject': (-.004, -.002, .02)}, grade=dict(gain=.75, white=.32, desat=.5, rough=.42, candy=(0, .14), smin=.62), gradeBy={'Stock': dict(candy=(0, 0), gain=.6), 'Hopper|ChainsawBody': dict(candy=(0, 0), desat=.93, gain=.34, white=.2, rough=.55, tint=(1, .42, .36))}),
 # Martyr (T3): carved flintlock musket, a scan
 'martyr': dict(src='x/musket/source/12858_low_u/12858_low.obj', texdir='x/musket/textures', C=(5, 0, -60), T=(5, 0, 552), U=(0, -1, 0), O=(-2, 28, -117), scale=.00082, dec={'.': .22}, tex={'.': dict(base='12858_low')},
   size=2048, grade=dict(gain=2.2, white=.42, desat=.15, rough=.45, metal=.35)),
 # Pallbearer (T3): belt-fed heavy
 'pallbearer': dict(src='x/vxr/scene.usdc', C=(0, 0, .035), T=(.5, 0, .035), O=(-.195, 0, -.045), scale=.95, empties={'eject': (-.05, -.04, .03)}, size=2048, grade=dict(gain=1.5, white=.4, desat=.85)),
 # Gravedigger (T3): Rhino bullpup, a spade for a bayonet
 'digger': dict(src='x/rhino/scene.usdc', C=(0, .2, .049), T=(0, .54, .049), O=(0, .062, .025), scale=.82, dec={'.': .34}, parts={'trigger': (r'Trigger.*', (0, .06, .05)), 'bolt': (r'Bolt_Handle.*', (0, .2, .05)), 'mag': (r'Mag_.*', (0, 0, .1))},
   empties={'eject': (-.04, .2, .05)}, grade=dict(gain=1.4, white=.38, desat=.92)),
 # Auto-da-Fe (T3): tactical drum rifle with a stake burning at the muzzle
 'autodafe': dict(src='x/tommy/source/Tommy_u/Tommy.obj', texdir='x/tommy/textures', C=(0, 0, 35), T=(0, -126, 35), O=(0, 12, 19), scale=.003,
   tex={'35': dict(base='^2d', rough='2_Rough', metal='2_Metal', nrm='2_Normal', ao='2_Mixed'), '36': dict(base='^1d', rough='1_1_png_R', metal='^1_Metal', nrm='^1_Normal', ao='^1_Mixed'), '37': dict(base='37_Base', rough='37_Rough', metal='37_Metal', nrm='37_Normal', ao='37_Mixed'), '38': dict(base='^5\\.', nrm='5_n')},
   empties={'eject': (-7, 10, 35)}, grade=dict(gain=.9, white=.3, desat=.8, mmin=.3)),
 # Stormcrow (T3): slab-sided pulse rifle, given a body and feathers
 'stormcrow': dict(src='x/m254/source/sci fi m254 gun - high poly_u/sci fi m254 gun - high poly.obj', C=(0, -.858, 7.02), T=(-9.3, -.858, 7.02), O=(2.2, -.858, 4.95), scale=.045, wide=1.75, dec={'.': .55}, swap={'blinn1': 'gunmetal', 'blinn2': 'iron'}, empties={'eject': (1, -.4, 6.5)}, grade={}),
 # Doomsday (T4): the siege launcher
 'doomsday': dict(src='x/rocket/source/Rockets_Gun_UV_08.zip_u/Rockets_Gun_UV_08.obj', texdir='x/rocket/textures', C=(-31, 0, 110), T=(-31, -358, 110), O=(-31, 50, 58), scale=.001, dec={'.': .35}, tex={'.': dict(base='07_Diffus')}, size=2048,
   empties={'eject': (0, 20, 100)}, grade=dict(gain=.8, white=.3, desat=.75, rough=.4, metal=.85)),
}

def named(bpy, name):
    """material the game replaces by name; a colour of its own, or the packer takes them all for one"""
    m = bpy.data.materials.get(name)
    if not m: m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (len(bpy.data.materials) / 64, .5, .5, 1)
    return m

class Kit:
    """little modelling kit in gun space (metres, +Y forward)"""
    def __init__(s, bpy, body, G, cfg): s.bpy, s.body, s.G, s.cfg, s.mats = bpy, body, G, cfg, {}
    def mat(s, name):
        if name not in s.mats: s.mats[name] = named(s.bpy, name)
        return s.mats[name]
    def _fin(s, mat, bevel=0, smooth=True):
        o = s.bpy.context.object; o.data.materials.clear(); o.data.materials.append(s.mat(mat))
        s.bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if bevel: m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 2; m.limit_method = 'ANGLE'; s.bpy.ops.object.modifier_apply(modifier='b')
        if smooth: s.bpy.ops.object.shade_auto_smooth(angle=math.radians(38)) if False else s.bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
        return o
    def tube(s, mat, p, q, r, r2=None, seg=20, bevel=0):
        p, q = V(p), V(q); d = q - p
        s.bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(p + q) / 2, rotation=d.to_track_quat('Z', 'X').to_euler()); return s._fin(mat, bevel)
    def pipe(s, mat, p, q, r, wall=.2, seg=20):   # hollow tube with an open mouth at q
        p, q = V(p), V(q); d = q - p; L = d.length; prof = [(0, 0), (r, 0), (r, L), (r * (1 - wall), L), (r * (1 - wall), L * .72), (0, L * .72)]
        vs, fs = [], []; n = len(prof)
        for i in range(seg):
            a = i / seg * math.tau
            vs += [(x * math.cos(a), x * math.sin(a), z) for x, z in prof]
        for i in range(seg):
            j = (i + 1) % seg
            fs += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
        return s.mesh(mat, vs, fs, (p, d.to_track_quat('Z', 'X')))
    def mesh(s, mat, vs, fs, at=None, bevel=0):
        me = s.bpy.data.meshes.new('m'); me.from_pydata(vs, [], fs); o = s.bpy.data.objects.new('m', me); s.bpy.context.scene.collection.objects.link(o)
        if at: o.location = at[0]; o.rotation_euler = at[1].to_euler()
        s.bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); s.bpy.context.view_layer.objects.active = o
        s.bpy.ops.object.mode_set(mode='EDIT'); s.bpy.ops.mesh.select_all(action='SELECT'); s.bpy.ops.mesh.remove_doubles(threshold=1e-6); s.bpy.ops.mesh.normals_make_consistent(inside=False); s.bpy.ops.object.mode_set(mode='OBJECT')
        return s._fin(mat, bevel)
    def box(s, mat, lo, hi, bevel=.0012):
        lo, hi = V(lo), V(hi); s.bpy.ops.mesh.primitive_cube_add(size=1, location=(lo + hi) / 2); s.bpy.context.object.scale = hi - lo; return s._fin(mat, bevel)
    def torus(s, mat, c, R, r, seg=28, ax='Y'):
        s.bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=8, location=c, rotation={'Y': (math.pi / 2, 0, 0), 'X': (0, math.pi / 2, 0), 'Z': (0, 0, 0)}[ax]); return s._fin(mat)
    def side_x(s, y, z, side):   # outermost surface of the body on this flank
        ok, loc, n, i = s.body.ray_cast(V((side * 1, y, z)), V((-side, 0, 0))); return loc.x if ok else None
    def flat(s, y0, y1, z0, z1, length, height, side):
        """centre of the flattest patch of a flank that can carry a line of letters"""
        best = None; ny, nz = 12, 8
        for iy in range(ny + 1):
            for iz in range(nz + 1):
                y = y0 + (y1 - y0) * iy / ny; z = z0 + (z1 - z0) * iz / nz
                xs = [s.side_x(y + length * (a / 14 - .5), z + height * (b / 3 - .5), side) for a in range(15) for b in range(4)]
                if None in xs: continue
                r = max(xs) - min(xs)
                if best is None or r < best[0] - 1e-5: best = (r, y, z)
        print('TEXT flat', side, [round(v, 4) for v in best]); return best
    def sweep(s, mat, pts, rad, flat=1.0, seg=10):
        """tube through points with a radius each; `flat` squashes it vertically"""
        pts = [V(p) for p in pts]; vs, fs = [], []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); up = V((0, 0, 1)) if abs(d.z) < .95 else V((1, 0, 0)); a = d.cross(up).normalized(); b = a.cross(d)
            vs += [p + a * math.cos(t) * rad[i] + b * math.sin(t) * rad[i] * flat for t in (k / seg * math.tau for k in range(seg))]
        for i in range(len(pts) - 1): fs += [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for k in range(seg)]
        fs += [tuple(range(seg)), tuple(range((len(pts) - 1) * seg, len(pts) * seg))]; return s.mesh(mat, vs, fs)
    def curve(s, *pts, n=14):
        """Catmull-Rom through the points"""
        P = [V(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
        for i in range(1, len(P) - 2):
            for k in range(n):
                t = k / n; a, b, c, d = P[i - 1:i + 3]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        return out + [P[-2]]
    def claw(s, mat, *pts, r=.004, flat=1.0):
        q = s.curve(*pts); return s.sweep(mat, q, [r * (1 - (i / (len(q) - 1)) ** 1.6) + .0002 for i in range(len(q))], flat)
    def text(s, mat, body, y, z, length, height, side, depth=.0016, sink=.0004, font='/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'):
        cu = s.bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.font = s.bpy.data.fonts.load(font, check_existing=True); cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth / 2; cu.bevel_depth = .0003; cu.resolution_u = 5
        o = s.bpy.data.objects.new('t', cu); s.bpy.context.scene.collection.objects.link(o); s.bpy.context.view_layer.update()
        w, h = o.dimensions.x, o.dimensions.y; o.scale = (length / w, height / h, 1)
        xs = [x for x in (s.side_x(y + d * length * .48, z, side) for d in (-1, -.5, 0, .5, 1)) if x is not None]; x = (max(xs) if side > 0 else min(xs))
        # local x runs to the viewer's right: toward the stock on the left flank, toward the muzzle on the right one
        o.matrix_world = mathutils.Matrix(((0, 0, side, x + side * (depth / 2 - sink)), (side, 0, 0, y), (0, 1, 0, z), (0, 0, 0, 1))) @ mathutils.Matrix.Diagonal((*o.scale, 1))
        s.bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); s.bpy.context.view_layer.objects.active = o; s.bpy.ops.object.convert(target='MESH'); print('TEXT', body, side, 'x', round(x, 4), [round(q, 4) for q in xs])
        o = s.bpy.context.object; o.data.materials.clear(); o.data.materials.append(s.mat(mat)); s.bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def extra_rail(k):
    """four thorned iron crowns round the muzzle: they light up one after another as it charges"""
    out = {}
    for i, y in enumerate((.53, .57, .61, .65)):
        c = V((0, y, .036)); R = .029 - i * .001
        obs = [k.torus('iron', c, R, .0032), k.torus('holy', c + V((0, .0002, 0)), R - .0034, .0012, 24)]
        for j in range(8):
            a = (j + (i % 2) * .5) / 8 * math.tau; n = V((math.cos(a), 0, math.sin(a))); t = V((-n.z, 0, n.x))
            obs.append(k.claw('iron', c + n * R, c + n * (R + .008) + t * .003, c + n * (R + .013) + t * .009 + V((0, -.004, 0)), r=.0026))
        out[f'ring{i}'] = (obs, c)
    # Longinus: the ribs it went between are still on it. A cage of them closes over the fore-end, hung from a spine along the rail
    txt = .235; b = engrave(k, 'LONGINUS', txt - .004, txt + .004, .0, .05, .10, .012, 'oldgold'); prev = None
    for i in range(12):
        y = .150 + i * .0265; ok, loc, _, _ = k.body.ray_cast(V((0, y, .5)), V((0, 0, -1)))
        if not ok: prev = None; continue
        c = V((0, y, loc.z + .0035)); b += vertebra(k, c, (0, 1, 0), (0, 0, 1), .0062, .9)
        if prev and (c - prev).length < .04: b.append(k.sweep('flesh', [prev, (prev + c) / 2 - V((0, 0, .001)), c], [.0040, .0028, .0040], seg=7))
        prev = c
        if i % 2: continue
        for sd in (-1, 1):
            q = [c + V((sd * .004, 0, 0))]
            for j in range(9 if abs(y - txt) > .062 else 3):
                z = c.z - .004 - j * .0088; x = k.side_x(y - j * .0022, z, sd)
                if x is None: break
                q.append(V((x + sd * (.0026 + .003 * math.sin(math.pi * j / 9)), y - j * .0022, z)))
            if len(q) > 3: q = k.curve(*q, n=3); b.append(k.sweep('ivory', q, [.0033 * (1 - .75 * (m / (len(q) - 1)) ** 2) for m in range(len(q))], .75, 7))
    out['body'] = b
    return out

def extra_reaper(k):
    """cloth over the stumps, leather where the hands lie, iron ferrules; tip/base/edge markers for the blade trail"""
    P = [v.co for v in k.body.data.vertices]; tip = max(P, key=lambda p: p.y); print('TIP', [round(x, 3) for x in tip], 'zmin', round(min(p.z for p in P), 3), 'zmax', round(max(p.z for p in P), 3))
    k.cfg['tip'] = tip; b = []
    for i in range(9): b.append(k.torus('cloth', (0, 0, .096 + i * .006), .0165 + .0035 * math.sin(i * 1.9), .0062, 18, 'Z'))
    for i in range(30): z = -.30 + i * .0125; b.append(k.torus('leather', (0, 0, z), .0098, .0068, 14, 'Z'))
    for z in (-.33, .082): b.append(k.tube('iron', (0, 0, z - .012), (0, 0, z + .012), .0175, seg=16, bevel=.002))
    b.append(k.claw('iron', (0, 0, -.34), (0, 0, -.39), (0, 0, -.45), r=.0145))
    return {'body': b}

def extra_censer(k):
    """blackened thurible with a storm inside, hung from a gallows over the barrel; two iron horns spark at the muzzle"""
    b = []
    b.append(k.sweep('iron', k.curve((0, .115, .075), (0, .15, .15), (0, .235, .19), (0, .30, .178)), [.006] * 43, 1)); b.append(k.torus('iron', (0, .30, .17), .008, .0022, 16, 'X'))
    b.append(k.tube('iron', (0, .395, .062), (0, .43, .062), .02, .024, seg=20, bevel=.0015))
    for sd in (-1, 1): b.append(k.claw('iron', (sd * .02, .41, .066), (sd * .05, .43, .08), (sd * .052, .485, .098), (sd * .022, .535, .092), r=.0065))
    P = V((0, .30, .162)); y, z = .30, .118; w = []
    for i in range(5): w.append(k.torus('iron', (0, y, .157 - i * .0065), .0036, .0011, 12, 'X' if i % 2 else 'Y'))
    w += [k.tube('brass', (0, y, z + .012), (0, y, z + .024), .017, .004, seg=8, bevel=.0008), k.tube('brass', (0, y, z - .024), (0, y, z - .014), .012, .02, seg=16, bevel=.0008), k.torus('brass', (0, y, z + .011), .0185, .0022, 24, 'Z'), k.torus('brass', (0, y, z - .013), .0195, .0022, 24, 'Z')]
    for i in range(8):
        a = i / 8 * math.tau; n = V((math.cos(a), math.sin(a), 0)); o = V((0, y, z)); w.append(k.sweep('iron', [o + n * .0185 + V((0, 0, -.013)), o + n * .0215, o + n * .0175 + V((0, 0, .011))], [.0014] * 3, seg=6))
        w.append(k.claw('iron', o + n * .019 + V((0, 0, .012)), o + n * .024 + V((0, 0, .02)), o + n * .02 + V((0, 0, .03)), r=.0016))
    w.append(k.claw('iron', (0, y, z - .022), (0, y, z - .032), (0, y, z - .046), r=.004))
    k.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.0135, location=(0, y, z)); st = k._fin('storm')
    return {'body': b, 'swing': (w, P), 'pilot': ([st], (0, y, z))}

def extra_crossbow(k):
    """black recurve prod lashed to the musket's stock, bone nocks, a barbed bolt"""
    z = .082; b = [k.box('iron', (-.007, .10, .068), (.007, .335, z - .004), .0015), k.box('iron', (-.024, .285, .046), (.024, .34, .1), .006)]
    for y in (.298, .328): b.append(k.torus('leather', (0, y, .06), .029, .004, 20))
    for sd in (-1, 1):
        q = k.curve((0, .318, z), (sd * .07, .322, z + .002), (sd * .15, .296, z + .004), (sd * .205, .268, z + .004), (sd * .235, .285, z + .003)); n = len(q)
        b.append(k.sweep('iron', q, [.0125 - .0065 * i / (n - 1) for i in range(n)], .62, 12)); b.append(k.sweep('edge', [p + V((0, .009 - .004 * i / n, 0)) for i, p in enumerate(q[3:-6])], [.0022] * (n - 9), 1.6, 6))
        b.append(k.claw('ivory', (sd * .228, .275, z), (sd * .243, .292, z), (sd * .25, .312, z + .002), r=.0065))
        for t in (.12, .2): b.append(k.torus('leather', (sd * t, .318 - (.018 if t > .15 else .006), z + .003), .0112, .0024, 14, 'X'))
        b.append(k.claw('iron', (sd * .02, .335, .06), (sd * .03, .365, .055), (sd * .012, .39, .06), r=.005))
    T = .276; s = [k.sweep('rope', [(sd * .236, T, z + .003), (0, .125, z + .006)], [.0017, .0017], seg=6) for sd in (-1, 1)]; s.append(k.tube('leather', (-.012, .127, z + .006), (.012, .127, z + .006), .0026, seg=8))
    zq = z + .009; q = [k.tube('walnut', (0, .13, zq), (0, .43, zq), .0042, seg=10), k.tube('iron', (0, .425, zq), (0, .44, zq), .0056, seg=10)]
    q.append(k.mesh('edge', [(0, .48, zq), (.0125, .437, zq), (.004, .444, zq), (0, .44, zq + .0035), (-.004, .444, zq), (-.0125, .437, zq), (0, .44, zq - .0035)], [(0, 1, 2, 3), (0, 3, 4, 5), (0, 2, 1, 6)[::-1], (0, 6, 5, 4)]))
    for i in range(3):
        a = i / 3 * math.tau + math.pi / 2; n = V((math.cos(a), 0, math.sin(a))); o = V((0, 0, zq)); q.append(k.mesh('cloth', [o + V((0, .14, 0)) + n * .003, o + V((0, .185, 0)) + n * .003, o + V((0, .168, 0)) + n * .015, o + V((0, .142, 0)) + n * .017], [(0, 1, 2, 3)]))
    return {'body': b, 'string': (s, (0, T, 0)), 'quarrel': (q, (0, 0, 0))}

def extra_organ(k):
    """six organ pipes on a spindle, bound by thorned iron, a rose of lancets behind them"""
    ax, y0, y1, r = V((0, 0, .083)), .335, .62, .024
    rot = []
    for i in range(6):
        a = i / 6 * math.tau; c = V((math.cos(a) * r, 0, .083 + math.sin(a) * r)); L = y1 - (.0 if i % 2 else .022)
        rot.append(k.pipe('gunmetal', c + V((0, y0, 0)), c + V((0, L, 0)), .0098, .28, 18))
        rot.append(k.tube('brass', c + V((0, L - .012, 0)), c + V((0, L - .005, 0)), .0108, seg=18, bevel=.0008))
        # the mouth of the pipe: a dark lip and an ember slit facing outward
        n = V((math.cos(a), 0, math.sin(a))); m = c + n * .0088; t = V((-n.z, 0, n.x))
        for y, w, mt in ((.40, .0052, 'ember'), (.47, .0045, 'ember'), (.54, .004, 'ember')):
            q = m + V((0, y, 0)); vs = [q - t * w - V((0, .011, 0)), q + t * w - V((0, .011, 0)), q + t * w + V((0, .006, 0)), q + V((0, .016, 0)), q - t * w + V((0, .006, 0))]; vs = [v + n * .0008 for v in vs]
            rot.append(k.mesh(mt, vs, [(0, 1, 2, 3, 4)]))
    for y in (.352, .445, .515, .588):
        rot.append(k.tube('iron', ax + V((0, y - .005, 0)), ax + V((0, y + .005, 0)), .0305 if y < .58 else .029, seg=24, bevel=.0014))
        for i in range(12):
            a = (i + .5) / 12 * math.tau; n = V((math.cos(a), 0, math.sin(a))); rot.append(k.tube('iron', ax + V((0, y, 0)) + n * .029, ax + V((0, y - .006, 0)) + n * .0385, .0024, .0002, seg=6))
    rot.append(k.tube('steel', ax + V((0, y0, 0)), ax + V((0, y1 - .02, 0)), .008, seg=14))
    bd = [k.tube('iron', (0, .315, .083), (0, .342, .083), .037, .034, seg=28, bevel=.002), k.torus('brass', (0, .342, .083), .0335, .0024)]
    # shroud: two gothic ribs from the receiver to the front ring, so the pipes do not hang in the air
    for a in (math.radians(35), math.radians(145), math.radians(270)):
        n = V((math.cos(a), 0, math.sin(a)))
        bd.append(k.tube('iron', ax + n * .043 + V((0, .325, 0)), ax + n * .043 + V((0, .50, 0)), .0036, seg=10)); bd.append(k.tube('iron', ax + n * .034 + V((0, .318, 0)), ax + n * .045 + V((0, .33, 0)), .005, seg=10))
    bd.append(k.torus('iron', (0, .5, .083), .043, .0036))
    bd.append(k.box('iron', (-.014, .30, .02), (.014, .43, .036), .003))   # fore-end the left palm holds
    for y in (.33, .365, .40): bd.append(k.box('leather', (-.0155, y - .012, .0185), (.0155, y + .012, .037), .003))
    return {'rotor': (rot, ax), 'body': bd}

# ---------------------------------------------------------------- the two signature guns (v0.24): flowers, wings, a blade, a bell
def frame(n, up=(0, 0, 1)):
    n = V(n).normalized(); a = V(up); a = (a - n * a.dot(n)).normalized(); return n, a.cross(n), a     # normal, right, up
def patch(k, mat, fn, nu=6, nv=7, thick=0):
    """surface fn(u in -1..1, v in 0..1) -> point, double-sided by a hair of thickness"""
    vs = [fn(i / nu * 2 - 1, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1
    fs = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
    o = k.mesh(mat, vs, fs); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick or .0005; m.offset = 0; k.bpy.context.view_layer.objects.active = o; k.bpy.ops.object.modifier_apply(modifier='s'); return o

def rose(k, c, n, R, mat='petal', up=(0, 0, 1)):
    """a full-blown rose: petals stand in the heart and lie open at the rim"""
    n, a, b = frame(n, up); c = V(c); out = []
    for l, (cnt, tilt, L) in enumerate(((3, .10, .50), (4, .34, .62), (5, .68, .78), (6, 1.05, .98))):
        for i in range(cnt):
            t0 = (i + l * .43) / cnt * math.tau; d = a * math.cos(t0) + b * math.sin(t0); s = a * -math.sin(t0) + b * math.cos(t0); r0 = R * (.05 + .07 * l)
            def fn(u, v, d=d, s=s, r0=r0, tilt=tilt, L=L):
                # the petal leaves the heart upright, bends out to its tilt and rolls its lip over
                p = c + d * r0; N = 6; q = v * N; k_ = 0
                while k_ < q: st = min(1, q - k_) / N; g = tilt * (.35 + 1.0 * k_ / N) + (.9 * max(0, k_ / N - .7) / .3 if l > 1 else 0); p = p + (d * math.sin(g) + n * math.cos(g)) * (R * L * st); k_ += 1
                w = R * L * .62 * math.sin(math.pi * (.16 + .62 * v)) ; return p + s * (u * w) + n * (u * u * w * (.10 if l > 1 else .0)) - d * (u * u * w * (.55 if l < 2 else .28))
            out.append(patch(k, mat, fn, 4, 6))
    return out
def leaf(k, p, d, n, L, mat='iron'):
    n, a, _ = frame(n, d); d = V(d).normalized(); p = V(p)
    return patch(k, mat, lambda u, v: p + d * (L * v) + a * (u * L * .27 * math.sin(math.pi * min(1, .06 + .94 * v)) ** .8) + n * (L * (.10 * u * u + .14 * math.sin(math.pi * v))), 4, 6)
def thorny(k, mat, pts, r, seed=0, every=5):
    """a rose stem: thins toward its end, thorns turn round it"""
    q = k.curve(*pts, n=9); n = len(q); o = [k.sweep(mat, q, [r * (1 - .45 * i / n) for i in range(n)], seg=7)]
    for i in range(3, n - 2, every):
        d = (q[i + 1] - q[i - 1]).normalized(); e = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((1, 0, 0))).normalized(); a = (i * 2.4 + seed); m = e * math.cos(a) + d.cross(e) * math.sin(a)
        o.append(k.claw(mat, q[i] + m * r * .5, q[i] + m * r * 2.0 - d * r * .4, q[i] + m * r * 3.0 - d * r * 1.7, r=r * .8))
    return o

def living_eye(k, sd, y, z, R):
    """the socket of a live eye on a flank. The ball itself is drawn by src/combat/vmEye.js at the empty `eye`; both lids hinge on the
    corners (rotation about the long axis of the gun), modelled CLOSED. `tear` hangs from the lower lid, modelled full length"""
    import random; Rn = random.Random(5); b = []; n = V((sd * math.cos(.30), 0, math.sin(.30))); up = V((-sd * math.sin(.30), 0, math.cos(.30))); ax = V((0, 1, 0))
    xs = k.side_x(y, z, sd); c = V((xs, y, z)) - n * R * .42; parts = {'eye': ([k.tube('flesh', c - n * R * .5, c - n * R * .45, .001, seg=6)], c)}
    def on(f, r, s=0.0): return c + (n * math.cos(f) + up * math.sin(f)) * r * math.sqrt(max(0, 1 - s * s)) + ax * (r * s)
    # flesh swollen round the ball, an iron hoop biting into it, hooks that hold it open
    ring = lambda r, d: [c + n * d + (ax * math.cos(t) * 1.10 + up * math.sin(t)) * r for t in (i / 40 * math.tau for i in range(41))]
    b.append(k.sweep('flesh', ring(R * 1.13, R * .40), [R * (.27 + .055 * math.sin(i * 2.7) + .04 * math.sin(i * 5.1)) for i in range(40)] + [R * .27], seg=10))
    b.append(k.sweep('flesh', ring(R * 1.36, R * .34), [R * (.17 + .05 * math.sin(i * 1.9 + 1)) for i in range(40)] + [R * .20], seg=8))
    b.append(k.sweep('iron', ring(R * 1.27, R * .52), [R * .075] * 41, seg=8))
    for i in range(10):
        t = (i + .5) / 10 * math.tau; d = ax * math.cos(t) * 1.08 + up * math.sin(t); b.append(k.claw('iron', c + d * R * 1.62 + n * R * .30, c + d * R * 1.44 + n * R * .86, c + d * R * 1.13 + n * R * .66, r=R * .085))
    # roots: it has been growing into the gun for years
    for i in range(15):
        t = i / 15 * math.tau + Rn.uniform(-.12, .12); L = R * (Rn.uniform(1.6, 3.6) if math.cos(t) < .35 else .55); q = []; bend = Rn.uniform(-.7, .7)
        for j in range(9):
            u = j / 8; w = t + bend * u + .16 * math.sin(j * 1.7 + i); py = y + math.cos(w) * (R * 1.2 + L * u); pz = z + math.sin(w) * (R * 1.2 + L * u * .72); x = k.side_x(py, pz, sd)
            if x is None or abs(x) < .008: break
            if q and abs(x - q[-1].x) > .0065: break
            q.append(V((x + sd * .0004, py, pz)))
        if len(q) > 3: b.append(k.sweep('flesh', q, [R * .115 * (1 - .9 * j / (len(q) - 1)) + .0003 for j in range(len(q))], .8, 7))
    # lids
    for nm, sg in (('lidu', 1), ('lidd', -1)):
        def lid(u, v, sg=sg): f = sg * (v * 1.75 - .02); wr = 1 + .022 * math.sin(v * 17) * v; return on(f, R * 1.075 * wr, u * .995)
        o = [patch(k, 'flesh', lid, 16, 10, R * .09)]
        o.append(k.sweep('flesh', [on(sg * .035, R * 1.10, -.985 + 1.97 * i / 24) for i in range(25)], [R * (.045 + .05 * math.sin(math.pi * i / 24)) for i in range(25)], seg=8))
        for i in range(9 if sg > 0 else 6):   # lashes are thorns
            s_ = -.74 + 1.48 * i / (8 if sg > 0 else 5); r0 = on(sg * .06, R * 1.12, s_); o.append(k.claw('iron', r0, on(sg * .02, R * 1.34, s_ * 1.05), on(sg * .20, R * (1.60 if sg > 0 else 1.42), s_ * 1.12), r=R * .042))
        parts[nm] = (o, c)
    # what it cries
    q = []
    for j in range(12):
        pz = z - R * 1.02 - j * .0036; py = y - R * .28 - .0011 * math.sin(j * .9); x = k.side_x(py, pz, sd)
        if x is None: break
        q.append(V((x + sd * (.0008 + R * .34 * max(0, 1 - j / 3)), py, pz)))
    if len(q) > 3: parts['tear'] = ([k.sweep('blood', q, [.0013 + .0004 * math.sin(j) for j in range(len(q) - 1)] + [.0023], .8, 8)], q[0])
    return b, parts

def extra_victoria(k):
    """Victoria. The angel lost its wings and kept its eye (v0.31): it is sunk in both cheeks of the receiver, alive (vmEye.js); eight rubies in the crown count the rounds to VERDICT,
    a thorned rose climbs the barrel"""
    b, out = [], {}
    for sd in (-1, 1):
        _, y, z = k.flat(.076, .16, .045, .078, .112, .017, sd); b.append(k.text('goldText', 'VICTORIA', y, z, .112, .017, sd))
        eb, parts = living_eye(k, sd, -.028, .069, .0235); b += eb; i = 0 if sd < 0 else 1
        for n, v in parts.items(): out[f'{n}{i}'] = v
    # a spine has grown through the top cover: vertebrae with split processes, sinew between them
    prev = None
    for i in range(11):
        y = -.004 + i * .0135; ok, loc, _, _ = k.body.ray_cast(V((0, y, .4)), V((0, 0, -1)))
        if not ok or not .085 < loc.z < .125: prev = None; continue
        c = V((0, y, loc.z + .0016)); q = 1 - abs(i - 4.5) / 9; b.append(k.sweep('ivory', [c + V((0, -.0052, 0)), c + V((0, -.003, .0008)), c + V((0, .003, .0008)), c + V((0, .0050, 0))], [.0040 * q, .0058 * q, .0058 * q, .0042 * q], .72, 10))
        b.append(k.claw('ivory', c + V((0, .001, .002)), c + V((0, -.004, .0085 * q)), c + V((0, -.011, .0150 * q)), r=.0030 * q))
        for sd in (-1, 1): b.append(k.claw('ivory', c + V((sd * .003, 0, .0008)), c + V((sd * .0095 * q, -.002, .0022)), c + V((sd * .0150 * q, -.0065, -.0022)), r=.0024 * q))
        if prev: b.append(k.sweep('flesh', [prev, (prev + c) / 2 + V((0, 0, .0016)), c], [.0034, .0022, .0034], .8, 8))
        prev = c
    # the vine lies on the barrel, from the hand guard to the crown: every knot is dropped onto the metal
    M = k.G(k.cfg['T']); az = M.z
    def skin(y, a, lift):
        n = V((math.cos(a), 0, math.sin(a))); o = V((0, y, az)); ok, loc, _, _ = k.body.ray_cast(o + n * .2, -n); return o + n * (((loc - o).dot(n) if ok else .012) + lift), n
    pts = [skin(.245 + i * .0165, math.pi / 2 + 1.05 * math.sin(i * .62 + .9), .0016)[0] for i in range(20)]; b += thorny(k, 'gold', pts, .0021)
    for y, a, R in ((.292, 2.45, .0165), (.375, .70, .0145), (.452, 2.35, .0135)):
        c, n = skin(y, a, .0012); b += rose(k, c, n, R, 'petal', (0, 1, 0))
        for s in (-1, 1): b.append(leaf(k, c, (0, s, .3 * s), n, R * 1.4, 'gold'))
    # the crown
    y = M.y - .012; R = .0185
    b += [k.tube('oldgold', (0, y - .012, M.z), (0, y + .004, M.z), R + .0008, R + .0014, seg=32, bevel=.0008), k.torus('gold', (0, y - .012, M.z), R + .0012, .0017, 32), k.torus('gold', (0, y + .004, M.z), R + .002, .0015, 32), k.tube('gunmetal', (0, y + .0041, M.z), (0, y + .0043, M.z), R, seg=24)]
    for i in range(8):
        a = math.pi / 2 - i / 8 * math.tau; n = V((math.cos(a), 0, math.sin(a))); t = V((-n.z, 0, n.x)); c = V((0, y, M.z)); base = c + n * (R + .0018)
        big = i % 2 == 0; Ln = .024 if big else .015
        w = .0052 if big else .0038; tip = base + V((0, Ln, 0)) + n * .0045
        b.append(k.mesh('oldgold', [base - t * w, base + t * w, tip, base - t * w - n * .0022, base + t * w - n * .0022, base + t * w * .55 + V((0, Ln * .45, 0)) + n * .0012, base - t * w * .55 + V((0, Ln * .45, 0)) + n * .0012], [(0, 1, 5, 6), (6, 5, 2), (1, 4, 5), (4, 2, 5), (3, 0, 6), (3, 6, 2), (4, 3, 2)]))
        k.bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=.0019, location=tip); b.append(k._fin('gold'))
        g = c + n * (R + .0022) + V((0, -.004, 0)); q = [g + (t * math.cos(j / 8 * math.tau) * .0042 + V((0, 1, 0)) * math.sin(j / 8 * math.tau) * .0050) for j in range(8)]; top = [g + n * .0030 + (t * math.cos(j / 8 * math.tau) * .0024 + V((0, 1, 0)) * math.sin(j / 8 * math.tau) * .0030) for j in range(8)]
        gem = k.mesh('ruby', q + top, [(j, (j + 1) % 8, 8 + (j + 1) % 8, 8 + j) for j in range(8)] + [tuple(range(8, 16))]); out[f'gem{i}'] = ([gem], g)
        b.append(k.sweep('gold', [g + (t * math.cos(j / 12 * math.tau) * .0046 + V((0, 1, 0)) * math.sin(j / 12 * math.tau) * .0056) for j in range(13)], [.0008] * 13, seg=5))
    return {'body': b, **out}

def lily(k, c, n, R, up=(0, 0, 1), spin=0.0, stam=.75):
    """red spider lily, the flower of last goodbyes: six ribbons rolled back on themselves and a fountain of long stamens"""
    n, a, b = frame(n, up); c = V(c); o = []
    for i in range(6):
        t = i / 6 * math.tau + spin; d = a * math.cos(t) + b * math.sin(t); s = a * -math.sin(t) + b * math.cos(t); q = [c]; g = .75
        for j in range(12): q.append(q[-1] + (d * math.sin(g) + n * math.cos(g)) * (R * 1.35 / 12)); g += .055 + .034 * j
        def fn(u, v, q=q, s=s): x = v * 12; j = min(11, int(x)); p = q[j].lerp(q[j + 1], x - j); return p + s * (u * R * .105 * math.sin(math.pi * (.12 + .82 * v)) * 1.25) + n * (R * .02 * math.sin(v * 26 + u * 3) * abs(u))
        o.append(patch(k, 'lily', fn, 2, 14))
    for i in range(7):
        t = (i + .5) / 7 * math.tau + spin; d = a * math.cos(t) + b * math.sin(t); p = k.curve(c, c + d * R * .55 * stam + n * R * .42, c + d * R * 1.15 * stam + n * R * .50, c + d * R * 1.55 * stam + n * R * .85 * stam, n=5)
        o.append(k.sweep('lily', p, [R * .016] * len(p), seg=5)); k.bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=4, radius=R * .045, location=p[-1]); o.append(k._fin('gold'))
    return o

def extra_sayonara(k):
    """SAYONARA, goodbye: a katana's point under the barrel, spider lilies on both cheeks, a small bell on a red cord"""
    b = []; M = k.G(k.cfg['T'])
    for sd in (-1, 1):
        _, y, z = k.flat(.17, .24, .035, .06, .14, .016, sd); b.append(k.text('goldText', 'SAYONARA', y, z, .14, .016, sd))
        x = k.side_x(.288, .052, sd); b += lily(k, (x, .288, .052), (sd, 0, 0), .036, spin=.26)
        for z, r in ((.0835, .0013), (.0145, .0011)):   # gilded lines along the slab
            q = [V((k.side_x(y / 1000, z, sd) or x, y / 1000, z)) for y in range(96, 331, 9)]; b.append(k.sweep('oldgold', q, [r] * len(q), seg=6))
        # a stem runs back under the letters
        q = k.curve((x, .284, .046), (x + sd * .001, .262, .026), (x + sd * .001, .20, .023), (x + sd * .001, .12, .026)); b.append(k.sweep('oldgold', q, [.0016 * (1 - .5 * i / len(q)) for i in range(len(q))], seg=6))
    # the blade: thick back, ridge line, ground edge, a slight curve up
    z0 = .004; N = 18; y0, y1 = .150, .455; rows = []
    for i in range(N + 1):
        t = i / N; y = y0 + (y1 - y0) * t; lift = .020 * t * t; w = .021 if t < .86 else .021 * max(.0, 1 - (t - .86) / .14) ** .62; zt = z0 + lift; th = .0032 * (1 if t < .86 else .35 + .65 * (1 - (t - .86) / .14))
        rows.append([V((0, y, zt + .0012)), V((th * .72, y, zt)), V((th, y, zt - w * .36)), V((0, y, zt - w)), V((-th, y, zt - w * .36)), V((-th * .72, y, zt))])
    vs = [p for r in rows for p in r]; body = [(i * 6 + a, i * 6 + (a + 1) % 6, i * 6 + 6 + (a + 1) % 6, i * 6 + 6 + a) for i in range(N) for a in (0, 1, 4, 5)]; edge = [(i * 6 + a, i * 6 + a + 1, i * 6 + 6 + a + 1, i * 6 + 6 + a) for i in range(N) for a in (2, 3)]
    b.append(k.mesh('steel', vs, body + [(0, 1, 2, 3, 4, 5)])); b.append(k.mesh('edge', vs, edge))
    for sd in (-1, 1): b.append(k.sweep('crimson', [rows[i][2 if sd > 0 else 4] * .55 + rows[i][1 if sd > 0 else 5] * .45 + V((sd * .0002, 0, 0)) for i in range(2, 15)], [.0009] * 13, seg=5))   # blood groove
    b.append(k.box('oldgold', (-.0052, .146, z0 - .0225), (.0052, .164, z0 + .004), .0012))                                                                     # habaki
    for y in (.20, .29): b.append(k.box('iron', (-.0065, y - .008, z0 - .002), (.0065, y + .008, .016), .0015))                                                  # lugs to the barrel
    # tsuba: an open iron flower
    T = V((0, .143, z0 - .009)); 
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 6; c = T + V((math.cos(a) * .0125, 0, math.sin(a) * .0125)); b.append(k.torus('iron', c, .0072, .0019, 16))
    b.append(k.tube('oldgold', T - V((0, .003, 0)), T + V((0, .003, 0)), .0085, seg=20, bevel=.0008))
    # red silk bound round the barrel behind the lilies
    # the last bell: hangs from the guard
    P = T + V((0, 0, -.019)); w = [k.torus('oldgold', P, .0032, .0009, 14)]; z = P.z
    q = [P + V((0, 0, -.003)), P + V((.0012, 0, -.012)), P + V((0, 0, -.022))]; w.append(k.sweep('silk', q, [.0013] * 3, seg=6))
    for i in range(3): w.append(k.torus('silk', (0, P.y, z - .011 - i * .0024), .0021, .0013, 10, 'Z'))
    c = V((0, P.y, z - .033)); prof = [(.0018, .0112), (.0052, .0095), (.0078, .0045), (.0086, -.0018), (.0106, -.0082), (.0106, -.0094), (.0088, -.0092), (.0072, -.004), (.005, .004)]; S = 18
    vs = [c + V((r * math.cos(i / S * math.tau), r * math.sin(i / S * math.tau), h)) for i in range(S) for r, h in prof]; m = len(prof)
    w.append(k.mesh('oldgold', vs, [(i * m + j, ((i + 1) % S) * m + j, ((i + 1) % S) * m + j + 1, i * m + j + 1) for i in range(S) for j in range(m - 1)])); w.append(k.torus('gold', c + V((0, 0, -.002)), .0088, .0008, 20, 'Z'))
    k.bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=7, radius=.0027, location=c + V((0, 0, -.0105))); w.append(k._fin('iron'))
    for i in range(9):                                                                                                                                         # tassel
        a = i * 2.4; r = .0008 + .0011 * (i / 9) ** .5; w.append(k.sweep('silk', [c + V((math.cos(a) * r, math.sin(a) * r, -.012)), c + V((math.cos(a) * r * 1.8, math.sin(a) * r * 1.8, -.026)), c + V((math.cos(a) * r * 2.4, math.sin(a) * r * 2.4, -.044 - .003 * (i % 3)))], [.0011, .0013, .0007], seg=5))
    return {'body': b, 'swing': (w, P)}

# ---------------------------------------------------------------- v0.28 ornaments
def engrave(k, name, y0, y1, z0, z1, L, h, mat='goldText'):
    """the name on both flanks, on the flattest patch of the given window"""
    b = []
    for sd in (-1, 1):
        r = k.flat(y0, y1, z0, z1, L, h, sd)
        if r and r[0] < .02: b.append(k.text(mat, name, r[1], r[2], L, h, sd))
    return b
def skull(k, c, size, fwd=(0, 1, 0), up=(0, 0, 1), mat='ivory', keep=.16):
    """the game's own skull (tools/glb2obj.mjs src/assets/env/skull.glb <root>/skull.obj), face to `fwd`"""
    import os, sys
    bpy = k.bpy; before = set(bpy.data.objects); bpy.ops.wm.obj_import(filepath=os.path.join(sys.argv[-2], 'skull.obj')); o = next(x for x in bpy.data.objects if x not in before)
    o.data.transform(o.matrix_world); o.matrix_world = mathutils.Matrix(); P = [v.co for v in o.data.vertices]; lo = V([min(p[i] for p in P) for i in range(3)]); hi = V([max(p[i] for p in P) for i in range(3)]); m = (lo + hi) / 2; s = size / (hi.z - lo.z)
    f, u = V(fwd).normalized(), V(up); u = (u - f * u.dot(f)).normalized(); r = u.cross(f)          # the scan looks along -Y
    o.data.transform(mathutils.Matrix.Translation(V(c)) @ mathutils.Matrix((r, -f, u)).transposed().to_4x4() @ mathutils.Matrix.Scale(s, 4) @ mathutils.Matrix.Translation(-m))
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, keep * 12000 / max(1, len(o.data.polygons))); bpy.ops.object.modifier_apply(modifier='d'); return k._fin(mat)
def thorns(k, y0, y1, z, R, turns=2.5, x=0, mat='iron', r=.0022, every=6):
    """a bramble wound round the barrel"""
    n = int(turns * 16); q = [V((x + math.cos(i / 16 * math.tau) * R, y0 + (y1 - y0) * i / n, z + math.sin(i / 16 * math.tau) * R)) for i in range(n + 1)]; b = [k.sweep(mat, q, [r] * len(q), seg=7)]
    for i in range(2, n, every):
        o = V((x, q[i].y, z)); d = (q[i] - o).normalized(); t = (q[i + 1] - q[i]).normalized(); b.append(k.claw(mat, q[i], q[i] + d * R * .3 + t * .002, q[i] + d * R * .62 + t * .007, r=r * .95))
    return b
def crown(k, c, R, n, L, mat='iron', out=.35, r=.003, back=0):
    """ring of claws round the muzzle, points forward"""
    b = [k.torus(mat, c, R, r * 1.1)]; c = V(c)
    for i in range(n):
        a = (i + .5) / n * math.tau; d = V((math.cos(a), 0, math.sin(a))); b.append(k.claw(mat, c + d * R, c + d * (R + L * out) + V((0, L * .45, 0)), c + d * (R + L * out * .35) + V((0, L, 0)), r=r))
    return b
def eyeball(k, c, sd, R):
    """a live eye set in iron lids"""
    c = V(c); bpy = k.bpy; bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=R, location=c); b = [k._fin('ivory')]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=R * .62, location=c + V((sd * R * .5, 0, 0))); b.append(k._fin('ruby')); b.append(k.box('ember', c + V((sd * R * 1.02 - .0006, -R * .09, -R * .42)), c + V((sd * R * 1.02 + .0014, R * .09, R * .42)), .0003))
    b.append(k.torus('iron', c + V((sd * R * .25, 0, 0)), R * 1.05, R * .2, 22, 'X'))
    for i in range(8):
        a = i / 8 * math.tau; d = V((0, math.cos(a), math.sin(a))); b.append(k.claw('iron', c + d * R * 1.05 + V((sd * R * .3, 0, 0)), c + d * R * 1.0 + V((sd * R * .85, 0, 0)), c + d * R * .62 + V((sd * R * 1.15, 0, 0)), r=R * .15))
    return b
def wrap(k, y0, y1, z, Rx, Rz, mat='leather', r=.0032, step=.0062):
    b = []
    for i in range(int((y1 - y0) / step)):
        y = y0 + i * step; q = [V((math.cos(a / 18 * math.tau) * Rx, y + math.sin(a) * .0006, z + math.sin(a / 18 * math.tau) * Rz)) for a in range(19)]; b.append(k.sweep(mat, q, [r] * 19, seg=6))
    return b

def coffin_nail(k, head, tip, r=.0026, mat='iron'):
    """hand-forged: a square shank that tapers to nothing and a hammered lopsided head"""
    a, b = V(head), V(tip); d = (b - a).normalized(); L = (b - a).length; n = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((1, 0, 0))).normalized()
    return [k.tube(mat, a, b, r, r * .12, seg=4), k.tube(mat, a - d * r * .75, a + d * r * .35, r * 2.0, r * 1.5, seg=6), k.tube(mat, a - d * r * 1.25, a - d * r * .7, r * 1.2, r * 2.0, seg=6)]
def extra_hexnail(k):
    import random; R = random.Random(13); b = engrave(k, 'HEXNAIL', .09, .19, .03, .07, .075, .0095, 'oldgold')
    M = k.G(k.cfg['T']); az = M.z; ym = M.y
    # the spine: nails hammered through the barrel from above, each one leaning its own way, all of them through
    for i in range(7):
        y = .075 + i * .0245; o = V((0, y, az)); ok, loc, _, _ = k.body.ray_cast(V((0, y, .4)), V((0, 0, -1))); top = loc.z if ok else az + .012
        lean = R.uniform(-.35, .35); up = V((math.sin(lean) * .8, -.45 - R.uniform(0, .3), 1)).normalized(); c = V((0, y, top)); h = .017 + R.uniform(-.004, .006)
        b += coffin_nail(k, c + up * h, c - up * .012, .0021); b.append(k.torus('blood', (0, y, top + .0004), .0032, .0011, 14, 'Z'))
    # two through the flank, points out on the far side and bent over
    for sd, y in ((-1, .115), (1, .158)):
        x = k.side_x(y, az, sd) or sd * .011; b += coffin_nail(k, (x + sd * .010, y - .006, az + .006), (x - sd * .006, y + .003, az - .002), .0022)
        q = V((-(x + sd * .001), y + .004, az - .004)); b.append(k.claw('iron', q, q + V((-sd * .010, .002, -.003)), q + V((-sd * .012, .012, -.008)), r=.0018))
    # the mouth: eight nails bound round the muzzle, points forward
    for i in range(8):
        a = (i + .5) / 8 * math.tau; d = V((math.cos(a), 0, math.sin(a))); c = V((M.x, ym, az)); L = .026 if i % 2 else .037
        b += coffin_nail(k, c + d * .0125 - V((0, .030, 0)), c + d * (.0135 if i % 2 else .0165) + V((0, L - .008, 0)), .0021)
    for y in (ym - .012, ym - .0095, ym - .007): b.append(k.torus('iron', (M.x, y, az), .0148, .0011, 26))
    b += thorns(k, .142, .238, az - .001, .0140, 3, x=M.x, r=.0014, every=5)
    return {'body': b}

def vertebra(k, c, f, up, r, spike=1.0):
    """one bone of a spine: f = along, up = where the process stands"""
    c, f, up = V(c), V(f).normalized(), V(up); up = (up - f * up.dot(f)).normalized(); sdw = f.cross(up); b = [k.sweep('ivory', [c - f * r * .9, c - f * r * .5, c + f * r * .5, c + f * r * .9], [r * .62, r, r, r * .66], .85, 8), k.claw('ivory', c + up * r * .3, c + up * r * 1.5 * spike - f * r * .8, c + up * r * 2.3 * spike - f * r * 2.0, r=r * .5)]
    for s in (-1, 1): b.append(k.claw('ivory', c + sdw * s * r * .4, c + sdw * s * r * 1.5 - f * r * .5 - up * r * .3, c + sdw * s * r * 2.0 - f * r * 1.5 - up * r * 1.0, r=r * .38))
    return b
def extra_smg(k):
    """Rattler: a flayed snake wound round the barrel. Its spine and ribs are all that is left, the head bites the muzzle, the rattle hangs by the grip"""
    M = k.G(k.cfg['T']); az = M.z; b = engrave(k, 'RATTLER', M.y * .1, M.y * .55, az - .035, az + .012, .070, .0095, 'oldgold'); N = 34; pts = []
    for i in range(N + 1):
        t = i / N; y = -.045 + (M.y - .022 + .045) * t; a = 2.2 + t * math.tau * 2.35; n = V((math.cos(a), 0, math.sin(a))); o = V((0, y, az)); ok, loc, _, _ = k.body.ray_cast(o + n * .2, -n)
        R = (loc - o).dot(n) if ok else .016; pts.append((o + n * (min(R, .036) + .0042), n))
    pts = [((pts[max(0, i - 1)][0] + p * 2 + pts[min(N, i + 1)][0]) / 4, n) for i, (p, n) in enumerate(pts)]
    b.append(k.sweep('flesh', [p - n * .0012 for p, n in pts], [.0008 + .0022 * min(1, i / 9) for i in range(N + 1)], seg=6))
    for i in range(1, N):
        p, n = pts[i]; f = pts[i + 1][0] - pts[i - 1][0]; r = .0014 + .0024 * min(1, i / 12); b += vertebra(k, p, f, n, r, .8)
        if 5 < i: 
            s_ = f.normalized().cross(n)
            for sg in (-1, 1): b.append(k.claw('ivory', p + s_ * sg * r * .8, p + s_ * sg * r * 2.7 - n * r * .5, p + s_ * sg * r * 3.6 - n * r * 2.4, r=r * .34))
    # the head: a wedge skull gaping over the muzzle, two fangs as long as a finger joint
    p, n = pts[-1]; f = V((0, 1, 0)); s_ = f.cross(n); q = p + n * .001; b.append(k.sweep('ivory', [q - f * .004, q + f * .003, q + f * .012, q + f * .022, q + f * .030], [.0050, .0088, .0084, .0056, .0024], .62, 12))
    for sg in (-1, 1):
        e = q + f * .013 + s_ * sg * .0058 + n * .0030; k.bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=.0021, location=e); b.append(k._fin('ruby')); b.append(k.torus('ivory', e, .0024, .0007, 12, 'Y'))
        b.append(k.claw('ivory', q + f * .025 + s_ * sg * .0034 - n * .001, q + f * .029 + s_ * sg * .0040 - n * .009, q + f * .024 + s_ * sg * .0036 - n * .019, r=.0017))
        b.append(k.claw('ivory', q + f * .002 + s_ * sg * .0075, q + f * .016 + s_ * sg * .0072 - n * .010, q + f * .027 + s_ * sg * .0030 - n * .015, r=.0020))
    # the rattle
    p, n = pts[0]; q = p
    d = (pts[0][0] - pts[2][0]).normalized(); prev = q
    for i in range(8):
        nq = q + d * .0056; o = V((0, nq.y, az)); h = V((nq.x, 0, nq.z - az)).normalized(); ok, loc, _, _ = k.body.ray_cast(o + h * .2, -h); nq = o + h * (((loc - o).dot(h) if ok else .016) + .0036); b.append(k.tube('ivory', q, q + (nq - q) * .92, .0054 - i * .00045, .0037 - i * .0004, seg=10, bevel=.0004)); d = (d + V((0, -.35, 0))).normalized(); q = nq
    return {'body': b}
def extra_vesper(k):
    """evening prayer: tallow candles burned down on the receiver, wax run over everything, beads through the stock"""
    M = k.G(k.cfg['T']); az = M.z; b = engrave(k, 'VESPER', .05, .12, az - .035, az - .008, .050, .0085, 'oldgold'); out = {}
    import random; Rn = random.Random(3)
    for i, (y, h) in enumerate(((.018, .026), (.034, .015), (.051, .021), (.070, .010))):
        ok, loc, _, _ = k.body.ray_cast(V((0, y, .5)), V((0, 0, -1)))
        if not ok: continue
        c = V((0, y, loc.z)); r = .0072 - .0008 * (i % 2); b.append(k.sweep('ivory', [c - V((0, 0, .001)), c + V((0, 0, h * .5)), c + V((0, 0, h)), c + V((0, 0, h - .0012))], [r * 1.06, r, r * .96, r * .55], seg=14)); b.append(k.tube('coal', c + V((0, 0, h - .001)), c + V((.0004, 0, h + .0042)), .0007, .0004, seg=6))
        for j in range(9):   # runs of wax over the edge of the cover and down both flanks
            a = j / 9 * math.tau + Rn.random() * .5; d = V((math.cos(a), math.sin(a), 0)); L = Rn.uniform(.3, 1.0); q = [c + d * r * .92 + V((0, 0, h * .98)), c + d * r * 1.05 + V((0, 0, h * (1 - .5 * L))), c + d * r * 1.10 + V((0, 0, h * (1 - L)))]
            if L > .55 and abs(d.x) > .5:
                sd = 1 if d.x > 0 else -1; z = c.z; yy = c.y + d.y * r
                for _ in range(8):
                    z -= .0045; x = k.side_x(yy, z, sd)
                    if x is None or _ > L * 8: break
                    q.append(V((x + sd * .0004, yy, z)))
            b.append(k.sweep('ivory', q, [.0014 + .0004 * math.sin(m * 2.1) for m in range(len(q) - 1)] + [.0021], seg=6))
        b.append(k.sweep('ivory', [c + V((0, 0, .0002)), c + V((0, 0, .0016))], [r * 1.9, r * 1.35], seg=14))
    # beads: a drop chain from the trigger guard, the cross turned upside down
    ok = k.side_x(-.075, az - .012, -1); xs = (ok or -.012) - .004; q = k.curve((xs, -.018, az - .022), (xs - .002, -.045, az - .046), (xs, -.078, az - .040), (xs, -.105, az - .020), n=9)
    for p in q: k.bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=.0029, location=p); b.append(k._fin('crimson'))
    c = q[14] + V((-.001, 0, -.006)); b += [k.box('iron', c + V((-.0012, -.0016, -.034)), c + V((.0012, .0016, 0)), .0004), k.box('iron', c + V((-.0012, -.0085, -.026)), c + V((.0012, .0085, -.0228)), .0004)]
    return {'body': b}

def extra_midwife(k):
    b = engrave(k, 'THE MIDWIFE', .02, .13, .024, .055, .1, .012)
    for sd in (-1, 1): x = k.side_x(.198, .037, sd) or sd * .02; b += eyeball(k, (x - sd * .002, .198, .037), sd, .0115)
    return {'body': b + crown(k, (0, .468, .064), .0165, 6, .034, 'ivory', .3, .0036)}
def extra_sunday(k):
    b = engrave(k, 'BLACK SUNDAY', -.12, .03, .046, .07, .135, .014, 'oldgold'); b += [k.torus('oldgold', (0, y, .0565), .0165, .0024) for y in (.3, .309)]
    b.append(skull(k, (0, .352, .087), .032, (0, -1, .1))); return {'body': b + thorns(k, .315, .345, .0565, .015, 1.5)}
def extra_widow(k):
    b = engrave(k, 'WIDOWMAKER', .045, .11, .0, .04, .062, .009); b += thorns(k, .36, .5, .058, .0165, 4)
    b += crown(k, (0, .56, .058), .017, 7, .03, 'iron', .4, .003)
    for sd in (-1, 1):   # the hourglass of the widow
        x = k.side_x(.215, .05, sd) or sd * .035
        for s in (-1, 1): b.append(k.claw('blood', (x, .215, .05 + s * .017), (x + sd * .003, .215, .05 + s * .012), (x + sd * .001, .215, .05), r=.0085))
    return {'body': b}
def extra_locust(k):
    b = engrave(k, 'LOCUST', -.05, .13, .03, .072, .085, .014)
    for i, y in enumerate((.225, .25, .275)):
        for sd in (-1, 1):
            x = sd * .02; b.append(k.claw('iron', (x, y, .02), (sd * .05, y + .012, .034), (sd * .066, y + .03, .0), (sd * .05, y + .052, -.035 - i * .004), r=.0052)); b.append(k.torus('iron', (sd * .05, y + .012, .034), .004, .0022, 10, 'Y'))
    for sd in (-1, 1):   # mandibles and compound eyes at the muzzle
        b.append(k.claw('iron', (sd * .02, .32, .035), (sd * .042, .355, .03), (sd * .036, .395, .034), (sd * .008, .418, .036), r=.0075))
        k.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.0145, location=(sd * .021, .3, .068)); b.append(k._fin('blood')); b.append(k.torus('iron', (sd * .024, .3, .068), .0145, .0026, 18, 'X'))
    return {'body': b}
def extra_butcher(k):
    b = engrave(k, 'BUTCHER', -.02, .16, .028, .056, .09, .014)
    y0, y1, z, h = .33, .62, -.004, .024; n = 16                                                  # the saw: a bar under the barrel, its chain and its teeth
    prof = [(y0, -h), (y1 - h, -h)] + [(y1 - h + math.sin(a / 8 * math.pi) * h, -math.cos(a / 8 * math.pi) * h) for a in range(1, 8)] + [(y1 - h, h), (y0, h)]
    m = len(prof); vs = [(s * .0022, y, z + q) for s in (-1, 1) for y, q in prof]; b.append(k.mesh('steel', vs, [tuple(range(m))[::-1], tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], bevel=.0004))
    path = [V((0, y, z + q)) for y, q in prof]; L = [(path[i + 1] - path[i]).length for i in range(m - 1)]; tot = sum(L); step = tot / 46
    for j in range(46):
        d = j * step; i = 0
        while i < m - 2 and d > L[i]: d -= L[i]; i += 1
        t = (path[i + 1] - path[i]).normalized(); p = path[i] + t * d; nrm = V((0, t.z, -t.y)); sd = (-1, 1)[j % 2]
        o = k.mesh('gunmetal' if j % 3 else 'edge', [p + t * a + nrm * c + V((e, 0, 0)) for e in (-.0034, .0034) for a, c in ((-.0045, -.001), (.0045, -.001), (.0048, .0035 if j % 3 else .0095), (-.001, .003))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]); b.append(o)
    b += [k.box('iron', (-.009, .30, z - .016), (.009, .36, z + .02), .003), k.tube('brass', (-.012, .335, z), (.012, .335, z), .0055, seg=12, bevel=.0008)]
    for y in (.345, .41): b.append(k.torus('iron', (0, y, .035), .021, .0042, 22))
    return {'body': b}
def extra_martyr(k):
    b = thorns(k, .2, .5, .02, .021, 7, 0, 'iron', .0026, 5); b += crown(k, (0, .53, .02), .0175, 9, .03, 'iron', .55, .003)
    x = -.032; y = -.005; z = .03                                                                 # what it is loaded with: a phial of your own
    b += [k.tube('blood', (x, y - .035, z), (x, y + .028, z), .0085, seg=16), k.tube('glass', (x, y - .04, z), (x, y + .04, z), .0105, seg=18, bevel=.002)] + [k.torus('oldgold', (x, y + d, z), .0112, .002, 18) for d in (-.04, 0, .04)]
    b += [k.claw('oldgold', (x, y + .04, z), (x, y + .055, z), (x, y + .078, z - .001), r=.004), k.sweep('oldgold', k.curve((x, y - .04, z), (x - .003, y - .06, z - .004), (x + .012, y - .072, z - .012)), [.0018] * 29, seg=8)]
    b += engrave(k, 'MARTYR', .05, .17, .005, .028, .07, .011); return {'body': b}
def extra_pallbearer(k):
    b = engrave(k, 'PALLBEARER', .06, .24, .02, .07, .15, .021, 'oldgold'); b += [skull(k, (0, .325, .116), .046, (0, -1, .1), keep=.4), skull(k, (-.05, .285, .045), .034, (-1, .25, 0)), skull(k, (.05, .285, .045), .034, (1, .25, 0))]
    b += thorns(k, .36, .56, .076, .024, 4, 0, 'iron', .003, 5); return {'body': b + crown(k, (0, .62, .076), .02, 8, .036, 'ivory', .45, .004)}
def extra_digger(k):
    b = engrave(k, 'GRAVEDIGGER', .09, .3, -.075, .03, .12, .013)
    y, z = .325, -.036; prof = [(0, .012), (.012, .037), (.07, .04), (.115, .028), (.15, 0)]        # the spade
    P = [(s * w, y + d, z + .012 * (1 - (abs(w) / .04) ** 2) * (1 if e else .8) + (e * .0022)) for e in (0, 1) for d, w0 in prof for s, w in ((-1, w0), (-1, w0 * .5), (1, 0), (1, w0 * .5), (1, w0))]; n = len(prof); q = n * 5; f = []
    for e in (0, 1):
        for i in range(n - 1):
            for j in range(4): a = e * q + i * 5 + j; f.append((a, a + 1, a + 6, a + 5) if e else (a + 5, a + 6, a + 1, a))
    for i in range(n - 1): f += [(i * 5, (i + 1) * 5, q + (i + 1) * 5, q + i * 5), (i * 5 + 4, q + i * 5 + 4, q + (i + 1) * 5 + 4, (i + 1) * 5 + 4)]
    f += [(j, q + j, q + j + 1, j + 1) for j in range(4)]; b.append(k.mesh('iron', P, f)); b.append(k.sweep('edge', [(s * w, y + d, z + .003) for d, w, s in [(p[0], p[1], -1) for p in prof[1:]] + [(p[0], p[1], 1) for p in prof[1:-1][::-1]]], [.0016] * 7, seg=6))
    b += [k.tube('walnut', (0, .24, z + .008), (0, y + .03, z + .013), .0095, seg=14), k.torus('iron', (0, .33, z + .012), .0105, .003, 16), k.torus('iron', (0, .30, z + .010), .0105, .003, 16)]; b.append(skull(k, (0, .2, .1), .034, (0, -1, .1))); return {'body': b}
def extra_autodafe(k):
    b = engrave(k, 'AUTO DA FE', -.13, .03, .025, .056, .1, .012); c = V((0, .385, .048)); b += crown(k, c, .024, 8, .055, 'iron', .55, .0045); b.append(k.torus('iron', c + V((0, .02, 0)), .033, .0028))
    for i in range(5): a = i / 5 * math.tau; d = V((math.cos(a), 0, math.sin(a))); b.append(k.claw('coal', c + d * .012, c + d * .018 + V((0, .012, 0)), c + d * .013 + V((0, .03, 0)), r=.0044))
    for sd in (-1, 1):   # faggots under the handguard, bound for the pyre
        for i in range(3): b.append(k.sweep('walnut', k.curve((sd * (.018 + .004 * i), .11, .012 - i * .007), (sd * (.02 + .003 * i), .2, .010 - i * .006), (sd * (.017 + .005 * i), .3 + i * .012, .012 - i * .008)), [.0042 - i * .0005] * 29, seg=7))
    return {'body': b + [k.torus('rope', (0, y, .025), .036, .003, 26) for y in (.13, .135, .27, .275)]}
def extra_stormcrow(k):
    b = engrave(k, 'STORMCROW', -.08, .12, .05, .1, .12, .015)
    for sd in (-1, 1):   # wings folded back along the flanks
        for i in range(7):
            y = .2 - i * .022; z = .098 - i * .004; x = (k.side_x(y, z, sd) or sd * .03) + sd * .001; L = .12 - i * .007; q = k.curve((x, y, z), (x + sd * (.012 + i * .001), y - L * .5, z + .006 - i * .004), (x + sd * (.012 + i * .002), y - L, z - .006 - i * .008)); n = len(q)
            b.append(k.sweep('plume', q, [.0088 * math.sin(math.pi * (.1 + .9 * j / (n - 1)) ** .75) + .0006 for j in range(n)], .26, 8))
    b.append(k.claw('iron', (0, .50, .1), (0, .545, .112), (0, .585, .098), (0, .6, .072), r=.0125)); b.append(k.claw('iron', (0, .5, .083), (0, .54, .08), (0, .57, .076), r=.0085))   # beak
    for sd in (-1, 1): k.bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.0055, location=(sd * .0135, .512, .103)); b.append(k._fin('storm'))
    return {'body': b}
def extra_doomsday(k):
    b = engrave(k, 'DOOMSDAY', .03, .2, -.03, .08, .13, .02, 'oldgold'); b += [skull(k, (0, .35, .112), .05, (0, -1, .1), keep=.45), skull(k, (-.05, .30, .02), .04, (-1, .5, 0)), skull(k, (.05, .30, .02), .04, (1, .5, 0))]
    c = V((0, .395, .052)); b += crown(k, c, .042, 11, .075, 'iron', .5, .0065); b.append(k.torus('oldgold', c + V((0, .012, 0)), .04, .0035)); return {'body': b}

