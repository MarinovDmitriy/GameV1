# First-person arms from the "FPS hands + rifle" glTF (release asset 908024917): python3 fps_arms.py <src dir> <out.glb> <poses.js>
# - keeps the skin (fingers) and the glove of the RIGHT hand and mirrors them for the left, so every pose mirrors too;
# - drops the bare forearm and grows a black leather coat sleeve (folds, turned cuff with gold piping) on it;
# - new skeleton in metres: every bone's bind frame is axis aligned (right hand: fingers -X, back +Y, thumb +Z), names
#   {R,L}_{arm,elbow,wrist,thumb1..4,point..,middle..,ring..,pink..};
# - writes the authored grip poses (trigger hand, fore-end hand) as joint quaternions in those frames.
import json, sys, io, struct
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT, POSES = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3]
g = json.load(open(SRC + 'scene.gltf')); buf = open(SRC + 'scene.bin', 'rb').read()
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = g['accessors'][i]; b = g['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    off = b.get('byteOffset', 0) + a.get('byteOffset', 0); st = b.get('byteStride', t.itemsize * n)
    raw = np.frombuffer(buf[off:off + st * (a['count'] - 1) + t.itemsize * n] + b'\0' * st, np.uint8)
    return np.lib.stride_tricks.as_strided(raw, (a['count'], t.itemsize * n), (st, 1)).copy().view(t).reshape(a['count'], n)
N = g['nodes']; par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
def rotm(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def quat(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2; x = np.sqrt(max(0, 1 + m[0, 0] - m[1, 1] - m[2, 2])) / 2; y = np.sqrt(max(0, 1 - m[0, 0] + m[1, 1] - m[2, 2])) / 2; z = np.sqrt(max(0, 1 - m[0, 0] - m[1, 1] + m[2, 2])) / 2
    return np.array([np.copysign(x, m[2, 1] - m[1, 2]), np.copysign(y, m[0, 2] - m[2, 0]), np.copysign(z, m[1, 0] - m[0, 1]), w])
def local(i, ov):
    n = N[i]
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    o = ov.get(i, {}); m = np.eye(4); m[:3, :3] = rotm(o.get('rotation', n.get('rotation', [0, 0, 0, 1]))) * np.array(o.get('scale', n.get('scale', [1, 1, 1]))); m[:3, 3] = o.get('translation', n.get('translation', [0, 0, 0])); return m
def world(i, ov):
    m = local(i, ov)
    while i in par: i = par[i]; m = local(i, ov) @ m
    return m
def clip(name, t):
    a = next(a for a in g['animations'] if a['name'] == name); ov = {}
    for c in a['channels']:
        s = a['samplers'][c['sampler']]; T = acc(s['input'])[:, 0]; V = acc(s['output']).astype(float); i = int(np.clip(np.searchsorted(T, t), 0, len(T) - 1))
        ov.setdefault(c['target']['node'], {})[c['target']['path']] = V[i]
    return ov
node = {n['name'].rsplit('_', 1)[0]: i for i, n in enumerate(N) if any(k in n.get('name', '') for k in ('Arm_', 'Hand')) and 'mesh' not in n}
IBM = {}
for s in g['skins']:
    for j, m in zip(s['joints'], acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)): IBM[j] = m
FN = {'thumb': 'Thumb', 'point': 'Index', 'middle': 'Middle', 'ring': 'Ring', 'pink': 'Pinky'}
JN = ['arm', 'elbow', 'wrist'] + [f'{f}{k}' for f in FN for k in (1, 2, 3, 4)]
SRCN = {'arm': 'Arm', 'elbow': 'ForeArm', 'wrist': 'Hand', **{f'{f}{k}': f'Hand{FN[f]}{k}' for f in FN for k in (1, 2, 3, 4)}}
PAR = {'arm': None, 'elbow': 'arm', 'wrist': 'elbow', **{f'{f}{k}': ('wrist' if k == 1 else f'{f}{k-1}') for f in FN for k in (1, 2, 3, 4)}}
bind = {j: np.linalg.inv(IBM[node['Right' + SRCN[j]]])[:3, 3] / 100 for j in JN if node['Right' + SRCN[j]] in IBM}
bind['arm'] = bind['elbow'] + [0.2506, 0, 0]
for f, l in (('thumb', .031), ('point', .029), ('middle', .031), ('ring', .029), ('pink', .024)):
    if f + '4' not in bind: d = bind[f + '3'] - bind[f + '2']; bind[f + '4'] = bind[f + '3'] + d / np.linalg.norm(d) * l

# ---------------------------------------------------------------- poses
def pose(side, name, t):
    ov = clip(name, t); D = {}
    for j in JN:
        i = node[side + SRCN[j]]
        if i not in IBM: continue
        R = world(i, ov)[:3, :3]; R = R / np.linalg.norm(R, axis=0); B = np.linalg.inv(IBM[i])[:3, :3]; B = B / np.linalg.norm(B, axis=0); D[j] = R @ B.T
    out = {}
    for f in FN:
        q = []
        for k in (1, 2, 3):
            m = quat(D[PAR[f'{f}{k}']].T @ D[f'{f}{k}']); m = m if m[3] >= 0 else -m
            if side == 'Left': m = m * [1, -1, -1, 1]
            q.append([round(float(v), 4) for v in m])
        out[f] = q
    return out
P = {'pistol': pose('Right', 'Fire', 0), 'fore': pose('Left', 'Fire', 0)}
P['fist'] = {**P['pistol'], 'point': P['pistol']['middle']}
open(POSES, 'w').write('// Authored grip poses (generated by tools/pipeline/py/fps_arms.py): joint quaternions 1..3 per finger, right hand, in the\n// arms rig\'s bind-aligned frames; the left hand mirrors them. pistol = trigger hand, fore = hand under a fore-end.\nexport const POSES = ' + json.dumps(P, separators=(',', ':')).replace('},"', '},\n "') + ';\n')
print({k: np.round(v, 3).tolist() for k, v in bind.items() if k in ('arm', 'elbow', 'wrist', 'middle1')})

# ---------------------------------------------------------------- hand + glove (right side)
jid = {j: k for k, j in enumerate(JN)}
def part(ni, keep):
    n = N[ni]; pr = g['meshes'][n['mesh']]['primitives'][0]; at = pr['attributes']; sk = g['skins'][n['skin']]
    P_, N_, U_ = acc(at['POSITION']) / 100, acc(at['NORMAL']), acc(at['TEXCOORD_0']); J_, W_ = acc(at['JOINTS_0']), acc(at['WEIGHTS_0']).astype(float); F = acc(pr['indices']).reshape(-1, 3)
    names = [N[j]['name'].rsplit('_', 1)[0] for j in sk['joints']]; inv = {v: k for k, v in SRCN.items()}
    mp = np.array([jid[inv[x[5:]]] if x.startswith('Right') else 0 for x in names]); J_ = np.where(W_ > 0, mp[J_], 0)
    F = F[(P_[F][:, :, 0] < 0).all(1) & keep(P_[F].mean(1))]; u = np.unique(F); r = np.full(len(P_), -1); r[u] = np.arange(len(u))
    return dict(p=P_[u].astype(float), n=N_[u].astype(float), uv=U_[u].astype(float), j=J_[u], w=W_[u], f=r[F])
hand = part(6, lambda c: c[:, 0] < -0.66); glove = part(7, lambda c: c[:, 0] < 9)
full = part(6, lambda c: c[:, 0] < 9)   # with the forearm: the sleeve is fitted round it

# ---------------------------------------------------------------- coat sleeve
fp = full['p'][full['j'][np.arange(len(full['p'])), full['w'].argmax(1)] == jid['elbow']]
wrist_c = np.array([(fp[fp[:, 0] < -0.69][:, 1].max() + fp[fp[:, 0] < -0.69][:, 1].min()) / 2, (fp[fp[:, 0] < -0.69][:, 2].max() + fp[fp[:, 0] < -0.69][:, 2].min()) / 2])
elb_c = np.array([(fp[fp[:, 0] > -0.42][:, 1].max() + fp[fp[:, 0] > -0.42][:, 1].min()) / 2, (fp[fp[:, 0] > -0.42][:, 2].max() + fp[fp[:, 0] > -0.42][:, 2].min()) / 2])
def centre(x): t = np.clip((x + 0.70) / 0.31, 0, 1.0); return wrist_c * (1 - t) + elb_c * t
rng = np.random.default_rng(3)
SEG, X = 40, np.concatenate([np.linspace(-0.16, -0.40, 26), np.linspace(-0.405, -0.655, 64)])
th = np.linspace(0, 2 * np.pi, SEG + 1)
def limb_r(x, a):   # half extents of the forearm at x
    m = np.abs(fp[:, 0] - x) < 0.025; c = centre(x)
    if m.sum() < 6: return np.array([0.056, 0.062])
    return np.array([np.abs(fp[m][:, 1] - c[0]).max(), np.abs(fp[m][:, 2] - c[1]).max()])
def folds(x, a):   # compression folds: bunched above the cuff and round the elbow, slack in between
    k = 0.35 + 1.0 * np.exp(-((x + 0.62) / 0.05) ** 2) + 1.3 * np.exp(-((x + 0.437) / 0.07) ** 2)
    s = 0
    for f, sl, ph, am in ((95, 1.0, .3, 1), (150, -1.6, 1.7, .6), (62, 2.0, 2.2, .8), (240, .7, .9, .25)):
        v = np.sin(x * f + sl * np.sin(a + ph) * 1.6 + ph * 3 + 1.2 * np.sin(2 * a + ph)); s = s + am * (np.maximum(0, v) ** 1.6 - 0.35)
    return s * k * 0.0021
def ring(x, a, extra=0.0, fold=True):
    r = limb_r(x, a); c = centre(x); rr = 1 / np.sqrt((np.sin(a) / (r[0] + 0.0065)) ** 2 + (np.cos(a) / (r[1] + 0.0065)) ** 2) + extra + (folds(x, a) if fold else 0)
    return np.stack([np.full_like(a, x), c[0] + rr * np.sin(a), c[1] + rr * np.cos(a)], -1)
grid = [ring(x, th) for x in X]
# turned cuff: steps out, thick edge, rolls inside so the opening is dark leather, not a hole
for x, e in ((-0.652, .0035), (-0.654, .0065), (-0.664, .0075), (-0.690, .0085), (-0.6975, .008), (-0.700, .0055), (-0.6985, .002), (-0.690, -.001), (-0.67, -.002)): grid.append(ring(x, th, e, False))
grid = np.array(grid); NR = len(grid)
def grid_mesh(G, vlen=2.2):
    nr, ns = G.shape[:2]; p = G.reshape(-1, 3); ii = np.arange(nr * ns).reshape(nr, ns); a, b, c, d = ii[:-1, :-1], ii[1:, :-1], ii[1:, 1:], ii[:-1, 1:]
    f = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])
    n = np.zeros_like(p); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], fn)
    n = n.reshape(nr, ns, 3); s = n[:, 0] + n[:, -1]; n[:, 0] = n[:, -1] = s; n = n.reshape(-1, 3); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    ctr = p.reshape(nr, ns, 3).mean(1, keepdims=True); out = ((p.reshape(nr, ns, 3)[2:nr // 2] - ctr[2:nr // 2]) * n.reshape(nr, ns, 3)[2:nr // 2]).sum()
    if out < 0: f = f[:, ::-1]; n = -n
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G.mean(1), axis=0), axis=1))]); uv = np.stack([np.tile(np.arange(ns) / (ns - 1), nr), np.repeat(L / 0.42, ns)], -1)
    return p, n, uv, f
def limb_w(p):   # arm -> elbow blend over the elbow
    t = np.clip((-(p[:, 0]) - 0.385) / 0.10, 0, 1); t = t * t * (3 - 2 * t); z = np.zeros_like(t)
    return np.tile([jid['arm'], jid['elbow'], 0, 0], (len(p), 1)), np.stack([1 - t, t, z, z], -1)
p, n, uv, f = grid_mesh(grid); j, w = limb_w(p); sleeve = dict(p=p, n=n, uv=uv, f=f, j=j, w=w)
# gold: two piping rings on the cuff + three small studs down its outer seam
def torus(x, e, r):
    c = ring(x, th, e, False); cc = np.array([x, *centre(x)]); t = np.linspace(0, 2 * np.pi, 9); G = np.zeros((9, SEG + 1, 3)); o = c - cc; o[:, 0] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True)
    for k, a in enumerate(t): G[k] = c + o * np.cos(a) * r + np.array([1, 0, 0]) * np.sin(a) * r
    return grid_mesh(G)
def stud(x, a, r):
    c = ring(x, np.array([a]), .0078, False)[0]; cc = np.array([x, *centre(x)]); o = c - cc; o /= np.linalg.norm(o); u = np.array([1., 0, 0]); v = np.cross(o, u); t = np.linspace(0, 2 * np.pi, 13); G = []
    for rr, h in ((1.0, 0), (1.0, .35), (.8, .6), (.45, .8), (0.001, .85)): G.append(c + (u * np.cos(t)[:, None] + v * np.sin(t)[:, None]) * r * rr + o * h * r)
    G = np.array(G); q = grid_mesh(G); nn = q[1]
    if (nn @ o).mean() < 0: return q[0], -nn, q[2], q[3][:, ::-1]
    return q
gp = [torus(-0.654, .0066, .0011), torus(-0.6965, .0084, .0012)] + [stud(x, a, .0036) for x in (-0.664, -0.675, -0.686) for a in (1.15,)]
o = 0; acc_ = [[], [], [], []]
for p, n, uv, f in gp:
    for k, v in enumerate((p, n, uv, f + o)): acc_[k].append(v)
    o += len(p)
p, n, uv, f = [np.concatenate(v) for v in acc_]; gold = dict(p=p, n=n, uv=uv, f=f, j=np.tile([jid['elbow'], 0, 0, 0], (len(p), 1)), w=np.tile([1., 0, 0, 0], (len(p), 1)))

# ---------------------------------------------------------------- textures
def enc(im, q=90):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
A = lambda f: np.asarray(Image.open(SRC + 'textures/' + f).convert('RGB')).astype(float) / 255
gl = A('Glove_D_BaseColor.jpeg'); L = gl.mean(-1, keepdims=True); hp = L - np.asarray(Image.fromarray((L[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float)[..., None] / 255
warm = np.clip((gl[..., :1] - gl[..., 1:2]) * 26 - 0.15, 0, 1) * np.clip(hp * 30, 0, 1)       # the pale brown stitching -> dull gold thread
col = np.clip(L * 1.05 + hp * 0.9, 0, 1) * np.array([0.74, 0.66, 0.67]) + 0.006
patch = np.clip((0.215 - np.asarray(Image.fromarray((L[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255) * 14, 0, 1)
col = col * (1 - patch) + col * patch * np.array([1.5, 0.62, 0.66])        # knuckle and wrist patches: oxblood leather
col = col * (1 - warm) + np.array([0.52, 0.38, 0.16]) * warm
gcol = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))
gnrm = Image.open(SRC + 'textures/Glove_D_Normal.png').convert('RGB'); gorm = Image.open(SRC + 'textures/Glove_D_ORM.jpeg').convert('RGB').resize((512, 512), Image.LANCZOS)
u0, u1 = hand['uv'].min(0) - 0.004, hand['uv'].max(0) + 0.004
def crop(f, sz, res=Image.LANCZOS):
    im = Image.open(SRC + 'textures/' + f).convert('RGB'); s = im.size[0]; return im.crop([int(u0[0] * s), int(u0[1] * s), int(u1[0] * s), int(u1[1] * s)]).resize(sz, res)
fl = lambda v, s: np.floor(v * s) / s
s = 2048; a0, a1 = np.floor(np.maximum(u0, 0) * s) / s, np.floor(np.minimum(u1, 1) * s) / s; u0, u1 = a0, a1
hand['uv'] = (hand['uv'] - u0) / (u1 - u0); px = (u1 - u0) * s; print('hand uv crop', u0, u1, px)
sk = np.asarray(crop('Hand_D_BaseColor.jpeg', (512, 1024))).astype(float) / 255; lum = sk.mean(-1, keepdims=True)
sk = lum + (sk - lum) * 0.78; sk = sk ** 1.12 * np.array([0.96, 0.9, 0.88])                       # paler, colder skin: night light
skn = crop('Hand_D_Normal.png', (512, 1024)); sko = crop('Hand_D_ORM.jpeg', (256, 512))
# leather: pebble grain + long creases, height -> normal; worn paler ridges
S_ = 1024
def noise(fx, fy, seed):   # tileable value noise
    r = np.random.default_rng(seed).random((fy, fx)); y, x = np.mgrid[0:S_, 0:S_] / S_; X_, Y_ = x * fx, y * fy; i, k = X_.astype(int), Y_.astype(int); u, v = X_ - i, Y_ - k; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (r[k % fy, i % fx] * (1 - u) + r[k % fy, (i + 1) % fx] * u) * (1 - v) + (r[(k + 1) % fy, i % fx] * (1 - u) + r[(k + 1) % fy, (i + 1) % fx] * u) * v
def cells(n_, seed):
    r = np.random.default_rng(seed).random((n_, n_, 2)); y, x = np.mgrid[0:S_, 0:S_] / S_ * n_; d1 = np.full((S_, S_), 9.); d2 = d1.copy()
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            cy, cx = y.astype(int) + oy, x.astype(int) + ox; q = r[cy % n_, cx % n_]; d = np.hypot(cx + q[..., 0] - x, cy + q[..., 1] - y); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return np.clip((d2 - d1) * 2.2, 0, 1)
grain = cells(110, 1) * 0.6 + cells(60, 2) * 0.4; crease = np.abs(noise(6, 26, 3) - noise(9, 34, 4)); crease = np.clip(crease * 7, 0, 1); wear = np.clip(noise(7, 9, 5) * 0.6 + noise(23, 31, 6) * 0.5 - 0.35, 0, 1)
H = grain * 0.35 + crease * 0.9 + noise(12, 12, 7) * 1.2; dx = np.roll(H, -1, 1) - np.roll(H, 1, 1); dy = np.roll(H, -1, 0) - np.roll(H, 1, 0); nm = np.stack([-dx * 1.4, -dy * 1.4, np.ones_like(H)], -1); nm /= np.linalg.norm(nm, axis=-1, keepdims=True)
lnrm = Image.fromarray(((nm * 0.5 + 0.5) * 255).astype(np.uint8))
lc = (0.085 + 0.05 * wear + 0.035 * grain)[..., None] * (0.55 + 0.45 * crease[..., None]) * np.array([1.0, 0.86, 0.84]); lcol = Image.fromarray((np.clip(lc, 0, 1) * 255).astype(np.uint8))
lorm = Image.fromarray((np.clip(np.stack([0.5 + 0.5 * crease, 0.40 + 0.16 * wear + 0.14 * (1 - grain), 0 * grain], -1), 0, 1) * 255).astype(np.uint8)).resize((512, 512))

# ---------------------------------------------------------------- write GLB (both sides)
bin_, views, accs = bytearray(), [], []
def add(a, ty, target=None, mm=False):
    while len(bin_) % 4: bin_.append(0)
    v = {'buffer': 0, 'byteOffset': len(bin_), 'byteLength': a.nbytes}
    if target: v['target'] = target
    views.append(v); bin_.extend(a.tobytes()); c = {'bufferView': len(views) - 1, 'componentType': {np.dtype('f4'): 5126, np.dtype('u2'): 5123, np.dtype('u1'): 5121}[a.dtype], 'count': len(a), 'type': ty}
    if mm: c['min'], c['max'] = a.min(0).tolist(), a.max(0).tolist()
    accs.append(c); return len(accs) - 1
nodes, joints = [], []
for si, s_ in enumerate('RL'):
    m = np.array([1, 1, 1]) if s_ == 'R' else np.array([-1, 1, 1])
    for j_ in JN:
        t = bind[j_] - (bind[PAR[j_]] if PAR[j_] else 0); nodes.append({'name': f'{s_}_{j_}', 'translation': [float(v) for v in t * m], 'children': [len(JN) * si + jid[c] for c in JN if PAR[c] == j_]})
        if not nodes[-1]['children']: del nodes[-1]['children']
        joints.append(len(joints))
ib = []
for m in (np.array([1, 1, 1]), np.array([-1, 1, 1])):
    for j_ in JN: M = np.eye(4); M[:3, 3] = -bind[j_] * m; ib.append(M.T.flatten())
ibm = add(np.array(ib, 'f4'), 'MAT4')
prims = []
for mi, d in enumerate((hand, glove, sleeve, gold)):
    m = np.array([-1, 1, 1]); np_ = len(d['p']); W = d['w'] / d['w'].sum(1, keepdims=True)
    P2 = np.concatenate([d['p'], d['p'] * m]).astype('f4'); N2 = np.concatenate([d['n'], d['n'] * m]).astype('f4'); U2 = np.concatenate([d['uv'], d['uv']]).astype('f4')
    J2 = np.concatenate([d['j'], d['j'] + len(JN)]).astype('u1'); W2 = np.concatenate([W, W]).astype('f4'); F2 = np.concatenate([d['f'], d['f'][:, ::-1] + np_]).astype('u2').reshape(-1, 1)
    prims.append({'attributes': {'POSITION': add(P2, 'VEC3', 34962, True), 'NORMAL': add(N2, 'VEC3', 34962), 'TEXCOORD_0': add(U2, 'VEC2', 34962), 'JOINTS_0': add(J2, 'VEC4', 34962), 'WEIGHTS_0': add(W2, 'VEC4', 34962)}, 'indices': add(F2, 'SCALAR', 34963), 'material': mi}); print(['hand', 'glove', 'sleeve', 'gold'][mi], np_ * 2, 'verts', len(F2) // 3, 'tris')
imgs = []
for im, q in ((Image.fromarray((np.clip(sk, 0, 1) * 255).astype(np.uint8)), 92), (skn, 92), (sko, 85), (gcol, 92), (gnrm, 92), (gorm, 85), (lcol, 88), (lnrm, 90), (lorm, 85)):
    b = enc(im, q)
    while len(bin_) % 4: bin_.append(0)
    views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(b)}); bin_.extend(b); imgs.append({'mimeType': 'image/webp', 'bufferView': len(views) - 1})
T = lambda i: {'index': i}
mats = [{'name': nm_, 'pbrMetallicRoughness': {'baseColorTexture': T(k), 'metallicFactor': 0, 'metallicRoughnessTexture': T(k + 2)}, 'normalTexture': T(k + 1)} for nm_, k in (('skin', 0), ('glove', 3), ('sleeve', 6))] + [{'name': 'gold', 'pbrMetallicRoughness': {'baseColorFactor': [0.72, 0.5, 0.2, 1], 'metallicFactor': 1, 'roughnessFactor': 0.32}}]
nodes.append({'name': 'arms', 'mesh': 0, 'skin': 0}); nodes.append({'name': 'Armature', 'children': [0, len(JN), len(nodes) - 1]})
while len(bin_) % 4: bin_.append(0)
G = {'asset': {'version': '2.0'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': [{'primitives': prims}], 'skins': [{'joints': joints, 'inverseBindMatrices': ibm}],
     'materials': mats, 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': k}}} for k in range(len(imgs))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'images': imgs, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))
print(OUT, 28 + len(js) + len(bin_))
