# Statues of the Violet Coven, cut from three user sculpts (no textures): kit_idol (ring-horned demon, thighs up), kit_seraph (six-armed robed
# figure, arms fanned out), kit_beast (crouching spiked demon). Decimated, AO baked into vertex colours.
#   python -I coven_idols.py <blackdemon.obj> <daemonium.(fbx|obj|glb)> <demonbase.fbx> <out.glb>
import bpy, sys, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OBJ, DAE, BASE, OUT = sys.argv[-4:]
bpy.ops.wm.read_factory_settings(use_empty=True)
def load(p):
    old = set(bpy.data.objects); e = p.lower().rsplit('.', 1)[1]
    if e == 'obj': bpy.ops.wm.obj_import(filepath=p, forward_axis='NEGATIVE_Z', up_axis='Y')
    elif e == 'fbx': bpy.ops.import_scene.fbx(filepath=p, use_anim=False)
    else: bpy.ops.import_scene.gltf(filepath=p)
    dg = bpy.context.evaluated_depsgraph_get(); V, F = [], []
    for o in set(bpy.data.objects) - old:
        if o.type != 'MESH': continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); b = len(V)
        V += [v.co.copy() for v in me.vertices]; F += [[b + i for i in q.vertices] for q in me.polygons]
    for o in set(bpy.data.objects) - old: bpy.data.objects.remove(o)
    return V, F
def make(name, V, F, tris, warp=None, keep=None, ang=50):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new('kit_' + name, me); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4 * max((Vector(v) for v in V), key=lambda v: v.length).length); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    if warp:
        for v in me.vertices: v.co = warp(v.co)
    if keep:
        import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, keep), plane_no=(0, 0, 1), clear_inner=True); bm.to_mesh(me); bm.free()
    if len(me.polygons) > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; C = np.array([v.co for v in me.vertices]); lo, hi = C.min(0), C.max(0); k = 1 / (hi[2] - lo[2]); c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    for v in me.vertices: v.co = (v.co - c) * k
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
    B = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons]); N = 48; H = []
    for i in range(N): u = (i + .5) / N; a = i * 2.39996; r = math.sqrt(u); H.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    col = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
    for v in me.vertices:
        n = v.normal; t = n.orthogonal().normalized(); b = n.cross(t); q = v.co + n * .004; h = 0
        for x, y, z in H:
            d = B.ray_cast(q, t * x + b * y + n * z, .4)[3]
            if d is not None: h += 1 - (d / .4) ** .5
        a = max(.05, 1 - 1.15 * h / N) ** 1.3; col.data[v.index].color_srgb = (a, a, a, 1)
    m = bpy.data.materials.new(name); m.use_nodes = True; me.materials.clear(); me.materials.append(m); print('N', name, len(me.polygons), (hi - lo) * k)
    return o
def fan(V, F):   # each pair of arms turns about its shoulder: the top one up, the bottom one down
    par = {i: i for i, v in enumerate(V) if abs(v.x) > .21 and v.z > 1.35}
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    key = {}
    for i in par: k = tuple(round(c, 4) for c in V[i]); par[root(i)] = root(key.setdefault(k, i))   # the seams of the import
    for f in F:
        q = [i for i in f if i in par]
        for a, b in zip(q, q[1:]): par[root(a)] = root(b)
    G = {}
    for i in par: G.setdefault(root(i), []).append(i)
    for side in (-1, 1):
        A = sorted([g for g in G.values() if V[g[0]].x * side > 0 and max(abs(V[i].x) for i in g) > .6], key=lambda g: -sum(V[i].z for i in g) / len(g)); print('N arms', side, [(len(g), round(sum(V[i].z for i in g) / len(g), 2)) for g in A])
        for g, a in zip(A, (52, 14, -30)):
            near = [V[i] for i in g if abs(V[i].x) < .26]; h = sum(v.z for v in near) / len(near)
            for i in g:
                v = V[i]; x = abs(v.x); k = min(1, (x - .21) / .1); k = k * k * (3 - 2 * k); t = math.radians(a) * k; dx, dz = x - .21, v.z - h
                v.x = side * (.21 + dx * math.cos(t) - dz * math.sin(t)); v.z = h + dx * math.sin(t) + dz * math.cos(t)
V, F = load(OBJ); C = np.array(V); lo, hi = C.min(0), C.max(0); print('N obj', lo, hi)
make('idol', V, F, 24000, keep=lo[2] + .30 * (hi[2] - lo[2]))
V, F = load(DAE); C = np.array(V); print('N dae', C.min(0), C.max(0))
fan(V, F); make('seraph', V, F, 6500)
V, F = load(BASE); C = np.array(V); print('N base', C.min(0), C.max(0))
make('beast', V, F, 7000)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False)
