# The heart of the Cursed Eye (src/combat/vmHeart.js): what the hunter tears out of it and holds in the right hand for as long as it has to obey.
# Two chambers with a groove between them, two ears, the great vessels cut off short, a net of veins over all of it.   python -I heart.py outdir [preview] [rough]
# About one unit tall, point down, front +Z. The cord to the eye leaves at the top of the arch. Vertex colour: R light in the hollows, G vein, B fat.
import sys, numpy as np, bpy
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
A = sys.argv[1:]; out = A[0]; H = 0.016 if 'rough' in A else 0.0085
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = p - np.array(c); r = np.array(r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def curve(P, n=7):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def rod(p, P, r0, r1, k=0.012):
    C = curve(P); R = np.linspace(r0, r1, len(C)); d = np.full(p.shape[:-1], 9.0)
    for a, b, ra, rb in zip(C[:-1], C[1:], R[:-1], R[1:]): e = b - a; h = np.clip(((p - a) @ e) / (e @ e + 1e-12), 0, 1); d = smin(d, np.linalg.norm(p - a - h[..., None] * e, axis=-1) - (ra + (rb - ra) * h), k)
    return d
def noise(p, f, s=0): return np.sin(p[..., 0] * f + 1.3 + s) * np.sin(p[..., 1] * f * 1.13 + 2.1 + s) * np.sin(p[..., 2] * f * 0.93 + 0.7 + s)
def body(p):
    q = p.copy(); q[..., 0] = p[..., 0] + 0.30 * np.minimum(p[..., 1] - 0.05, 0.2)      # it leans: the point goes to one side
    L = ell(q, (0.075, -0.10, -0.03), (0.235, 0.375, 0.225)); R = ell(q, (-0.095, -0.03, 0.055), (0.215, 0.285, 0.195)); d = smin(L, R, 0.045)
    d = smin(d, ell(p, (-0.235, 0.205, 0.015), (0.135, 0.150, 0.150)), 0.035); d = smin(d, ell(p, (0.205, 0.225, -0.020), (0.125, 0.105, 0.140)), 0.035)      # the ears
    for i in range(5): d = smin(d, ell(p, (-0.185 + 0.045 * i, 0.155 + 0.018 * (i % 2), 0.150 + 0.012 * i), (0.040, 0.055, 0.040)), 0.022)      # their ruffled hem
    return d
AO = [(-0.02, 0.18, -0.02), (-0.055, 0.36, 0.00), (0.00, 0.50, -0.02), (0.115, 0.515, -0.07), (0.17, 0.40, -0.12), (0.165, 0.27, -0.14)]; PU = [(0.00, 0.12, 0.13), (0.055, 0.28, 0.13), (0.10, 0.37, 0.05), (0.27, 0.42, -0.03)]
STUB = [([(-0.03, 0.46, -0.01), (-0.065, 0.60, 0.00), (-0.055, 0.70, 0.01)], 0.040, 0.034), ([(0.045, 0.50, -0.03), (0.055, 0.63, -0.03), (0.095, 0.72, -0.02)], 0.032, 0.026), ([(-0.215, 0.24, -0.05), (-0.225, 0.42, -0.06), (-0.250, 0.56, -0.05)], 0.062, 0.056), ([(-0.215, 0.08, -0.12), (-0.20, -0.09, -0.19), (-0.19, -0.20, -0.21)], 0.055, 0.048)]
# veins: laid on the body, so only x and y are given, and which side
V = [([(0.02, 0.16), (0.005, 0.03), (0.030, -0.10), (0.075, -0.24), (0.125, -0.38), (0.150, -0.46)], 0.021, 0.008, 1), ([(0.005, 0.04), (-0.075, -0.05), (-0.13, -0.16), (-0.11, -0.25)], 0.013, 0.005, 1), ([(0.028, -0.09), (0.11, -0.13), (0.185, -0.22), (0.225, -0.30)], 0.014, 0.005, 1), ([(0.010, 0.06), (0.10, 0.04), (0.20, -0.03), (0.265, -0.13)], 0.015, 0.005, 1), ([(0.060, -0.20), (-0.01, -0.27), (-0.03, -0.35)], 0.010, 0.004, 1), ([(-0.06, 0.13), (-0.17, 0.05), (-0.255, -0.03), (-0.235, -0.15)], 0.016, 0.006, 1), ([(-0.17, 0.05), (-0.165, -0.06), (-0.20, -0.15)], 0.010, 0.004, 1), ([(0.11, -0.13), (0.125, -0.24), (0.175, -0.33)], 0.009, 0.004, 1),
     ([(0.00, 0.12), (0.03, -0.06), (0.08, -0.24), (0.12, -0.40)], 0.018, 0.007, -1), ([(0.02, 0.00), (-0.09, -0.09), (-0.12, -0.2)], 0.011, 0.004, -1), ([(0.05, -0.12), (0.15, -0.17), (0.2, -0.27)], 0.011, 0.004, -1), ([(0.02, 0.05), (0.14, 0.05), (0.23, -0.05)], 0.013, 0.005, -1)]
def onto(x, y, s):
    z = np.linspace(0.5, -0.1, 400) * s; f = body(np.stack([np.full(400, x), np.full(400, y), z], -1)); i = np.argmax(f < 0); return z[i] if f[i] < 0 else 0.0
VV = [([(x, y, onto(x, y, s) + 0.004 * s) for x, y in curve([(a, b, 0) for a, b in P], 4)[:, :2]], r0, r1) for P, r0, r1, s in V]
ax = [np.arange(-0.46, 0.46, H), np.arange(-0.56, 0.80, H), np.arange(-0.40, 0.40, H)]; p = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
b = body(p); d = b + 0.0035 * noise(p, 31) + 0.0022 * noise(p, 58, 2)
fib = np.sin((p[..., 0] * 0.8 + p[..., 1] * 0.55 + 0.25 * np.sin(p[..., 1] * 5)) * 95); d = d + 0.0016 * fib      # the muscle runs round it in strands
great = np.minimum(rod(p, AO, 0.086, 0.064), rod(p, PU, 0.076, 0.060)); d = smin(d, great, 0.022)
for P, r0, r1 in STUB: d = smin(d, rod(p, P, r0, r1), 0.018)
for P, r in ((AO, 0.040), (PU, 0.036)):      # open where they were torn
    e = np.array(P[-1]) + (np.array(P[-1]) - np.array(P[-2])) * 0.35; d = smax(d, -rod(p, [P[-2], P[-1], e], r, r), 0.008)
for P, r0, r1 in STUB: e = np.array(P[-1]) + (np.array(P[-1]) - np.array(P[-2])) * 0.5; m = (np.array(P[-1]) + np.array(P[-2])) / 2; d = smax(d, -rod(p, [m, P[-1], e], r1 * 0.62, r1 * 0.70), 0.006)
d = d + 0.010 * np.clip(1 - np.abs(p[..., 1] - 0.66) / 0.12, 0, 1) * noise(p, 44, 1)      # ragged ends
ve = np.full(d.shape, 9.0)
for P, r0, r1 in VV: ve = np.minimum(ve, rod(p, P, r0, r1, 0.004))
d = smin(d, ve, 0.007)
Vt, T, _, _ = marching_cubes(d, 0, spacing=(H,) * 3); ix = tuple(np.clip(np.round(Vt / H).astype(int), 0, np.array(d.shape) - 1).T); lo = np.array([a[0] for a in ax]); D = np.clip(d, -0.12, 0.12)
cv = (gaussian_filter(D, 0.030 / H) - D)[ix]; cv = (cv - np.median(cv)) / (np.percentile(np.abs(cv - np.median(cv)), 92) + 1e-9); P0 = Vt + lo; vein = np.clip(1 - ve[ix] / 0.012, 0, 1); y = P0[:, 1]
fat = np.clip(1 - np.abs(P0[:, 1] - 0.13 - 0.05 * np.sin(P0[:, 0] * 9)) / 0.075, 0, 1) * (great[ix] > 0.03) * (0.55 + 0.45 * np.sin(P0[:, 0] * 37) * np.sin(P0[:, 1] * 41)); fat = np.clip(np.maximum(fat, 0.55 * np.clip(1 - ve[ix] / 0.030, 0, 1) * (vein < 0.5)), 0, 1)
sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(sc.objects)]
me = bpy.data.meshes.new('heart'); me.from_pydata(P0.tolist(), [], T[:, ::-1].tolist()); o = bpy.data.objects.new('heart', me); sc.collection.objects.link(o); me.update()
a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.stack([np.clip(0.82 - 0.42 * np.clip(-cv, -0.4, 1.5), 0.08, 1), vein, fat, np.ones(len(y))], 1).astype(np.float32).ravel()); me.color_attributes.active_color = a
bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 15000 / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d')
import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
for q in o.data.polygons: q.use_smooth = True
mt = bpy.data.materials.new('flesh'); o.data.materials.append(mt); print('N', len(o.data.polygons), [round(v, 3) for v in o.dimensions], flush=True)
bpy.ops.export_scene.gltf(filepath=out + '/heart.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=False)
if 'preview' in A:
    from mathutils import Vector, Matrix
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.2, 0.2, 0.24, 1); sc.view_settings.view_transform = 'Standard'
    mt.use_nodes = True; N = mt.node_tree; B = N.nodes['Principled BSDF']; B.inputs['Roughness'].default_value = 0.3; at = N.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; sp = N.nodes.new('ShaderNodeSeparateColor'); N.links.new(at.outputs[0], sp.inputs[0]); mx = N.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (0.16, 0.022, 0.045, 1); mx.inputs[7].default_value = (0.05, 0.008, 0.03, 1); N.links.new(sp.outputs[1], mx.inputs[0]); N.links.new(mx.outputs[2], B.inputs['Base Color'])
    for l, e in (((1.5, 2, 2.5), 90), ((-2.5, 0.8, 0.5), 60)): L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.size = 1; q = bpy.data.objects.new('l', L); q.location = l; q.rotation_euler = (-Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    for n, eye in (('front', (0.3, 0.3, 2.6)), ('back', (-1.6, 0.4, -2.0))):
        c = bpy.data.cameras.new('c'); c.angle = 0.62; q = bpy.data.objects.new('c', c); to = Vector((0, 0.09, 0)); z = (Vector(eye) - to).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); yy = z.cross(x); q.matrix_world = Matrix(((x.x, yy.x, z.x, eye[0]), (x.y, yy.y, z.y, eye[1]), (x.z, yy.z, z.z, eye[2]), (0, 0, 0, 1))); sc.collection.objects.link(q); sc.camera = q; sc.render.resolution_x = 700; sc.render.resolution_y = 760; sc.render.filepath = f'{out}/heart_{n}.png'; bpy.ops.render.render(write_still=True)
