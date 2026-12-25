# "They Are Closer" (src/combat/vmRift.js), all of it that is hard: a bone to hold it by, the iron fingers that hold the break together, and the hand that takes hold of its edge from inside.
#   python -I rift.py outdir [only=part,part] [preview]
# Game space: tip -Z, the flat of the blade +-Y, 1 unit = guard to tip. Vertex colour: R = shade in the hollows, G = blood that dried there, B = bare ridge.
import sys, numpy as np, bpy, bmesh
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
args = sys.argv[1:]; out = args[0]; only = next((a[5:].split(',') for a in args if a.startswith('only=')), None); HERE = __file__.rsplit('/tools/', 1)[0]
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def noise(p, f, s=0.0): return np.sin(p[..., 0] * f + 1.3 + s + 1.7 * np.sin(p[..., 1] * f * 0.61 + s)) * np.sin(p[..., 1] * f * 1.13 + 2.1 + s + 1.3 * np.sin(p[..., 2] * f * 0.53)) * np.sin(p[..., 2] * f * 0.93 + 0.7 + s)
def wire(p, A, R, k=0.0015, flat=1.0):   # a bent rod through points, with its own thickness at each; flat: squeezed across Y
    A = np.array(A, np.float32); d = np.full(p.shape[:-1], 9.0, np.float32); sq = np.array((1, 1 / flat, 1), np.float32)
    for i in range(len(A) - 1): a, b = A[i], A[i + 1]; e = b - a; q = p - a; h = np.clip((q @ e) / (e @ e), 0, 1); d = smin(d, np.linalg.norm((q - h[..., None] * e) * sq, axis=-1) - (R[i] + (R[i + 1] - R[i]) * h), k)
    return d
def curve(P, n=7):   # Catmull-Rom
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def rod(p, P, r0, r1=None, pw=1.0, k=0.0015, flat=1.0, n=7): C = curve(P, n); t = np.linspace(0, 1, len(C)); return wire(p, C, r0 + ((r1 if r1 is not None else r0) - r0) * t ** pw, k, flat)
def torus(p, c, R, r, ax=1): q = p - np.array(c, np.float32); o = [i for i in range(3) if i != ax]; return np.hypot(np.hypot(q[..., o[0]], q[..., o[1]]) - R, q[..., ax]) - r
def rust(p, d, s=0.0, a=1.0): n = noise(p, 260, s) + 0.6 * noise(p, 610, s + 3); return d + a * (0.00038 * n + 0.0011 * np.clip(noise(p, 140, s + 5) - 0.42, 0, 1) + 0.0007 * noise(p, 60, s))
PARTS = {}
def part(name, f, lo, hi, h, tris, kind='iron', piv=(0, 0, 0)): PARTS[name] = (f, np.array(lo, float), np.array(hi, float), h, tris, kind, np.array(piv, float))

# ---- the hilt: somebody's long arm bone, bound; and where a guard should be, eight iron fingers that hold what is broken together
def grip(p):
    z = p[..., 2]; a = np.arctan2(p[..., 1], p[..., 0]); r = np.hypot(p[..., 0], p[..., 1] * 1.12); R = 0.0125 + 0.0030 * np.cos((z - 0.19) * 24) + 0.0010 * np.sin(z * 55 + 1); u = (z + 0.004 * np.sin(a + 0.6)) / 0.0125 + a / 6.2832; f = u - np.floor(u); R = R + (0.0022 * f - 0.0004) * ((z > 0.085) & (z < 0.292)); d = (r - R) * 0.8; d = smax(d, np.maximum(0.018 - z, z - 0.350), 0.004)
    for s in (-1, 1): d = smin(d, np.linalg.norm((p - np.array((0.0095 * s, 0, 0.356), np.float32)) * np.array((1, 1.05, 0.85), np.float32), axis=-1) - 0.0165, 0.007)      # the head of the bone: two knuckles
    d = smax(d, -(np.hypot(p[..., 0], p[..., 2] - 0.382) - 0.0075), 0.004)
    for zc, w in ((0.078, 0.0048), (0.300, 0.0042)): d = smin(d, torus(p, (0, 0, zc), 0.0150, w, 2), 0.002)
    return rust(p, d, 2)
part('grip', grip, (-0.036, -0.026, 0.010), (0.036, 0.026, 0.384), 0.00125, 4200)
def fingers(p):
    d = smin(np.linalg.norm((p - np.array((0, 0, 0.040), np.float32)) * np.array((0.62, 1.15, 0.80), np.float32), axis=-1) - 0.0215, rod(p, [(-0.026, 0, 0.030), (0, 0, 0.026), (0.026, 0, 0.030)], 0.0125, 0.0125), 0.008)
    for s in (-1, 1):
        for k, (x0, x1, x2, z1, z2, up, r) in enumerate(((0.012, 0.020, 0.016, -0.030, -0.128, 1, 0.0066), (0.022, 0.046, 0.044, -0.022, -0.176, -1, 0.0070), (0.030, 0.071, 0.077, -0.010, -0.192, 1, 0.0068), (0.034, 0.090, 0.106, 0.010, -0.140, -1, 0.0058))):
            x0, x1, x2 = x0 * s, x1 * s + 0.003 * (k % 2), x2 * s - 0.004 * (s > 0) * (k % 3); u = up * s; z2 = z2 - 0.014 * (s > 0) * (k % 2); C = [(x0, 0.004 * u, 0.034), (x1 * 0.80, 0.0150 * u, 0.018 + 0.25 * z1), (x1, 0.0200 * u, z1 - 0.012), (x1 * 0.45 + x2 * 0.55, 0.0215 * u, z1 * 0.45 + z2 * 0.55), (x2, 0.0125 * u, z2 + 0.014), (x2 * 0.97, 0.0030 * u, z2 - 0.012)]
            q = rod(p, C, r, 0.0008, 1.9, k=0.0015, flat=0.92, n=7); d = smin(d, q, 0.0035)
            for c, w in ((C[2], 1.32), (C[3], 1.20)): d = smin(d, np.linalg.norm((p - np.array(c, np.float32)) * np.array((1, 1, 0.72), np.float32), axis=-1) - r * w * (0.95 if c is C[2] else 0.82), 0.003)      # the joints are thicker than what is between them: nobody has eaten there for long
    return rust(p, d, 9, 0.8)
part('fingers', fingers, (-0.118, -0.034, -0.222), (0.118, 0.034, 0.068), 0.0013, 9000)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
for name, (f, lo, hi, H, tris, kind, piv) in PARTS.items():
    if only and name not in only: continue
    lo = lo - 2 * H; hi = hi + 2 * H; G = np.stack(np.meshgrid(*[np.arange(lo[k], hi[k] + H, H, dtype=np.float32) for k in range(3)], indexing='ij'), -1); D = f(G).astype(np.float32); V, T, _, _ = marching_cubes(D, 0, spacing=(H,) * 3)
    cav = gaussian_filter(D, 0.0045 / H) - D; fine = gaussian_filter(D, 0.0018 / H) - D; ix = tuple(np.clip(np.round(V / H).astype(int), 0, np.array(D.shape) - 1).T); cv, fn = cav[ix], fine[ix]; hollow = np.clip(0.35 - (cv - np.median(cv)) / 0.0016, 0, 1); ridge = np.clip((fn - np.median(fn)) / 0.0004, -1, 1); V = V + lo
    me = bpy.data.meshes.new(name); me.from_pydata((V - piv).tolist(), [], T[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.stack([1 - 0.85 * hollow, hollow, np.clip(0.5 + 0.5 * ridge, 0, 1), np.ones(len(V))], 1).astype(np.float32).ravel()); me.color_attributes.active_color = a
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth(); o.location = piv.tolist(); me.materials.append(bpy.data.materials.get(kind) or bpy.data.materials.new(kind)); print('N', name, len(o.data.polygons), [round(x, 3) for x in o.dimensions], flush=True)

# ---- the hand: the game's own (its rest pose), bent twice: 'reach' (the mesh) and 'grip' (its morph). Fingers +X, back +Y; origin: where the edge of the wound runs under the fingers
if not only or 'hand' in only:
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=HERE + '/src/assets/weapons/arms.glb'); new = [o for o in bpy.data.objects if o not in had]; arm = next(o for o in new if o.type == 'ARMATURE'); src = next(o for o in new if o.type == 'MESH' and o.name.startswith('arms')); W2 = arm.matrix_world; Jt = {b.name: np.array(W2 @ b.head_local) for b in arm.data.bones}
    bm = bmesh.new(); bm.from_mesh(src.data); bm.transform(src.matrix_world); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x > -0.752], context='VERTS'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.ensure_lookup_table(); seen = set(); best = []   # skin only: no rings, no chains
    for v in bm.verts:
        if v in seen: continue
        st = [v]; seen.add(v); c = []
        while st:
            u = st.pop(); c.append(u)
            for e in u.link_edges:
                w = e.other_vert(u)
                if w not in seen: seen.add(w); st.append(w)
        best.append(c)
    best.sort(key=len, reverse=True); print('N islands', [len(c) for c in best[:9]]); bmesh.ops.delete(bm, geom=[v for c in best if len(c) < 0.03 * len(best[0]) or max(u.co.x for u in c) - min(u.co.x for u in c) < 0.012 for v in c] if len(best) > 1 else [], context='VERTS'); me = bpy.data.meshes.new('hand'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('hand', me); sc.collection.objects.link(o)
    for g in src.vertex_groups: o.vertex_groups.new(name=g.name)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = 3000 / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); me = o.data
    V = np.array([v.co[:] for v in me.vertices]); names = [g.name for g in o.vertex_groups]; W = np.zeros((len(V), len(names)))
    for v in me.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    W /= W.sum(1, keepdims=True) + 1e-9
    def Rm(ax, a): a = np.radians(a); ax = np.array(ax, float); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
    def pose(flex, spread, thumb, pitch, at):   # flex[finger] = three angles down; spread sideways; pitch: the whole hand
        M = {n: (np.eye(3), np.zeros(3)) for n in names}
        for f in ('point', 'middle', 'ring', 'pink', 'thumb'):
            R = np.eye(3); t = np.zeros(3); fl = thumb if f == 'thumb' else flex[f]
            for j in range(4):
                n = f'R_{f}{j + 1}'; c = Jt[n]; an = fl[j] if j < len(fl) else 0; half = Rm((0, 1, 0), -an / 2); q = Rm((0, 1, 0), -an)
                if j == 0: s = Rm((0, 0, 1), spread.get(f, 0)); q = s @ q; half = Rm((0, 0, 1), spread.get(f, 0) / 2) @ half
                h = n + 'h'; Rh = R @ half; 
                if h in M: M[h] = (Rh, R @ c + t - Rh @ c)
                Rn = R @ q; t = R @ c + t - Rn @ c; R = Rn; M[n] = (R, t)
        P = np.zeros_like(V)
        for i, n in enumerate(names):
            if W[:, i].any(): R, t = M[n]; P += W[:, i:i + 1] * (V @ R.T + t)
        c = Jt['R_middle1']; P = (P - c) @ Rm((0, 1, 0), pitch).T; P = np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1); return P + np.array(at)
    reach = pose({'point': (-14, 22, 26), 'middle': (-20, 16, 22), 'ring': (-10, 26, 30), 'pink': (-16, 34, 34)}, {'point': -11, 'middle': -3, 'ring': 6, 'pink': 15}, (20, 14, 20), 24, (-0.075, -0.004, 0))
    grip = pose({'point': (14, 66, 44), 'middle': (8, 74, 40), 'ring': (12, 70, 46), 'pink': (18, 62, 48)}, {'point': -7, 'middle': -1, 'ring': 4, 'pink': 11}, (40, 20, 30), 30, (-0.040, -0.004, 0))
    for v, c in zip(me.vertices, reach): v.co = c
    o.shape_key_add(name='Basis'); k = o.shape_key_add(name='grip')
    for d, c in zip(k.data, grip): d.co = c
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    me.materials.clear(); me.materials.append(bpy.data.materials.new('flesh'))
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    for a in [a.name for a in me.color_attributes]: me.color_attributes.remove(me.color_attributes[a])
    for p in me.polygons: p.use_smooth = True
    for q in new: bpy.data.objects.remove(q)
    print('N hand', len(me.polygons), np.ptp(reach, 0).round(3), np.ptp(grip, 0).round(3))
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=out + ('/rift_part.glb' if only else '/rift.glb'), export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=False, export_materials='EXPORT', export_morph=True, export_morph_normal=True)
if 'preview' in args:
    from mathutils import Vector, Matrix
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.12, .11, .12, 1); sc.view_settings.view_transform = 'Standard'
    for nm, col, mt, ro in (('iron', (.16, .15, .15), .9, .42), ('cloth', (.22, .16, .12), 0, .9), ('flesh', (.35, .16, .13), 0, .4)):
        M = bpy.data.materials.get(nm)
        if M: M.use_nodes = True; B = M.node_tree.nodes['Principled BSDF']; B.inputs['Base Color'].default_value = (*col, 1); B.inputs['Metallic'].default_value = mt; B.inputs['Roughness'].default_value = ro
    O = {o.name: o for o in sc.objects}
    def dup(n, loc, sc_=(1, 1, 1), rot=0, grip=0):
        q = O[n].copy(); q.data = O[n].data.copy(); q.location = loc; q.scale = sc_; q.rotation_euler = (0, rot, 0); sc.collection.objects.link(q)
        if grip: q.data.shape_keys.key_blocks['grip'].value = grip
    if 'hand' in O: O['hand'].location = (.02, 0, -.36); dup('hand', (.24, 0, -.36), grip=1)
    for loc, e, col, sz in (((0.8, 1.4, 0.4), 26, (1, .93, .85), .5), ((-1.2, .5, -.9), 30, (1, .5, .45), .7)):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.color = col; L.size = sz; q = bpy.data.objects.new('l', L); q.location = loc; q.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    for n, eye, to, fov, res, up in (('top', (.02, 1.6, -.0), (.02, 0, -.0), 36, (900, 900), (0, 0, -1)), ('side', (.9, .7, -.5), (.06, 0, -.12), 34, (900, 700), (0, 1, 0)), ('hand', (.45, .30, -.62), (.11, 0, -.36), 36, (900, 600), (0, 1, 0))):
        c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); q = bpy.data.objects.new('c', c); z = (Vector(eye) - Vector(to)).normalized(); xv = Vector(up).cross(z).normalized(); q.location = eye; q.rotation_euler = Matrix((xv, z.cross(xv), z)).transposed().to_euler(); sc.collection.objects.link(q); sc.camera = q; c.clip_start = .01; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{out}/w_{n}.png'; bpy.ops.render.render(write_still=True)
