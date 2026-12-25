# The hunter's hands: python -I hands_build.py <old arms.glb> <fit.npz of hands_fit.py> <out prefix>
# Two sets on one skeleton, told apart by the material's name: hand (living skin, every ordinary weapon) and bare_* (the blade nobody holds):
# a dead hand, black to the knuckles, golden blood in its cracks, claws, a chain of rings, a bandage, a torn sleeve.
# New joints: {R,L}_palm1..4 between the wrist and the fingers, so a hand can cup and spread; at rest they change nothing.
# {R,L}_<finger><k>h sit in every finger joint and take half of its turn (vmArms.js drives them): the bend keeps its volume.
import sys, json, struct, io
import numpy as np
from PIL import Image, ImageFilter
ARMS, FIT, OUT = sys.argv[1:4]
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rng = np.random.default_rng(11)
b = open(ARMS, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + n]); BIN = b[28 + n:]
def acc(i):
    a = G['accessors'][i]; v = G['bufferViews'][a['bufferView']]; t = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    return np.frombuffer(BIN, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], c)
z = np.load(FIT); J = dict(zip(map(str, z['jn']), z['jp'])); SEG = [str(s) for s in z['seg']]; FN = ['thumb', 'point', 'middle', 'ring', 'pink']
JN = ['arm', 'elbow', 'wrist'] + [f'{f}{k}' for f in FN for k in (1, 2, 3, 4)] + ['palm1', 'palm2', 'palm3', 'palm4'] + [f'{f}{k}h' for f in FN for k in (1, 2, 3)]; jid = {j: i for i, j in enumerate(JN)}
PAR = {'arm': None, 'elbow': 'arm', 'wrist': 'elbow', **{f'{f}{k}': f'{f}{k-1}' for f in FN for k in (2, 3, 4)}, 'thumb1': 'wrist', **{f'{f}1': f'palm{i+1}' for i, f in enumerate(FN[1:])}, **{f'palm{i}': 'wrist' for i in (1, 2, 3, 4)}}
for i, f in enumerate(FN[1:]): J[f'palm{i+1}'] = J['wrist'] + (J[f + '1'] - J['wrist']) * 0.30      # the root of the metacarpal

for f in FN:
    for k in (1, 2, 3): J[f'{f}{k}h'] = J[f'{f}{k}']; PAR[f'{f}{k}h'] = PAR[f'{f}{k}']

def frame(f, k):   # of a phalanx: axis, back, side
    h, t = J[f'{f}{k}'], J[f'{f}{k+1}']; d = nrm(t - h); up = np.array([0.498, 0.015, 0.845]) if f == 'thumb' else np.array([0., 1, 0]); u = nrm(up - d * (up @ d)); return h, t, d, u, np.cross(d, u)
def skin4(W):      # dense weights over JN -> 4 joints
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); return np.where(w > 0, i, 0), w
def tojoints(p, w):   # segment weights -> joints; the root of the palm belongs to the wrist
    W = np.zeros((len(p), len(JN))); k = sm(0.18, 0.62, (J['wrist'][0] - p[:, 0]) / 0.134)
    for i, s in enumerate(SEG):
        if s.startswith('palm_'): q = 'palm%d' % FN.index(s[5:]); W[:, jid[q]] += w[:, i] * k * 0.85; W[:, jid['wrist']] += w[:, i] * (1 - k * 0.85)
        else: W[:, jid[s]] += w[:, i]
    W0 = W.copy()   # what both sides of a joint share goes to the joint's own bone
    for f in FN:
        for k in (1, 2, 3):
            a, b_ = jid[PAR[f'{f}{k}']], jid[f'{f}{k}']; m = np.minimum(np.minimum(W0[:, a], W0[:, b_]), np.minimum(W[:, a], W[:, b_])) * .96; W[:, a] -= m; W[:, b_] -= m; W[:, jid[f'{f}{k}h']] += 2 * m
    return W
def normals(p, f):
    key, inv = np.unique(np.round(p * 2e5).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); N = np.zeros((len(key), 3))
    for k in range(3): np.add.at(N, inv[f[:, k]], fn)
    return nrm(N)[inv]
class Noise:       # value noise in space
    def __init__(s, seed): s.g = np.random.default_rng(seed).random((32, 32, 32))
    def __call__(s, p, f):
        q = p * f; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); o = 0
        for a in (0, 1):
            for b_ in (0, 1):
                for c in (0, 1): o = o + s.g[(i[..., 0] + a) % 32, (i[..., 1] + b_) % 32, (i[..., 2] + c) % 32] * abs(1 - a - t[..., 0]) * abs(1 - b_ - t[..., 1]) * abs(1 - c - t[..., 2])
        return o
N1, N2, N3 = Noise(1), Noise(2), Noise(3)
def cracks(p, f, seed):   # distance to the walls of 3-D cells, 0 on the wall
    r = np.random.default_rng(seed).random((16, 16, 16, 3)); q = p * f; i = np.floor(q).astype(int); d1 = np.full(len(p), 9.); d2 = d1.copy()
    for a in (-1, 0, 1):
        for b_ in (-1, 0, 1):
            for c in (-1, 0, 1):
                k = i + [a, b_, c]; d = np.linalg.norm(k + r[k[:, 0] % 16, k[:, 1] % 16, k[:, 2] % 16] - q, axis=1); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d2 - d1

# ================================================================ the dead hand: sculpt
def along(p, w):   # how far along its finger a point lies: 0 knuckle .. 3 tip; <0 on the palm
    s = np.full(len(p), -1.0); top = w.argmax(1)
    for f in FN:
        for k in (1, 2, 3):
            m = top == SEG.index(f'{f}{k}'); h, t, d, u, v = frame(f, k); s[m] = k - 1 + ((p[m] - h) @ d) / np.linalg.norm(t - h)
    return s
def tendon(p):     # ridges from the wrist to each knuckle, only on the back
    o = np.zeros(len(p)); W_ = J['wrist'] + [0, 0.0, 0]
    for i, f in enumerate(FN[1:]):
        a, e = W_ + [0, 0, (1.5 - i) * 0.006], J[f + '1']; t = np.clip((a[0] - p[:, 0]) / (a[0] - e[0]), 0, 1); zc = a[2] + (e[2] - a[2]) * t; o = np.maximum(o, np.exp(-((p[:, 2] - zc) / 0.0033) ** 2) * sm(0.05, 0.3, t) * (1 - sm(0.93, 1.06, (a[0] - p[:, 0]) / (a[0] - e[0]))))
    return o
def sculpt(p, n, w):
    s = along(p, w); back = np.clip(n[:, 1], 0, 1); palm = (s < 0) & (p[:, 0] < J['wrist'][0] + 0.01); d = np.zeros(len(p))
    fr = np.where(s >= 0, np.abs((s % 1) - 0.5) * 2, 1); fing = s >= 0; bone = 1 - fr ** 2
    d -= np.where(fing & (s < 2.4), 0.00115 * bone, 0)                                    # nothing left between the joints
    d += np.where(fing, 0.0006 * np.exp(-((np.abs((s + 0.5) % 1 - 0.5)) / 0.16) ** 2) * (s > 0.5) * (s < 2.5), 0)
    te = tendon(p); d += np.where(palm, back * (0.0021 * te - 0.0012 * (1 - te) * sm(0.0, 0.5, (J['wrist'][0] - p[:, 0]) / 0.1)), 0)
    for f in FN[1:]: d += 0.0016 * back * np.exp(-(np.linalg.norm(p - J[f + '1'] - [0, 0.009, 0], axis=1) / 0.0085) ** 2)
    a = sm(-0.02, 0.06, p[:, 0] - J['wrist'][0]); d -= a * 0.0022 * (1 - 0.5 * back); th = np.arctan2(p[:, 1] - 1.398, p[:, 2] + 0.05); d += a * 0.0013 * np.maximum(0, np.sin(th * 5 + 1)) ** 2
    return p + n * d[:, None]
def heights(p, n, w):   # fine relief (m), and the masks the paint needs
    s = along(p, w); back = np.clip(n[:, 1], 0, 1); q = p + 0.006 * np.stack([N1(p, 60) - .5, N2(p, 60) - .5, N3(p, 60) - .5], 1)
    vq = q * np.array([26, 60, 60]) + 3; v1 = 1 - np.abs(N1(vq, 1) - N2(vq + 7.3, 1)) * 9; vein = np.clip(v1, 0, 1) ** 1.5 * sm(0.15, 0.7, N3(p, 28)) * np.where(s < 0, 1, 1 - sm(0.2, 1.3, s)); vein *= 0.35 + 0.65 * np.maximum(back, 1 - np.abs(n[:, 1]))
    th = w[:, [SEG.index(f'thumb{k}') for k in (1, 2, 3)]].sum(1); a_ = J['thumb2'] - J['thumb1']; ts = np.maximum(((p - J['thumb1']) @ a_) / (a_ @ a_), -1); fs = np.where(s >= 0, s, -sm(0, 0.12, p[:, 0] - J['middle1'][0]) * 1.6)   # the thumb blackens from its middle joint, evenly into the palm
    reach = fs * (1 - sm(.0, .5, th)) + np.where(s >= 1, s - .75, np.minimum(ts, 1.2) - .75) * sm(.0, .5, th) + 1.25 * (N1(q, 70) - .5) + 0.8 * (N2(q, 190) - .5) + 0.55 * vein; ash = sm(-0.35, 0.62, reach)
    q2 = q + 0.011 * np.stack([N2(p, 85) - .5, N3(p, 85) - .5, N1(p, 85) - .5], 1); cr = cracks(q2 * [.72, 1, 1], 60, 5) / (0.25 + 1.35 * N2(p + .31, 75) ** 1.3 + .02); edge = np.exp(-((reach + 0.02) / 0.62) ** 2); gold = np.clip(1 - cr / 0.075, 0, 1) * sm(0.30, 0.75, edge + 0.95 * (N3(p, 58) - .5)); gold = np.maximum(gold, np.clip(1 - cr / 0.05, 0, 1) * sm(0.62, 0.8, N2(p, 33)) * sm(-0.09, -0.03, J['wrist'][0] - 0.02 - p[:, 0]) * 0.9)
    jl = np.zeros(len(p))
    for k in (0.98, 1.98): jl += np.where(s > 0, np.exp(-((s - k) / 0.13) ** 2) * np.abs(np.sin((s - k) * 46 + 2 * N1(p, 220))), 0)
    por = N1(p, 900) * .6 + N2(p, 1700) * .4; dry = np.clip(1 - cracks(q, 260, 9) / 0.16, 0, 1)
    h = 0.00030 * vein - 0.00022 * jl - 0.00007 * por - 0.00013 * dry * (0.35 + 0.65 * ash) - 0.00055 * np.clip(gold * 1.3, 0, 1); return h, dict(s=s, vein=vein, ash=ash, gold=gold, jl=jl, por=por, dry=dry, back=back)

# level-2 surface: paint; every second vertex round of it: the mesh in the game (level 1 = the first vertices of each quad ring)
BP, BN, BW, BU, BF = z['bare_p'], z['bare_n'], z['bare_w'], z['bare_uv'].copy(), z['bare_f']
keep = (BP[BF][:, :, 0] < -0.545).all(1); BF = BF[keep]
# its two islands (hand, forearm) laid out anew: the hand gets two thirds of the sheet
key = np.unique(np.round(BU * 16384).astype(int), axis=0, return_inverse=True)[1].ravel(); lab = np.arange(key.max() + 1); kf = key[BF]
while True:
    m_ = lab[kf].min(1); l2 = lab.copy(); np.minimum.at(l2, kf.ravel(), np.repeat(m_, 3)); l2 = l2[l2]
    if (l2 == lab).all(): break
    lab = l2
isl = lab[key]; ids, cn = np.unique(isl[BF[:, 0]], return_counts=True); ids = ids[np.argsort(-cn)]; print('N islands', [(int((isl[BF[:, 0]] == i).sum()), BU[isl == i].min(0).round(3).tolist(), BU[isl == i].max(0).round(3).tolist()) for i in ids]); y_ = 0.006
for i in ids:
    m_ = isl == i; q = BU[m_]; lo, hi = q.min(0), q.max(0); k_ = min(0.988 / (hi[0] - lo[0]), (0.655 if i == ids[0] else 0.32) / (hi[1] - lo[1])); BU[m_] = (q - lo) * k_ + [0.006, y_]; y_ += (hi[1] - lo[1]) * k_ + 0.012
S = 2048
def raster(uv, f, vals):
    acc_, cnt = np.zeros((S, S, vals.shape[1])), np.zeros((S, S)); t = uv[f] * S - 0.5; lo = np.floor(t.min(1)).astype(int); ext = (np.ceil(t.max(1)).astype(int) - lo).max(1); det = (t[:, 1, 0] - t[:, 0, 0]) * (t[:, 2, 1] - t[:, 0, 1]) - (t[:, 2, 0] - t[:, 0, 0]) * (t[:, 1, 1] - t[:, 0, 1])
    for oy in range(int(ext.max()) + 1):
        for ox in range(int(ext.max()) + 1):
            k = np.nonzero((ext >= max(ox, oy)) & (np.abs(det) > 1e-9))[0]; q = lo[k] + [ox, oy]; a, b_, c = t[k, 0], t[k, 1], t[k, 2]; w1 = ((q[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (q[:, 1] - a[:, 1])) / det[k]; w2 = ((b_[:, 0] - a[:, 0]) * (q[:, 1] - a[:, 1]) - (q[:, 0] - a[:, 0]) * (b_[:, 1] - a[:, 1])) / det[k]
            i = (w1 > -.02) & (w2 > -.02) & (w1 + w2 < 1.02) & (q >= 0).all(1) & (q < S).all(1); k, q, w1, w2 = k[i], q[i], w1[i, None], w2[i, None]; acc_[q[:, 1], q[:, 0]] = vals[f[k, 0]] * (1 - w1 - w2) + vals[f[k, 1]] * w1 + vals[f[k, 2]] * w2; cnt[q[:, 1], q[:, 0]] = 1
    return acc_, cnt > 0
def spread(a, m, r=10):   # bleed the colours over the seams
    a, m = a.copy(), m.copy()
    for _ in range(r):
        A, C = np.zeros_like(a), np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): A += np.roll(a * m[..., None], (dy, dx), (0, 1)); C += np.roll(m, (dy, dx), (0, 1))
        k = ~m & (C > 0); a[k] = A[k] / C[k][:, None]; m |= k
    return a
R, M = raster(BU, BF, np.concatenate([BP, BN, BW], 1)); q = R[M]; p, nn, w = q[:, :3], nrm(q[:, 3:6]), q[:, 6:]; h, K = heights(p, nn, w); print('N texels', M.sum())
mix = lambda a, b_, t: a + (b_ - a) * t[:, None]; C = lambda *c: np.array(c)
col = mix(np.tile(C(.50, .425, .40), (len(p), 1)), C(.36, .31, .36), sm(.35, .75, N1(p, 34))); col = mix(col, C(.40, .22, .22), 0.5 * sm(.5, .85, N2(p, 48))); col = mix(col, C(.13, .10, .16), 0.72 * K['vein']); col = mix(col, C(.30, .16, .15), 0.45 * np.clip(K['jl'], 0, 1))
col = mix(col, C(.028, .022, .026) , K['ash'] * 0.965); col = mix(col, C(.16, .12, .12), 0.30 * K['ash'] * (1 - K['dry']) * sm(.45, .8, N3(p, 160))); col *= (0.86 + 0.24 * K['por'])[:, None]; col *= (1 - 0.35 * K['dry'] * (0.2 + K['ash']))[:, None]
ge = np.clip(K['gold'] * 1.5, 0, 1); rim = np.clip(K['gold'] * 3, 0, 1) * (1 - ge); col = mix(col, C(.03, .008, .008), rim * 0.8); col = mix(col, C(.78, .45, .10), ge)
orm = np.stack([1 - 0.35 * K['dry'] - 0.25 * np.clip(K['jl'], 0, 1), np.clip(0.52 - 0.12 * K['ash'] + 0.16 * K['por'] - 0.24 * ge + 0.1 * K['dry'], .12, 1), ge], 1)
def img(v): a = np.zeros((S, S, v.shape[1])); a[M] = v; return spread(a, M)
H = img(h[:, None])[..., 0]; du = np.linalg.norm(BP[BF[:, 1]] - BP[BF[:, 0]], axis=1).sum() / (np.linalg.norm((BU[BF[:, 1]] - BU[BF[:, 0]]) * S, axis=1).sum()); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * du); gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / (2 * du); print('N mm per texel', round(du * 1000, 3))
nm = nrm(np.stack([-gx * 1.5, gy * 1.5, np.ones_like(H)], -1)); TX = {'bare': (img(np.clip(col, 0, 1)), nm * .5 + .5, img(np.clip(orm, 0, 1)))}

# ---------------------------------------------------------------- the living hand: same sheet, other paint
def nails(p, n):   # 0..1 on the nail plate, and how far along it
    m, al, ed = np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p))
    for f in FN:
        h_, t, d, u, v = frame(f, 3); L = np.linalg.norm(t - h_); q_ = BP[BW.argmax(1) == SEG.index(f + '3')] - h_; tip = (q_ @ d).max() / L; hw = np.abs(q_[np.abs(q_ @ d / L - .7) < .12] @ v).max() * .74; x, sv, up = (p - h_) @ d / L, (p - h_) @ v / hw, n @ u
        a = (x - (tip - .60)) / .60; near = np.linalg.norm(p - (h_ + d * L * .7), axis=1) < .022; root = .10 * (1 - np.clip(sv, -1, 1) ** 2); k = sm(.02, .07, a + root) * (1 - sm(.93, 1.0, a + .10 * sv ** 2)) * (1 - sm(.88, 1.0, np.abs(sv))) * sm(.12, .35, up) * near
        g_ = k > m; m[g_] = k[g_]; al[g_] = a[g_]
        e_ = np.exp(-((a + root - .02) / .05) ** 2) * (np.abs(sv) < 1.05) + np.exp(-((np.abs(sv) - 1.0) / .10) ** 2) * (a > 0) * (a < .95); ed = np.maximum(ed, np.clip(e_, 0, 1) * near * (up > .05))
    return m, al, ed
def crease(p, n, s):   # folds of the finger joints on both sides, the lines of the palm
    tw_ = w[:, [SEG.index(f'thumb{k}') for k in (1, 2, 3)]].sum(1); o = np.zeros(len(p)); warp = .035 * (N1(p, 160) - .5)
    for k in (1.0, 2.0):
        for dd, a in ((0, 1), (-.10, .55), (.10, .55), (.19, .3), (-.19, .3)): o += np.where(s > .3, a * np.exp(-((s - k - dd + warp + .05 * (N3(p, 330) - .5)) / (.013 + .010 * N1(p, 210))) ** 2) * sm(.22, .62, N2(p + dd, 260)) * (1 if k > 1 else 1 - .6 * tw_), 0)
    pal = np.clip(-n[:, 1], 0, 1) * (s < .35); z_, x_ = (p[:, 2] - J['middle1'][2]) / .04, (p[:, 0] - J['middle1'][0]) / .09
    for c, a in ((x_ - .17 - .10 * z_ - .05 * z_ ** 2, 1.), (x_ - .36 + .16 * z_ - .06 * z_ ** 2, .9), ((z_ - .55 + 1.1 * (x_ - .55) ** 2 + .1), .9)): o += a * pal * np.exp(-((c + .05 * (N2(p, 90) - .5)) / .010) ** 2) * (.35 + .65 * N3(p, 190)) * (x_ > .02) * (x_ < .98)
    return np.clip(o, 0, 1)
s_ = along(p, w); bk = np.clip(nn[:, 1], 0, 1); NL_, NA, NE = nails(p, nn); CR = crease(p, nn, s_); q_ = p + .005 * np.stack([N1(p, 60) - .5, N2(p, 60) - .5, N3(p, 60) - .5], 1)
vq = q_ * np.array([22, 52, 52]) + 11; VE = np.clip(1 - np.abs(N1(vq, 1) - N2(vq + 3.1, 1)) * 8, 0, 1) ** 1.3 * sm(.35, .75, N3(p + .7, 26)) * np.where(s_ < 0, 1, 1 - sm(.1, .8, s_)) * bk
CE = cracks(p + .0006 * np.stack([N1(p, 700) - .5, N2(p, 700) - .5, N3(p, 700) - .5], 1), 620, 21); PO = N1(p, 1500) * .5 + N2(p, 2600) * .5
kn = np.zeros(len(p))
for f in FN:
    for k in (1, 2, 3):
        if f != 'thumb' or k > 1: kn = np.maximum(kn, bk * np.exp(-(np.linalg.norm(p - J[f'{f}{k}'] - [0, .007, 0], axis=1) / (.0115 if k == 1 else .0075)) ** 2))
tipm = sm(2.3, 3., s_); palm_ = np.clip(-nn[:, 1], 0, 1); m1, m2 = N1(p, 42), N3(p, 95)
c2 = mix(np.tile(C(.60, .475, .415), (len(p), 1)), C(.64, .46, .395), palm_ * .8); c2 = mix(c2, C(.50, .40, .375), .55 * sm(.35, .75, m1)); c2 = mix(c2, C(.60, .37, .325), .4 * sm(.5, .85, m2)); c2 = mix(c2, C(.56, .28, .24), np.clip(.50 * kn + .42 * tipm * (.4 + .6 * palm_), 0, .8)); c2 = mix(c2, C(.33, .35, .40), .50 * VE); c2 = mix(c2, C(.36, .19, .155), .42 * CR)
c2 *= (0.93 + 0.14 * PO)[:, None] * (1 - .13 * np.clip(1 - CE / .16, 0, 1))[:, None]
grime = np.clip(.75 * CR + .55 * np.clip(1 - CE / .2, 0, 1) * sm(.4, .7, N2(p, 70)) + .8 * NE + .45 * sm(.58, .8, N1(p, 55) * .7 + N3(p, 210) * .3), 0, 1); c2 = mix(c2, C(.13, .085, .065), .50 * grime)
nl = mix(mix(np.tile(C(.50, .345, .315), (len(p), 1)), C(.58, .47, .43), 1 - sm(.10, .24, NA)), C(.46, .40, .32), sm(.80, .86, NA)); nl = mix(nl, C(.16, .11, .09), .75 * sm(.90, .96, NA) + .30 * sm(.5, .8, N2(p, 260))); c2 = mix(c2, nl, NL_)
sc = np.zeros(len(p))   # old cuts over the back of the hand
for a_, b_ in (((-.030, .012), (-.068, .026)), ((-.052, -.014), (-.079, -.004)), ((-.018, -.020), (-.046, -.029))):
    A_, B_ = J['wrist'][[0, 2]] + a_, J['wrist'][[0, 2]] + b_; e_ = B_ - A_; t_ = np.clip(((p[:, [0, 2]] - A_) @ e_) / (e_ @ e_), 0, 1); sc = np.maximum(sc, bk * np.exp(-(np.linalg.norm(p[:, [0, 2]] - A_ - t_[:, None] * e_ + .0012 * (N1(p, 240) - .5)[:, None], axis=1) / .0007) ** 2) * (1 - (2 * t_ - 1) ** 6))
c2 = mix(c2, C(.82, .60, .54), .6 * sc)
def drops(p, f, seed, share):   # round spatter: one drop in some cells, each of its own size
    r_ = np.random.default_rng(seed).random((16, 16, 16, 5)); q_ = p * f; i = np.floor(q_).astype(int); o = np.zeros(len(p))
    for a in (-1, 0, 1):
        for b_ in (-1, 0, 1):
            for c in (-1, 0, 1): k = i + [a, b_, c]; e = r_[k[:, 0] % 16, k[:, 1] % 16, k[:, 2] % 16]; R_ = .10 + .32 * e[:, 4] ** 3; o = np.maximum(o, (e[:, 3] < share) * (1 - sm(R_ * .8, R_, np.linalg.norm(k + .2 + .6 * e[:, :3] - q_, axis=1))))
    return o
fbm = .42 * N1(p + 2.3, 40) + .27 * N2(p + 1.1, 105) + .18 * N3(p, 260) + .13 * N1(p + .5, 620); near_ = .16 * tipm + .10 * NE + .10 * CR + .05 * palm_ * (s_ > 0); stain = sm(.52, .80, fbm + near_) * (.35 + .65 * sm(.3, .7, N2(p, 480)))   # soaked in, worn off again
spat = np.maximum(drops(p, 210, 3, .16), drops(p, 420, 4, .10)) * sm(.38, .62, N1(p + 9.1, 26)); crust = np.clip(1.2 * NE * sm(.35, .6, N1(p, 130)) * (tipm > .3) + sm(.80, .92, fbm + near_), 0, 1)
c2 = c2 * (1 - stain[:, None] * (1 - C(.60, .25, .21))); bl = np.clip(np.maximum(spat, crust * .85), 0, 1) * (1 - .4 * NL_); c2 = mix(c2, C(.115, .012, .011), .88 * bl)
h2 = .00034 * VE - .00030 * CR - .00007 * np.clip(1 - CE / .2, 0, 1) - .00004 * PO - .00022 * NE + .00012 * NL_ + .00016 * sc + .00005 * bl; h2 *= 1 - .75 * NL_ * (NE < .3)
r2 = np.clip(.56 + .10 * PO - .10 * palm_ + .10 * np.clip(CR, 0, 1) - .20 * NL_ - .16 * bl + .06 * grime, .2, 1); o2 = np.stack([1 - .45 * CR - .3 * NE, r2, r2 * 0], 1)
H2 = img(h2[:, None])[..., 0]; gx = (np.roll(H2, -1, 1) - np.roll(H2, 1, 1)) / (2 * du); gy = (np.roll(H2, -1, 0) - np.roll(H2, 1, 0)) / (2 * du); TX['hand'] = (img(np.clip(c2, 0, 1)), nrm(np.stack([-gx * 1.5, gy * 1.5, np.ones_like(H2)], -1)) * .5 + .5, img(np.clip(o2, 0, 1)))

parts = {}
def part(name, p, n, uv, f, W): i, w = skin4(W); parts[name] = dict(p=p, n=n, uv=uv, f=f, j=i, w=w)
P = sculpt(BP, BN, BW)
# collapse the last round of the subdivision: keep vertices of level 1, i.e. those the finer faces share four or more ways
def thin(p, uv, w, f, cell):   # cluster far from the fingers and joints: the eye is at the fingers
    key = np.concatenate([np.round(p / cell[:, None]).astype(int), np.round(uv * 40).astype(int) * 0, (cell[:, None] * 1e5).astype(int)], 1); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); g = inv.ravel()[f]; g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]; return i, g
def living(p, n, w):   # a lean, grown hand: a hint of tendon, knuckle and vein
    s = along(p, w); back = np.clip(n[:, 1], 0, 1); d = np.where(s < 0, back * .0009 * tendon(p), 0)
    for f in FN[1:]: d += .0009 * back * np.exp(-(np.linalg.norm(p - J[f + '1'] - [0, .009, 0], axis=1) / .009) ** 2)
    return p + n * d[:, None]
bw = tojoints(BP, BW); np.savez(OUT + '.full.npz', bare=P, hand=living(BP, BN, BW), uv=BU, f=BF, W=bw)   # decimated by hands_thin.py (Blender keeps seams and weights)
print('N full', len(np.unique(BF)), len(BF))

# ================================================================ claws
def one(j): return np.eye(len(JN))[jid[j]]
def grid(G, W, close=False):
    a, b_ = G.shape[:2]; i = np.arange(a * b_).reshape(a, b_); q = [i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]]; f = np.concatenate([np.stack([q[0], q[1], q[2]], -1).reshape(-1, 3), np.stack([q[0], q[2], q[3]], -1).reshape(-1, 3)]); p = G.reshape(-1, 3); uv = np.stack(np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b_), indexing='ij'), -1).reshape(-1, 2)
    n = normals(p, f); c = G.mean(1, keepdims=True)
    if ((G - c).reshape(-1, 3) * n).sum() < 0: f = f[:, ::-1]; n = -n
    return p, n, uv, f, (np.tile(W, (len(p), 1)) if np.ndim(W) == 1 else W)
def join(L):
    o = 0; out = [[], [], [], [], []]
    for g in L:
        for k, v in enumerate((g[0], g[1], g[2], g[3] + o, g[4])): out[k].append(v)
        o += len(g[0])
    return [np.concatenate(v) for v in out]
cl = []
# A nail, not a horn: a thin plate that lies in the finger and follows its roundness, sides nearly straight to the fingertip,
# then a long stiletto drawn to a point, bowed a little downward, hollow underneath.
for f in FN:
    h_, t, d, u, v = frame(f, 3); L = np.linalg.norm(t - h_); near = P[BW.argmax(1) == SEG.index(f + '3')]; q = near - h_; x, y, s = q @ d / L, q @ u, q @ v; tip = x.max(); B_ = np.abs(x - .72) < .12; sc = (s[B_].max() + s[B_].min()) / 2; tp = lambda c: y[B_ & (np.abs(s - sc - c) < .0022)].max(); wd = (s[B_].max() - s[B_].min()) / 2; ro = np.clip((tp(wd * .45) - tp(-wd * .45)) / (wd * .9), -.35, .35); print('N nail', f, round(sc * 1e3, 2), round(ro, 2)); ln = {'thumb': .014, 'pink': .014}.get(f, .018) / L
    hf = lambda a: y[(np.abs(x - a) < .09) & (np.abs(s - sc) < .003)].max(); x0 = tip - .58; xs = np.linspace(x0, tip - .16, 6); sl, y0 = np.polyfit(xs, [hf(a) for a in xs], 1); sl = np.clip(sl, -.0045, .0005); y0 = np.mean([hf(a) - sl * a for a in xs])
    R_ = wd * 1.02; rows = []; W0 = wd * .70; NK, NI = 26, 11
    for k in range(NK):
        a = k / (NK - 1); xx = x0 + (tip + ln - x0) * a; o = np.clip((xx - tip + .10) / (ln + .10), 0, 1)   # o: how far along the free edge
        wide = W0 * (1 + .04 * np.sin(np.pi * min(1, a * 2))) * np.sqrt(max(1e-4, 1 - (1 - min(1, a / .13)) ** 2)) * (1 - o ** 1.25) + .00012
        mid = y0 + sl * xx + (.0012 if f == 'middle' else .00035) * sm(0, .10, a) - .00035 * (1 - sm(0, .08, a)) - .0034 * o ** 2.1; th = .00050 * (1 - .55 * o); row = []
        for side in (1, -1):
            for i in range(NI):
                c = (1 - 2 * i / (NI - 1)) * side; z_ = wide * c; r = R_ * (1 - .45 * o); low = r - np.sqrt(max(0, r * r - z_ * z_)); edge = 1 - .75 * abs(c) ** 6
                row.append(h_ + d * xx * L + v * (sc + z_) + u * (mid + ro * z_ - low - .00030 * (1 - o) * abs(c) ** 4 + (th * edge if side > 0 else -th * edge * .6)))
        row.append(row[0]); rows.append(row)
    cl.append(grid(np.array(rows), one(f + '3')))
c_ = join(cl); part('bare_claw', *c_)

# ================================================================ gold: rings, a chain over the back of the hand, a cross
def torus(c, ax, r, tr, W, e=(1, 1), ns=20, nt=8, up=None):
    ax = nrm(np.array(ax, float)); a = nrm(np.cross(ax, up if up is not None else [0.3, .9, .2])); b_ = np.cross(ax, a); t, s = np.linspace(0, 2 * np.pi, ns + 1), np.linspace(0, 2 * np.pi, nt + 1); G_ = []
    for x in t: o = a * np.cos(x) * e[0] + b_ * np.sin(x) * e[1]; on = nrm(a * np.cos(x) / e[0] + b_ * np.sin(x) / e[1]); G_.append([c + o * r + (on * np.cos(y) + ax * np.sin(y)) * tr for y in s])
    return grid(np.array(G_), W)
back = lambda x, z_: (lambda k: P[k][:, 1].max() if k.any() else 1.41)((np.abs(P[:, 0] - x) < .004) & (np.abs(P[:, 2] - z_) < .004))
go = []
for f, k, at in (('middle', 1, .52), ('point', 1, .50), ('ring', 2, .45)):
    h_, t, d, u, v = frame(f, k); m = BW.argmax(1) == SEG.index(f'{f}{k}'); q = P[m] - h_; L = np.linalg.norm(t - h_); sel = np.abs(q @ d / L - at) < .16; y, s = q[sel] @ u, q[sel] @ v; r = (np.ptp(y) + np.ptp(s)) / 4 + .0004; c = h_ + d * at * L + u * (y.max() + y.min()) / 2 + v * (s.max() + s.min()) / 2
    for o_, tr in ((-.0013, .0008), (0, .0013), (.0013, .0008)): go.append(torus(c + d * o_, d, r, tr, one(f'{f}{k}'), ns=26, nt=7))
    if f == 'middle': top_ = c + u * (r + .001)
wr = J['wrist'] + np.array([.012, 0, 0]); a0 = np.array([wr[0], back(wr[0], J['wrist'][2]) + .001, J['wrist'][2]]); pts = []
for k in range(60):
    t = k / 59; x = top_[0] + (a0[0] - top_[0]) * t; zc = top_[2] + (a0[2] - top_[2]) * t; pts.append([x, max(back(x, zc) + .0012, (top_[1] + .0005) * (t < .06)), zc])
pts = np.array(pts); pts[1:-1, 1] = np.convolve(pts[:, 1], np.ones(5) / 5, 'same')[1:-1] * 0 + np.maximum(pts[1:-1, 1], 0); NL = 30; ds = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
for k in range(NL):
    s = ds[-1] * (k + .5) / NL; c = np.array([np.interp(s, ds, pts[:, i]) for i in range(3)]); e = np.array([np.interp(min(ds[-1], s + .002), ds, pts[:, i]) for i in range(3)]) - c; e = nrm(e + 1e-9); t = s / ds[-1]; W = one('middle1') * (1 - sm(.0, .30, t)) + one('palm2') * sm(.0, .30, t) * (1 - sm(.45, .9, t)) + one('wrist') * sm(.45, .9, t); sd = nrm(np.cross(e, [0, 1, 0])); ax = np.array([0, 1., 0]) if k % 2 else sd; go.append(torus(c, nrm(ax - e * (ax @ e)), ds[-1] / NL * .52, .00055, W, e=(1.28, .72) if 0 else (.72, 1.28), ns=12, nt=5, up=e))
def box(c, sx, sy, sz, W):
    q = []
    for ax in range(3):
        for sg in (-1, 1): o = [i for i in range(3) if i != ax]; g_ = np.zeros((2, 2, 3)); hs = [sx, sy, sz]; g_[..., ax] = sg * hs[ax]; g_[:, :, o[0]] = np.array([[-1, -1], [1, 1]]) * hs[o[0]]; g_[:, :, o[1]] = np.array([[-1, 1], [-1, 1]]) * hs[o[1]]; p, n_, uv, f, W_ = grid(g_ + c, W); nn_ = np.eye(3)[ax] * sg; f = f if np.cross(p[f[0, 1]] - p[f[0, 0]], p[f[0, 2]] - p[f[0, 0]]) @ nn_ > 0 else f[:, ::-1]; q.append((p, np.tile(nn_, (4, 1)), uv, f, W_))
    return q
mid = pts[34] + [0, .0016, 0]; go += box(mid, .0085, .0009, .0014, one('palm2')) + box(mid + [-.0030, .0001, 0], .0014, .0009, .0052, one('palm2')); go.append(torus(mid + [-.0030, .0009, 0], [0, 1, 0], .0021, .0007, one('palm2'), ns=16, nt=6))
part('bare_gold', *join(go))

# ================================================================ bandage and torn sleeve
fa = BP[:, 0] > -0.70
def limb(x, a):   # surface of the forearm at x, direction a
    m = np.abs(P[:, 0] - x) < .006; c = np.array([x, (P[m][:, 1].max() + P[m][:, 1].min()) / 2, (P[m][:, 2].max() + P[m][:, 2].min()) / 2]); an = np.arctan2(P[m][:, 1] - c[1], P[m][:, 2] - c[2]); r = np.hypot(P[m][:, 1] - c[1], P[m][:, 2] - c[2]); o = np.argsort(an); return c, np.interp(a, an[o], r[o], period=2 * np.pi)
wr_ = []; el = one('elbow'); wj = one('wrist')
for s0, x0, x1, tu in ((0, -.672, -.602, 5.2), (1, -.640, -.560, 3.6), (2, -.690, -.655, 2.3)):
    G_, n_ = [], int(tu * 22)
    for k in range(n_ + 1):
        t = k / n_; a = (t * tu + s0 * .37) * 2 * np.pi; xc = x0 + (x1 - x0) * t + .003 * np.sin(a * .7 + s0); hw = .0075 * (1 - .75 * sm(.93, 1, t)) * (1 - .6 * sm(.06, 0, t)); row = []
        for i in range(6):
            e = i / 5 * 2 - 1; x = xc + e * hw + .0012 * rng.normal() * (abs(e) == 1); c, r = limb(min(-.55, x), (a + np.pi) % (2 * np.pi) - np.pi); lift = .0009 + .0011 * ((t * tu) % 1) * .5 + .0007 * s0 + .0012 * (N1(np.array([[x * 3, a * .02, s0]]), 60)[0]) + .0018 * sm(.96, 1, t); row.append(c + np.array([0, np.sin(a), np.cos(a)]) * (r + lift) * [1, 1, 1])
        G_.append(row)
    g_ = grid(np.array(G_), el); k = sm(-.672, -.694, g_[0][:, 0])[:, None]; n_o = g_[0] - np.stack([g_[0][:, 0], np.full(len(g_[0]), 1.398), np.full(len(g_[0]), J['wrist'][2])], 1); fl = (n_o * g_[1]).sum() < 0; wr_.append((g_[0], -g_[1] if fl else g_[1], g_[2] * [tu * 1.4, .25] + [0, .3 * s0], g_[3][:, ::-1] if fl else g_[3], el * (1 - k) + wj * k))
part('bare_wrap', *join(wr_))
pr = G['meshes'][0]['primitives']; mt = [m['name'] for m in G['materials']]; OLDN = [G['nodes'][k]['name'] for k in G['skins'][0]['joints']]
def oldprim(name):
    q = next(q for q in pr if mt[q['material']] == name); at = q['attributes']; p = acc(at['POSITION']).astype(float); k = p[:, 0] < 0; r = np.cumsum(k) - 1; f = acc(q['indices']).reshape(-1, 3).astype(int); f = r[f[k[f].all(1)]]; W = np.zeros((k.sum(), len(JN)))
    for a in range(4): np.add.at(W, (np.arange(k.sum()), [jid[OLDN[x][2:]] for x in acc(at['JOINTS_0'])[k][:, a]]), acc(at['WEIGHTS_0'])[k][:, a])
    return p[k], acc(at['NORMAL'])[k].astype(float), acc(at['TEXCOORD_0'])[k].astype(float), f, W
def tailor(g):   # the old cuff was cut for a thick glove: take it in to the bare wrist
    p = g[0].copy(); t = sm(-.47, -.635, p[:, 0])[:, None]; c0, r0 = limb(-.675, 0.); cs = np.array([1.397, -.066]); f_ = 1 + (.745 - 1) * t; p[:, 1:] = (cs + (np.array([c0[1], c0[2]]) - cs) * t) + (p[:, 1:] - cs) * f_; return (p, *g[1:])
sl = tailor(oldprim('sleeve')); gl = tailor(oldprim('gold'))
rows = []; qs = sl[0]; m_ = np.abs(qs[:, 0] + .692) < .006; cc = np.array([(qs[m_][:, 1].max() + qs[m_][:, 1].min()) / 2, (qs[m_][:, 2].max() + qs[m_][:, 2].min()) / 2]); rc = np.hypot(*(qs[m_][:, 1:] - cc).T); rc = np.percentile(rc, 15)
for k in range(6):   # the lining: from the mouth of the cuff in to the skin, so nobody looks up the sleeve
    t = k / 5; row = []
    for i in range(33):
        a = i / 32 * 2 * np.pi; c, r_ = limb(-.672, (a + np.pi) % (2 * np.pi) - np.pi); dirv = np.array([np.sin(a), np.cos(a)]); out = cc + dirv * (rc + .001); in_ = c[1:] + dirv * (r_ - .0012); fold = .0012 * np.sin(a * 9 + 3 * t) * np.sin(np.pi * t); row.append(np.array([-.690 + .020 * t ** .6 + fold, *(out + (in_ - out) * t)]))
    rows.append(row)
li = grid(np.array(rows), one('elbow')); fl = li[1][:, 0].mean() > 0; li = (li[0], -li[1] if fl else li[1], li[2] * [.15, 1.2], li[3][:, ::-1] if fl else li[3], li[4]); part('sleeve', *join([sl, li])); part('gold', *gl)
p, n_, uv, f, W = sl; an = np.arctan2(p[:, 1] - 1.398, p[:, 2] + .06); rag = -.566 - .030 * N1(np.stack([np.cos(an), np.sin(an), an * 0], 1) + 5, 2.2) - .016 * np.abs(np.sin(an * 4.5 + 1)) - .010 * np.abs(np.sin(an * 11)); k = p[f][:, :, 0] > rag[f]; f2 = f[k.all(1)]; op = sm(.06, 0, p[:, 0] - rag); part('bare_sleeve', p + (n_ * [0, 1, 1]) * (op * .006)[:, None], n_, uv, f2, W)

np.savez(OUT + '.parts.npz', J=np.array([J[k] for k in JN]), JN=JN, par=[PAR[k] or '' for k in JN], names=list(parts), **{f'{k}.{a}': v for k, d in parts.items() for a, v in d.items()})
for k, v in TX.items():
    for i, a in enumerate(v): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}.{k}{i}.png')
for k, d in parts.items(): print('N', k, len(d['p']), len(d['f']))
