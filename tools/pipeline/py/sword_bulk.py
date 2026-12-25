# Gives the flying sword a body: python -I sword_bulk.py <in.glb> <out.glb> [width] [thickness]. Only what hangs on the bone `blade` is scaled; every chain moves with its hook.
import sys, struct, json
import numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); KX, KY = (float(x) for x in (sys.argv[3:5] or (1.28, 2.1))); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); o = 28 + n
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5121: 'u1'}[a['componentType']]; k = {'VEC3': 3, 'VEC4': 4, 'VEC2': 2, 'SCALAR': 1, 'MAT4': 16}[a['type']]
    return np.frombuffer(b, t, a['count'] * k, o + v['byteOffset'] + a.get('byteOffset', 0)).reshape(-1, k)
p = g['meshes'][0]['primitives'][0]; at = p['attributes']; P, N, J, I = acc(at['POSITION']), acc(at['NORMAL']), acc(at['JOINTS_0'])[:, 0], acc(g['skins'][0]['inverseBindMatrices'])
if np.abs(P[:, 0]).max() > .2: raise SystemExit('already has a body')
names = [g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; K = np.array([KX, KY, 1.]); body = J == names.index('blade')
P[body] *= K; m = N[body] / K; N[body] = m / np.linalg.norm(m, axis=1, keepdims=True)
for c in range(9):
    if f'c{c}_0' not in names: break
    nd = next(q for q in g['nodes'] if q.get('name') == f'c{c}_0'); t = np.array(nd['translation']); d = t * K - t; nd['translation'] = (t + d).tolist()
    ids = [i for i, q in enumerate(names) if q.startswith(f'c{c}_')]; P[np.isin(J, ids)] += d; I[ids, 12:15] -= d
a = g['accessors'][at['POSITION']]; a['min'], a['max'] = P.min(0).tolist(), P.max(0).tolist(); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); B = bytes(b[20 + n:])
open(sys.argv[2], 'wb').write(b'glTF' + struct.pack('<II', 2, 20 + len(j) + len(B)) + struct.pack('<I', len(j)) + b'JSON' + j + B); print('N', a['min'], a['max'])
