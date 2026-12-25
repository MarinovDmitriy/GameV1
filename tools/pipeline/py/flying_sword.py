# The sword nobody holds: python -I flying_sword.py -- <ChrisSword.fbx> <Textures dir> <out.glb>
# One skinned mesh: bone `blade` carries the sword, bones c<k>_<j> carry the links of its four chains (rigid, root first), so code can swing them.
# Space of the GLB: tip -Z, the flat of the blade faces +Y, the guard at the origin, 1 unit = the sword's length from guard to tip.
import bpy, sys, json, struct, io, os
import numpy as np
from PIL import Image
SRC, TEX, OUT = sys.argv[sys.argv.index('--') + 1:]; NB = 5; nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=SRC); o = [o for o in bpy.data.objects if o.type == 'MESH'][0]
def pull(o):
    me = o.data; M = np.array(o.matrix_world); n = len(me.vertices); p = np.empty(n * 3); me.vertices.foreach_get('co', p); p = p.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); L = np.array([t.loops for t in me.loop_triangles]); uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv)
    nn = np.array([c.vector for c in me.corner_normals]) @ np.linalg.inv(M[:3, :3]); return p, T, uv.reshape(-1, 2)[L], nrm(nn)[L]
p, T, uv, cn = pull(o); k = np.unique(np.round(p * 1e4).astype(int), axis=0, return_inverse=True)[1].ravel(); lab = np.arange(k.max() + 1); t = k[T]
while True:
    m = lab[t].min(1); l = lab.copy(); np.minimum.at(l, t.ravel(), np.repeat(m, 3)); l = l[l]
    if (l == lab).all(): break
    lab = l
c = lab[k[T[:, 0]]]; ids = np.unique(c); box = {i: (p[np.unique(T[c == i])].min(0), p[np.unique(T[c == i])].max(0)) for i in ids}
# links and pendants: small loose pieces off the plane of the blade; neighbours that touch make a chain
small = [i for i in ids if (box[i][1] - box[i][0]).max() < .20 and box[i][1][1] > -.03 and (abs((box[i][0] + box[i][1])[0] / 2) > .13 or (box[i][0] + box[i][1])[2] / 2 > .15) and (c == i).sum() in range(8, 400) and not (box[i][1][1] < .03 and box[i][0][2] < -1)]
small += [i for i in ids if i not in small and box[i][0][1] > .22]; print('N pendants', [(int((c == i).sum()), np.round(box[i][0], 2).tolist(), np.round(box[i][1], 2).tolist()) for i in ids if box[i][0][1] > .22 and (c == i).sum() >= 300])   # the big cross at the end of the pommel chain
par = {i: i for i in small}
def find(a):
    while par[a] != a: a = par[a]
    return a
for a in small:
    for b in small:
        if a < b and np.all(np.maximum(box[a][0], box[b][0]) - np.minimum(box[a][1], box[b][1]) < .003): par[find(b)] = find(a)
G = {}
for i in small: G.setdefault(find(i), []).append(i)
chains = [g for g in G.values() if len(g) >= 6]; print('N chains', [(len(g), np.round(np.min([box[i][0] for i in g], 0), 2).tolist(), np.round(np.max([box[i][1] for i in g], 0), 2).tolist()) for g in chains])
piece = np.zeros(len(T), int); bones = [('blade', np.zeros(3), -1)]; S = 1 / 2.45; O = np.array([0, 0, -.30])   # the guard
for ci, g in enumerate(chains):
    mid = np.array([(box[i][0] + box[i][1]) / 2 for i in g]); d = nrm(np.array([0, 1, -1.])); s = mid @ d; order = np.argsort(s); lo = np.array([box[i][0] for i in g]) @ d; a, b = s.min() - .015, s.max() + .02; root = mid[order[0]] - d * .012; prev = 0; at = []
    for j in range(NB):
        q = a + (b - a) * j / NB; w = mid[order[np.argmin(np.abs(s[order] - q))]] if j else root; bones.append((f'c{ci}_{j}', w, prev)); prev = len(bones) - 1; at.append(prev)
    for i, si in zip(g, s): piece[c == i] = at[min(NB - 1, int((si - a) / (b - a) * NB))]
# thin the links
def thin(sel, ratio):
    me = bpy.data.meshes.new('t'); f = T[sel]; key, inv = np.unique(np.round(p[f.ravel()] * 1e5).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); V = np.zeros((len(key), 3)); V[inv] = p[f.ravel()]; me.from_pydata(V.tolist(), [], inv.reshape(-1, 3).tolist()); me.uv_layers.new(name='u').data.foreach_set('uv', uv[sel].ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = ratio; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me2 = bpy.data.meshes.new_from_object(ev); o2 = bpy.data.objects.new('x', me2); q, t2, u2, n2 = pull(o2); return q[t2], u2, n2
P_, U_, N_, B_ = [], [], [], []
def put(a, u, n, bn): P_.append(a.reshape(-1, 3)); U_.append(u.reshape(-1, 2)); N_.append(n.reshape(-1, 3)); B_.append(np.full(len(a) * 3, bn))
s0 = piece == 0; put(p[T[s0]], uv[s0], cn[s0], 0)
for bn in range(1, len(bones)):
    for i in np.unique(c[piece == bn]): e = c == i; put(*thin(e, .26 if e.sum() == 168 else .7), bn)
P, U, N, W = np.concatenate(P_), np.concatenate(U_), np.concatenate(N_), np.concatenate(B_); P = (P - O) * S; U = U.copy(); U[:, 1] = 1 - U[:, 1]
key = np.concatenate([np.round(P * 1e5), np.round(U * 8192), np.round(N * 60), W[:, None]], 1).astype(int); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1, 3); P, U, N, W = P[i], U[i], N[i], W[i]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; print('N verts', len(P), 'tris', len(F), 'bones', len(bones), 'box', P.min(0).round(3), P.max(0).round(3))
# textures: purple silk becomes dried blood, the hole of the ribbon goes to alpha
f_ = lambda s: os.path.join(TEX, next(x for x in os.listdir(TEX) if s in x)); im = lambda s, m, z: np.asarray(Image.open(f_(s)).convert(m).resize((z, z), Image.LANCZOS)) / 255.; Z = 1024; a = im('Base_color', 'RGB', Z).copy(); al = im('Opacity', 'L', Z); silk = np.clip((np.minimum(a[..., 2], a[..., 0]) - a[..., 1]) * 34 - .2, 0, 1) * (a[..., 2] > a[..., 1]); lum = a.mean(-1, keepdims=True); a = a + (lum * np.array([.62, .07, .06]) * .75 - a) * silk[..., None]
B, views, accs = bytearray(), [], []
def view(b, target=None):
    while len(B) % 4: B.append(0)
    views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **({'target': target} if target else {})}); B.extend(b); return len(views) - 1
def add(a, ty, target=None, mm=False, norm=False):
    accs.append({'bufferView': view(a.tobytes(), target), 'componentType': {'f4': 5126, 'u2': 5123, 'u1': 5121}[a.dtype.str[1:]], 'count': len(a), 'type': ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(accs) - 1
IM = []
def tex(arr, q, mode='RGB'):
    b = io.BytesIO(); Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), mode).save(b, 'WEBP', quality=q, method=6); IM.append({'mimeType': 'image/webp', 'bufferView': view(b.getvalue())}); print('N tex', len(b.getvalue()) // 1024, 'KB'); return len(IM) - 1
t0 = tex(np.concatenate([a, al[..., None]], -1), 88, 'RGBA'); t1 = tex(im('Normal_OpenGL', 'RGB', Z), 88); t2 = tex(np.stack([im('Mixed_AO', 'L', Z), np.clip(im('Roughness', 'L', Z), .14, 1), im('Metallic', 'L', Z)], -1), 86)
bp = [(b[1] - O) * S if i else np.zeros(3) for i, b in enumerate(bones)]; nodes = []; ib = []
# axes: the source is tip -Z, flat +-Y already
for i, (nm, _, pa) in enumerate(bones):
    x = {'name': nm, 'translation': [float(v) for v in (bp[i] - (bp[pa] if pa >= 0 else 0))]}; ch = [j for j, b in enumerate(bones) if b[2] == i]
    if ch: x['children'] = ch
    nodes.append(x); M = np.eye(4); M[:3, 3] = -bp[i]; ib.append(M.T.flatten())
J = np.zeros((len(P), 4), 'u1'); J[:, 0] = W; WW = np.zeros((len(P), 4), 'u1'); WW[:, 0] = 255
pr = {'attributes': {'POSITION': add(P.astype('<f4'), 'VEC3', 34962, True), 'NORMAL': add(nrm(N).astype('<f4'), 'VEC3', 34962), 'TEXCOORD_0': add(U.astype('<f4'), 'VEC2', 34962), 'JOINTS_0': add(J, 'VEC4', 34962), 'WEIGHTS_0': add(WW, 'VEC4', 34962, norm=True)}, 'indices': add(F.astype('<u2').reshape(-1, 1), 'SCALAR', 34963), 'material': 0}; ibm = add(np.array(ib, '<f4'), 'MAT4')
nodes += [{'name': 'sword', 'mesh': 0, 'skin': 0}, {'name': 'root', 'children': [0, len(nodes)]}]
while len(B) % 4: B.append(0)
g = {'asset': {'version': '2.0'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': [{'primitives': [pr]}], 'skins': [{'joints': list(range(len(bones))), 'inverseBindMatrices': ibm}], 'materials': [{'name': 'sword', 'doubleSided': True, 'alphaMode': 'MASK', 'alphaCutoff': .45, 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}}}], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': k}}} for k in range(3)], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'images': IM, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(B)}]}
s = json.dumps(g, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(B)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(B), 0x004E4942) + bytes(B)); print('N', (28 + len(s) + len(B)) // 1024, 'KB')
