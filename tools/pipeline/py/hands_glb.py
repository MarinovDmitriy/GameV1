# Last step: python -I hands_glb.py -- <h (prefix of hands_build.py)> <triangles of the bare hand> <out.glb>: thins the bare hand (seams and weights kept), mirrors, writes the GLB.
import bpy, sys, json, struct, io
import numpy as np
from PIL import Image
PRE, TRI, OUT = sys.argv[sys.argv.index('--') + 1:]; TRI = int(TRI); z = np.load(PRE + '.parts.npz'); F = np.load(PRE + '.full.npz'); JN = [str(x) for x in z['JN']]; J = dict(zip(JN, z['J'])); PAR = dict(zip(JN, map(str, z['par']))); parts = {}
for k in map(str, z['names']): parts[k] = {a: z[f'{k}.{a}'] for a in ('p', 'n', 'uv', 'f', 'j', 'w')}
def thin(NM):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    Ff = F['f'] if NM == 'bare' else F['f'][(F[NM][F['f']][:, :, 0] < -0.655).all(1)]; u = np.unique(Ff)   # what the coat hides is not there: nothing to poke through it
    r = np.full(len(F[NM]), -1); r[u] = np.arange(len(u)); P, W, UV = F[NM][u], F['W'][u], F['uv'][u]; f = r[Ff]; key, first, inv = np.unique(np.round(P * 2e5).astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); fw = inv[f]; g = (fw[:, 0] != fw[:, 1]) & (fw[:, 1] != fw[:, 2]) & (fw[:, 0] != fw[:, 2]); f, fw = f[g], fw[g]
    me = bpy.data.meshes.new('m'); me.from_pydata(P[first].tolist(), [], fw.tolist()); ul = me.uv_layers.new(name='uv'); ul.data.foreach_set('uv', UV[f.ravel()].ravel()); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); w0 = W[first]
    for k in range(len(JN)):
        vg = o.vertex_groups.new(name=str(k))
        for v in np.nonzero(w0[:, k] > 1e-4)[0]: vg.add([int(v)], float(w0[v, k]), 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = TRI / len(f); m.use_collapse_triangulate = True; m.delimit = {'UV'}; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); nv = len(e.vertices); p = np.empty(nv * 3); e.vertices.foreach_get('co', p); p = p.reshape(-1, 3); n = np.empty(nv * 3); e.vertices.foreach_get('normal', n); n = n.reshape(-1, 3); W = np.zeros((nv, len(JN)))
    for v in e.vertices:
        for q in v.groups: W[v.index, q.group] = q.weight
    uv = np.empty(len(e.loops) * 2); e.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); T = np.array([t.vertices for t in e.loop_triangles]); L = np.array([t.loops for t in e.loop_triangles]); k = np.concatenate([T.reshape(-1, 1), np.round(uv[L.ravel()] * 16384).astype(int)], 1); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); vi = T.ravel()[i]
    j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= w.sum(1, keepdims=True); parts[NM] = dict(p=p[vi], n=n[vi], uv=uv[L.ravel()[i]], f=inv.reshape(-1, 3), j=np.where(w > 0, j, 0)[vi], w=w[vi])
for NM in ('hand', 'bare'): thin(NM)
B, views, accs = bytearray(), [], []
def view(b, target=None):
    while len(B) % 4: B.append(0)
    views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **({'target': target} if target else {})}); B.extend(b); return len(views) - 1
def add(a, ty, target=None, mm=False, norm=False):
    c = {'bufferView': view(a.tobytes(), target), 'componentType': {'f4': 5126, 'u2': 5123, 'u1': 5121}[a.dtype.str[1:]], 'count': len(a), 'type': ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}; accs.append(c); return len(accs) - 1
nodes, joints, ib = [], [], []
for si, s in enumerate('RL'):
    m = np.array([1, 1, 1]) if s == 'R' else np.array([-1, 1, 1])
    for q in JN:
        x = {'name': f'{s}_{q}', 'translation': [float(v) for v in (J[q] - (J[PAR[q]] if PAR[q] else 0)) * m]}; ch = [len(JN) * si + JN.index(c) for c in JN if PAR[c] == q]
        if ch: x['children'] = ch
        nodes.append(x); joints.append(len(joints)); M = np.eye(4); M[:3, 3] = -J[q] * m; ib.append(M.T.flatten())
ibm = add(np.array(ib, '<f4'), 'MAT4'); ORDER = ['hand', 'sleeve', 'gold', 'bare', 'bare_claw', 'bare_gold', 'bare_wrap', 'bare_sleeve']; pr = []; NJ = len(JN)
for mi, k in enumerate(ORDER):
    d = parts[k]; u = np.unique(d['f']); r = np.full(len(d['p']), -1); r[u] = np.arange(len(u)); p, n, t, f, j, w = d['p'][u], d['n'][u], d['uv'][u], r[d['f']], d['j'][u], d['w'][u]; w = w / w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[np.arange(len(q)), w.argmax(1)] += 255 - q.sum(1); mir = np.array([-1, 1, 1]); c = len(p); print('N', k, c * 2, 'verts', len(f) * 2, 'tris')
    pr.append({'attributes': {'POSITION': add(np.concatenate([p, p * mir]).astype('<f4'), 'VEC3', 34962, True), 'NORMAL': add(np.concatenate([n, n * mir]).astype('<f4'), 'VEC3', 34962), 'TEXCOORD_0': add(np.concatenate([t, t]).astype('<f4'), 'VEC2', 34962), 'JOINTS_0': add(np.concatenate([j, j + NJ]).astype('u1'), 'VEC4', 34962), 'WEIGHTS_0': add(np.concatenate([q, q]).astype('u1'), 'VEC4', 34962, norm=True)}, 'indices': add(np.concatenate([f, f[:, ::-1] + c]).astype('<u2').reshape(-1, 1), 'SCALAR', 34963), 'material': mi})
IM = []
def tex(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); IM.append({'mimeType': 'image/webp', 'bufferView': view(b.getvalue())}); print('N tex', len(b.getvalue()) // 1024, 'KB', im.size); return len(IM) - 1
# the coat's own leather comes over from the old file untouched
old = open(sys.argv[0].split('tools/')[0] + 'src/assets/weapons/arms.glb', 'rb').read() if 0 else open(PRE + '.old.glb', 'rb').read(); n = struct.unpack('<I', old[12:16])[0]; G = json.loads(old[20:20 + n]); OB = old[28 + n:]; mo = next(m for m in G['materials'] if m['name'] == 'sleeve')
def oldtex(i):
    s = G['textures'][i]; im = G['images'][s['extensions']['EXT_texture_webp']['source']]; v = G['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); IM.append({'mimeType': 'image/webp', 'bufferView': view(OB[o:o + v['byteLength']])}); return len(IM) - 1
ST = [oldtex(mo['pbrMetallicRoughness']['baseColorTexture']['index']), oldtex(mo['normalTexture']['index']), oldtex(mo['pbrMetallicRoughness']['metallicRoughnessTexture']['index'])]; op = lambda a, s: Image.open(f'{PRE}.{a}.png').convert('RGB').resize((s, s), Image.LANCZOS)
HT = [tex(op('hand0', 2048), 88), tex(op('hand1', 2048), 88), tex(op('hand2', 1024), 84)]; BT = [tex(op('bare0', 2048), 86), tex(op('bare1', 2048), 88), tex(op('bare2', 1024), 88)]
def mat(nm, t=None, metal=0, rough=1, col=None):
    d = {'metallicFactor': metal, 'roughnessFactor': rough}
    if col: d['baseColorFactor'] = col
    m = {'name': nm, 'pbrMetallicRoughness': d}
    if t: d['baseColorTexture'] = {'index': t[0]}; d['metallicRoughnessTexture'] = {'index': t[2]}; m['normalTexture'] = {'index': t[1]}
    if nm in ('bare_wrap', 'bare_sleeve'): m['doubleSided'] = True
    return m
MT = {'hand': mat('hand', HT), 'sleeve': mat('sleeve', ST), 'gold': mat('gold', None, 1, .3, [.55, .36, .12, 1]), 'bare': mat('bare', BT, 1), 'bare_claw': mat('bare_claw', None, 0, .22, [.012, .009, .011, 1]), 'bare_gold': mat('bare_gold', None, 1, .32, [.60, .38, .12, 1]), 'bare_wrap': mat('bare_wrap', ST, 0, 1), 'bare_sleeve': mat('bare_sleeve', ST)}
for m in G['materials']:
    if m['name'] == 'gold': MT['gold']['pbrMetallicRoughness'] = m['pbrMetallicRoughness']
nodes.append({'name': 'arms', 'mesh': 0, 'skin': 0}); nodes.append({'name': 'Armature', 'children': [0, NJ, len(nodes) - 1]})
while len(B) % 4: B.append(0)
g = {'asset': {'version': '2.0'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': [{'primitives': pr}], 'skins': [{'joints': joints, 'inverseBindMatrices': ibm, 'skeleton': len(nodes) - 1}], 'materials': [MT[k] for k in ORDER], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': k}}} for k in range(len(IM))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'images': IM, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(B)}]}
s = json.dumps(g, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(B)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(B), 0x004E4942) + bytes(B)); print('N', OUT, (28 + len(s) + len(B)) // 1024, 'KB')
