# The skin the heads of "They Are Closer" are made of: a head scan seen from the front, laid flat.   python -I rift_scan.py <LeePerrySmith.glb> <dir with Map-COL.jpg, Map-SPEC.jpg> <out.npz>
# Infinite, 3D Head Scan by Lee Perry-Smith (www.triplegangers.com), CC BY 3.0: three.js/examples/models/gltf/LeePerrySmith
import sys, bpy, numpy as np; from PIL import Image
src, tex, out = sys.argv[-3:]; S = 1024; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); P = []; T = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT'); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; bpy.ops.object.modifier_apply(modifier='s'); m = o.data; m.calc_loop_triangles(); v = np.array([(o.matrix_world @ q.co)[:] for q in m.vertices]); uv = np.array([q.uv[:] for q in m.uv_layers[0].data])
    for t in m.loop_triangles: P.append(v[list(t.vertices)]); T.append(uv[list(t.loops)])
P = np.array(P); T = np.array(T); print(P.shape, P.min((0, 1)), P.max((0, 1)))      # blender: x right, z up, -y to the eye
lo, hi = P.min((0, 1)), P.max((0, 1)); h = hi[2] - lo[2]; k = (S - 1) / h; X = (P[..., 0] - (lo[0] + hi[0]) / 2) * k + S / 2; Y = (hi[2] - P[..., 2]) * k; Z = -P[..., 1] / h; zb = np.full((S, S), -9.); U = np.zeros((S, S, 2))
for i in range(len(P)):
    x, y = X[i], Y[i]; x0, x1, y0, y1 = max(0, int(x.min())), min(S - 1, int(x.max()) + 1), max(0, int(y.min())), min(S - 1, int(y.max()) + 1); d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
    if x1 < x0 or y1 < y0 or abs(d) < 1e-9: continue
    gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; b = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / d; c = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / d; a = 1 - b - c; ins = (a > -1e-4) & (b > -1e-4) & (c > -1e-4); z = a * Z[i, 0] + b * Z[i, 1] + c * Z[i, 2]; w = zb[y0:y1 + 1, x0:x1 + 1]; ins &= z > w; w[ins] = z[ins]; U[y0:y1 + 1, x0:x1 + 1][ins] = (a[..., None] * T[i, 0] + b[..., None] * T[i, 1] + c[..., None] * T[i, 2])[ins]
def look(f):
    m = np.asarray(Image.open(f).convert('RGB')) / 255.; n = m.shape[0]; u = np.clip(U[..., 0] * n, 0, n - 1.01); v = np.clip(U[..., 1] * n, 0, n - 1.01); i, j = v.astype(int), u.astype(int); a, b = (v - i)[..., None], (u - j)[..., None]; return (m[i, j] * (1 - b) + m[i, j + 1] * b) * (1 - a) + (m[i + 1, j] * (1 - b) + m[i + 1, j + 1] * b) * a
col, spec = look(tex + '/Map-COL.jpg'), look(tex + '/Map-SPEC.jpg').mean(-1); ok = zb > -8; np.savez_compressed(out, z=np.where(ok, zb, np.nan).astype('f4'), col=(col * ok[..., None]).astype('f4'), spec=(spec * ok).astype('f4'))
gy, gx = np.gradient(np.where(ok, zb, 0) * S); li = np.clip((gx * .5 + gy * .45 + .6) / np.sqrt(gx * gx + gy * gy + 1), 0, 1) ** .6; Image.fromarray((np.clip(np.hstack([np.repeat(li[..., None], 3, 2), col * ok[..., None], np.repeat((spec * ok)[..., None], 3, 2)]), 0, 1) * 255).astype('uint8')).save(out.replace('.npz', '.png'))
