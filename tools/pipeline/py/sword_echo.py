# The light copy of the flying sword for its swarm: python -I sword_echo.py -- <unburied.glb> <out.glb> [triangles]
import bpy, sys, struct, json
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; b = open(A[0], 'rb').read(); N = int(A[2]) if len(A) > 2 else 2600
n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); o = 28 + n
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]; k = {'VEC3': 3, 'VEC4': 4, 'VEC2': 2, 'SCALAR': 1}[a['type']]
    return np.frombuffer(b, t, a['count'] * k, o + v['byteOffset']).reshape(-1, k)
p = g['meshes'][0]['primitives'][0]; P = acc(p['attributes']['POSITION']); T = acc(p['attributes']['TEXCOORD_0']); J = acc(p['attributes']['JOINTS_0'])[:, 0]; F = acc(p['indices']).reshape(-1, 3).astype(int); F = F[J[F[:, 0]] == 0]; FT = T[F]
k, inv = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); V = np.zeros((len(k), 3)); V[inv] = P; F = inv[F]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]; FT = FT[ok]
# only the big solid parts: the ribbon and the trinkets are lost at that distance anyway
lab = np.arange(len(V))
while True:
    m = lab[F].min(1); l = lab.copy(); np.minimum.at(l, F.ravel(), np.repeat(m, 3)); l = l[l]
    if (l == lab).all(): break
    lab = l
c = lab[F[:, 0]]; keep = np.zeros(len(F), bool)
for i in np.unique(c): q = V[np.unique(F[c == i])]; e = np.ptp(q, 0); keep |= (c == i) & (np.sort(e)[1] > .03)
F = F[keep]; FT = FT[keep]
bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('echo'); me.from_pydata([(x, -z, y) for x, y, z in V.tolist()], [], F.tolist()); uv = me.uv_layers.new(name='uv'); W = FT.reshape(-1, 2).copy(); W[:, 1] = 1 - W[:, 1]; uv.data.foreach_set('uv', W.ravel().astype('f4')); ob = bpy.data.objects.new('echo', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, N / len(F)); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.object.mode_set(mode='OBJECT')
print('N', len(F), '->', len(me.polygons)); bpy.ops.export_scene.gltf(filepath=A[1], export_format='GLB', export_materials='NONE', export_texcoords=False, export_animations=False)
