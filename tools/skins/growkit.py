# The small things that grow on living weapon skins (src/combat/vmGrowth.js): a skull, a dead face, a lidded socket, a grasping hand of bones.
# Sculpted here from distance fields, cut into surfaces, thinned, with ambient shade in the vertex colours.   python -I growkit.py outdir [names]
import sys, numpy as np, bpy, mathutils
from skimage.measure import marching_cubes
A = sys.argv[1:]; A = A[A.index("--") + 1:] if "--" in A else A; out = A[0]; want = A[1].split(",") if len(A) > 1 else None
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):   # ellipsoid, near enough to a distance
    q = p - np.array(c); r = np.array(r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def cap(p, a, b, r0, r1=None):
    a = np.array(a, float); b = np.array(b, float); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); r1 = r0 if r1 is None else r1; return np.linalg.norm(p - a - h[..., None] * d, axis=-1) - (r0 + (r1 - r0) * h)
def sym(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def noise(p, f, s=0): return (np.sin(p[..., 0] * f + 1.3 + s) * np.sin(p[..., 1] * f * 1.13 + 2.1 + s) * np.sin(p[..., 2] * f * 0.93 + 0.7 + s))
# x right, y toward the face, z up; about one unit tall
def skull(p, part=0):   # part 1: the head without its jaw, 2: the jaw alone
    s = sym(p); d = ell(p, (0, -0.10, 0.16), (0.36, 0.47, 0.36)); d = smin(d, ell(s, (0.10, 0.20, 0.14), (0.22, 0.17, 0.20)), 0.08)            # vault, brow
    d = smax(d, -ell(s, (0.40, 0.14, 0.05), (0.12, 0.26, 0.22)), 0.07)                                                                           # temples
    d = smin(d, cap(s, (0.05, 0.335, 0.045), (0.24, 0.27, 0.06), 0.045, 0.035), 0.05)                                                             # brow ridge
    d = smin(d, cap(s, (0.21, 0.27, -0.13), (0.31, 0.10, -0.10), 0.05, 0.035), 0.05); d = smin(d, cap(s, (0.31, 0.10, -0.10), (0.34, -0.10, -0.05), 0.032, 0.03), 0.03)   # cheekbone and arch
    d = smin(d, ell(p, (0, 0.21, -0.21), (0.18, 0.16, 0.15)), 0.07); d = smin(d, cap(p, (0, 0.345, 0.03), (0, 0.375, -0.06), 0.032, 0.026), 0.03)   # upper jaw, nose bone
    d = smax(d, -ell(s, (0.145, 0.345, -0.035), (0.098, 0.17, 0.088)), 0.025); d = smax(d, -ell(s, (0.035, 0.38, -0.135), (0.040, 0.13, 0.062)), 0.018)   # sockets, nose
    d = smax(d, -ell(p, (0, -0.02, -0.33), (0.23, 0.22, 0.13)), 0.05)
    jaw = np.full(d.shape, 9.0); pts = [(0, 0.335), (0.09, 0.31), (0.16, 0.22), (0.215, 0.08), (0.25, -0.05)]; Z = [-0.50, -0.495, -0.47, -0.42, -0.36]
    for i in range(4): jaw = smin(jaw, cap(s, (*pts[i], Z[i]), (*pts[i + 1], Z[i + 1]), 0.052 - 0.006 * i, 0.046 - 0.006 * i), 0.03)
    jaw = smin(jaw, cap(s, (0.25, -0.05, -0.36), (0.285, -0.07, -0.13), 0.042, 0.03), 0.04); d = np.minimum(d, jaw) if part == 0 else d
    for i in range(6):   # teeth, gappy
        a = 0.09 + i * 0.27; x, y = 0.155 * np.sin(a), 0.165 + 0.185 * np.cos(a)
        if i != 3: d = smin(d, cap(s, (x, y, -0.29), (x * 0.98, y + 0.008, -0.375 + (0.02 if i > 3 else 0)), 0.026, 0.020), 0.008)
        low = cap(s, (x * 1.02, y - 0.012, -0.47), (x, y - 0.006, -0.405 + (0.02 if i in (2, 5) else 0)), 0.024, 0.015)
        if part == 0: d = smin(d, low, 0.010)
        else: jaw = smin(jaw, low, 0.010)
    if part == 2: return jaw + 0.004 * noise(p, 34) + 0.003 * noise(p, 71, 1)
    d = d + 0.004 * noise(p, 34) + 0.003 * noise(p, 71, 1); q = p[..., 0] - 0.12 - 0.05 * np.sin(p[..., 2] * 17) - 0.02 * np.sin(p[..., 2] * 41); return smax(d, -(np.maximum(np.abs(q) - 0.007, np.maximum(0.17 - p[..., 2], np.abs(ell(p, (0, -0.10, 0.16), (0.36, 0.47, 0.36))) - 0.03))), 0.006)   # a crack over the vault
def face(p):   # porcelain, screaming, nothing behind it
    s = sym(p); o = ell(p, (0, -0.06, 0), (0.36, 0.34, 0.52)); o = smax(o, -(p[..., 1] - 0.0), 0.02); d = smin(o, cap(p, (0, 0.27, 0.13), (0, 0.345, -0.055), 0.035, 0.052), 0.06); d = smin(d, ell(s, (0.032, 0.30, -0.07), (0.035, 0.04, 0.028)), 0.02)
    d = smin(d, cap(s, (0.05, 0.27, 0.165), (0.22, 0.20, 0.10), 0.03, 0.022), 0.05); d = smin(d, ell(s, (0.17, 0.19, -0.05), (0.10, 0.08, 0.09)), 0.08); d = smin(d, ell(p, (0, 0.20, -0.40), (0.10, 0.10, 0.08)), 0.06)
    lip = ell(p, (0, 0.24, -0.235), (0.105, 0.075, 0.135)); d = smin(d, np.maximum(np.abs(lip) - 0.022, -(p[..., 1] - 0.18)), 0.03); d = smax(d, -ell(p, (0, 0.26, -0.235), (0.082, 0.30, 0.112)), 0.012)
    d = smax(d, -ell(s, (0.155, 0.24, 0.045), (0.088, 0.30, 0.050)), 0.015); d = smax(d, -cap(s, (0.17, 0.33, 0.0), (0.20, 0.26, -0.22), 0.014, 0.007), 0.012)   # eyes and what ran out of them
    d = smax(d, -ell(p, (0, -0.10, 0), (0.33, 0.31, 0.49)), 0.012); q = p[..., 0] + 0.10 + 0.05 * np.sin(p[..., 2] * 13) + 0.018 * np.sin(p[..., 2] * 37); d = smax(d, -(np.maximum(np.abs(q) - 0.007, 0.08 - p[..., 2])), 0.004)
    chip = ell(p, (0.27, 0.15, 0.40), (0.16, 0.3, 0.13)) + 0.02 * noise(p, 40); return smax(d, -chip, 0.006)
def lids(p):   # a socket of raw meat with heavy lids; the ball itself is made in the game
    s = p; r = ell(p, (0, 0, 0), (0.50, 0.20, 0.36)); r = r + 0.022 * noise(p, 17) + 0.012 * noise(p, 33, 2); ball = np.linalg.norm(p - np.array((0, -0.02, 0)), axis=-1) - 0.275; shell = np.maximum(np.abs(ball) - 0.045, -(p[..., 1] + 0.02))
    x = p[..., 0]; up = 0.105 * np.cos(np.clip(x * 5.2, -1.57, 1.57)) + 0.01; dn = -0.10 * np.cos(np.clip(x * 5.0, -1.57, 1.57)) - 0.005; slit = np.maximum(p[..., 2] - up, dn - p[..., 2]); d = smin(r, shell, 0.07); d = smax(d, -np.maximum(slit, -(p[..., 1])), 0.02); d = smax(d, -(np.linalg.norm(p - np.array((0, -0.02, 0)), axis=-1) - 0.232), 0.01)
    for k in range(9): a = -0.9 + k * 0.225; d = smin(d, cap(p, (0.27 * np.sin(a), 0.255 * np.cos(a) - 0.0, 0.13 * np.cos(a * 1.3) + 0.03), (0.40 * np.sin(a), 0.33 * np.cos(a), 0.27 * np.cos(a * 1.1) + 0.02), 0.016, 0.004), 0.012)
    return d
def hand(p):   # bones that hold on: closes round -y, wrist at the bottom
    d = np.full(p.shape[:-1], 9.0)
    def bone(a, b, r):
        nonlocal d; d = np.minimum(d, smin(cap(p, a, b, r * 0.62), smin(cap(p, a, a + (np.array(b) - a) * 0.01, r), cap(p, b, b + (np.array(a) - b) * 0.01, r * 0.9), 0.001), r * 0.9))
    for i, (x, L) in enumerate(((-0.17, 0.92), (-0.055, 1.05), (0.06, 1.0), (0.17, 0.82))):
        P = [np.array((x * 0.55, 0.02, -0.30)), np.array((x, 0.10, 0.02))]; a = 0.15 + 0.1 * (i % 2)
        for k, l in enumerate((0.22, 0.16, 0.13)): P.append(P[-1] + l * L * np.array((x * 0.35, -np.sin(a), np.cos(a)))); a += 0.85 if k else 0.95
        for k in range(4): bone(P[k], P[k + 1], (0.045, 0.043, 0.036, 0.030)[k])
    for a, b, r in (((-0.10, 0.02, -0.32), (-0.27, -0.03, -0.14), 0.046), ((-0.27, -0.03, -0.14), (-0.31, -0.15, 0.0), 0.040), ((-0.31, -0.15, 0.0), (-0.28, -0.27, 0.06), 0.032), ((-0.05, 0.0, -0.36), (-0.055, -0.01, -0.62), 0.05), ((0.06, 0.0, -0.36), (0.055, -0.01, -0.60), 0.042)): bone(np.array(a), np.array(b), r)
    for x, z in ((-0.08, -0.34), (0.0, -0.33), (0.075, -0.34), (-0.03, -0.39), (0.05, -0.39)): d = smin(d, ell(p, (x, 0.01, z), (0.05, 0.045, 0.045)), 0.012)
    return d + 0.003 * noise(p, 60)
def cranium(p): return skull(p, 1)
def jaw(p): return skull(p, 2)
def heart(p):   # torn out with its vessels still on it; the point hangs down
    q = p.copy(); q[..., 0] = p[..., 0] + 0.22 * (p[..., 2]); d = ell(q, (0.02, 0, -0.10), (0.27, 0.23, 0.36)); d = smin(d, ell(p, (-0.13, 0.05, 0.13), (0.20, 0.19, 0.20)), 0.09); d = smin(d, ell(p, (0.15, 0.02, 0.16), (0.18, 0.18, 0.17)), 0.07)
    tubes = [((-0.02, 0.0, 0.18), (-0.04, 0.02, 0.42), 0.085, 0.075), ((-0.04, 0.02, 0.42), (0.14, -0.03, 0.55), 0.075, 0.06), ((0.14, -0.03, 0.55), (0.27, -0.10, 0.42), 0.06, 0.05), ((0.10, 0.08, 0.2), (0.17, 0.13, 0.47), 0.06, 0.05), ((-0.2, -0.02, 0.16), (-0.27, -0.03, 0.50), 0.055, 0.045), ((-0.04, 0.02, 0.44), (-0.10, 0.03, 0.64), 0.035, 0.026)]
    for a, b, r0, r1 in tubes: d = smin(d, cap(p, a, b, r0, r1), 0.05)
    for a, b, r in (((-0.04, 0.02, 0.6), (-0.115, 0.035, 0.72), 0.015), ((0.165, 0.125, 0.42), (0.185, 0.14, 0.56), 0.032), ((-0.262, -0.03, 0.42), (-0.28, -0.03, 0.58), 0.028)): d = smax(d, -cap(p, a, b, r), 0.01)
    for pts in ([(0.02, 0.26, 0.12), (0.06, 0.25, -0.05), (0.10, 0.2, -0.22), (0.12, 0.12, -0.36)], [(0.06, 0.25, -0.05), (0.18, 0.18, -0.14), (0.24, 0.08, -0.22)], [(0.02, 0.26, 0.10), (-0.10, 0.23, -0.06), (-0.06, 0.2, -0.25)], [(0.1, 0.2, -0.2), (0.0, 0.18, -0.32)]):
        for a, b in zip(pts, pts[1:]): d = smin(d, cap(p, a, b, 0.02, 0.014), 0.022)   # the veins that stand out on it
    return d + 0.010 * noise(p, 15) + 0.005 * noise(p, 37, 2) - 0.012 * np.abs(np.sin(p[..., 0] * 21 + p[..., 2] * 13 + 3 * p[..., 1]))
def vert(p):   # one bone of a spine: the spike points up, the spine runs along y
    s = sym(p); d = cap(p, (0, -0.17, -0.12), (0, 0.17, -0.12), 0.17); d = smax(d, -(np.linalg.norm(p[..., [0, 2]] - np.array((0, 0.09)), axis=-1) - 0.075), 0.02)
    d = np.maximum(d, np.abs(p[..., 1]) - 0.24); d = smin(d, cap(s, (0.10, 0, 0.0), (0.0, -0.02, 0.22), 0.055, 0.05), 0.05); d = smin(d, cap(p, (0, -0.02, 0.2), (0, -0.24, 0.62), 0.062, 0.022), 0.05); d = smin(d, cap(s, (0.12, 0, 0.0), (0.42, -0.13, 0.10), 0.055, 0.032), 0.05); d = smin(d, cap(s, (0.10, 0.02, 0.08), (0.13, 0.22, 0.14), 0.045, 0.03), 0.04)
    return d + 0.006 * noise(p, 27) + 0.004 * noise(p, 61, 1)
def crow(p):   # the bird that waits: a long split beak, holes for eyes
    s = sym(p); d = ell(p, (0, -0.30, 0.05), (0.21, 0.26, 0.20)); d = smin(d, ell(s, (0.09, -0.12, 0.06), (0.09, 0.14, 0.11)), 0.06)
    up = [(0, -0.05, 0.09), (0, 0.25, 0.09), (0, 0.50, 0.02), (0, 0.66, -0.12)]; R = [0.115, 0.085, 0.052, 0.010]
    for i in range(3): d = smin(d, cap(p, up[i], up[i + 1], R[i], R[i + 1]), 0.04)
    low = cap(p, (0, -0.10, -0.12), (0, 0.24, -0.14), 0.062, 0.05); low = smin(low, cap(p, (0, 0.24, -0.14), (0, 0.52, -0.21), 0.05, 0.010), 0.03); low = smin(low, cap(s, (0.05, -0.1, -0.12), (0.16, -0.34, -0.06), 0.045, 0.04), 0.04); d = np.minimum(d, low)
    d = smax(d, -ell(s, (0.17, -0.13, 0.08), (0.11, 0.105, 0.098)), 0.02); d = smax(d, -cap(s, (0.075, 0.10, 0.12), (0.055, 0.26, 0.105), 0.030, 0.018), 0.012); d = smax(d, -ell(p, (0, -0.30, 0.05), (0.17, 0.22, 0.155)), 0.01)
    return d + 0.004 * noise(p, 41) + 0.003 * noise(p, 83, 1)
KIT = {'skull': (skull, 2600), 'face': (face, 2000), 'lids': (lids, 1700), 'hand': (hand, 2400), 'cranium': (cranium, 3400), 'jaw': (jaw, 1300), 'heart': (heart, 3000), 'vert': (vert, 700), 'crow': (crow, 1800)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 0.35; made = []
N = 150; L = 0.75; ax = np.linspace(-L, L, N); G = np.stack(np.meshgrid(ax, ax, ax, indexing='ij'), -1)
for i, (name, (f, tris)) in enumerate(KIT.items()):
    if want and name not in want: continue
    V, F, _, _ = marching_cubes(f(G).astype(np.float32), 0, spacing=(ax[1] - ax[0],) * 3); V = V - L; me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.update()
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth(); me.materials.append(bpy.data.materials.new(name)); a = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = a
    o.location.x = i * 4; bpy.context.view_layer.update(); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); o.location.x = 0; made.append(o); print('N', name, len(me.polygons), [round(x, 2) for x in o.dimensions])
bpy.ops.export_scene.gltf(filepath=out + '/kit.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=True)
