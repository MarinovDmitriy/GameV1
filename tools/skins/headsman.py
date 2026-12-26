# SAYONARA "After You" (src/combat/vmHeadsman.js): the executioner and the condemned. One body for both hands, because they are the same man: whoever wears the hood does it to the other.
#   python -I headsman.py outdir [only=a,b] [fresh=a,b] [preview]      Tools and the end of the file are those of higan.py; the vertex colours too.
# Space of sayonara.glb: muzzle -Z, up +Y. Every moving piece is built round its own joint, the runtime (JOINTS there) hangs them on the gun.
import os, re, multiprocessing as mp
_S = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'higan.py')).read(); _b = _S.index('def grip(p):'); _c = _S.index("bpy.ops.wm.read_factory_settings")
exec(_S[:_b])
def rot(q, c, ax, a):   # q about c, about axis ax (0 x, 1 y, 2 z) by a
    v = q - f32(c); s, k = np.sin(a), np.cos(a); i, j = [(1, 2), (2, 0), (0, 1)][ax]; r = v.copy(); r[..., i] = v[..., i] * k + v[..., j] * s; r[..., j] = -v[..., i] * s + v[..., j] * k; return r
def tilt(q, c, a): return rot(q, c, 2, a)
def cap(q, a, b, r0, r1): a, b = f32(a), f32(b); e = b - a; h = np.clip(((q - a) @ e) / (e @ e), 0, 1); return np.linalg.norm(q - a - h[..., None] * e, axis=-1) - (r0 + (r1 - r0) * h)
def chain(q, P, R, k):
    d = cap(q, P[0], P[1], R[0], R[1])
    for i in range(1, len(P) - 1): d = smin(d, cap(q, P[i], P[i + 1], R[i], R[i + 1]), k)
    return d
def line(q, C, R, k=0.001, pad=0.09):   # a thread of any size: only what is near each piece is counted
    R = np.broadcast_to(np.asarray(R, float), (len(C),)); d = np.full(q.shape[:-1], 9.0, np.float32)
    for i in range(len(C) - 1):
        a, b = f32(C[i]), f32(C[i + 1]); lo, hi = np.minimum(a, b) - pad, np.maximum(a, b) + pad; m = ((q > lo) & (q < hi)).all(-1)
        if m.any(): d[m] = smin(d[m], cap(q[m], a, b, R[i], R[i + 1]), k)
    return d
def box(p, c, h, r): q = np.abs(p - f32(c)) - f32(h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def sym(q): r = q.copy(); r[..., 0] = np.abs(r[..., 0]); return r
def slab(o, x, w, r): a, b = o + r, np.abs(x) - w + r; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
def hammered(p, f, s=0.0): n = noise(p, f, s) + 0.6 * noise(p, f * 1.7, s + 2); return np.clip(n, -0.25, 0.9)      # flat dents, no two of one size

# ---- the grip: the old volume, bound by hand. One strip of hide goes down it slantwise and comes back over itself, no two gaps alike; cord holds it at both ends, and what was left over is tucked under
WA = np.linspace(-np.pi, np.pi, 721); WR = 1 / np.maximum(np.abs(np.sin(WA)) / 0.0195, np.abs(np.cos(WA)) / 0.0300); WP = np.stack([np.sin(WA), np.cos(WA)], 1) * np.minimum(WR, 0.0315)[:, None]; WL = np.r_[0, np.cumsum(np.linalg.norm(np.diff(WP, axis=0), axis=1))]
def grip(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = gripbody(p, 0.0027); u = y * 0.95 - (z - 0.07) * 0.28; f = np.interp(np.arctan2(x, z - np.interp(y, [-0.098, -0.060, -0.004, 0.036], [0.069, 0.075, 0.061, 0.050])), WA, WL / WL[-1]) - 0.5      # u down the grip, f once round it, 0 at the heel of the hand
    wob = 0.10 * np.sin(u * 95 + 1) * np.cos(f * 6.2832) + 0.09 * np.sin(f * 12.566 + u * 60); on = np.clip((u + 0.080) / 0.002, 0, 1) * np.clip((0.028 - u) / 0.002, 0, 1); lift = 0.00030 + 0.00018 * noise(p, 190); ab = []
    for g in (1, -1): t = u / 0.0172 + g * 5 * f + g * wob + (0.30 if g > 0 else 0); i = np.floor(t + 0.5); ab.append((t - i, i, t))
    for k, g in ((0, 1), (1, -1)):
        q, i, _ = ab[k]; w = 0.315 + 0.045 * np.sin(i * 2.4 + k * 1.7) + 0.030 * np.sin(u * 160 + i * 3 + f * 21); over = np.cos(np.pi * ab[1 - k][2]) * np.where(i % 2 == 0, 1, -1) * g; e = np.clip((w - np.abs(q)) / 0.085, 0, 1)
        lift = np.maximum(lift, np.sqrt(1 - (1 - e) ** 2) * (0.00150 + 0.00078 * over + 0.00022 * np.clip(q / w, -1, 1) * np.sin(i * 1.9 + 1) - 0.00016 * np.cos(q * 26 + i)) - (e <= 0) * 9)
    # what was left over: a tongue with a cut end, down over the last crossing and in under the cord
    v = u + 0.052; c = (f - 0.030 + v * 1.5) * 0.155; e = np.clip(np.minimum((0.0052 - 0.05 * np.maximum(v, 0) - np.abs(c)), 0.0135 - v - 0.5 * c) / 0.0009, 0, 1) * (v < 0.02) * (v > -0.030); lift = np.where(e > 0, np.maximum(lift, 0.00245 * np.sqrt(1 - (1 - e) ** 2)), lift)
    for lo, n in ((-0.0790, 4), (0.0165, 3)):      # the cord at the ends, turn on turn, pulled tight
        t = (u - lo) / 0.0030 - f - 0.10 * np.sin(f * 12.566 + lo * 90); i = np.floor(t); e = np.clip(1 - ((t % 1 - 0.5) * 2) ** 2, 0, 1); lift = np.where((i >= 0) & (i < n), 0.00105 + 0.00140 * np.sqrt(e) * (0.90 + 0.10 * np.cos(f * 380 + t * 6.2832)), lift)
    return d - np.where(on > 0, lift * on, 0) - (1 - on) * (0.0006 + 0.00022 * noise(p, 300))
part('grip', grip, (-0.028, -0.104, 0.018), (0.028, 0.046, 0.114), 0.00055, 5600, 'rope')

# ---- the frame: hammered out of bar iron, riveted, with a window for the drum and a sill with the place of the name
WZ, WX, WY = ([-0.32, -0.262, -0.255, -0.095, -0.080, 0.02, 0.05], [0.0160, 0.0180, 0.0196, 0.0196, 0.0176, 0.0170, 0.0150], ([0.048, 0.060, 0.090], [1, 0.90, 0.62]))
def frame(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x)
    side = poly(y, z, [(-0.330, 0.0480), (-0.328, 0.0380), (-0.312, 0.0270), (-0.309, 0.0110), (-0.301, 0.0085), (-0.292, 0.0110), (-0.288, 0.0212), (-0.262, 0.0205), (-0.105, 0.0195), (-0.092, 0.0110), (-0.070, 0.0075), (-0.030, 0.0100), (0.020, 0.0100), (0.040, 0.0200), (0.052, 0.0340), (0.049, 0.0500), (0.030, 0.0640), (0.016, 0.0800), (0.004, 0.0862), (-0.112, 0.0862), (-0.126, 0.0800), (-0.129, 0.0480)])
    w = np.interp(z, WZ, WX) * np.interp(y, *WY); d = slab(side, x, w, 0.0014); win = np.maximum(np.maximum(-0.1015 - z, z + 0.0255), np.maximum(0.0245 - y, y - 0.0785)); d = smax(d, -win, 0.0012)
    pl = poly(y, z, [(-0.253, 0.0466), (-0.253, 0.0232), (-0.0985, 0.0232), (-0.0985, 0.0466)]); d = smax(d, -np.maximum(pl, 0.0188 - ax), 0.0005)      # the field of the name lies a little deeper
    d = smin(d, np.maximum(np.hypot(np.maximum(np.abs(pl - 0.0013) - 0.0003, 0), ax - 0.0196) - 0.0010, y - 0.0478), 0.0006)      # a bead round it
    G = curve([(0, 0.014, -0.060), (0, -0.001, -0.0560), (0, -0.0155, -0.043), (0, -0.0205, -0.017), (0, -0.0175, 0.007), (0, -0.004, 0.026), (0, 0.010, 0.040)], 6); d = smin(d, line(p, G, np.linspace(0.0036, 0.0042, len(G)), 0.001, 0.02), 0.003); d = smin(d, box(p, (0, 0.030, 0.045), (0.0150, 0.0165, 0.014), 0.006), 0.006)
    out_ = np.clip(pl / 0.003, 0, 1); d = d + 0.00055 * hammered(p, 150, 1) * out_ + 0.00012 * noise(p, 520, 3)
    for zz, yy, rr in ((-0.112, 0.0350, 0.0034), (-0.112, 0.0640, 0.0032), (-0.275, 0.0340, 0.0036), (-0.012, 0.0220, 0.0036), (0.010, 0.0340, 0.0030), (-0.012, 0.0660, 0.0030)): r = np.hypot(z - zz, y - yy); wl = np.interp(yy, *WY) * np.interp(zz, WZ, WX); d = smin(d, np.sqrt(r * r + (ax - wl + 0.0010) ** 2) - rr, 0.0004)      # rivets
    return smin(d, np.maximum(np.hypot(y - 0.0150, z + 0.302) - 0.0052, ax - 0.0212), 0.0008)      # the axle the machine hangs on
part('frame', frame, (-0.026, -0.027, -0.336), (0.026, 0.091, 0.066), 0.00080, 3500, 'iron')
BY = 0.0670
def barrel(p):   # eight flats, not one of them true; a band, a throat, a lip
    x, y, z = p[..., 0], p[..., 1] - BY, p[..., 2]; R = np.interp(z, [-0.350, -0.345, -0.334, -0.329, -0.312, -0.306, -0.12, -0.10], [0.0160, 0.0172, 0.0168, 0.0122, 0.0122, 0.0140, 0.0150, 0.0158]); o = np.stack([x * np.cos(k * np.pi / 4 + 0.02 * np.sin(z * 40 + k)) + y * np.sin(k * np.pi / 4 + 0.02 * np.sin(z * 40 + k)) for k in range(8)]).max(0)
    r = np.hypot(x, y); d = np.where(z > -0.309, o - R, r - R); d = np.maximum(d, np.maximum(z + 0.098, -0.3480 - z)); d = d + 0.00045 * hammered(p, 170, 4)
    for zc, rr, h in ((-0.2955, 0.0178, 0.0052), (-0.1330, 0.0176, 0.0040)): d = smin(d, np.maximum(np.maximum(o * 0.6 + r * 0.4 - rr, np.abs(z - zc) - h), 0.0125 - r) - 0.0002 + 0.0003 * hammered(p, 260, 7), 0.0006)
    d = smax(d, -np.maximum(r - 0.0078, z + 0.318), 0.0008); return smin(d, box(p, (0, BY + 0.0170, -0.340), (0.0010, 0.0030, 0.0050), 0.0006), 0.001)
part('barrel', barrel, (-0.0205, 0.046, -0.352), (0.0205, 0.0895, -0.094), 0.00072, 2100, 'iron')
def drum(p):   # hangs on the node `cylinder`: six chambers, fluted
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, y); a = np.arctan2(y, x) - np.pi / 2; t = ((a / (np.pi / 3) + 0.5) % 1 - 0.5) * np.pi / 3; f = ((a / (np.pi / 3)) % 1 - 0.5) * np.pi / 3
    d = np.maximum(r - 0.0238, np.abs(z) - 0.0355) + 0.0002 * hammered(p, 200, 3); d = smax(d, -(np.hypot(r * np.sin(f), r * np.cos(f) - 0.0275) - 0.0066 + 0.4 * np.maximum(z - 0.008, 0)), 0.0010); d = smax(d, -(np.hypot(r * np.sin(t), r * np.cos(t) - 0.0152) - 0.0055), 0.0006); return smin(d, np.maximum(r - 0.0058, np.abs(z) - 0.0380), 0.001)
part('drum', drum, (-0.0255, -0.0255, -0.0390), (0.0255, 0.0255, 0.0390), 0.00072, 1400, 'iron')
part('trigger', lambda p: chain(p, [(0, 0.004, 0.003), (0, -0.006, 0.000), (0, -0.014, -0.0035), (0, -0.021, -0.0085)], [0.0026, 0.0024, 0.0020, 0.0010], 0.002), (-0.008, -0.026, -0.014), (0.008, 0.010, 0.010), 0.0006, 260, 'iron')

# ---- his head is a scan (condemned.py); here only its measure. x right, y toward the hunter, z up; HS is its height; the joint is the middle, between the ears
HS = 0.0520
def hq(p): p = p / HS; return np.stack([p[..., 0], p[..., 2], p[..., 1]], -1)
def gunof(a): a = np.array(a, float); return np.stack([a[..., 0], a[..., 2], a[..., 1]], -1) * HS

# ---- the hood: one hide, sewn down the middle, bound at the neck, the point pulled back out of the light
PEAK = [(0.0, -0.10, 0.300), (0.005, -0.42, 0.440), (-0.030, -0.86, 0.430), (-0.100, -1.22, 0.250), (-0.150, -1.42, 0.050)]
HEM = lambda a, y: -0.985 + 0.030 * np.sin(a * 5 + 1) + 0.022 * np.sin(a * 13) + np.interp(y, [-0.75, -0.30, 0.0], [0.86, 0.30, 0.0])
def hood(p):
    q = hq(p); s = sym(q); x, y, z = q[..., 0], q[..., 1], q[..., 2]; a = np.arctan2(x, y + 0.05); low = np.clip((-0.42 - z) / 0.5, 0, 1)
    d = ell(q, (0, -0.05, 0.125), (0.425, 0.500, 0.445)); d = smin(d, ell(q, (0, 0.110, -0.220), (0.335, 0.300, 0.380)), 0.10); d = smin(d, chain(q, PEAK, [0.330, 0.255, 0.165, 0.085, 0.020], 0.05), 0.16)
    d = smin(d, chain(q, [(0, 0.34, 0.06), (0, 0.40, -0.12), (0, 0.33, -0.33)], [0.075, 0.072, 0.080], 0.03), 0.10)      # what is under it presses through: the nose, the chin
    fo = 1 + low * (0.115 * np.sin(a * 6 + 0.6) + 0.050 * np.sin(a * 11 + 2)); R = np.interp(z, [-1.05, -0.80, -0.60, -0.50, -0.42, -0.30], [0.600, 0.520, 0.400, 0.325, 0.330, 0.30]) * fo; sk = np.maximum(np.hypot(x, (y + 0.05) / 1.10) - R, z + 0.36) * 0.85; k = np.clip((-0.42 - z) / 0.10, 0, 1); d = smin(d, sk, 0.07) * (1 - k) + sk * k
    d = d + 0.0085 * np.exp(-(x / 0.0065) ** 2) * (y > -0.9) - 0.0085 * np.exp(-((np.abs(x) - 0.020) / 0.012) ** 2) * (0.7 + 0.3 * np.cos(z * 120))      # the seam: a gutter with a welt on either side
    w = np.sin(z * 34 + 5 * np.sin(a * 2 + 1) + 6 * y) * np.clip(-0.10 - z, 0, 0.3) + 0.35 * np.sin((x * 0.7 + y) * 30 + 7 * z) * np.clip(-y - 0.25, 0, 0.6); d = d + 0.030 * w + 0.0035 * noise(q, 24) + 0.0022 * noise(q, 62, 2)      # it has dried in folds
    sh = np.abs(d + 0.012) - 0.012; sh = smax(sh, HEM(a, y) - z, 0.008)
    ex = s[..., 0] - 0.142; ez = z - 0.020 - 0.13 * ex; eye = np.maximum(np.abs(ez) - 0.052 * np.sqrt(np.clip(1 - (ex / 0.105) ** 2, 0, 1)) - 0.004 * np.sin(s[..., 0] * 90), 0.05 - y); sh = smin(sh, np.maximum(np.maximum(np.abs(eye - 0.006) - 0.011, np.abs(d) - 0.016), 0.05 - y), 0.006); sh = smax(sh, -eye, 0.006)      # two holes cut with a knife, their edges have curled
    return sh * HS
part('hood', hood, gunof((-0.68, -1.50, -1.08)), gunof((0.68, 0.62, 0.66)), 0.00068, 4500, 'leather')
def cord(p):   # what binds it
    q = hq(p); d = np.full(p.shape[:-1], 9.0, np.float32); t = np.linspace(0, 2 * np.pi, 61)
    for k in range(2):
        for j in range(2): a = t * 16 + j * np.pi; r = 0.355 + 0.018 * np.cos(a); C = np.stack([np.sin(t) * r, np.cos(t) * r * 1.08 - 0.05, -0.500 - 0.055 * k + 0.018 * np.sin(a) + 0.02 * np.sin(t + 1)], 1); d = smin(d, line(q, C, 0.0185, 0.004), 0.004)
    kn = f32((0.09, 0.345, -0.530)); d = smin(d, ell(q, kn, (0.055, 0.040, 0.050)), 0.02)
    for s, l in ((1, 0.27), (-1, 0.20)): C = curve([kn, kn + f32((0.03 * s, 0.040, -0.05)), kn + f32((0.050 * s, 0.075, -l * 0.6)), kn + f32((0.040 * s, 0.110, -l))], 6); d = smin(d, line(q, C, np.linspace(0.021, 0.018, len(C)), 0.004) + 0.003 * np.sin(q[..., 2] * 120 + q[..., 0] * 90), 0.006)
    return d * HS
part('cord', cord, gunof((-0.42, -0.50, -0.86)), gunof((0.42, 0.52, -0.42)), 0.00050, 1000, 'rope')

# ---- the stock: two boards on hinges. Shut, they lie along his flanks; open, they hold his hands. Built for the right, x out of the hinge
HOLE = (0.0245, 0.0010)
def leaf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; e = np.maximum(np.maximum(0.0015 - x, x - 0.0425 - 0.0008 * np.sin(y * 300)), np.maximum(-0.0225 - 0.0008 * np.sin(x * 210) - y, y - 0.0245 - 0.0010 * np.sin(x * 170 + 1))); r = np.hypot(x - HOLE[0], y - HOLE[1])
    d = np.hypot(np.maximum(e + 0.0012, 0), np.maximum(np.abs(z) - 0.0022, 0)) - 0.0012 + np.minimum(np.maximum(e + 0.0012, np.abs(z) - 0.0022), 0); d = smax(d, -(r - 0.0092), 0.0014); d = smax(d, -np.maximum(np.abs(y - HOLE[1] + 0.0003 * np.sin(x * 400)) - 0.00035, 0.0016 - np.abs(z)), 0.0005)      # where the upper board meets the lower
    g = np.sin(y * 1500 + 3.0 * np.sin(x * 70 + y * 110) + 1.6 * np.sin(x * 190)); ck = np.abs(y - 0.0150 - 0.0016 * np.sin(x * 130)); return d + 0.00016 * g + 0.0006 * np.clip(noise(p, 240, 2) - 0.45, 0, 1) + 0.0010 * np.clip(1 - ck / 0.0005, 0, 1) * np.clip((x - 0.012) / 0.02, 0, 1)
part('leaf', leaf, (-0.001, -0.026, -0.006), (0.047, 0.029, 0.006), 0.00050, 900, 'wood')
def irons(p):   # straps, their nails, the hinge, a hasp
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = np.full(x.shape, 9.0)
    for yc in (-0.0165, 0.0195):
        d = np.minimum(d, box(p, (0.0215, yc, 0), (0.0215, 0.0026, 0.0044), 0.0007))
        for xc in (0.0075, 0.0165, 0.0350): d = smin(d, np.sqrt((x - xc) ** 2 + (y - yc) ** 2 + (np.abs(z) - 0.0038) ** 2) - 0.0014, 0.0003)
    d = np.minimum(d, np.maximum(np.hypot(x, z) - 0.0030, np.abs(np.abs(y - 0.0015) - 0.0180) - 0.0056)); d = smin(d, box(p, (0.0410, 0.0010, 0.0035), (0.0040, 0.0075, 0.0014), 0.0006), 0.0004); return smin(d, box(p, (0.0415, -0.0050, 0.0062), (0.0032, 0.0036, 0.0020), 0.0009), 0.0004) + 0.0002 * hammered(p, 330, 2)
part('irons', irons, (-0.004, -0.025, -0.007), (0.047, 0.029, 0.010), 0.00046, 750, 'iron')

# ---- the machine: it hangs on an axle under the muzzle, y down from it; folded back it lies under the sill
FL = 0.1350; IX = 0.0232
def rails(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); s = np.stack([ax, y, z], -1); d = box(s, (IX + 0.0042, -FL / 2 + 0.002, 0), (0.0042, FL / 2 + 0.004, 0.0052), 0.0010); d = smax(d, -box(s, (IX, -FL / 2 + 0.006, 0), (0.0022, FL / 2 - 0.004, 0.0021), 0.0004), 0.0004)      # the groove, black with grease
    low = np.maximum(np.maximum(ax - IX - 0.002, np.abs(z) - 0.0040), np.maximum(-FL - 0.0035 - y, y + FL - 0.0215)); low = smax(low, -(np.hypot(x, y + FL - 0.0265) - 0.0182), 0.0010); d = smin(d, low, 0.0008)      # the lower half of the collar: a moon for the throat
    d = smin(d, box(s, (IX + 0.0042, -FL + 0.001, 0), (0.0062, 0.0040, 0.0074), 0.0012), 0.0010); d = smin(d, np.maximum(np.hypot(y, z) - 0.0070, np.abs(ax - IX - 0.0040) - 0.0050), 0.0008); d = smin(d, box(s, (0, -0.0010, 0), (IX, 0.0024, 0.0030), 0.0008), 0.0008); r = np.hypot(y + 0.0010, z)
    d = smin(d, np.maximum(r - 0.0052, ax - 0.0036), 0.0004); d = np.minimum(d, np.maximum(r - 0.0068, np.abs(ax - 0.0040) - 0.0010))      # the wheel the rope runs over
    for yc in (-0.044, -0.092): d = smin(d, box(s, (IX + 0.0045, yc, 0), (0.0049, 0.0032, 0.0062), 0.0008), 0.0004)
    return d + 0.00035 * hammered(p, 180, 5)
part('rails', rails, (-0.0345, -FL - 0.006, -0.0095), (0.0345, 0.010, 0.0095), 0.00062, 1800, 'iron')
def blade(p):   # y = 0 is the lowest point of the edge
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; e = (x + IX) * 0.34; top = 0.0300; w = np.interp(y - e, [0, 0.0075, 0.03], [0.00012, 0.0014, 0.0016]); d = np.maximum(np.maximum(np.abs(x) - IX - 0.0010, np.maximum(e - y, y - top)), np.abs(z) - w)
    n = np.maximum(0, noise(p, 700, 3) - 0.62) * np.clip(1 - (y - e) / 0.002, 0, 1); d = d + 0.0016 * n; m = box(p, (0, top + 0.0035, 0), (IX - 0.0006, 0.0060, 0.0052), 0.0014) + 0.0003 * hammered(p, 240, 1); d = smin(d, m, 0.0005)      # the weight: as much iron as the blade can carry
    for xc in (-0.013, 0.0, 0.013): d = smin(d, np.sqrt((x - xc) ** 2 + (y - top - 0.0025) ** 2 + (np.abs(z) - 0.0050) ** 2) - 0.0018, 0.0003)
    t = np.linspace(0, 2 * np.pi, 21); return smin(d, line(p, np.stack([np.cos(t) * 0.0032, top + 0.0118 + np.sin(t) * 0.0032, 0 * t], 1), 0.0011, 0.0005, 0.01), 0.0006)
part('blade', blade, (-0.0260, -0.002, -0.0075), (0.0260, 0.048, 0.0075), 0.00048, 900, 'steel')

_T = _S[_c:].replace('higan.glb', 'headsman.glb'); _L = _T[_T.index("('cord', (0.03"):_T.index("):\n        M = bpy")]
_T = _T.replace(_L, "('iron', (0.06, 0.058, 0.06), 0.7, 0.42), ('wood', (0.20, 0.145, 0.095), 0, 0.7), ('rope', (0.30, 0.23, 0.14), 0, 0.8), ('leather', (0.028, 0.021, 0.018), 0, 0.38), ('steel', (0.30, 0.31, 0.33), 1, 0.28)")
_o = _T.index("        if o.name in ('bulb', 'husk')"); _e = _T.index("    sc.render.engine"); PLACE = {'drum': (0, 0.051, -0.0635), 'trigger': (0, 0.010, 0.003), 'rails': (0, 0.0150, -0.302), 'blade': (0, -0.050, -0.302), 'leaf': (0.0185, 0.060, 0.006), 'irons': (0.0185, 0.060, 0.006)}
_T = _T[:_o] + "        o.location = PLACE.get(o.name, (0, 0, 0)); o.hide_render = o.name in hide\n        if o.name in ('hood', 'cord'): o.location = (0, 0.080, 0.036); o.rotation_euler = (-0.30, 0, 0)\n" + _T[_e:]; _T = _T.replace("    o.data.materials.append(", "    if kind in ('iron', 'wood', 'steel'): o.data.set_sharp_from_angle(angle=0.62)\n    o.data.materials.append("); hide = next((a[5:].split(',') for a in args if a.startswith('hide=')), ['hood', 'cord'])
# fields in parallel; `fresh=a,b` counts only those again and takes the others from outdir/cache
fresh = next((a[6:].split(',') for a in args if a.startswith('fresh=')), None); os.makedirs(out + '/cache', exist_ok=True)
def field(name):
    fn = f'{out}/cache/{name}.npy'
    if fresh is not None and name not in fresh and os.path.exists(fn): return
    f, lo, hi, H = PARTS[name][:4]; ax = [np.arange(lo[k], hi[k] + H, H, dtype=np.float32) for k in range(3)]; np.save(fn, np.concatenate([f(np.stack(np.meshgrid(a, ax[1], ax[2], indexing='ij'), -1)).astype(np.float32) for a in np.array_split(ax[0], 8)]))
with mp.get_context('fork').Pool(2) as po: po.map(field, [n for n in PARTS if not only or n in only], 1)
_T, _n = re.subn(r"D = np\.concatenate\(\[.*?np\.array_split\(ax\[0\], 8\)\]\)", "D = np.load(f'{out}/cache/{name}.npy')", _T); assert _n == 1
exec(_T)
if preview: shot('face', (0.0, 0.135, 0.26), (0, 0.078, 0.02), 24, (900, 800)); shot('front', (-0.22, 0.09, -0.62), (0, 0.03, -0.20), 30, (900, 700))
