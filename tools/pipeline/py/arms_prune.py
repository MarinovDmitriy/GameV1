# Keeps only the primitives whose material name starts with a prefix: python -I arms_prune.py <in.glb> <out.glb> <prefix>
import json, struct, sys
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; pre = sys.argv[3]
M = g['materials']; keep = lambda p: M[p['material']]['name'].startswith(pre)
meshes, mm = [], {}
for i, m in enumerate(g['meshes']):
    m['primitives'] = [p for p in m['primitives'] if keep(p)]
    if m['primitives']: mm[i] = len(meshes); meshes.append(m)
g['meshes'] = meshes
for o in g['nodes']:
    if 'mesh' in o:
        if o['mesh'] in mm: o['mesh'] = mm[o['mesh']]
        else: o.pop('mesh'); o.pop('skin', None)
def table(key, used):
    ids = sorted(used); g[key] = [g[key][i] for i in ids]; return {o: k for k, o in enumerate(ids)}
P = [p for m in meshes for p in m['primitives']]
t = table('materials', {p['material'] for p in P})
for p in P: p['material'] = t[p['material']]
def texrefs(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k.endswith('Texture') and isinstance(v, dict) and 'index' in v: yield v
            else: yield from texrefs(v)
    elif isinstance(o, list):
        for v in o: yield from texrefs(v)
R = list(texrefs(g['materials']))
if 'textures' in g:
    t = table('textures', {r['index'] for r in R})
    for r in R: r['index'] = t[r['index']]
    src = [x for x in g['textures']]; hold = [(x, 'source') for x in src if 'source' in x] + [(e, 'source') for x in src for e in x.get('extensions', {}).values() if 'source' in e]
    t = table('images', {o[k] for o, k in hold})
    for o, k in hold: o[k] = t[o[k]]
A = [(p['attributes'], k) for p in P for k in p['attributes']] + [(p, 'indices') for p in P if 'indices' in p] + [(s, 'inverseBindMatrices') for s in g.get('skins', []) if 'inverseBindMatrices' in s] + [(q, k) for a in g.get('animations', []) for q in a['samplers'] for k in ('input', 'output')]
t = table('accessors', {o[k] for o, k in A})
for o, k in A: o[k] = t[o[k]]
H = [o for o in g['accessors'] + g.get('images', []) if 'bufferView' in o]; t = table('bufferViews', {o['bufferView'] for o in H})
for o in H: o['bufferView'] = t[o['bufferView']]
out = b''
def put(v):
    global out
    s = v.get('byteOffset', 0); d = B[s:s + v['byteLength']]; out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); out += d
for v in g['bufferViews']:
    if 'extensions' in v: raise SystemExit('compressed views are not handled')
    put(v)
out += b'\0' * (-len(out) % 4); g['buffers'] = [{'byteLength': len(out)}]; j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(sys.argv[2], 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(j) + len(out)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(out)) + b'BIN\0' + out); print(len(b), '->', 28 + len(j) + len(out), [m['name'] for m in g['materials']])
