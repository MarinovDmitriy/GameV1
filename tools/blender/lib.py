# Shared helpers for the LAST BELL weapon generators (Blender 5.x, run headless as a Python module).
#
# Coordinates follow the game's "gun space": u = forward, y = up, x = width (origin = firing hand).
# Blender axes: X = x, Y = u, Z = y. The glTF exporter (+Y up) turns Blender +Y into glTF -Z, so u maps
# to -Z exactly like the procedural viewmodels in src/combat/viewmodels.js.
#
# Pipeline: build parts (bmesh prisms / lathes / wires / 3D text) -> booleans -> bevel (+subsurf)
# applied -> static parts joined into one 'body' node, animated parts kept as named nodes -> one shared
# smart-UV atlas -> Cycles CPU bakes: ambient occlusion (volume) + tangent normal map carrying only the
# engraving relief (scrollwork on engraved metal, checkering on grips) -> GLB with named material slots
# and no textures + PNG textures. tools/blender/build.mjs then runs gltfpack and converts PNG -> WebP.
# Style: clean noir. No dirt, rust or edge wear: polish, lacquer, chrome and gold come from the
# three.js materials (clearcoat, env reflections), the bake only adds AO and relief.
import bpy, bmesh, math, os, time
import numpy as np
from mathutils import Vector, Matrix

FONT = '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'
T0 = time.time()
PARTS = []      # dicts: ob, bevel, seg, sub, angle, limit
CUTTERS = []
MATS = {}
EXPORT = {}


def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.world = bpy.data.worlds.new('w')
    PARTS.clear(); CUTTERS.clear(); MATS.clear(); EXPORT.clear()


# ------------------------------------------------------------------ materials
# bump: relief baked into the normal map: 'scroll' (engraved scrollwork), 'knurl' (checkering), 'none'.
# export: the material name in the GLB (several bake materials can share one export material).
def material(name, color, metal=1.0, rough=0.3, bump='none', k=1.0, export=None):
    m = bpy.data.materials.new('B_' + name)
    m['bump'] = bump; m['k'] = k; m['export'] = export or name
    m.diffuse_color = (*color, 1)
    MATS[name] = m
    ex = export or name
    if ex not in EXPORT:
        e = bpy.data.materials.new(ex)
        e.use_nodes = True
        b = e.node_tree.nodes.get('Principled BSDF')
        b.inputs['Base Color'].default_value = (*color, 1)
        b.inputs['Metallic'].default_value = metal
        b.inputs['Roughness'].default_value = rough
        EXPORT[ex] = e
    return m


# ------------------------------------------------------------------ geometry
def bez(spec, seg=6):
    """[(u, y) | ('q', cu, cy, u, y)] -> list of points (quadratic segments sampled)."""
    pts = []
    for p in spec:
        if p[0] == 'q':
            _, cu, cy, u, y = p
            x0, y0 = pts[-1]
            for i in range(1, seg + 1):
                t = i / seg
                pts.append(((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cu + t * t * u, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y))
        else:
            pts.append((float(p[0]), float(p[1])))
    if len(pts) > 2 and (Vector(pts[0]) - Vector(pts[-1])).length < 1e-7:
        pts.pop()
    return pts


def _obj(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate(); me.update()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(MATS[mat])
    return ob


def part(ob, bevel=0.0, seg=2, sub=0, angle=35, limit=40):
    PARTS.append(dict(ob=ob, bevel=bevel, seg=seg, sub=sub, angle=angle, limit=limit))
    return ob


def prism(name, spec, width, mat, x=0.0, bevel=0.002, seg=2, sub=0, warp=None, qseg=6, angle=35):
    """Extrude a (u, y) outline symmetrically along x (width), centred at x."""
    pts = bez(spec, qseg)
    if warp:
        pts = [warp(u, y) for u, y in pts]
    n = len(pts)
    v = [(x - width / 2, u, y) for u, y in pts] + [(x + width / 2, u, y) for u, y in pts]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    f += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return part(_obj(name, v, f, mat), bevel, seg, sub, angle=angle)


def side_prism(name, spec, x0, x1, mat, bevel=0.001, seg=2, qseg=6):
    """Outline in (u, y) extruded between x0 and x1 (plates sitting on a flank)."""
    return prism(name, spec, abs(x1 - x0), mat, x=(x0 + x1) / 2, bevel=bevel, seg=seg, qseg=qseg)


def tube_prism(name, outline, u0, u1, mat, ax=0.0, x0=0.0, bevel=0.0015, seg=2, angle=35):
    """Outline in (x, y) around the barrel axis extruded along u (fluted shrouds, slabs)."""
    n = len(outline)
    v = [(x0 + a, u0, ax + b) for a, b in outline] + [(x0 + a, u1, ax + b) for a, b in outline]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    f += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return part(_obj(name, v, f, mat), bevel, seg, angle=angle)


def lathe(name, pts, mat, ax=0.0, x0=0.0, seg=32, bevel=0.0, bseg=2, axis='u', at=(0, 0, 0), phase=0.0, angle=35):
    """Revolve [(r, t)] around an axis. axis='u': along the barrel at height ax (t = u).
    axis='x': pointing out of a flank at `at` (x, u, y), t along +x (negative t for the -x flank).
    axis='y': vertical at `at`, t along +y."""
    verts, rings = [], []
    for r, t in pts:
        if r < 1e-7:
            rings.append([len(verts)])
            verts.append((0, t, 0))
        else:
            idx = []
            for i in range(seg):
                a = 2 * math.pi * i / seg + phase
                idx.append(len(verts))
                verts.append((math.cos(a) * r, t, math.sin(a) * r))
            rings.append(idx)
    faces = []
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1:
            continue
        if len(A) == 1:
            faces += [(A[0], B[(i + 1) % seg], B[i]) for i in range(seg)]
        elif len(B) == 1:
            faces += [(A[i], A[(i + 1) % seg], B[0]) for i in range(seg)]
        else:
            faces += [(A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]) for i in range(seg)]
    if axis == 'u':
        verts = [(x0 + a, t, ax + c) for a, t, c in verts]
    elif axis == 'x':
        verts = [(at[0] + t, at[1] + a, at[2] + c) for a, t, c in verts]
    else:
        verts = [(at[0] + a, at[1] + c, at[2] + t) for a, t, c in verts]
    return part(_obj(name, verts, faces, mat), bevel, bseg, angle=angle)


def box(name, x0, x1, u0, u1, y0, y1, mat, bevel=0.001, seg=2):
    v = [(x, u, y) for x in (x0, x1) for u in (u0, u1) for y in (y0, y1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return part(_obj(name, v, f, mat), bevel, seg)


def sphere(name, c, r, mat, scale=(1, 1, 1), seg=12, rings=8):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    for v in bm.verts:
        v.co = Vector((c[0] + v.co.x * scale[0], c[1] + v.co.y * scale[1], c[2] + v.co.z * scale[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(MATS[mat])
    return part(ob, 0, angle=80)


def wire(name, pts, r, mat, res=1):
    """Round wire along a 3D polyline [(x, u, y)] (filigree, guards)."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (c[0], c[1], c[2], 1)
    tmp = bpy.data.objects.new(name + '_c', cu); bpy.context.collection.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(cu)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    me.materials.clear(); me.materials.append(MATS[mat])
    return part(ob, 0, angle=60)


def text(name, body, mat, center, height, length, side=-1, depth=0.0016, bevel=0.00035):
    """Real 3D lettering on a flank, converted to mesh with a chamfer on the glyph edges.
    side=-1: on the -x face, reads correctly seen from -x (runs toward -u); side=+1: on the +x face,
    reads seen from +x (runs toward +u). center=(x, u, y) of the base plane; letters rise `depth`
    along side*x. Fitted to `length` along u and cap `height`."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = 1.0; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = 1.1
    cu.extrude = 0.5; cu.resolution_u = 3
    tmp = bpy.data.objects.new(name + '_c', cu); bpy.context.collection.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(cu)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    w = max(xs) - min(xs); hgt = max(ys) - min(ys); cx = (max(xs) + min(xs)) / 2; cy = (max(ys) + min(ys)) / 2
    sx, sy = length / w, height / hgt
    for v in me.vertices:
        lx, ly, lz = (v.co.x - cx) * sx, (v.co.y - cy) * sy, (v.co.z + 0.5) * depth   # lz 0..depth
        if side < 0:
            v.co = Vector((center[0] - lz, center[1] - lx, center[2] + ly))
        else:
            v.co = Vector((center[0] + lz, center[1] + lx, center[2] + ly))
    me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    me.materials.append(MATS[mat])
    return part(ob, bevel, 1, angle=40, limit=50)


def _cutter(v, f):
    ob = _obj('cut', v, f, None)
    ob.hide_render = True
    CUTTERS.append(ob)
    return ob


def cut_box(x0, x1, u0, u1, y0, y1):
    v = [(x, u, y) for x in (x0, x1) for u in (u0, u1) for y in (y0, y1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return _cutter(v, f)


def cut_prism(spec, x0, x1, qseg=6):
    pts = bez(spec, qseg); n = len(pts)
    v = [(x0, u, y) for u, y in pts] + [(x1, u, y) for u, y in pts]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return _cutter(v, f)


def cut_tube(outline, u0, u1, ax=0.0):
    n = len(outline)
    v = [(a, u0, ax + b) for a, b in outline] + [(a, u1, ax + b) for a, b in outline]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return _cutter(v, f)


def cut_cyl(c, r, length, axis='x', seg=16):
    """Cylinder cutter centred at c=(x, u, y) along axis x|u|y."""
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for s in (-0.5, 0.5):
            p = [math.cos(a) * r, math.sin(a) * r, s * length]
            if axis == 'x':
                v.append((c[0] + p[2], c[1] + p[0], c[2] + p[1]))
            elif axis == 'u':
                v.append((c[0] + p[0], c[1] + p[2], c[2] + p[1]))
            else:
                v.append((c[0] + p[0], c[1] + p[1], c[2] + p[2]))
    f.append(tuple(2 * i for i in range(seg)))
    f.append(tuple(2 * i + 1 for i in range(seg - 1, -1, -1)))
    for i in range(seg):
        j = (i + 1) % seg
        f.append((2 * i, 2 * j, 2 * j + 1, 2 * i + 1))
    return _cutter(v, f)


def join_cutters(obs):
    """Merge many cutters into one object (one boolean instead of dozens)."""
    bm = bmesh.new()
    for o in obs:
        bm.from_mesh(o.data)
    me = bpy.data.meshes.new('cutJ'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('cutJ', me); bpy.context.collection.objects.link(ob)
    ob.hide_render = True
    for o in obs:
        CUTTERS.remove(o); bpy.data.objects.remove(o)
    CUTTERS.append(ob)
    return ob


def boolean(target, cut, op='DIFFERENCE'):
    m = target.modifiers.new('bool', 'BOOLEAN')
    m.object = cut; m.operation = op; m.solver = 'EXACT'
    try:
        m.material_mode = 'INDEX'
    except Exception:
        pass
    return target


def screw(name, at, r, mat, side=-1, slot=True, h=None):
    """Domed slotted screw head on a flank (side -1: -x face). at = (x, u, y) on the surface."""
    h = h or r * 0.55
    s = side
    pts = [(0, 0), (r, 0), (r, s * h * 0.35), (r * 0.8, s * h * 0.8), (r * 0.45, s * h), (0, s * h)]
    ob = lathe(name, pts, mat, axis='x', at=at, seg=10, angle=60)
    if slot:
        boolean(ob, cut_box(at[0] + s * h * 0.45, at[0] + s * h * 1.5, at[1] - r * 1.2, at[1] + r * 1.2, at[2] - r * 0.15, at[2] + r * 0.15))
    return ob


def rivet(name, at, r, mat, side=-1, seg=10):
    s = side
    pts = [(0, 0), (r, 0), (r * 0.9, s * r * 0.35), (r * 0.55, s * r * 0.62), (0, s * r * 0.7)]
    return lathe(name, pts, mat, axis='x', at=at, seg=seg, angle=70)


def scroll_curl(cx, cy, r0, turns, d=1, n=28, a0=0.0):
    """Spiral (filigree curl) in the (u, y) plane."""
    pts = []
    for i in range(n + 1):
        t = i / n
        a = a0 + d * t * turns * 2 * math.pi
        r = r0 * (1 - 0.8 * t)
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts


def vine(u0, u1, yc, amp, waves, curl_r, n=80):
    """Filigree vine: sine stem with alternating spiral curls springing from the crests."""
    stem = [(u0 + (u1 - u0) * i / n, yc + amp * math.sin(i / n * waves * 2 * math.pi)) for i in range(n + 1)]
    lines = [stem]
    for k in range(int(round(waves * 2))):
        t = (k + 0.25) / (waves * 2)
        u = u0 + (u1 - u0) * t
        s = 1 if k % 2 == 0 else -1
        yb = yc + s * amp
        # curl: leaves the crest outward, rolls back in
        c = scroll_curl(u + curl_r, yb + s * curl_r * 0.15, curl_r, 1.15, d=s, n=20, a0=math.pi)
        lines.append([(u, yb)] + c)
    return lines


def flank_wire(name, lines2d, x, r, mat):
    return [wire(f'{name}{i}', [(x, u, y) for u, y in l], r, mat) for i, l in enumerate(lines2d)]


def quatrefoil(cu, cy, r, n=4, lobes=0.3, seg=32, rot=0.0):
    pts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg + rot
        rr = r * (1 - lobes + lobes * abs(math.cos(n * a / 2)))
        pts.append((cu + math.cos(a) * rr, cy + math.sin(a) * rr))
    return pts


def lancet(cu, y0, w, h, seg=6):
    """Gothic pointed-arch window outline (u, y): straight sides, two arcs meeting at a point."""
    r = w * 0.9
    ys = y0 + h - math.sqrt(max(r * r - (r - w / 2) ** 2, 1e-12))
    pts = [(cu - w / 2, y0), (cu + w / 2, y0), (cu + w / 2, ys)]
    c1u = cu + w / 2 - r
    a_top = math.acos(max(-1, min(1, (cu - c1u) / r)))
    for i in range(1, seg + 1):
        a = a_top * i / seg
        pts.append((c1u + math.cos(a) * r, ys + math.sin(a) * r))
    c2u = cu - w / 2 + r
    for i in range(seg - 1, -1, -1):
        a = math.pi - a_top * i / seg
        pts.append((c2u + math.cos(a) * r, ys + math.sin(a) * r))
    return pts


def skull(name, at, s, mat, side=-1):
    """Relief skull on a flank facing side*x at=(x, u, y): cranium, eye sockets and nose cut by
    booleans, jaw with teeth grooves. s = cranium radius."""
    x, u, y = at
    d = side
    cr = sphere(name, (x + d * s * 0.1, u, y + s * 0.2), s, mat, scale=(0.6, 0.92, 1.0), seg=12, rings=8)
    jaw = box(name + 'j', min(x, x + d * s * 0.5), max(x, x + d * s * 0.5), u - s * 0.48, u + s * 0.48, y - s * 0.85, y - s * 0.25, mat, bevel=s * 0.14, seg=1)
    eyes = join_cutters([cut_cyl((x + d * s * 0.6, u + e * s * 0.36, y + s * 0.08), s * 0.24, s * 0.7, 'x', 12) for e in (-1, 1)]
                        + [cut_prism([(u - s * 0.11, y - s * 0.3), (u + s * 0.11, y - s * 0.3), (u, y - s * 0.08)], x + d * s * 0.2, x + d * s * 1.0)])
    boolean(cr, eyes)
    teeth = join_cutters([cut_box(min(x + d * s * 0.36, x + d * s * 0.8), max(x + d * s * 0.36, x + d * s * 0.8), u + k * s * 0.22 - s * 0.025, u + k * s * 0.22 + s * 0.025, y - s * 0.75, y - s * 0.4) for k in (-1, 0, 1)])
    boolean(jaw, teeth)
    return [cr, jaw]


def rose(name, at, r, mat, side=-1):
    """Gothic rose: 3 rings of petals around a bud, facing side*x."""
    x, u, y = at
    obs = []
    for ring, (n, rr, sz, h) in enumerate([(7, 0.7, 0.44, 0.16), (5, 0.4, 0.38, 0.32), (4, 0.16, 0.28, 0.46)]):
        for i in range(n):
            a = 2 * math.pi * (i + ring * 0.5) / n
            o = sphere(f'{name}{ring}_{i}', (0, 0, 0), sz * r, mat, scale=(0.35, 1.0, 0.62), seg=7, rings=5)
            o.data.transform(Matrix.Rotation(a, 4, 'X'))
            o.data.transform(Matrix.Translation((x + side * h * r, u + math.cos(a) * rr * r, y + math.sin(a) * rr * r)))
            obs.append(o)
    obs.append(sphere(name + 'bud', (x + side * 0.55 * r, u, y), 0.17 * r, mat, scale=(0.8, 1, 1), seg=8, rings=6))
    return obs


# ------------------------------------------------------------------ finalize / join
def report(top=25):
    rows = sorted(((tris([p['ob']]), p['ob'].name) for p in PARTS), reverse=True)
    groups = {}
    for n, name in rows:
        k = name.rstrip('0123456789.-_')[:10]
        groups[k] = groups.get(k, 0) + n
    log('tris by part group', sorted(groups.items(), key=lambda kv: -kv[1])[:top])


def apply_all():
    """Booleans -> bevel -> subsurf, applied; smooth shading split by angle."""
    for p in PARTS:
        ob = p['ob']
        if p['bevel'] > 0:
            b = ob.modifiers.new('bevel', 'BEVEL')
            b.width = p['bevel']; b.segments = p['seg']; b.limit_method = 'ANGLE'
            b.angle_limit = math.radians(p['limit']); b.use_clamp_overlap = True; b.miter_outer = 'MITER_ARC'
        if p['sub']:
            s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = p['sub']; s.render_levels = p['sub']
    dg = bpy.context.evaluated_depsgraph_get()
    for p in PARTS:
        ob = p['ob']
        if not ob.modifiers:
            continue
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        old = ob.data
        ob.modifiers.clear(); ob.data = me
        bpy.data.meshes.remove(old)
    for c in CUTTERS:
        bpy.data.objects.remove(c)
    CUTTERS.clear()
    for p in PARTS:
        me = p['ob'].data
        for f in me.polygons:
            f.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(p['angle']))
    log('modifiers applied')
    report()


def join(objs, name):
    objs = [o for o in objs if o]
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
            bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def set_origin(ob, p):
    """Move the object origin (= glTF node pivot) to p (x, u, y) without moving the geometry."""
    ob.data.transform(Matrix.Translation((-p[0], -p[1], -p[2])))
    ob.location = p


def empty(name, p):
    e = bpy.data.objects.new(name, None)
    e.location = p
    bpy.context.collection.objects.link(e)
    return e


def assemble(nodes, pivots):
    """nodes: {name: [part objects]} -> joined objects named per node (origins at pivots[name]).
    Everything not listed is joined into 'body'."""
    apply_all()
    used = set()
    out = {}
    for name, obs in nodes.items():
        out[name] = join(list(obs), name)
        used.update(obs)
    out['body'] = join([p['ob'] for p in PARTS if p['ob'] not in used], 'body')
    for name, p in pivots.items():
        set_origin(out[name], p)
    return out


def tris(objs):
    return sum(len(f.vertices) - 2 for o in objs for f in o.data.polygons)


# ------------------------------------------------------------------ UV + bake
def unwrap(objs, margin=0.003):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(55), island_margin=margin, area_weight=0.0, scale_to_bounds=False)
    try:
        bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    except Exception as e:
        log('pack_islands skipped', e)
    bpy.ops.object.mode_set(mode='OBJECT')
    log('unwrapped')


def _bump_nodes(nt, kind, k):
    """Procedural height for the relief bake (object-space coordinates in metres)."""
    N = nt.nodes; L = nt.links
    tc = N.new('ShaderNodeTexCoord')

    def op(o, a=None, b=None, vb=0.0):
        m = N.new('ShaderNodeMath'); m.operation = o
        L.new(a, m.inputs[0])
        if b is not None:
            L.new(b, m.inputs[1])
        else:
            m.inputs[1].default_value = vb
        return m.outputs[0]
    if kind == 'scroll':
        # hand-engraved scrollwork: noise-warped Voronoi cells, each engraved with concentric cuts
        # (rosettes) and a crisp border line - reads as dense engraving under the clearcoat/polish
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; nz.inputs['Detail'].default_value = 2
        L.new(tc.outputs['Object'], nz.inputs['Vector'])
        mix = N.new('ShaderNodeVectorMath'); mix.operation = 'MULTIPLY_ADD'
        L.new(nz.outputs['Color'], mix.inputs[0]); mix.inputs[1].default_value = (0.004, 0.004, 0.004); L.new(tc.outputs['Object'], mix.inputs[2])
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 75
        L.new(mix.outputs[0], vo.inputs['Vector'])
        ve = N.new('ShaderNodeTexVoronoi'); ve.feature = 'DISTANCE_TO_EDGE'; ve.inputs['Scale'].default_value = 75
        L.new(mix.outputs[0], ve.inputs['Vector'])
        rings = op('ADD', op('MULTIPLY', op('SINE', op('MULTIPLY', vo.outputs['Distance'], vb=2 * math.pi * 3.0)), vb=0.3), vb=0.6)
        border = op('MINIMUM', op('MULTIPLY', ve.outputs['Distance'], vb=14.0), vb=1.0)
        return op('MULTIPLY', rings, border), 0.0004 * k
    if kind == 'knurl':
        outs = []
        for rot in (0.785, -0.785):
            mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (rot, 0, 0)
            L.new(tc.outputs['Object'], mp.inputs['Vector'])
            w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Z'; w.wave_profile = 'TRI'
            w.inputs['Scale'].default_value = 200; w.inputs['Distortion'].default_value = 0
            L.new(mp.outputs[0], w.inputs['Vector']); outs.append(w.outputs['Fac'])
        return op('MINIMUM', outs[0], outs[1]), 0.0005 * k
    return None, 0


def setup_bake_materials(img):
    for m in MATS.values():
        m.use_nodes = True
        nt = m.node_tree; N = nt.nodes; L = nt.links
        N.clear()
        out = N.new('ShaderNodeOutputMaterial')
        bsdf = N.new('ShaderNodeBsdfPrincipled')
        L.new(bsdf.outputs[0], out.inputs['Surface'])
        h, strength = _bump_nodes(nt, m['bump'], m['k'])
        if h is not None:
            bp = N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = strength
            L.new(h, bp.inputs['Height']); L.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
        tex = N.new('ShaderNodeTexImage'); tex.image = img; tex.name = 'BAKE'
        N.active = tex


def _px(img):
    a = np.empty(img.size[0] * img.size[1] * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


def save_png(arr, path):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(os.path.basename(path), w, h, alpha=False)
    img.colorspace_settings.name = 'Non-Color'
    rgba = np.ones((h, w, 4), np.float32)
    if arr.ndim == 2:
        rgba[..., 0] = rgba[..., 1] = rgba[..., 2] = arr
    else:
        rgba[..., :3] = arr[..., :3]
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path; img.file_format = 'PNG'
    img.save()


def bake(objs, outdir, prefix, size=1024, ao_size=512, samples=32, ao_dist=0.025):
    sc = bpy.context.scene
    sc.world.light_settings.distance = ao_dist
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bk = sc.render.bake
    bk.margin = 4; bk.use_clear = True
    os.makedirs(outdir, exist_ok=True)
    # AO (half resolution: it is smooth)
    img = bpy.data.images.new('bakeA', ao_size, ao_size, alpha=False, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    setup_bake_materials(img)
    sc.cycles.samples = samples
    t = time.time()
    bpy.ops.object.bake(type='AO')
    ao = np.clip(_px(img)[..., 0], 0, 1)
    # light 3x3 blur to hide sampling noise
    p = np.pad(ao, 1, mode='edge')
    ao = sum(p[1 + dy:1 + dy + ao.shape[0], 1 + dx:1 + dx + ao.shape[1]] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    save_png(ao, os.path.join(outdir, f'{prefix}_ao.png'))
    log(f'AO baked {time.time() - t:.1f}s')
    # relief normal map
    img2 = bpy.data.images.new('bakeN', size, size, alpha=False, float_buffer=True)
    img2.colorspace_settings.name = 'Non-Color'
    for m in MATS.values():
        m.node_tree.nodes['BAKE'].image = img2
    sc.cycles.samples = 1
    t = time.time()
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
    save_png(_px(img2)[..., :3], os.path.join(outdir, f'{prefix}_nrm.png'))
    log(f'normal baked {time.time() - t:.1f}s')


def export(objs, path):
    """Swap bake materials for lean export materials (names drive the three.js materials; textures ship
    separately) and merge slots that now share a material, then write the GLB."""
    for o in objs:
        if o.type != 'MESH':
            continue
        me = o.data
        names, remap = {}, []
        first = next(m for m in me.materials if m)
        for m in me.materials:
            m = m or first
            ex = m['export'] if 'export' in m else m.name
            if ex not in names:
                names[ex] = len(names)
            remap.append(names[ex])
        idx = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', idx)
        idx = np.array(remap, np.int32)[idx] if remap else idx
        me.materials.clear()
        for ex in names:
            me.materials.append(EXPORT[ex])
        me.polygons.foreach_set('material_index', idx)
        me.update()
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_texcoords=True, export_normals=True, export_tangents=True,
                              export_materials='EXPORT', export_image_format='NONE', export_animations=False,
                              export_cameras=False, export_lights=False, export_extras=False)
    log('exported', path, os.path.getsize(path) // 1024, 'KB')
