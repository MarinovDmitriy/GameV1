# The women of the two newer signature Condemned (src/combat/vmSignature2.js): a face cut to the ears, its jaw, a dead hand. Same way as oni.py.
#   python -I ghost.py outdir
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

# a woman's face, thin, long dead: the mouth is cut to the ears and the jaw is a piece of its own
def corner(x): return np.interp(np.abs(x), [0, 0.07, 0.15, 0.23, 0.31, 0.40], [-0.215, -0.213, -0.195, -0.150, -0.075, 0.02])
def skin(p):   # the whole head front, mouth shut
    s = sym(p); d = ell(p, (0, -0.10, 0.10), (0.315, 0.38, 0.43)); d = smin(d, ell(p, (0, -0.02, -0.20), (0.235, 0.29, 0.30)), 0.10); d = smin(d, ell(p, (0, 0.205, -0.42), (0.070, 0.070, 0.060)), 0.09)      # skull, the long jaw, chin
    d = smin(d, chain(s, [(0.045, 0.262, 0.135), (0.14, 0.250, 0.165), (0.245, 0.165, 0.125)], [0.030, 0.026, 0.018], 0.03), 0.06)                                                                       # brow
    d = smin(d, chain(s, [(0.115, 0.215, -0.045), (0.200, 0.170, -0.030), (0.275, 0.050, 0.005)], [0.042, 0.050, 0.030], 0.05), 0.07); d = smax(d, -ell(s, (0.255, 0.20, -0.185), (0.075, 0.115, 0.115)), 0.09)     # cheekbones, hollow cheeks
    d = smin(d, chain(p, [(0, 0.262, 0.13), (0, 0.300, 0.035), (0, 0.345, -0.050)], [0.024, 0.024, 0.030], 0.03), 0.045); d = smin(d, ell(s, (0.032, 0.312, -0.066), (0.024, 0.032, 0.020)), 0.022); d = smax(d, -ell(s, (0.018, 0.335, -0.087), (0.0095, 0.024, 0.013)), 0.008)
    e = rot(s, (0.125, 0.235, 0.060), -0.08); d = smax(d, -ell(e, (0, 0.045, 0), (0.098, 0.075, 0.068)), 0.045)                                                                                            # the orbit
    d = smin(d, ell(e, (0, -0.028, 0), (0.082, 0.070, 0.062)), 0.012); d = smax(d, -ell(e, (0, 0.02, -0.003), (0.064, 0.16, 0.030)), 0.008)                                                                 # lids round an empty slit
    for i in range(2): d = smin(d, cap(e, (-0.055, 0.030, -0.052 - 0.020 * i), (0.050, 0.022, -0.058 - 0.022 * i), 0.0075, 0.004), 0.016)                                                                     # she has not slept
    lip = chain(s, [(0, 0.268, -0.190), (0.035, 0.264, -0.180), (0.085, 0.238, -0.196)], [0.021, 0.020, 0.008], 0.015); d = smin(d, lip, 0.020); low = chain(s, [(0, 0.258, -0.240), (0.045, 0.248, -0.234), (0.085, 0.230, -0.212)], [0.023, 0.020, 0.008], 0.015); return smin(d, low, 0.020)
def ghostface(p):
    d = skin(p); z = p[..., 2]; d = smax(d, corner(p[..., 0]) + 0.010 + 0.004 * np.sin(p[..., 0] * 60) - z, 0.008); d = smax(d, -ell(p, (0, -0.13, 0.08), (0.275, 0.365, 0.395)), 0.01); d = smax(d, -0.13 - p[..., 1], 0.01)
    return d + 0.0014 * noise(p, 41) + 0.0010 * noise(p, 90, 1)
def ghostjaw(p):
    d = skin(p); z = p[..., 2]; d = smax(d, z - corner(p[..., 0]) + 0.006 + 0.004 * np.sin(p[..., 0] * 47), 0.008); d = smax(d, -ell(p, (0, -0.06, -0.16), (0.190, 0.265, 0.235)), 0.012); d = smax(d, -0.10 - p[..., 1], 0.01)
    return d + 0.0014 * noise(p, 41) + 0.0010 * noise(p, 90, 1)
# a hand cut at the wrist: the palm looks along +y, the fingers stand up; mirrored for the other one
def ghosthand(p):
    q = p - np.array((0, 0, -0.10), p.dtype); d = ell(q, (0, 0, 0.02), (0.165, 0.062, 0.175)); d = smin(d, cap(q, (0.01, -0.005, -0.10), (0.01, -0.015, -0.36), 0.078, 0.066), 0.07); d = smin(d, ell(q, (-0.095, 0.035, -0.05), (0.062, 0.048, 0.10)), 0.05); d = smin(d, ell(q, (0.095, 0.025, -0.05), (0.045, 0.036, 0.10)), 0.05)
    for x, a, L in ((-0.115, -0.13, 0.36), (-0.040, -0.03, 0.41), (0.038, 0.06, 0.385), (0.110, 0.17, 0.30)):   # long, thin, thick at the joints, bent a little to the palm
        P = []; A = np.array((x, 0, 0.15)); 
        for k, (f, y) in enumerate(((0, 0), (0.44, 0.022), (0.74, 0.062), (1, 0.120))): P.append(tuple(A + np.array((np.sin(a) * L * f, y, np.cos(a) * L * f))))
        f = chain(q, P, [0.034, 0.026, 0.023, 0.016], 0.008)
        for j in (1, 2): f = smin(f, ell(q, P[j], (0.029, 0.029, 0.026)), 0.012)
        tip = np.array(P[3]); f = smin(f, cap(q, tip + (0, -0.012, -0.03), tip + (np.sin(a) * 0.05, 0.012, 0.040), 0.0125, 0.004), 0.006); d = smin(d, f, 0.022)
        d = smin(d, cap(q, (x * 0.35, -0.050, -0.12), (x, -0.034, 0.13), 0.010, 0.013), 0.016)      # tendons on the back
    t = chain(q, [(-0.115, 0.02, -0.06), (-0.225, 0.055, 0.035), (-0.265, 0.085, 0.140), (-0.262, 0.115, 0.215)], [0.044, 0.032, 0.027, 0.015], 0.012); t = smin(t, ell(q, (-0.225, 0.055, 0.035), (0.036, 0.036, 0.034)), 0.012); d = smin(d, t, 0.035)
    for y in (0.015, 0.075): d = smax(d, -cap(q, (-0.10, 0.075, y), (0.10, 0.070, y + 0.035), 0.007, 0.005), 0.012)
    rag = -0.335 + 0.022 * np.sin(np.arctan2(q[..., 0], q[..., 1]) * 5 + 1) + 0.012 * np.sin(np.arctan2(q[..., 0], q[..., 1]) * 11); d = smax(d, rag - q[..., 2], 0.006); d = smax(d, -cap(q, (0.01, -0.012, -0.40), (0.01, -0.012, -0.29), 0.045, 0.030), 0.012); d = np.minimum(d, cap(q, (0.01, -0.012, -0.25), (0.012, -0.010, -0.375), 0.020, 0.024))
    return d + 0.0016 * noise(p, 45) + 0.0010 * noise(p, 95, 1)
KIT = {'ghostface': (ghostface, 5200), 'ghostjaw': (ghostjaw, 2200), 'ghosthand': (ghosthand, 3400)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 0.3; made = []; H = 0.0065
lo = np.array((-0.42, -0.46, -0.62)); n = [int(v / H) for v in (0.84, 0.92, 1.24)]; G = np.stack(np.meshgrid(*[np.arange(n[i]) * H + lo[i] for i in range(3)], indexing='ij'), -1)
for name, (f, tris) in KIT.items():
    V, F, _, _ = marching_cubes(f(G).astype(np.float32), 0, spacing=(H,) * 3); V = V + lo; me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.update()
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth(); me.materials.append(bpy.data.materials.new(name)); a = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = a; made.append(o); print('N', name, len(me.polygons), [round(x, 2) for x in o.dimensions])
for o in made: o.location.x = 3 * (o.name == 'ghosthand')
bpy.context.view_layer.update()
for o in made: bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')   # they shade each other
for o in made: o.location.x = 0
bpy.ops.export_scene.gltf(filepath=out + '/ghost.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=True)
