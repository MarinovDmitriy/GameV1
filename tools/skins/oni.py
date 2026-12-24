# The split demon of SAYONARA (src/combat/vmSignature.js, makePair): a hannya in five parts, cut in two by the game. Same way as growkit.py.
#   python -I oni.py outdir
import sys, numpy as np, bpy
from skimage.measure import marching_cubes
out = sys.argv[-1]
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):   # ellipsoid, near enough to a distance
    q = p - np.array(c); r = np.array(r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def cap(p, a, b, r0, r1=None):
    a = np.array(a, float); b = np.array(b, float); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); r1 = r0 if r1 is None else r1; return np.linalg.norm(p - a - h[..., None] * d, axis=-1) - (r0 + (r1 - r0) * h)
def sym(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def noise(p, f, s=0): return (np.sin(p[..., 0] * f + 1.3 + s) * np.sin(p[..., 1] * f * 1.13 + 2.1 + s) * np.sin(p[..., 2] * f * 0.93 + 0.7 + s))
# x right, y toward the face, z up; the face is about one unit tall, the horns stand over it
def rot(p, c, a): q = p - np.array(c, p.dtype); s, k = np.sin(a), np.cos(a); r = q.copy(); r[..., 0] = q[..., 0] * k + q[..., 2] * s; r[..., 2] = -q[..., 0] * s + q[..., 2] * k; return r
def chain(p, P, R, k):
    d = cap(p, P[0], P[1], R[0], R[1])
    for i in range(1, len(P) - 1): d = smin(d, cap(p, P[i], P[i + 1], R[i], R[i + 1]), k)
    return d
LIP = [(0, 0.335, -0.135), (0.09, 0.315, -0.150), (0.18, 0.245, -0.125), (0.255, 0.13, -0.05), (0.285, 0.05, 0.03)]
LOW = [(0, 0.300, -0.43), (0.09, 0.275, -0.415), (0.18, 0.20, -0.355), (0.250, 0.09, -0.235), (0.285, 0.0, -0.07)]
def oniface(p):
    s = sym(p); d = ell(p, (0, -0.10, 0.13), (0.335, 0.36, 0.40)); d = smin(d, ell(s, (0.10, 0.10, 0.02), (0.22, 0.20, 0.20)), 0.08)
    d = smin(d, chain(s, [(0.035, 0.275, 0.115), (0.12, 0.285, 0.175), (0.235, 0.205, 0.275), (0.30, 0.08, 0.31)], [0.050, 0.055, 0.042, 0.02], 0.03), 0.035)      # the frown, thrown up at its ends
    for a, b, r in (((0.0, 0.285, 0.16), (0.035, 0.275, 0.29), 0.020), ((0.06, 0.29, 0.21), (0.115, 0.23, 0.34), 0.017), ((0.13, 0.265, 0.235), (0.20, 0.17, 0.36), 0.014)): d = smin(d, cap(s, a, b, r, r * 0.4), 0.022)   # knots over it
    d = smin(d, cap(p, (0, 0.285, 0.10), (0, 0.405, -0.035), 0.036, 0.050), 0.04); d = smin(d, ell(s, (0.055, 0.350, -0.055), (0.042, 0.05, 0.034)), 0.02)               # nose
    d = smax(d, -ell(s, (0.036, 0.385, -0.078), (0.017, 0.045, 0.018)), 0.008)
    for i in range(2): d = smin(d, cap(s, (0.015, 0.325 + 0.028 * i, 0.085 - 0.05 * i), (0.070, 0.295 + 0.02 * i, 0.10 - 0.055 * i), 0.013, 0.006), 0.012)               # the snarl wrinkles the bridge
    d = smin(d, chain(s, [(0.10, 0.27, -0.045), (0.20, 0.225, 0.005), (0.295, 0.09, 0.075)], [0.030, 0.055, 0.030], 0.04), 0.035)                                      # cheekbone, sharp
    d = smax(d, -chain(s, [(0.085, 0.345, -0.085), (0.165, 0.290, -0.070), (0.245, 0.175, -0.01)], [0.012, 0.020, 0.012], 0.02), 0.03)
    e = rot(s, (0.150, 0.27, 0.070), 0.40); sock = ell(e, (0, 0, 0), (0.092, 0.16, 0.046)); d = smin(d, np.maximum(ell(e, (0, -0.02, 0), (0.112, 0.105, 0.066)), -9), 0.018); d = smax(d, -sock, 0.012)
    lip = chain(s, LIP, [0.030, 0.030, 0.026, 0.020, 0.010], 0.02); d = smin(d, lip, 0.018)
    x = np.abs(p[..., 0]); zc = np.interp(x, [0, 0.09, 0.18, 0.255, 0.285, 0.36], [-0.140, -0.155, -0.132, -0.055, 0.02, 0.10]); d = smax(d, zc - 0.012 - p[..., 2], 0.012)                    # nothing under the lip
    d = smax(d, -ell(p, (0, -0.14, 0.13), (0.295, 0.37, 0.355)), 0.012); d = smax(d, -0.16 - p[..., 1], 0.01)
    q = p[..., 0] - 0.17 - 0.05 * np.sin(p[..., 2] * 15) - 0.018 * np.sin(p[..., 2] * 43); d = smax(d, -np.maximum(np.abs(q) - 0.006, 0.20 - p[..., 2]), 0.004); q = p[..., 0] + 0.22 + 0.06 * np.sin(p[..., 2] * 11 + 1) + 0.012 * np.sin(p[..., 2] * 51); d = smax(d, -np.maximum(np.abs(q) - 0.005, np.abs(p[..., 2] + 0.02) - 0.12), 0.004)
    return d + 0.0022 * noise(p, 38) + 0.0016 * noise(p, 83, 1)
def onijaw(p):
    s = sym(p); d = chain(s, LOW, [0.040, 0.040, 0.036, 0.032, 0.026], 0.02); d = smin(d, ell(p, (0, 0.265, -0.52), (0.105, 0.085, 0.085)), 0.05); d = smin(d, cap(s, (0.09, 0.23, -0.49), (0.235, 0.05, -0.29), 0.040, 0.028), 0.05)
    lip = chain(s, [(x, y + 0.012, z + 0.030) for x, y, z in LOW[:4]], [0.022, 0.022, 0.018, 0.010], 0.01); d = smin(d, lip, 0.014)
    return d + 0.0025 * noise(p, 38) + 0.0015 * noise(p, 83, 1)
def onitongue(p): d = chain(p, [(0, 0.02, -0.36), (0, 0.18, -0.345), (0.0, 0.325, -0.345), (0.0, 0.385, -0.43), (0.0, 0.375, -0.60), (0.0, 0.40, -0.70)], [0.072, 0.075, 0.066, 0.054, 0.034, 0.006], 0.03); return smax(d, -cap(p, (0, 0.30, -0.27), (0, 0.44, -0.62), 0.012, 0.004), 0.02) + 0.003 * noise(p, 55)
def teeth(p, up):
    s = sym(p); L = np.array(LIP if up else LOW, float); d = np.full(p.shape[:-1], 9.0); seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    for i in range(6):
        t = 0.028 + 0.052 * i; c = np.array([np.interp(t, seg, L[:, k]) for k in range(3)]); fang = i == (2 if up else 3); n = (0.135 if up else 0.125) if fang else (0.058, 0.054, 0, 0.052, 0.045, 0.034)[i] if up else (0.044, 0.044, 0.046, 0, 0.040, 0.03)[i]; g = -1 if up else 1; c = c + np.array((0, -0.012, g * 0.012))
        mid = c + np.array((0.004 if fang else 0, 0.016 if fang else 0, g * n * 0.55)); tip = c + np.array((0.0 if fang else 0, 0.004 if fang else -0.004, g * n)); r = 0.027 if fang else 0.023
        d = np.minimum(d, smin(cap(s, c, mid, r, r * 0.72), cap(s, mid, tip, r * 0.72, 0.003 if fang else r * 0.45), 0.008))
    return d + 0.001 * noise(p, 60)
def oniup(p): return teeth(p, True)
def onilow(p): return teeth(p, False)
def onihorn(p):
    s = sym(p); P = [(0.155, 0.06, 0.36), (0.225, 0.055, 0.50), (0.315, 0.02, 0.64), (0.345, -0.045, 0.79), (0.285, -0.10, 0.95)]; d = chain(s, P, [0.070, 0.058, 0.044, 0.028, 0.004], 0.03); z = s[..., 2] + 0.45 * s[..., 0]
    return d + 0.0045 * np.sin(z * 95 + 6 * s[..., 1]) * np.clip((0.95 - s[..., 2]) * 3, 0, 1) + 0.003 * noise(p, 31)
KIT = {'oniface': (oniface, 6400), 'onijaw': (onijaw, 2600), 'oniup': (oniup, 1500), 'onilow': (onilow, 1300), 'onihorn': (onihorn, 1500), 'onitongue': (onitongue, 700)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 0.3; made = []; H = 0.0085
lo = np.array((-0.44, -0.42, -0.74)); n = [int(v / H) for v in (0.88, 0.92, 1.78)]; G = np.stack(np.meshgrid(*[np.arange(n[i]) * H + lo[i] for i in range(3)], indexing='ij'), -1)
for name, (f, tris) in KIT.items():
    V, F, _, _ = marching_cubes(f(G).astype(np.float32), 0, spacing=(H,) * 3); V = V + lo; me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.update()
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth(); me.materials.append(bpy.data.materials.new(name)); a = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = a; made.append(o); print('N', name, len(me.polygons), [round(x, 2) for x in o.dimensions])
for o in made: bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')   # they shade each other
bpy.ops.export_scene.gltf(filepath=out + '/oni.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=True)
