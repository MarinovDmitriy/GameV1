# SAYONARA "She Never Left the Water" (src/combat/vmDrowned.js): a pistol whose upper half is black ice, and the one who lies in it.
#   python -I drowned.py outdir [only=a,b] [preview]      Tools and the end of the file are those of higan.py; the space and the vertex colours too.
import os
_S = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'higan.py')).read(); _a = _S.index('# ---- grip:'); _b = _S.index('def grip(p):'); _c = _S.index("bpy.ops.wm.read_factory_settings")
exec(_S[:_b])
def rot(q, c, ax, a):   # q about c, about axis ax (0 x, 1 y, 2 z) by a
    v = q - f32(c); s, k = np.sin(a), np.cos(a); i, j = [(1, 2), (2, 0), (0, 1)][ax]; r = v.copy(); r[..., i] = v[..., i] * k + v[..., j] * s; r[..., j] = -v[..., i] * s + v[..., j] * k; return r
def cap(q, a, b, r0, r1): a, b = f32(a), f32(b); e = b - a; h = np.clip(((q - a) @ e) / (e @ e), 0, 1); return np.linalg.norm(q - a - h[..., None] * e, axis=-1) - (r0 + (r1 - r0) * h)
def chain(q, P, R, k):
    d = cap(q, P[0], P[1], R[0], R[1])
    for i in range(1, len(P) - 1): d = smin(d, cap(q, P[i], P[i + 1], R[i], R[i + 1]), k)
    return d

# ---- the grip is wound with her wet hair: locks that cross, slip and hang
def grip(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = gripbody(p, 0.0022); u = y * 0.93 - (z - 0.07) * 0.30; on = np.clip((u + 0.080) / 0.006, 0, 1) * np.clip((0.034 - u) / 0.006, 0, 1); lift = np.zeros_like(d)
    for f, sl, ph, h in ((300, 0.35, 0.2, 0.0024), (240, -0.55, 1.9, 0.0027), (380, 0.12, 4.0, 0.0016)):
        a = f * (u + sl * (z - 0.07 + 0.35 * x * np.sign(x)) + 0.0016 * np.sin(z * 170 + ph) + 0.0012 * np.sin(y * 90 + ph * 2)); lock = np.abs(np.sin(a * 0.5)) ** 0.7; fine = 0.16 * np.sin(a * 6.0 + 2 * np.sin(z * 260)); lift = np.maximum(lift, h * (lock + fine * lock) * np.clip(0.55 + noise(p, 95, ph), 0.25, 1))
    return d - on * lift
part('grip', grip, (-0.028, -0.104, 0.018), (0.028, 0.046, 0.114), 0.00070, 6200, 'hair')

# ---- the frame: iron that has lain on the bottom. A sill under the ice with the place of the name, a guard, a heel
def box(p, c, h, r): q = np.abs(p - f32(c)) - f32(h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def frame(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x)
    side = poly(y, z, [(-0.338, 0.0500), (-0.322, 0.0360), (-0.296, 0.0250), (-0.262, 0.0205), (-0.170, 0.0195), (-0.105, 0.0165), (-0.082, 0.0085), (-0.060, 0.0075), (-0.030, 0.0120), (0.020, 0.0105), (0.040, 0.0200), (0.052, 0.0340), (0.050, 0.0430), (0.036, 0.0470), (0.026, 0.0470), (-0.250, 0.0500), (-0.312, 0.0520)]); w = np.interp(z, [-0.32, -0.262, -0.255, -0.09, -0.08, 0.02, 0.05], [0.0150, 0.0180, 0.0196, 0.0196, 0.0180, 0.0170, 0.0150])
    d = smax(side, ax - w, 0.0022); pl = poly(y, z, [(-0.252, 0.0465), (-0.252, 0.0240), (-0.092, 0.0225), (-0.092, 0.0465)]); d = smax(d, -np.maximum(pl, 0.0189 - ax), 0.0006)      # the field of the name lies a little deeper
    rust = np.clip(noise(p, 210, 1) + 0.5 * noise(p, 480, 2), -1, 1) * np.clip(pl / 0.004 + 0.1, 0, 1); d = d + 0.0013 * np.clip(rust - 0.10, 0, 1) + 0.00025 * noise(p, 130) + 0.00018 * noise(p, 620, 4) - 0.0011 * np.clip(noise(p, 340, 5) - 0.35, 0, 1) * np.clip(pl / 0.004, 0, 1)
    ch = np.maximum(np.maximum(ax - 0.0125, 0.0425 - y), np.maximum(-0.306 - z, z - 0.028)); d = smax(d, -ch, 0.0012)      # the bed of the ice
    for zc in (-0.285, -0.178, -0.070, 0.022):      # clamps grown over the edge, bent by the ice
        C = [(0.0175, 0.040, zc), (0.0205, 0.050, zc + 0.001), (0.0196, 0.060, zc + 0.003 * np.sin(zc * 90)), (0.0172, 0.0665, zc + 0.004)]; q = p.copy(); q[..., 0] = ax; d = smin(d, chain(q, C, [0.0034, 0.0030, 0.0024, 0.0008], 0.002), 0.002)
    G = curve([(0, 0.016, -0.056), (0, 0.000, -0.0535), (0, -0.0150, -0.041), (0, -0.0200, -0.016), (0, -0.0170, 0.008), (0, -0.004, 0.026), (0, 0.010, 0.040)], 6); d = smin(d, wire(p, G, np.linspace(0.0034, 0.0040, len(G))), 0.003)
    d = smin(d, box(p, (0, 0.030, 0.045), (0.0150, 0.0165, 0.014), 0.006), 0.006)
    for zz, yy, rr in ((-0.055, 0.0265, 0.0062), (-0.036, 0.0330, 0.0040), (-0.012, 0.0240, 0.0048), (-0.283, 0.0335, 0.0042), (-0.302, 0.0420, 0.0030)): d = smax(d, -(np.hypot(z - zz + 0.001 * np.sin(y * 900), y - yy) - rr), 0.0012)      # eaten right through
    return d
part('frame', frame, (-0.026, -0.026, -0.342), (0.026, 0.074, 0.066), 0.00080, 13000, 'iron')
def chains(p):   # a thin chain round the barrel: she was not meant to come up
    d = np.full(p.shape[:-1], 9.0, np.float32); n = 46; T = np.linspace(0, 1, n)
    P = [np.array([0.0205 * np.sign(np.cos(a)) * abs(np.cos(a)) ** 0.7 * 1.02, 0.056 + 0.0375 * np.sign(np.sin(a)) * abs(np.sin(a)) ** 0.75, -0.313 + 0.036 * t + 0.004 * np.sin(a * 2)]) for t, a in ((t, 0.4 + t * 4 * np.pi) for t in T)]
    fine = curve(P, 5); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]; m = int(L[-1] / 0.0062); S = np.stack([np.interp(np.linspace(0, L[-1], m), L, fine[:, k]) for k in range(3)], 1)
    for i in range(1, m - 1):
        e = S[i + 1] - S[i - 1]; e /= np.linalg.norm(e); o = np.array((S[i][0], S[i][1] - 0.056, 0)); o /= np.linalg.norm(o); b = np.cross(e, o); s = b if i % 2 else o * 0.8 + b * 0.6; t = np.linspace(0, 2 * np.pi, 13); d = np.minimum(d, wire(p, S[i] + o * 0.0010 + e * 0.0042 * np.cos(t)[:, None] + s * 0.0023 * np.sin(t)[:, None], np.full(13, 0.00080), 0.0004))
    return d
part('chain', chains, (-0.027, 0.014, -0.325), (0.027, 0.099, -0.268), 0.00055, 6500, 'iron')

# ---- the ice: broken out of a river. Flat faces that do not agree, a ragged mouth, spikes that have run down from it
_g = np.random.default_rng(11); PL = []
for z0, z1, n in ((-0.335, -0.225, 9), (-0.235, -0.115, 9), (-0.125, 0.030, 10)):
    F = []
    for i in range(n): a = i / n * 2 * np.pi + _g.uniform(-0.12, 0.12); r = 1.0 / np.hypot(np.cos(a) / 0.0176, np.sin(a) / 0.0245) * _g.uniform(0.94, 1.04); F.append((np.cos(a), np.sin(a), _g.uniform(-0.055, 0.055), r))
    PL.append((z0, z1, F))
def ice(p, inset=0.0, raw=False):
    x, y, z = p[..., 0], p[..., 1] - 0.0665, p[..., 2]; d = np.full(x.shape, 9.0, np.float32)
    for z0, z1, F in PL: c = (z0 + z1) / 2; e = np.max([x * a + y * b + (z - c) * s - r for a, b, s, r in F], axis=0); d = np.minimum(d, np.maximum(e, np.abs(z - c) - (z1 - z0) / 2 - 0.004))
    back = z * 0.93 + (y * 0.36) - 0.0165; d = np.maximum(d, back)
    if raw: return d + inset
    mouth = -0.318 + 0.010 * np.sin(x * 260 + 1) * np.sin(y * 190) + 0.006 * np.abs(((x * 90 + y * 60) % 1) - 0.5) - z; d = np.maximum(d, mouth); hole = np.hypot(x, y - 0.002) - 0.0072; d = smax(d, -np.maximum(hole, z + 0.300), 0.001)
    for i in range(15): a = i * 2.4; q = (np.cos(a) * 0.0130, 0.0665 + np.sin(a) * 0.0170, -0.306); l = 0.018 + 0.024 * ((i * 7) % 5) / 4; d = np.minimum(d, cap(p, q, (q[0] * 1.35, 0.0665 + (q[1] - 0.0665) * 1.3, -0.318 - l), 0.0030, 0.0002))
    crack = np.abs(((x * 0.8 + y * 0.5 + z * 0.35) * 26 + 0.35 * np.sin(y * 140)) % 1 - 0.5); d = d + 0.0005 * np.clip(1 - crack / 0.03, 0, 1); return d + inset
part('ice', ice, (-0.030, 0.034, -0.366), (0.030, 0.100, 0.026), 0.00085, 5200, 'ice')
def sicles(p):
    d = np.full(p.shape[:-1], 9.0, np.float32); g = np.random.default_rng(3)
    for i in range(22): s = (-1) ** i; z = -0.302 + 0.0095 * i + g.uniform(-.003, .003); l = g.uniform(0.007, 0.030) * (1.25 - i / 26); x = s * g.uniform(0.004, 0.0165); y = np.interp(z, [-0.3, -0.105, -0.06], [0.0225, 0.0172, 0.0130]); d = smin(d, chain(p, [(x, y + 0.002, z), (x, y - l * 0.45, z + 0.0005), (x + 0.0006 * s, y - l, z + 0.0012)], [0.0026, 0.0013, 0.0001], 0.0006), 0.0014)
    return d
part('sicles', sicles, (-0.022, -0.022, -0.310), (0.022, 0.028, -0.088), 0.00060, 3000, 'ice')

# ---- she. Head up against the glass, the rest trailing away into the dark
HC = np.array((0.0, 0.0640, -0.0080)); HS = 0.0385
def hl(p): q = rot(p, HC, 0, -0.52) / HS; q = rot(q, (0, 0, 0), 2, 0.20); return np.stack([q[..., 0], q[..., 2], q[..., 1]], -1)      # x right, y toward you, z up; head tilted
def head(p):
    q = hl(p); s = q.copy(); s[..., 0] = np.abs(s[..., 0]); d = ell(q, (0, -0.10, 0.12), (0.315, 0.36, 0.37)); d = smin(d, ell(q, (0, 0.02, -0.19), (0.185, 0.25, 0.36)), 0.10)
    d = smin(d, chain(s, [(0.02, 0.255, 0.115), (0.12, 0.250, 0.135), (0.23, 0.150, 0.095)], [0.030, 0.036, 0.030], 0.03), 0.05); d = smin(d, ell(s, (0.175, 0.165, -0.055), (0.070, 0.055, 0.050)), 0.05)
    d = smax(d, -ell(s, (0.118, 0.300, 0.030), (0.092, 0.105, 0.080)), 0.035); d = smin(d, ell(s, (0.116, 0.175, 0.038), (0.070, 0.070, 0.058)), 0.012); d = smax(d, -ell(s, (0.116, 0.275, 0.038), (0.062, 0.070, 0.036)), 0.008)
    d = smin(d, chain(q, [(0, 0.235, 0.080), (0, 0.300, -0.010), (0, 0.330, -0.070)], [0.022, 0.026, 0.032], 0.02), 0.028); d = smin(d, ell(s, (0.034, 0.290, -0.082), (0.026, 0.034, 0.020)), 0.015); d = smax(d, -ell(s, (0.018, 0.318, -0.100), (0.010, 0.022, 0.010)), 0.006)
    m = q - f32((0, 0.225, -0.285)); d = smin(d, np.linalg.norm(np.stack([np.hypot(m[..., 0] / 1.0, m[..., 2] / 2.05) - 0.064, m[..., 1] - 0.018 + 0.9 * m[..., 0] ** 2 * 4], -1), axis=-1) - 0.019, 0.022); d = smax(d, -ell(q, (0.004, 0.235, -0.285), (0.057, 0.190, 0.128)), 0.010)
    d = smax(d, -ell(s, (0.165, 0.205, -0.215), (0.066, 0.075, 0.140)), 0.06); d = smin(d, ell(q, (0, 0.185, -0.490), (0.070, 0.060, 0.050)), 0.045); d = smin(d, chain(q, [(-0.05, 0.215, -0.425), (0.05, 0.215, -0.425)], [0.016, 0.016], 0.01), 0.02)
    for i in range(3): d = d + 0.0045 * np.clip(1 - np.abs(s[..., 0] * 0.9 - 0.10 - 0.02 * i + 0.4 * (q[..., 2] + 0.02) ** 2) / 0.006, 0, 1) * (q[..., 2] < -0.01) * (q[..., 2] > -0.08) * (q[..., 1] > 0.1)
    return (d + 0.002 * noise(q, 40)) * HS
part('head', head, HC - 0.0235, HC + 0.0235, 0.00036, 6500, 'skin')
def finger(p, P, r): d = chain(p, P, [r * 1.05, r * 1.0, r * 0.86, r * 0.70], r * 0.4); return smin(smin(d, np.linalg.norm(p - f32(P[1]), axis=-1) - r * 1.12, r * 0.4), np.linalg.norm(p - f32(P[2]), axis=-1) - r * 0.98, r * 0.4)
def body(p):   # neck, thin shoulders, the wet shift that opens like a tail, and the arm whose palm is on the glass
    p = p - f32((0, 0, 0.018))
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = chain(p, [(0.0012, 0.0600, -0.0345), (0.0005, 0.0540, -0.0450), (0, 0.0530, -0.0560)], [0.0042, 0.0040, 0.0060], 0.004); d = smin(d, chain(p, [(-0.0118, 0.0560, -0.0520), (0, 0.0560, -0.0560), (0.0118, 0.0560, -0.0520)], [0.0036, 0.0048, 0.0036], 0.004), 0.005)
    k = np.clip((-0.055 - z) / 0.235, 0, 1); cx = 0.0035 * np.sin(k * 7.0) * k; cy = 0.0560 + 0.0100 * k + 0.0030 * np.sin(k * 6 + 1); a = np.arctan2((y - cy) / 1.15, x - cx); fo = 1 + (0.05 + 0.30 * k) * np.sin(a * 5 + k * 7) + (0.02 + 0.14 * k) * np.sin(a * 11 - k * 9); R = np.interp(k, [0, 0.10, 0.25, 0.42, 0.75, 1], [0.0085, 0.0080, 0.0068, 0.0088, 0.0118, 0.0070]) * fo
    g = np.hypot(x - cx, (y - cy) / 1.15) - R; g = np.maximum(np.abs(g + 0.0007) - 0.0007, np.maximum(z + 0.0545, -0.292 - z - 0.012 * np.sin(a * 3) - 0.006 * np.sin(a * 7))); d = smin(d, g * 0.6, 0.002)
    d = smin(d, chain(p, [(-0.0118, 0.0560, -0.0520), (-0.0128, 0.0640, -0.0640), (-0.0118, 0.0745, -0.0560)], [0.0032, 0.0025, 0.0020], 0.002), 0.002); d = smin(d, ell(rot(p, (-0.0108, 0.0795, -0.0535), 2, 0.5), (0, 0, 0), (0.0022, 0.0052, 0.0046)), 0.002)
    for i in range(4): c = -0.0565 + 0.0026 * i; o = (i - 1.5); d = smin(d, finger(p, [(-0.0105, 0.0830, c), (-0.0098, 0.0868, c + 0.0008 * o), (-0.0082, 0.0893, c + 0.0016 * o), (-0.0062, 0.0908, c + 0.0024 * o)], 0.00115), 0.0010)
    d = smin(d, finger(p, [(-0.0108, 0.0790, -0.0495), (-0.0104, 0.0815, -0.0470), (-0.0096, 0.0836, -0.0452), (-0.0088, 0.0852, -0.0440)], 0.0012), 0.001); d = smin(d, chain(p, [(0.0118, 0.0560, -0.0520), (0.0138, 0.0600, -0.0380), (0.0125, 0.0680, -0.0200)], [0.0032, 0.0026, 0.0021], 0.002), 0.002)
    return d + 0.0002 * noise(p, 300)
part('body', body, (-0.0175, 0.036, -0.290), (0.0175, 0.093, 0.004), 0.00055, 11000, 'cloth')
def hairf(p):
    g = np.random.default_rng(21); d = np.full(p.shape[:-1], 9.0, np.float32)
    for i in range(46):
        a = g.uniform(-2.7, 2.7); r0 = 0.0108; st = HC + np.array((np.sin(a) * r0, 0.0035 + abs(np.cos(a)) * 0.0085, -0.004 + 0.004 * np.cos(a * 2))); L = g.uniform(0.05, 0.20); w = g.uniform(0, 6.28); n = 11; P = [st + np.array((0, -0.002, 0.004))]
        for k in np.linspace(0, 1, n): P.append(np.array((np.clip(st[0] * (1 - 0.3 * k) + 0.0065 * np.sin(w + k * g.uniform(5, 8)) * k ** 0.6, -0.0145, 0.0145), np.clip(st[1] + 0.003 * k + 0.0075 * np.sin(w * 1.7 + k * 6) * k, 0.050, 0.0885), st[2] - L * k)))
        C = curve(P, 3); d = np.minimum(d, wire(p, C, np.interp(np.linspace(0, 1, len(C)), [0, 0.1, 0.6, 1], [0.0008, 0.00125, 0.0009, 0.00025]), 0.0005))
    q = hl(p); cp = ell(q, (0, -0.125, 0.135), (0.350, 0.380, 0.400)); cp = np.maximum(cp, np.maximum(q[..., 1] - 0.215 - 0.25 * (q[..., 2] - 0.30) - 0.03 * np.sin(q[..., 0] * 30), -0.35 - q[..., 2])); d = smin(d, (cp + 0.010 * np.sin(np.arctan2(q[..., 0], q[..., 1] + 0.1) * 34 + 3 * np.sin(q[..., 2] * 9))) * HS, 0.0008)
    for s, x0 in ((-1, 0.0062), (-1, 0.0082), (-1, 0.0094), (1, 0.0024), (1, 0.0072), (1, 0.0088), (1, 0.0098)):      # locks across the face
        C = curve([HC + np.array((s * x0 * 0.5, 0.0145, 0.004)), HC + np.array((s * x0, 0.0085, 0.0112)), HC + np.array((s * (x0 + 0.0006), 0.0005, 0.0112)), HC + np.array((s * (x0 - 0.0010), -0.0085, 0.0095)), HC + np.array((s * (x0 + 0.002), -0.0150, 0.0040))], 6); d = np.minimum(d, wire(p, C, np.linspace(0.0012, 0.0002, len(C)), 0.0004))
    return d
part('hair', hairf, (-0.0165, 0.045, -0.250), (0.0165, 0.092, 0.013), 0.00050, 13000, 'hair')

# ---- the hand that has come through: four fingers over the rear edge of the ice, one of them is the hammer (its node stands at HP)
HP = np.array((0, 0.054, 0.027))
def hook(p, x, y0, sp, l=1.0):
    P = [(x, y0 + 0.0010, -0.0080), (x + sp * 0.4, y0 + 0.0068 * l, 0.0060), (x + sp, y0 + 0.0030, 0.0185 * l), (x + sp * 1.25, y0 - 0.0055 * l, 0.0245 * l)]; d = finger(p, P, 0.0031)
    n = rot(p, (P[3][0], P[3][1] + 0.0004, P[3][2] + 0.0014), 0, -0.25); return np.minimum(d, ell(n, (0, -0.0008, 0), (0.0020, 0.0042, 0.0011)))
def fingers(p):
    d = hook(p, -0.0105, 0.0850, -0.0014, 0.92); d = np.minimum(d, hook(p, 0.0040, 0.0893, 0.0006, 1.06)); d = np.minimum(d, hook(p, 0.0112, 0.0850, 0.0016, 0.94)); return d + 0.00016 * noise(p, 420) + 0.0002 * noise(p, 160)
part('fingers', fingers, (-0.0190, 0.068, -0.014), (0.0200, 0.102, 0.030), 0.00042, 5200, 'flesh')
part('hammer', lambda p: hook(p + f32(HP), -0.0034, 0.0893, -0.0004, 1.10) + 0.00016 * noise(p, 420), np.array((-0.0085, 0.070, -0.014)) - HP, np.array((0.0015, 0.102, 0.032)) - HP, 0.00042, 1900, 'flesh')
part('trigger', lambda p: chain(p, [(0, 0.004, 0.003), (0, -0.006, 0.000), (0, -0.014, -0.0035), (0, -0.021, -0.0085)], [0.0026, 0.0024, 0.0020, 0.0008], 0.002), (-0.008, -0.026, -0.014), (0.008, 0.010, 0.010), 0.0006, 500, 'iron')
_T = _S[_c:].replace('higan.glb', 'drowned.glb').replace("if o.name in ('jaw', 'teethJ'): o.location = HP.tolist()", "if o.name == 'hammer': o.location = HP.tolist()\n        if o.name == 'ice' and 'noice' in args: o.hide_render = True")
_T = _T.replace("('cord', (0.03, 0.02, 0.02), 0, 0.6)", "('hair', (0.012, 0.010, 0.010), 0, 0.35), ('iron', (0.05, 0.04, 0.035), 0.6, 0.5), ('ice', (0.20, 0.30, 0.33), 0, 0.05), ('skin', (0.42, 0.45, 0.42), 0, 0.45), ('flesh', (0.40, 0.42, 0.38), 0, 0.3), ('cloth', (0.35, 0.36, 0.33), 0, 0.6), ('cord', (0.03, 0.02, 0.02), 0, 0.6)")
# fields in parallel; `fresh=a,b` counts only those again and takes the others from outdir/cache
import re, multiprocessing as mp
fresh = next((a[6:].split(',') for a in args if a.startswith('fresh=')), None); os.makedirs(out + '/cache', exist_ok=True)
def field(name):
    fn = f'{out}/cache/{name}.npy'
    if fresh is not None and name not in fresh and os.path.exists(fn): return
    f, lo, hi, H = PARTS[name][:4]; ax = [np.arange(lo[k], hi[k] + H, H, dtype=np.float32) for k in range(3)]; np.save(fn, np.concatenate([f(np.stack(np.meshgrid(a, ax[1], ax[2], indexing='ij'), -1)).astype(np.float32) for a in np.array_split(ax[0], 8)]))
with mp.get_context('fork').Pool(4) as po: po.map(field, [n for n in PARTS if not only or n in only], 1)
_T, _n = re.subn(r"D = np\.concatenate\(\[.*?np\.array_split\(ax\[0\], 8\)\]\)", "D = np.load(f'{out}/cache/{name}.npy')", _T); assert _n == 1
exec(_T)
if preview: shot('face', (-0.05, 0.12, 0.10), (0, 0.068, -0.03), 24, (900, 700))
