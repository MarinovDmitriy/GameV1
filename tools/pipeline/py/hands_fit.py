# The hunter's new hands, fitted to the skeleton every grip was solved on (assets/weapons/arms.glb).
#   python -I hands_fit.py <arms.glb> <base.obj> <default.mhskel> <default_weights.mhw> <fps.npz> <out.npz>
# bare  = MakeHuman base mesh (CC0), hand and forearm; glove = "Rigged FPS Arms" (RafaP, CC BY), the glove only.
# Every phalanx is carried from its own segment onto ours (direction, length, thickness), blended by the source's weights,
# so the joints of the new hands lie exactly where the old ones did. Then one or two rounds of subdivision.
import bpy, sys, json, struct
import numpy as np
ARMS, OBJ, SKEL, WGT, FPS, OUT = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
FN = ['thumb', 'point', 'middle', 'ring', 'pink']

# ---- our bind joints and the old surface (right side)
b = open(ARMS, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + n]); BIN = b[28 + n:]
def acc(i):
    a = G['accessors'][i]; v = G['bufferViews'][a['bufferView']]; t = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    return np.frombuffer(BIN, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], c)
J = {}
def walk(i, p):
    x = G['nodes'][i]; q = p + np.array(x.get('translation', [0, 0, 0]))
    if x['name'].startswith('R_'): J[x['name'][2:]] = q
    for c in x.get('children', []): walk(c, q)
walk(next(i for i, x in enumerate(G['nodes']) if x['name'] == 'R_arm'), np.zeros(3))
names = [G['nodes'][k]['name'] for k in G['skins'][0]['joints']]
old = []
for pr in G['meshes'][0]['primitives'][:2]:
    P, JJ, W = acc(pr['attributes']['POSITION']), acc(pr['attributes']['JOINTS_0']), acc(pr['attributes']['WEIGHTS_0']); k = P[:, 0] < 0
    old += [(p, names[j[w.argmax()]][2:]) for p, j, w in zip(P[k], JJ[k], W[k])]
oldP, oldJ = np.array([o[0] for o in old]), np.array([o[1] for o in old])

# ---- segments: name -> (head, tail)
def dst():
    S = {'elbow': (J['elbow'], J['wrist'])}
    for f in FN:
        if f != 'thumb': S['palm_' + f] = (J['wrist'], J[f + '1'])
        for k in (1, 2, 3): S[f'{f}{k}'] = (J[f'{f}{k}'], J[f'{f}{k + 1}'])
    return S
def frame(S):   # of the hand: fingers, back, thumb side
    F = nrm(S['palm_middle'][1] - S['palm_middle'][0]); s = S['palm_point'][1] - S['palm_pink'][1]; B = nrm(np.cross(F, s)); return F, B, np.cross(B, F)
def basis(S, seg, H, thumb=None):
    h, t = S[seg]; d = nrm(t - h); F, B, Z = H
    up = (thumb if thumb is not None else -0.498 * F + 0.015 * B + 0.845 * Z) if seg.startswith('thumb') else B
    u = nrm(up - d * (up @ d)); return np.stack([d, u, np.cross(d, u)], 1)
def line(p, h, t):   # distance to a segment's axis
    d = nrm(t - h); return np.linalg.norm((p - h) - ((p - h) @ d)[:, None] * d, axis=1)
D = dst(); HD = frame(D)

def fit(co, W, segs, S, fat=1.0, roll={}, thumb=None):
    HS = frame(S); out = np.zeros_like(co); sw = W.sum(1, keepdims=True); W = W / np.maximum(sw, 1e-9); top = W.argmax(1); g = np.linalg.norm(D['palm_middle'][1] - D['palm_middle'][0]) / np.linalg.norm(S['palm_middle'][1] - S['palm_middle'][0]); R = {}
    for i, sg in enumerate(segs):
        k = top == i; key = sg if not sg.startswith('palm') and sg != 'elbow' else None; m = oldJ == key if key else np.zeros(1, bool)
        R[sg] = np.median(line(oldP[m], *D[sg])) / np.median(line(co[k], *S[sg])) if key and m.sum() > 8 and k.sum() > 8 else g
    for f in FN:   # one finger, one thickness (a little taper kept)
        r = np.mean([R[f'{f}{k}'] for k in (1, 2, 3)]); print('N', f, 'thickness', [round(R[f'{f}{k}'] / g, 2) for k in (1, 2, 3)]); 
        for k in (1, 2, 3): R[f'{f}{k}'] = r
    for i, sg in enumerate(segs):
        A, Bm = basis(S, sg, HS, thumb), basis(D, sg, HD); a = roll.get(sg.rstrip('123'), 0)
        if a: c, s = np.cos(a), np.sin(a); Bm = Bm @ np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
        L = np.linalg.norm(D[sg][1] - D[sg][0]) / np.linalg.norm(S[sg][1] - S[sg][0]); r = R[sg] * fat
        q = (co - S[sg][0]) @ A * np.array([L, r, r]); out += W[:, i:i + 1] * (q @ Bm.T + D[sg][0])
    return out, g

def subdivide(co, F, uvF, W, lv, extra=None):   # F faces (lists), uvF per corner
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float, c)) for c in co], [], [list(map(int, f)) for f in F]); ul = me.uv_layers.new(name='uv')
    ul.data.foreach_set('uv', np.concatenate([np.asarray(u, float) for u in uvF]).ravel())
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    for k in range(W.shape[1]):
        g = o.vertex_groups.new(name=str(k))
        for v in np.nonzero(W[:, k] > 1e-4)[0]: g.add([int(v)], float(W[v, k]), 'REPLACE')
    if lv: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = lv; s.uv_smooth = 'PRESERVE_BOUNDARIES'
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); m.calc_loop_triangles(); nv = len(m.vertices)
    P = np.empty(nv * 3); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(nv * 3); m.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); w = np.zeros((nv, W.shape[1]))
    for v in m.vertices:
        for g in v.groups: w[v.index, g.group] = g.weight
    uv = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    T = np.array([t.vertices for t in m.loop_triangles]); TL = np.array([t.loops for t in m.loop_triangles]); key = np.concatenate([T.reshape(-1, 1), np.round(uv[TL.ravel()] * 8192).astype(int)], 1)
    u, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = T.ravel()[i]
    bpy.data.objects.remove(o); return dict(p=P[vi], n=N[vi], w=w[vi] / np.maximum(w[vi].sum(1, keepdims=True), 1e-9), uv=uv[TL.ravel()[i]], f=inv.reshape(-1, 3), vi=vi)

SEG = ['elbow'] + [f'palm_{f}' for f in FN[1:]] + [f'{f}{k}' for f in FN for k in (1, 2, 3)]
bpy.ops.wm.read_factory_settings(use_empty=True); res = {}

# ---- the bare arm
V, VT, FA, g = [], [], [], None
for l in open(OBJ):
    t = l.split()
    if not t: continue
    if t[0] == 'v': V.append([float(x) for x in t[1:4]])
    elif t[0] == 'vt': VT.append([float(x) for x in t[1:3]])
    elif t[0] == 'g': g = t[1]
    elif t[0] == 'f' and g == 'body': FA.append([tuple(int(x) - 1 for x in c.split('/')[:2]) for c in t[1:]])
V, VT = np.array(V), np.array(VT); sk = json.load(open(SKEL)); wt = json.load(open(WGT))['weights']; jt = lambda nm: V[sk['joints'][nm]].mean(0); bn = sk['bones']; HT = lambda k: (jt(bn[k]['head']), jt(bn[k]['tail']))
S = {'elbow': (HT('lowerarm01.R')[0], HT('wrist.R')[0])}; WM = np.zeros((len(V), len(SEG))); ix = {s: i for i, s in enumerate(SEG)}
def put(bone, seg, k=1.0):
    for v, w in wt[bone]: WM[v, ix[seg]] += w * k
put('lowerarm01.R', 'elbow'); put('lowerarm02.R', 'elbow')
for i, f in enumerate(FN):
    for k in (1, 2, 3): S[f'{f}{k}'] = HT(f'finger{i + 1}-{k}.R'); put(f'finger{i + 1}-{k}.R', f'{f}{k}')
    if i: S['palm_' + f] = (HT('wrist.R')[0], S[f + '1'][0]); put(f'metacarpal{i}.R', 'palm_' + f); put('wrist.R', 'palm_' + f, 0.25)
el = S['elbow']; dd = nrm(el[1] - el[0]); along = (V - el[0]) @ dd / np.linalg.norm(el[1] - el[0]); ok = (WM.sum(1) > 0.5) & (along > 0.12) & (V[:, 0] < 0)
FB = [f for f in FA if all(ok[a] for a, _ in f)]; use = np.unique([a for f in FB for a, _ in f]); r = np.full(len(V), -1); r[use] = np.arange(len(use)); print('N bare quads', len(FB))
P, g = fit(V[use], WM[use], SEG, S); m = subdivide(P, [[r[a] for a, _ in f] for f in FB], [[VT[t] for _, t in f] for f in FB], WM[use], 2); print('N bare', len(m['p']), len(m['f']))
for k, v in m.items(): res['bare_' + k] = v

# ---- the glove
z = np.load(FPS); co, W0, gn = z['co'], z['W'], [str(x) for x in z['g']]; bh = {str(k): (h, t) for k, h, t in zip(z['bn'], z['bh'], z['bt'])}
NM = {'thumb': 'thumb', 'point': 'f_index', 'middle': 'f_middle', 'ring': 'f_ring', 'pink': 'f_pinky'}; S = {'elbow': bh['forearm.R']}; WG = np.zeros((len(co), len(SEG)))
def putg(bone, seg, k=1.0):
    if bone in gn: WG[:, ix[seg]] += W0[:, gn.index(bone)] * k
putg('forearm.R', 'elbow')
for i, f in enumerate(FN):
    for k in (1, 2, 3): S[f'{f}{k}'] = bh[f'{NM[f]}.0{k}.R']; putg(f'{NM[f]}.0{k}.R', f'{f}{k}')
    putg(f'{NM[f]}.03.R_end', f'{f}3')
    if i: S['palm_' + f] = (bh['hand.R'][0], S[f + '1'][0]); putg(f'palm.0{i}.R', 'palm_' + f); putg('hand.R', 'palm_' + f, 0.25)
# the tips of that rig run half a phalanx past the leather: measure them on the mesh
for f in FN:
    h, t = S[f + '3']; d = nrm(t - h); k = WG[:, ix[f + '3']] > 0.6; S[f + '3'] = (h, h + d * ((co[k] - h) @ d).max() * 0.97)
FF = [[(a, l) for a, l in zip(fa, lo) if a >= 0] for fa, lo in zip(z['F'], z['L'])]
par = {}   # the glove is an island of its own: pieces of the mesh by shared vertices
def find(a):
    while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
    return a
for f in FF:
    for a, _ in f[1:]: par[find(a)] = find(f[0][0])
isl = {}
for f in FF: isl.setdefault(find(f[0][0]), []).append(f)
for k, fs in isl.items(): c = co[[a for f in fs for a, _ in f]]; print('N island', len(fs), c.min(0).round(2), c.max(0).round(2))
gl = [fs for fs in isl.values() if any(WG[a, ix['middle3']] > 0.6 and co[a, 0] < 0 for f in fs for a, _ in f)]; FG = [f for fs in gl for f in fs]
use = np.unique([a for f in FG for a, _ in f]); r = np.full(len(co), -1); r[use] = np.arange(len(use)); WG[use] += (WG[use].sum(1, keepdims=True) < 1e-3) * np.eye(len(SEG))[0]
P, g = fit(co[use], WG[use], SEG, S, 1.04); m = subdivide(P, [[r[a] for a, _ in f] for f in FG], [[z['uv'][l] for _, l in f] for f in FG], WG[use], 1); print('N glove', len(FG), len(m['p']), len(m['f']))
for k, v in m.items(): res['glove_' + k] = v
np.savez(OUT, seg=SEG, oldP=oldP, **res, jn=list(J), jp=np.array(list(J.values())))
