# AUTODAFE "The Saint Who Would Not Burn" (src/combat/vmSaint.js): a carved saint chained to his stake. The stake is what you hold; he lies along it, his arms stretched out past his head,
# his palms folded round the mouth of the gun. All of it is charcoal but the face.      python -I saint.py outdir [fresh=a,b]      Space of autodafe.glb: muzzle -Z, up +Y. Tools: bodykit.py
import os, sys
args = sys.argv[1:]; out = args[0]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bodykit.py')).read())
from scipy.interpolate import PchipInterpolator
from scipy.spatial import ConvexHull
K = Kit(out, args); X3 = lambda p: (p[..., 0], p[..., 1], p[..., 2]); mir = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); ridge = lambda s: 1 - np.abs(np.sin(s)) ** 0.7      # a fold: a crest that is sharp, valleys that are round
SX, SY = -0.0030, 0.0110      # the axis of the stake
NECK = f32((-0.0020, 0.0700, -0.1130)); HC, HZ = (0.0060, 0.0990), -0.1450      # where the head turns; the middle of the halo.  Also in vmSaint.js
WRIST = f32((0.0092, 0.0480, -0.3620))
def split(p, P, w, dep, k=0.0004):      # where the wood has come apart: a wedge along a line, open at the surface
    C = curve(P, 6); d = np.full(p.shape[:-1], 9.0, np.float32)
    for i in range(len(C) - 1): d = np.minimum(d, cap(p, C[i], C[i + 1], w * (0.35 + 0.65 * np.sin(np.pi * (i + 0.5) / len(C))) + dep * 0.0, w * (0.35 + 0.65 * np.sin(np.pi * (i + 1.5) / len(C)))))
    return d

# ---- the robe and who is in it
def robe0(p):
    x, y, z = X3(p); s = mir(p)
    d = ell(p, (0, 0.0470, -0.0500), (0.0365, 0.0225, 0.0500)); d = smin(d, ell(p, (0, 0.0460, 0.0100), (0.0255, 0.0165, 0.0500)), 0.014)
    yk = np.where(x < 0, 0.0535, 0.0500); leg = np.minimum(chain(p, [(-0.0125, 0.0470, 0.0450), (-0.0145, 0.0535, 0.1600), (-0.0120, 0.0440, 0.3450)], [0.0175, 0.0160, 0.0120], 0.01), 9); leg = smin(leg, chain(p, [(0.0120, 0.0460, 0.0450), (0.0130, 0.0490, 0.1750), (0.0120, 0.0440, 0.3450)], [0.0175, 0.0155, 0.0120], 0.01), 0.012); d = smin(d, leg, 0.012)
    rx = np.interp(z, [0.03, 0.09, 0.20, 0.30, 0.38], [0.0250, 0.0325, 0.0300, 0.0325, 0.0400]); ry = np.interp(z, [0.03, 0.09, 0.20, 0.30, 0.38], [0.0150, 0.0190, 0.0175, 0.0190, 0.0255]); q = np.hypot(x / rx, (y - 0.0430) / ry); sk = (q - 1) * ry * 1.15; sk = np.maximum(sk, np.maximum(0.03 - z, z - 0.375)); return smin(smin(d, sk, 0.010), drape(p), 0.010)
def pleat(s): return np.abs(np.sin(s)) ** 0.62      # cloth as a carver cuts it: round backs, and between them one deep stroke of the chisel
def drape(p):      # on his left the cloth has slid off the wood and hangs past the stake
    x, y, z = X3(p); lo = 0.0100 + 0.0050 * np.sin(z * 34 + 0.5) + 0.0030 * np.sin(z * 83) - 0.012 * step(0.20, 0.34, z); xs = -0.0275 - 0.0040 * np.sin(z * 52 + 40 * y) - 0.0024 * np.sin(z * 121 + 1 + 25 * y) - 0.0060 * step(0.22, 0.36, z) + 0.10 * np.maximum(0, 0.030 - y); d = np.abs(x - xs) * 0.80 - 0.0026
    return smax(d, np.maximum(np.maximum(lo - y, y - 0.040), np.maximum(0.128 + 0.9 * (y - 0.01) - z, z - 0.366)), 0.0020)
def folds(p):
    x, y, z = X3(p); on = step(0.036, 0.075, z); sw = np.sin(z * 19 + 0.6); ph = np.arctan2(y - 0.0360, x) - np.pi / 2; ph = (ph + np.pi) % (2 * np.pi) - np.pi; u = -ph * 0.0300 * (1 - 0.22 * step(0.05, 0.36, z)) + 0.0040 * sw + 0.0020 * np.sin(z * 47 + ph * 2); a = pleat(u * 262 + 0.5 + 0.5 * np.sin(u * 90)) * 0.0060 + pleat(u * 560 + 1.7 + 1.5 * np.sin(z * 23)) * 0.0022
    v = z - 26 * x * x + 0.006 * np.sin(x * 90 + 1); lap = np.exp(-(x / 0.012) ** 2) * step(0.055, 0.085, z) * step(0.265, 0.20, z); a = a * (1 - 0.75 * lap) + lap * pleat(v * 100) * 0.0064      # between the thighs it hangs in loops
    w = z + 15 * x * x + 0.003 * np.sin(x * 130); ch = step(0.026, 0.0, z) * step(-0.115, -0.085, z); c = pleat(w * 118 + 0.4) * 0.0046 + pleat(w * 260 + 1.1) * 0.0014      # and across the chest, from shoulder to shoulder
    g = np.exp(-((z - 0.030) / 0.020) ** 2) * ridge(x * 700 + 1.2 * np.sin(z * 90)) * 0.0020      # gathered under the rope
    return a * on * 1.0 + c * ch * (1 - on) + g
def sleeve(p, P, R0, cut, hang, ph):
    d = chain(p, P, R0, 0.008); z = p[..., 2]; d = smin(d, chain(p, [P[-2], hang], [R0[-2] * 0.7, 0.0050], 0.01), 0.012); e = z + 0.35 * (p[..., 1] - P[-1][1]) + 0.002 * np.sin(p[..., 0] * 300 + ph) - cut; t = np.arctan2(p[..., 1] - 0.050, p[..., 0] - P[-1][0]); d = d - 0.0030 * ridge(z * 190 + 2 * np.sin(t * 2 + ph) + ph) - 0.0014 * ridge(t * 4 + z * 30)
    hollow = chain(p, P, [r - 0.0030 for r in R0], 0.008); hollow = np.maximum(hollow, z - cut - 0.024); return smax(smax(d, -e, 0.0014), -hollow, 0.0012)
def robe(p):
    x, y, z = X3(p); d = robe0(p) - (folds(p) - 0.0048) * step(0.016, 0.034, y); d = smax(d, z - 0.3800 - 0.0035 * np.sin(x * 210) - 0.0025 * np.sin(x * 90 + y * 200), 0.0016)
    inn = np.maximum(np.hypot(x / 0.0330, (y - 0.0430) / 0.0195) - 1, 0) * 0.012 + np.where(np.hypot(x / 0.0330, (y - 0.0430) / 0.0195) < 1, -0.003, 0); d = smax(d, -np.maximum(inn, 0.345 - z), 0.0014)      # the hem is hollow
    L = sleeve(p, [(-0.0300, 0.0490, -0.0850), (-0.0295, 0.0490, -0.1250), (-0.0265, 0.0460, -0.1700)], [0.0145, 0.0145, 0.0165], -0.1720, (-0.0300, 0.0330, -0.1580), 0.4); Rr = sleeve(p, [(0.0290, 0.0520, -0.0850), (0.0230, 0.0550, -0.1200), (0.0180, 0.0570, -0.1520)], [0.0140, 0.0130, 0.0140], -0.1480, (0.0230, 0.0480, -0.1300), 2.0); d = smin(smin(d, L, 0.006), Rr, 0.006)
    q = p - f32((-0.0020, 0.0655, -0.1050)); q = rot(q, (0, 0, 0), 0, -0.35); t = np.arctan2(q[..., 2], q[..., 0]); rr = np.hypot(q[..., 0], q[..., 2] * 1.05); cw = np.hypot(rr - 0.0190 - 0.0012 * np.sin(t * 3), (q[..., 1] + 0.0022 * np.cos(t * 2) - 0.0012 * np.sin(t * 5)) * 0.55) - 0.0014 - 0.0030 * pleat(q[..., 1] * 300 + 1.6 * np.sin(t * 2 + 0.6) + t * 0.8); d = smin(d, cw, 0.0035); d = smax(d, -np.maximum(np.hypot(p[..., 0] + 0.002, (p[..., 2] + 0.110)) - 0.0150, 0.0500 - y), 0.0016)      # the cowl round his neck
    for P, w in (([(-0.020, 0.0690, -0.080), (-0.014, 0.0720, -0.040), (-0.016, 0.0670, 0.000)], 0.0010), ([(0.006, 0.0700, 0.075), (0.011, 0.0725, 0.130), (0.009, 0.0700, 0.190), (0.013, 0.067, 0.235)], 0.0011), ([(-0.024, 0.0600, 0.120), (-0.022, 0.0650, 0.170), (-0.025, 0.0580, 0.215)], 0.0010), ([(-0.010, 0.0610, 0.270), (-0.013, 0.0620, 0.310), (-0.010, 0.0600, 0.350)], 0.0010)): d = smax(d, -split(p, P, w * 1.6, 0), 0.0006)
    d = d + 0.00035 * noise(p, 240) + 0.0002 * noise(p, 520, 2)
    for s in range(2):      # a rope for a belt, two strands; the ends hang down over his lap
        t = np.linspace(0, 2 * np.pi, 90); a = t * 11 + s * np.pi; C = np.stack([np.cos(t) * (0.0290 + 0.0013 * np.cos(a)), 0.0445 + np.sin(t) * (0.0215 + 0.0013 * np.cos(a)), 0.0290 + 0.0013 * np.sin(a) + 0.002 * np.sin(t * 2)], 1); d = np.minimum(d, wire(p, C, np.full(90, 0.0015), 0.0004))
        for e, (x1, L1) in enumerate(((-0.0060, 0.118), (0.0010, 0.092))): u = np.linspace(0, 1, 50); a = u * L1 * 420 + s * np.pi; zz = 0.031 + u * (L1 - 0.031); yy = np.interp(zz, [0.03, 0.05, 0.08, 0.12], [0.0672, 0.0680, 0.0705, 0.0725]); C = np.stack([x1 * (0.4 + 0.9 * u) + 0.0010 * np.cos(a) + 0.002 * np.sin(u * 5 + e), yy + 0.0010 * np.sin(a), zz], 1); d = np.minimum(d, wire(p, C, np.full(50, 0.0013), 0.0004))
    for c in ((-0.0032, 0.0668, 0.032), (0.0000, 0.0668, 0.0275)): d = smin(d, ell(p, c, (0.0040, 0.0030, 0.0030)), 0.0008)
    for c in ((-0.0085, 0.0725, 0.1200), (0.0000, 0.0712, 0.0940)): d = smin(d, ell(p, c, (0.0025, 0.0024, 0.0045)), 0.0008)
    return d
K.part('robe', robe, (-0.052, -0.004, -0.186), (0.052, 0.086, 0.388), 0.00086, 13500, shade=0.0032)

# ---- his arms: thin, dried, tendons
def arms(p):
    x, y, z = X3(p); d = np.full(x.shape, 9.0, np.float32)
    for sg, P in ((-1, [(-0.0290, 0.0490, -0.110), (-0.0240, 0.0500, -0.205), (-0.0170, 0.0500, -0.290), (-0.0092, 0.0480, -0.3560)]), (1, [(0.0240, 0.0550, -0.110), (0.0125, 0.0570, -0.165), (0.0010, 0.0565, -0.212), (0.0050, 0.0520, -0.290), (0.0092, 0.0480, -0.3560)])):
        C = curve(P, 9); s = np.linspace(0, 1, len(C)); r = np.interp(s, [0, 0.36, 0.46, 0.62, 0.90, 1], [0.0085, 0.0068, 0.0078, 0.0082, 0.0056, 0.0060]); a = wire(p, C, r, 0.003); T = C + np.stack([0.0010 * np.sin(s * 9), 0.0062 * np.interp(s, [0, 0.5, 0.7, 1], [0.9, 1.0, 0.85, 0.75]), 0 * s], 1)
        a = smin(a, wire(p, T + f32((-0.0022 * sg, 0, 0)), np.full(len(C), 0.0014), 0.0006), 0.0022); a = smin(a, wire(p, T + f32((0.0026 * sg, -0.0008, 0)), np.full(len(C), 0.0012), 0.0006), 0.0022); i = np.searchsorted(s, 0.43); a = smin(a, dot(p, C[i] + f32((0, -0.0030, 0)), 0.0055), 0.004); a = np.maximum(a, -0.3615 - z)
        cr = wire(p, C[8:-3] + np.stack([np.full(len(C) - 11, -0.0045), 0.0050 + 0 * s[8:-3], 0 * s[8:-3]], 1) + 0.0009 * np.stack([np.sin(s[8:-3] * 60)] * 3, 1), 0.0009 * np.sin(np.linspace(0.2, 3.0, len(C) - 11)) ** 0.5, 0.0004); d = np.minimum(d, smax(a, -cr, 0.0006))
    return d + 0.00025 * noise(p, 300) + 0.00014 * noise(p, 760, 1)
K.part('arms', arms, (-0.042, 0.030, -0.364), (0.036, 0.072, -0.112), 0.00066, 4200, shade=0.0022)

# ---- his feet, side by side on a wedge
def feet(p):
    s = mir(p); x, y, z = X3(s); d = chain(s, [(0.0110, 0.0420, 0.3400), (0.0112, 0.0400, 0.3780), (0.0114, 0.0370, 0.3880)], [0.0078, 0.0080, 0.0078], 0.004); d = smin(d, chain(s, [(0.0112, 0.0400, 0.3850), (0.0125, 0.0560, 0.3920), (0.0125, 0.0630, 0.3925)], [0.0072, 0.0066, 0.0056], 0.004), 0.004)
    for i, (dx, ty, r) in enumerate(((-0.0050, 0.0725, 0.0029), (-0.0012, 0.0730, 0.0022), (0.0022, 0.0718, 0.0021), (0.0050, 0.0700, 0.0020), (0.0074, 0.0675, 0.0019))): d = smin(d, chain(s, [(0.0125 + dx * 0.8, 0.0620, 0.3915), (0.0125 + dx, ty - 0.0030, 0.3890), (0.0125 + dx, ty, 0.3905)], [0.0030, r, r], 0.001), 0.0008); d = smin(d, wire(p * f32((1, 1, 1)) if False else s, np.array([(0.0125 + dx * 0.8, 0.0640, 0.3870), (0.0122 + dx * 0.4, 0.0520, 0.3835), (0.0115, 0.0450, 0.3760)]), np.array([0.0008, 0.0009, 0.0007]), 0.0004), 0.0014)
    d = smin(d, dot(s, (0.0185, 0.0400, 0.3800), 0.0024), 0.003); return d + 0.0002 * noise(p, 320)
K.part('feet', feet, (-0.026, 0.026, 0.340), (0.026, 0.078, 0.402), 0.00066, 2600, shade=0.0020)

# ---- the stake: a young trunk with the bark burnt off, the wedge under his feet, and the branch that serves for a grip
def stake(p):
    x, y, z = X3(p); wob = lambda z: 0.0011 * np.sin(z * 21 + 1); qx, qy = x - SX - wob(z), y - SY - 0.0008 * np.sin(z * 33); t = np.arctan2(qy, qx); r = np.hypot(qx, qy); rad = 0.0112 + 0.0007 * np.sin(z * 27) + 0.0006 * np.sin(t * 2 + z * 14); g = 0.0010 * ridge(t * 5.5 + 0.8 * np.sin(z * 30) + z * 6) + 0.0005 * ridge(t * 11 + z * 25)
    tip = 0.0112 * step(-0.300, -0.352, z) + 0.0016 * step(-0.30, -0.33, z) * np.sin(t * 3 + 1); d = r - rad - g + tip; d = smax(d, np.maximum(-0.352 - z, z - 0.424 - 0.006 * np.sin(t * 4 + 0.5) - 0.004 * np.sin(t * 9)), 0.0012)
    for c, a, k in ((-0.255, 2.6, 0.0050), (0.115, 2.75, 0.0055), (0.245, 2.3, 0.0046), (0.330, 3.4, 0.0050)): q = (SX + np.cos(a) * 0.0115, SY + np.sin(a) * 0.0115, c); d = smin(d, ell(p, q, (k * 0.7, k * 0.7, k * 1.1)), 0.004); d = smax(d, -dot(p, (SX + np.cos(a) * 0.0160, SY + np.sin(a) * 0.0160, c), k * 0.42), 0.0012)      # where branches were
    gx = np.sqrt((x / 0.0145) ** 2) ; u = (y - 0.004) / -0.086; cz = 0.0340 + 0.0340 * np.clip(u, 0, 1.05); hx, hz = 0.0142 - 0.0014 * np.sin(np.pi * np.clip(u, 0, 1)) + 0.0010 * step(0.85, 1.0, u), 0.0195 - 0.0025 * np.sin(np.pi * np.clip(u * 1.1, 0, 1)) + 0.0012 * step(0.85, 1, u); th = np.arctan2(x / hx, (z - cz) / hz)
    gr = (np.hypot(x / hx, (z - cz) / hz) - 1) * 0.0142 - 0.0007 * ridge(th * 5 + y * 40 + np.sin(y * 90)); gr = smax(gr, np.maximum(-0.0835 - y - 0.0015 * np.sin(th * 5), y - 0.012), 0.0022); d = smin(d, gr, 0.007)
    st = np.stack([np.zeros(70), np.zeros(70), np.zeros(70)], 1); v = np.linspace(0, 1, 70); a = v * 7 * 2 * np.pi; yy = -0.0180 - 0.0300 * v; uu = (yy - 0.004) / -0.086; st = np.stack([np.sin(a) * 0.0146, yy, 0.034 + 0.034 * uu + np.cos(a) * 0.0190], 1); d = np.minimum(d, wire(p, st, np.full(70, 0.0012), 0.0003))      # a cord wound round it
    w = box(rot(p, (0, 0.0400, 0.4060), 0, 0.12), (0, -0.0020, 0), (0.0245, 0.0300, 0.0070), 0.0016); w = smax(w, y - 0.0660 - 0.0030 * np.sin(x * 330) - 0.0022 * np.sin(x * 760 + 1), 0.001) - 0.0005 * ridge(x * 900 + 2 * np.sin(y * 60)); w = np.maximum(w, 0.006 - y); d = smin(d, w, 0.003)
    for P, k in (([(-0.013, 0.0140, -0.120), (-0.0145, 0.0130, -0.060), (-0.0135, 0.0150, 0.010)], 0.0011), ([(-0.0135, 0.0100, 0.150), (-0.0150, 0.0110, 0.220), (-0.0140, 0.0080, 0.290)], 0.0011)): d = smax(d, -split(p, P, k * 1.5, 0), 0.0006)
    return d + 0.0003 * noise(p, 280) + 0.0002 * noise(p, 640, 1)
K.part('stake', stake, (-0.030, -0.090, -0.356), (0.028, 0.072, 0.434), 0.00092, 6400, shade=0.0028)

# ---- the iron: chains drawn tight, the shackle that holds his wrists to the stake, the guard
def hullpath(z, gap, n):      # the line a chain takes round him and the stake at z
    g = np.arange(-0.05, 0.05, 0.0007); G = np.stack(np.meshgrid(g, g + 0.035, indexing='ij'), -1); q = np.concatenate([G, np.full(G.shape[:2] + (1,), z)], -1)[:, :, None].astype(np.float32); f = np.minimum(robe0(q) - (folds(q) - 0.0048) * step(0.026, 0.042, q[..., 1]), np.hypot(q[..., 0] - SX, q[..., 1] - SY) - 0.0125)[..., 0]; P = G[f < 0]; H = P[ConvexHull(P).vertices]; c = H.mean(0); H = H + (H - c) / np.linalg.norm(H - c, axis=1, keepdims=True) * gap; H = np.vstack([H, H[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=1))]; s = np.linspace(0, L[-1], n, endpoint=False); return np.stack([np.interp(s, L, H[:, 0]), np.interp(s, L, H[:, 1]), np.full(n, z)], 1), L[-1]
def links(p, C, r, L):      # a closed chain through the points C
    d = np.full(p.shape[:-1], 9.0, np.float32); n = len(C)
    for i in range(n):
        t = C[(i + 1) % n] - C[i - 1]; t = t / np.linalg.norm(t); up = np.array((0, 0, 1.0)); a = i % 2 * np.pi / 2 + 0.7 + 0.25 * np.sin(i * 1.7); e = np.cross(t, up); e /= np.linalg.norm(e); f = np.cross(e, t); w = e * np.cos(a) + f * np.sin(a); nn = np.cross(t, w); m = (np.abs(p - f32(C[i])) < 0.013).all(-1); q = p[m] - f32(C[i]); u, v, k = q @ f32(t), q @ f32(w), q @ f32(nn); u = np.maximum(np.abs(u) - L, 0) * np.sign(u); d[m] = np.minimum(d[m], np.hypot(np.hypot(u, v) - r * 2.05, k) - r)
    return d
CH = []
for z0, slant in ((-0.0420, 0.10), (0.1480, -0.22), (0.2900, 0.16)):
    C, per = hullpath(z0, 0.0016, 400); n = int(round(per / 0.0094 / 2) * 2); C, _ = hullpath(z0, 0.0016, n); C[:, 2] += (C[:, 0]) * slant * 2 + (C[:, 1] - 0.03) * slant; CH.append(C)
def iron(p):
    x, y, z = X3(p); d = np.full(x.shape, 9.0, np.float32)
    for C in CH: d = np.minimum(d, links(p, C, 0.0014, 0.0030))
    a = np.arctan2((y - 0.0290) / 0.0335, (x + 0.0015) / 0.0215); q = np.hypot((x + 0.0015) / 0.0215, (y - 0.0290) / 0.0335) - 1; b = smax(np.abs(q * 0.0235) - 0.0011, np.abs(z + 0.3130 + 0.0008 * np.sin(a * 3)) - 0.0058, 0.0007); b = smin(b, np.hypot(q * 0.0235 - 0.0008, np.abs(z + 0.3130) - 0.0050) - 0.0011, 0.0006); d = np.minimum(d, b)
    e = box(p, (-0.0245, 0.0290, -0.3130), (0.0040, 0.0060, 0.0040), 0.0010); e = smax(e, -np.maximum(np.abs(y - 0.029) - 0.0006, -0.022 - x), 0.0004); d = np.minimum(d, e); d = smin(d, smax(np.hypot(x + 0.0255, z + 0.3130) - 0.0020, np.abs(y - 0.0290) - 0.0085, 0.0006), 0.0006)      # its lug and its pin
    G = curve([(-0.0020, 0.0020, -0.0330), (-0.0010, -0.0130, -0.0310), (0, -0.0225, -0.0200), (0, -0.0255, 0.0000), (0, -0.0250, 0.0200), (0, -0.0220, 0.0290)], 7); d = np.minimum(d, wire(p * f32((0.62, 1, 1)), G * np.array((0.62, 1, 1)), np.full(len(G), 0.0017), 0.0006))
    for sg in (-1, 1): d = np.minimum(d, wire(p, curve([(sg * 0.0190 - 0.001, 0.0600, -0.1000), (sg * 0.0300 + 0.002, 0.0720, -0.1220), (HC[0] + sg * 0.0380, HC[1] - 0.0090, HZ)], 6), np.full(13, 0.0013), 0.0005))      # what the halo stands on
    return d + 0.00018 * noise(p, 420) + 0.00012 * noise(p, 900, 1)
K.part('iron', iron, (-0.042, -0.030, -0.324), (0.050, 0.090, 0.312), 0.00066, 7200, shade=0.0016)
def trigger(p): return wire(p, curve([(0, 0.0060, -0.0010), (0, -0.0020, 0.0010), (0, -0.0095, 0.0005), (0, -0.0170, -0.0030)], 7), np.linspace(0.0030, 0.0018, 22), 0.001)
K.part('trigger', trigger, (-0.005, -0.021, -0.008), (0.005, 0.010, 0.006), 0.0006, 500, shade=0.0015)

# ---- the halo: a plate of wood that was gilded once, with the sentence cut along it
def halo(p):
    x, y, z = p[..., 0] - HC[0], p[..., 1] - HC[1], p[..., 2] - HZ; r = np.hypot(x, y); t = np.arctan2(y, x); bow = 0.0018 * np.sin(2 * t + 0.4) * (r / 0.05); z = z - bow
    eat = 0.0014 * np.sin(t * 9 + 1) * np.sin(t * 4) + 0.0010 * np.sin(t * 23); bite = 0.0095 * np.exp(-((t - 2.45) / 0.16) ** 2) + 0.0060 * np.exp(-((t - 0.55) / 0.10) ** 2) + 0.013 * step(-0.28, -0.60, t) * step(-2.0, -1.6, t) * 0
    d = smax(smax(r - 0.0490 + bite + 0.5 * np.abs(eat), 0.0320 - r, 0.0008), np.abs(z) - 0.0016, 0.0006); d = smin(d, np.maximum(np.hypot(r - 0.0345, z - 0.0012) - 0.0013, r - 0.0490 + bite), 0.0006); d = smin(d, np.hypot(r - 0.0472, z - 0.0012) - 0.0013 + 40 * np.maximum(0, bite - 0.0010) * 0.1, 0.0006)
    n = arc(x, y, 'AVTO DA FE', 0.0086, 0.0367, np.pi / 2 + 0.10, 0.0014); d = smin(d, smax(n, np.abs(z - 0.0018) - 0.0014, 0.0002), 0.0002)
    lo = np.abs((t + np.pi / 2 + np.pi) % (2 * np.pi) - np.pi) - 0.86 - 0.05 * np.sin(r * 900) - 0.04 * np.sin(r * 2100); d = smax(d, -lo * r, 0.0010)      # burnt through below, where his arms go
    for a, r0, r1, w in ((2.02, 0.0405, 0.060, 0.0006), (0.95, 0.030, 0.0445, 0.0006), (2.95, 0.030, 0.0430, 0.0007), (0.02, 0.0400, 0.060, 0.0006)): c = np.abs((t - a - 0.04 * np.sin(r * 800) + np.pi) % (2 * np.pi) - np.pi) * r - w; d = smax(d, -np.maximum(c, np.maximum(r0 - r, r - r1)), 0.0004)
    for a in (np.pi * 0.28, np.pi * 0.78): d = smin(d, ell(p, (HC[0] + np.cos(a) * 0.0408, HC[1] + np.sin(a) * 0.0408, HZ + 0.0020 + 0.0018 * np.sin(2 * a + 0.4) * 0.8), (0.0017, 0.0017, 0.0012)), 0.0004) if False else d
    return d + 0.00022 * noise(p, 420) + 0.00016 * noise(p, 980, 2)
K.part('halo', halo, (-0.046, 0.048, -0.153), (0.058, 0.151, -0.137), 0.00042, 7400, shade=0.0014)

# ---- the head. Own space: 0 = where it turns, face +Z, up +Y. Limewood, thin and long, asleep on his feet
EYE = f32((0.0080, 0.0335, 0.0122))
def head(p):
    s = mir(p); x, y, z = X3(s); px = p[..., 0]
    d = ell(p, (0, 0.0395, -0.0030), (0.0198, 0.0245, 0.0225)); d = smin(d, ell(p, (0, 0.0205, 0.0050), (0.0138, 0.0180, 0.0142)), 0.008); d = smin(d, ell(s, (0.0100, 0.0255, 0.0120), (0.0062, 0.0058, 0.0052)), 0.006)      # skull, jaw, cheekbones
    d = smin(d, chain(s, [(0.0020, 0.0385, 0.0188), (0.0085, 0.0405, 0.0172), (0.0150, 0.0375, 0.0105)], [0.0016, 0.0020, 0.0018], 0.001), 0.0036); d = smax(d, -ell(s, (0.0082, 0.0335, 0.0205), (0.0068, 0.0046, 0.0046)), 0.0028)
    d = smin(d, ell(s, EYE, (0.0062, 0.0062, 0.0062)) + 0.0006, 0.0006); lo = np.maximum(np.abs(np.linalg.norm(s - EYE, axis=-1) - 0.0064) - 0.0006, np.maximum(y - EYE[1] + 0.0022 - 0.08 * np.abs(x - EYE[0]), 0.012 - z)); d = smin(d, lo, 0.0012)      # the eye, and the lower lid
    d = smin(d, chain(p, [(0, 0.0385, 0.0180), (0, 0.0320, 0.0212), (0, 0.0248, 0.0250)], [0.0015, 0.0017, 0.0023], 0.002), 0.0024); d = smin(d, ell(s, (0.0026, 0.0238, 0.0222), (0.0020, 0.0019, 0.0024)), 0.0014); d = smax(d, -ell(s, (0.0016, 0.0222, 0.0232), (0.0010, 0.0008, 0.0016)), 0.0005)
    d = smin(d, ell(p, (0, 0.0158, 0.0150), (0.0080, 0.0066, 0.0062)), 0.004); d = smin(d, chain(s, [(0, 0.0179, 0.0208), (0.0018, 0.0184, 0.0207), (0.0066, 0.0174, 0.0170)], [0.0010, 0.0012, 0.0005], 0.0006), 0.0011); d = smin(d, chain(s, [(0, 0.0150, 0.0205), (0.0052, 0.0163, 0.0178)], [0.0014, 0.0007], 0.0008), 0.0012)
    ml = wire(p, curve([(-0.0072, 0.0176, 0.0168), (-0.0045, 0.0167, 0.0202), (0, 0.0166, 0.0222), (0.0045, 0.0167, 0.0202), (0.0072, 0.0176, 0.0168)], 5), np.full(21, 0.0005), 0.0003); d = smax(d, -ml, 0.0005)      # closed; the corners go up a little
    d = smin(d, dot(p, (0, 0.0072, 0.0155), 0.0046), 0.0042); d = smax(d, -chain(p, [(0, 0.0205, 0.0232), (0, 0.0188, 0.0226)], [0.0006, 0.0008], 0.001), 0.0010); d = smax(d, -ell(p, (0, 0.0114, 0.0215), (0.0045, 0.0012, 0.0022)), 0.002)
    d = smin(d, chain(p, [(0, 0.0160, -0.0050), (0, -0.0060, -0.0030), (0, -0.0140, -0.0010)], [0.0090, 0.0088, 0.0105], 0.002), 0.004)
    # the hair: parted, long, cut in waves
    cap_ = ell(p, (0, 0.0412, -0.0045), (0.0222, 0.0262, 0.0238)); a = np.arctan2(px, z + 0.004); el = y - 0.040; front = 0.0560 - 0.020 * (np.abs(px) / 0.018) ** 1.7; face = np.maximum(front - y, np.maximum(0.0030 - z + 0.35 * np.maximum(0, 0.030 - y), -0.012 - y)); face = np.where(y > front, -(y - front), face); wave = np.sin(np.abs(px) * 560 + 2.2 * np.sin(y * 170 + z * 60) + z * 330)
    hair = smax(cap_ - 0.0011 * wave * step(0.0, 0.004, np.abs(px)) + 0.0014 * np.exp(-(px / 0.0011) ** 2), np.minimum(front - y + 0.0, 9) * step(-0.002, 0.004, z) - 0.05 * step(0.004, -0.002, z), 0.0016); d = smin(d, hair, 0.0010)
    for i, (P, R0) in enumerate((([(0.0170, 0.0470, 0.0090), (0.0205, 0.0340, 0.0060), (0.0192, 0.0215, 0.0050), (0.0212, 0.0090, 0.0010), (0.0190, -0.0040, 0.0020)], 0.0034), ([(0.0200, 0.0440, 0.0000), (0.0222, 0.0300, -0.0020), (0.0205, 0.0160, -0.0050), (0.0226, 0.0030, -0.0070), (0.0205, -0.0090, -0.0080)], 0.0042), ([(0.0170, 0.0400, -0.0120), (0.0180, 0.0240, -0.0140), (0.0160, 0.0080, -0.0150), (0.0170, -0.0070, -0.0160)], 0.0060), ([(0.0060, 0.0400, -0.0190), (0.0070, 0.0200, -0.0190), (0.0060, -0.0080, -0.0190)], 0.0070))):
        C = curve(P, 6); r = R0 * np.interp(np.linspace(0, 1, len(C)), [0, 0.2, 0.8, 1], [0.6, 1, 0.8, 0.25]); q = wire(s, C, r, 0.002); d = smin(d, q - 0.0006 * np.sin((x - 0.7 * z) * 1500 + 3 * np.sin(y * 260 + i)) * step(0.004, 0.0, np.abs(q)), 0.0010)
    # it has split, from the crown through one eye to the jaw. It did not make him open it
    k = wire(p, curve([(-0.0040, 0.0660, 0.0080), (-0.0052, 0.0570, 0.0185), (-0.0068, 0.0480, 0.0195), (-0.0060, 0.0410, 0.0205), (-0.0078, 0.0300, 0.0178), (-0.0092, 0.0235, 0.0165), (-0.0080, 0.0150, 0.0160), (-0.0088, 0.0090, 0.0130)], 6), np.interp(np.linspace(0, 1, 43), [0, 0.15, 0.45, 0.8, 1], [0.0010, 0.0012, 0.0010, 0.0007, 0.0002]), 0.0003); d = smax(d, -k, 0.0004); return d + 0.00010 * noise(p, 700)
K.part('head', head, (-0.028, -0.024, -0.030), (0.028, 0.070, 0.029), 0.00046, 10000, shade=0.0016)
def lids(p):      # own space: the axis both eyes turn about. As they are when he sleeps
    s = mir(p); q = s - f32((EYE[0], 0, 0)); r = np.linalg.norm(q, axis=-1); x, y, z = X3(q); d = np.maximum(np.abs(r - 0.00655) - 0.00050, np.maximum(-0.0017 + 0.08 * np.abs(x) - 0.0004 - y, 0.0002 - z)); rim = np.hypot(r - 0.0068, y + 0.0017 - 0.08 * np.abs(x)) - 0.00065; rim = np.maximum(rim, 0.0010 - z); return smin(d, rim, 0.0005)
K.part('lids', lids, (-0.017, -0.005, -0.001), (0.017, 0.0085, 0.0085), 0.00030, 1100, shade=0.0010)

# ---- a hand of his, the left. Own space: 0 = the wrist, fingers -Z, the palm +X
def hand(p):
    x, y, z = X3(p); d = chain(p, [(0, 0, 0.0040), (0.0000, 0, -0.0060)], [0.0058, 0.0062], 0.002); d = smin(d, ell(p, (-0.0004, 0.0004, -0.0190), (0.0052, 0.0122, 0.0165)), 0.004); d = smin(d, ell(p, (0.0026, 0.0070, -0.0120), (0.0042, 0.0052, 0.0090)), 0.003); d = smin(d, ell(p, (0.0024, -0.0072, -0.0140), (0.0036, 0.0044, 0.0100)), 0.003); d = smax(d, -ell(p, (0.0082, -0.0008, -0.0215), (0.0062, 0.0070, 0.0110)), 0.003)
    for i, (y0, L, r) in enumerate(((0.0086, 0.0270, 0.0030), (0.0030, 0.0300, 0.0031), (-0.0028, 0.0280, 0.0030), (-0.0083, 0.0225, 0.0026))):
        k = f32((-0.0006, y0, -0.0310 + 0.0012 * abs(i - 1))); a = k + f32((-0.0022, 0.0002 * (1.5 - i), -L * 0.42)); b = a + f32((0.0022, -0.0001 * (i - 1.5), -L * 0.34)); c = b + f32((0.0030, 0, -L * 0.30)); f = chain(p, [k, a, b, c], [r * 0.98, r * 0.88, r * 0.80, r * 0.60], 0.0008)
        for m in (k, a, b): f = smin(f, dot(p, m + f32((-0.0008, 0, 0)), r * 0.90), 0.0012)
        d = smin(d, f, 0.0009); nail = ell(p, c + f32((-0.0014, 0, 0.0004)), (0.0012, r * 0.55, 0.0024)); d = smin(d, nail, 0.0003); d = smin(d, chain(p, [f32((-0.0046, y0 * 0.35, -0.0080)), k + f32((-0.0030, 0, 0))], [0.0007, 0.0009], 0.001), 0.0014)
    d = smin(d, chain(p, [(0.0024, 0.0072, -0.0070), (0.0038, 0.0128, -0.0180), (0.0052, 0.0150, -0.0290), (0.0076, 0.0152, -0.0375)], [0.0046, 0.0036, 0.0031, 0.0022], 0.0012), 0.0016)      # the thumb lies along the top and shuts it
    for P in ([(-0.0052, 0.004, -0.010), (-0.0056, 0.0050, -0.022), (-0.0040, 0.0066, -0.034)], [(-0.0050, -0.006, -0.012), (-0.0054, -0.0050, -0.024)]): d = smax(d, -split(p, P, 0.0011, 0), 0.0005)
    return d + 0.00016 * noise(p, 420) + 0.00010 * noise(p, 980, 1)
K.part('hand', hand, (-0.012, -0.016, -0.070), (0.013, 0.021, 0.012), 0.00046, 4000, shade=0.0016)
def coal(p): return ell(p, (0, 0, 0), (0.0031, 0.0080, 0.0130)) + 0.0011 * noise(p, 620) + 0.0008 * noise(p, 1200, 2)
K.part('coal', coal, (-0.007, -0.012, -0.017), (0.007, 0.012, 0.017), 0.0006, 700, shade=0.0014)

if __name__ == '__main__': K.fields(2)
for n in K.P: K.mesh(n)
K.write(out + '/saint.glb')
