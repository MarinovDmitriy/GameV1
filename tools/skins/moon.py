# The first Condemned of The Unburied (src/combat/vmMoon.js): seven shards of black glass, a dead hand that holds an eclipse, a broken crescent.
#   python -I moon.py outdir [preview]
# Game space: tip -Z, the flat of the blade +-Y, 1 unit = guard to tip. One mesh a part; vertex colour: R = shade in the hollows, G = dirt, B = bare ridge.
import sys, numpy as np, bpy
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
args = sys.argv[1:]; out = args[0]; preview = 'preview' in args; rng = np.random.default_rng(11)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = p - np.array(c, np.float32); r = np.array(r, np.float32); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def ball(p, c, r): return np.linalg.norm(p - np.array(c, np.float32), axis=-1) - r
nrm = lambda v: np.array(v, float) / np.linalg.norm(v)
def noise(p, f, s=0.0): return np.sin(p[..., 0] * f + 1.3 + s + 1.7 * np.sin(p[..., 1] * f * 0.61 + s)) * np.sin(p[..., 1] * f * 1.13 + 2.1 + s + 1.3 * np.sin(p[..., 2] * f * 0.53)) * np.sin(p[..., 2] * f * 0.93 + 0.7 + s)

# ---- bone: a waist, a flared base with a cup in it, a head with two knuckles and the groove between them -------------------------------------
def bone(p, a, b, r, side, waist=0.56, base=1.12, head=1.0, tip=False, bow=0.0):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d = d / L; s = nrm(np.array(side, float) - d * np.dot(side, d)); n = np.cross(d, s); q = p - a.astype(np.float32); t = (q @ d) / L; x = q @ s; y = q @ n - bow * L * np.sin(np.pi * np.clip(t, 0, 1)); c = np.clip(t, 0, 1)
    if tip:   # the last one: narrow, flattened, ends in a rough point
        R = r * np.interp(c, [0, 0.12, 0.35, 0.62, 0.84, 1], [base, 0.92, 0.60, 0.44, 0.42, 0.10]); f = np.sqrt(x * x + (y * 1.18) ** 2 + (np.clip(np.abs(t - 0.5) - 0.5, 0, None) * L) ** 2) - R; f = smax(f, -ball(p, a - d * r * 0.95, r * 1.02), r * 0.25); return f * 0.8
    R = r * np.interp(c, [0, 0.10, 0.28, 0.52, 0.74, 0.90, 1], [0.92 * base, 0.90 * base, 0.64, waist, 0.60, 0.74, 0.70]); f = np.sqrt(x * x + (y * 1.10) ** 2 + (np.clip(np.abs(t - 0.5) - 0.5, 0, None) * L) ** 2) - R
    for k in ((-1, 1) if head > 0 else ()): f = smin(f, ell(np.stack([x - k * r * 0.50, y, (t - 0.955) * L], -1), (0, 0, 0), (r * 0.46 * head, r * 0.80 * head, r * 0.72 * head)), r * 0.28)
    f = smax(f, -np.sqrt((x / 0.20) ** 2 + 0 * y + (((t - 1) * L - r * 0.62) / 0.55) ** 2) + r * 0.62, r * 0.16) if head > 0 else f      # the groove
    f = smax(f, -ball(p, a - d * r * 0.98, r * 1.06), r * 0.22); f = smin(f, ell(np.stack([x, y + r * 0.55, (t - 0.16) * L], -1), (0, 0, 0), (r * 0.34, r * 0.34, L * 0.13)), r * 0.35)
    return f * 0.85
AZ = {'thumb': -128, 'point': -52, 'middle': -14, 'ring': 25, 'pink': 62}
def at(az, r, z, off=0.0): w = np.radians(az + off); return np.array((np.sin(w) * r, np.cos(w) * r, z))
F = {   # joints: root in the wrist, knuckle, middle joint, last joint, point
    'point':  [at(-60, 0.020, 0.104), at(-52, 0.060, 0.026), at(-50, 0.098, -0.040), at(-47, 0.092, -0.096), at(-44, 0.060, -0.134)],
    'middle': [at(-20, 0.018, 0.106), at(-14, 0.064, 0.020), at(-13, 0.104, -0.052), at(-11, 0.096, -0.112), at(-9, 0.061, -0.150)],
    'ring':   [at(30, 0.018, 0.106), at(25, 0.061, 0.024), at(24, 0.099, -0.044), at(22, 0.092, -0.101), at(20, 0.060, -0.139)],
    'pink':   [at(68, 0.021, 0.102), at(62, 0.056, 0.033), at(63, 0.086, -0.021), at(62, 0.084, -0.066), at(60, 0.060, -0.098)],
    'thumb':  [at(-125, 0.024, 0.092), at(-128, 0.066, 0.034), at(-130, 0.094, -0.034), at(-132, 0.074, -0.092)] }
RAD = {'point': 0.0125, 'middle': 0.0130, 'ring': 0.0122, 'pink': 0.0108, 'thumb': 0.0142}
across = lambda k: np.array((np.cos(np.radians(AZ[k])), -np.sin(np.radians(AZ[k])), 0))
def wear(p, d, s, amp=1.0): return d + amp * (0.00055 * noise(p, 210, s) + 0.00035 * noise(p, 470, s + 2) + 0.0008 * noise(p, 90, s + 4))
PARTS = {}   # name: (function, lo, hi, step, triangles, kind, pivot)
def part(name, f, pts, pad, h, tris, kind, pivot=(0, 0, 0)): P = np.array(pts, float); PARTS[name] = (f, P.min(0) - pad, P.max(0) + pad, h, tris, kind, np.array(pivot, float))
for i, (k, J) in enumerate(F.items()):
    r, sd = RAD[k], across(k); n = len(J) - 2
    for j in range(1, len(J) - 1):
        a, b = J[j], J[j + 1]; u = nrm(b - a); g = r * 0.30; ra = r * (1.0 - 0.13 * (j - 1)); last = j == len(J) - 2
        part(f'{k}{j}', (lambda p, a=a + u * g, b=b - u * (0 if last else g), ra=ra, sd=sd, last=last, i=i, j=j: wear(p, bone(p, a, b, ra, sd, tip=last, bow=0 if last else -0.035), i * 3 + j)), [a, b], 0.022, 0.0010, 620 if not last else 520, 'bone', a)
def wrist(p):
    d = np.full(p.shape[:-1], 9.0, np.float32)
    for i, (k, J) in enumerate(F.items()): u = nrm(J[1] - J[0]); d = np.minimum(d, bone(p, J[0] + u * 0.004, J[1] - u * 0.004, RAD[k] * 1.06, across(k), base=1.05, bow=-0.03))
    st = np.full(p.shape[:-1], 9.0, np.float32); q = p + 0.0022 * np.stack([noise(p, 95, 1), noise(p, 105, 2), noise(p, 88, 3)], -1).astype(np.float32)
    for i, (c, r, w) in enumerate((((-0.020, 0.006, 0.108), (0.0125, 0.0125, 0.0120), (0.5, 0.3, 1)), ((0.000, 0.010, 0.111), (0.0125, 0.0120, 0.0140), (-0.2, 0.4, 1)), ((0.020, 0.004, 0.107), (0.0120, 0.0130, 0.0115), (-0.7, 0.2, 1)), ((-0.017, -0.002, 0.125), (0.0150, 0.0125, 0.0105), (0.4, -0.3, 1)), ((0.007, 0.001, 0.127), (0.0125, 0.0135, 0.0110), (0.1, 0.5, 1)), ((0.024, -0.005, 0.122), (0.0095, 0.0115, 0.0100), (-0.6, 0.1, 1)), ((-0.003, -0.012, 0.112), (0.0140, 0.0085, 0.0120), (0.3, -0.8, 0.5)))):   # the small stones of the wrist: worn cubes, not beads
        a = nrm(w); b = nrm(np.cross(a, (0.3, 1, 0.2))); e = np.cross(a, b); L = np.stack([np.abs((q - np.array(c, np.float32)) @ v) for v in (b, e, a)], -1) / np.array((r[0], r[1], r[2])); k = (L ** 3.4).sum(-1) ** (1 / 3.4); st = smax(np.minimum(st, 9), -((k - 1.09) * 0.0118), 0.0008) if i else st; st = np.minimum(st, (k - 1) * 0.0115)
    d = np.minimum(d, st)
    return wear(p, d, 1.0)
part('wrist', wrist, [(-0.05, -0.05, 0.02), (0.055, 0.06, 0.14)], 0.02, 0.00125, 4200, 'bone')
def forearm(p):
    def shaft(A, R, s, flat=1.0):   # a long bone through its own points, every place with its own thickness
        d = np.full(p.shape[:-1], 9.0, np.float32); A = np.array(A, float)
        for i in range(len(A) - 1): a, b = A[i], A[i + 1]; e = b - a; h = np.clip(((p - a.astype(np.float32)) @ e) / (e @ e), 0, 1); q = p - a.astype(np.float32) - h[..., None] * e.astype(np.float32); k = h * h * (3 - 2 * h); d = smin(d, np.sqrt((q[..., 0] / (1 + (s[i] + (s[i + 1] - s[i]) * k))) ** 2 + q[..., 1] ** 2 + q[..., 2] ** 2) - (R[i] + (R[i + 1] - R[i]) * k), 0.004)
        return d
    a = shaft([(-0.012, 0.000, 0.146), (-0.013, 0.001, 0.160), (-0.017, 0.004, 0.195), (-0.022, 0.007, 0.270), (-0.018, 0.005, 0.345), (-0.013, 0.003, 0.408)], [0.0125, 0.0120, 0.0078, 0.0072, 0.0080, 0.0085], [0.55, 0.45, 0.10, 0.0, 0.0, 0.0]); a = smax(a, -ell(p, (-0.012, 0.002, 0.130), (0.019, 0.011, 0.0125)), 0.002)
    a = smin(a, ell(p, (-0.031, 0.000, 0.139), (0.0060, 0.0070, 0.0110)), 0.006)      # the spur beside the thumb
    b = shaft([(0.020, -0.002, 0.143), (0.0195, -0.002, 0.156), (0.018, -0.004, 0.200), (0.015, -0.007, 0.290), (0.011, -0.008, 0.375), (0.009, -0.007, 0.425)], [0.0090, 0.0078, 0.0062, 0.0072, 0.0098, 0.0150], [0.0, 0.0, 0.0, 0.05, 0.1, 0.25]); b = smin(b, ell(p, (0.0265, -0.006, 0.139), (0.0038, 0.0045, 0.0095)), 0.005)
    b = smin(b, ell(p, (0.009, -0.013, 0.436), (0.0170, 0.0135, 0.0190)), 0.010); b = smax(b, -ball(p, (0.006, 0.017, 0.428), 0.0190), 0.003)      # the elbow, its notch
    d = np.minimum(a, b); cut = p[..., 2] - (0.398 + 0.010 * np.sin(p[..., 0] * 420) + 0.008 * np.sin(p[..., 1] * 510 + 1)); a = smax(a, cut, 0.001); a = smax(a, -np.hypot(p[..., 0] + 0.0135, p[..., 1] - 0.003) + 0.0040 - 0.9 * np.clip(0.36 - p[..., 2], 0, 1), 0.001); d = np.minimum(a, b)      # one of the two is broken off, and hollow
    g = np.abs(np.sin(np.arctan2(p[..., 1], p[..., 0] - np.where(p[..., 0] < 0, -0.017, 0.015)) * 5 + 6 * np.sin(p[..., 2] * 21))); return wear(p, d + 0.0005 * (1 - np.clip(g / 0.18, 0, 1)), 2.0, 1.1)
part('forearm', forearm, [(-0.040, -0.026, 0.128), (0.034, 0.024, 0.458)], 0.006, 0.0013, 3600, 'bone')

# ---- the crescent: hammered dark silver, a chipped horn -----------------------------------------------------------------------------
CZ = -0.045      # the eclipse
CC = -0.002      # the middle of the crescent: further back, so its spine lies under the wrist and nothing goes through anything
BOW = 0.0445
def sag(x): return BOW * np.exp(-((x - 0.002) / 0.060) ** 2)
CR = []; q_ = np.random.default_rng(4)
for _ in range(90): a_ = q_.uniform(-2.2, 2.2); r_ = q_.uniform(0.118, 0.176); CR.append((np.array((np.sin(a_) * r_, q_.choice((-1, 1)), CC + np.cos(a_) * r_)), q_.choice([0.0035, 0.005, 0.008, 0.012], p=[0.45, 0.3, 0.17, 0.08])))
def crescent(p, lost=False):
    x, y, z = p[..., 0], p[..., 1] + sag(p[..., 0]), p[..., 2] - CC; ro = np.hypot(x, z); ri = np.hypot(x * 1.02, z + 0.056); th = 0.0135 * np.clip((z + 0.20) / 0.30, 0.12, 1)
    o, i = ro - 0.176, 0.152 - ri; e = np.maximum(o, i); inset = np.clip(-e, 0, 0.03); top = 0.0022 + th * np.sqrt(1 - (1 - np.clip(inset / 0.013, 0, 1)) ** 2); prof = np.abs(y) - top
    for c, r in CR:   # the face of the moon: bowls with a lip
        k = np.hypot(p[..., 0] - c[0], p[..., 2] - c[2]) / r; s_ = np.sign(y) == c[1]; prof = prof + s_ * r * (0.20 * np.clip(1 - k * k, 0, 1) - 0.055 * np.exp(-((k - 1.08) / 0.16) ** 2))
    d = smax(e, prof * 0.8, 0.0025); n = nrm((0.50, 0.15, -0.85)); f = (p - np.array((0.150, 0, CC - 0.053), np.float32)) @ n.astype(np.float32) + 0.0035 * np.sin(x * 190 + y * 160) + 0.0018 * np.sin(x * 430 - y * 300)
    if not lost:   # the shackle: a hammered band shut round the two bones, forged into the spine of the crescent
        a = np.arctan2((p[..., 1] + 0.004) / 0.0335, (p[..., 0] - 0.002) / 0.0450); rr = np.hypot((p[..., 0] - 0.002) / 0.0450, (p[..., 1] + 0.004) / 0.0335); g = (rr - 1) * 0.036; w_ = 0.0105 + 0.0025 * np.sin(a * 3 + 1); zz = p[..., 2] - 0.153 - 0.003 * np.sin(a * 2)
        ring = np.maximum(np.abs(g) - 0.0032 - 0.0011 * (np.abs(np.abs(zz) - w_ + 0.002) < 0.0022), np.abs(zz) - w_); ring = np.minimum(ring, np.linalg.norm(np.stack([p[..., 0] - 0.002, p[..., 1] - 0.0305, zz], -1), axis=-1) - 0.0062); d = smin(d * 0.85, ring, 0.004)
    return (smax(d, 0.0016 - f, 0.0005) if lost else smax(d, f + 0.0016, 0.0005)) + 0.00035 * noise(p, 120, 3) + 0.0002 * noise(p, 330, 5)
part('crescent', crescent, [(-0.178, -0.064, -0.172), (0.178, 0.038, 0.177)], 0.005, 0.0014, 7000, 'silver')
part('horn', lambda p: crescent(p, True), [(0.10, -0.022, -0.172), (0.178, 0.016, -0.032)], 0.004, 0.0011, 1000, 'silver', (0.145, 0, -0.097))

# ---- the blade: seven long splinters of obsidian, side by side like feathers, every one ground to a point at both ends -------------------
#        root z, point z, middle x at the root and at the point, half width, half thickness
SP = [(-0.150, -0.462, 0.020, -0.012, 0.0375, 0.0150), (-0.205, -0.560, -0.030, -0.046, 0.0310, 0.0140), (-0.330, -0.690, 0.030, 0.047, 0.0310, 0.0140), (-0.440, -0.800, -0.024, -0.037, 0.0290, 0.0130), (-0.575, -0.925, 0.023, 0.033, 0.0270, 0.0125), (-0.690, -1.020, -0.017, -0.021, 0.0235, 0.0115), (-0.800, -1.205, 0.010, 0.000, 0.0205, 0.0110)]
def shard(i):
    z0, z1, x0, x1, W, T = SP[i]; L = z0 - z1; g = np.random.default_rng(40 + i); sg = 1 if x0 > 0 else -1
    mid = lambda u: x0 + (x1 - x0) * u + sg * 0.010 * (np.clip(u, 0, 1) - 0.45) ** 2 * 4 * (0.3 if i in (0, 6) else 1)
    half = lambda u: W * np.interp(u, [0, 0.07, 0.17, 0.30, 0.48, 0.66, 0.82, 0.93, 1], [0.0, 0.42, 0.84, 1.0, 0.86, 0.62, 0.36, 0.15, 0.0])
    thick = lambda u: T * np.interp(u, [0, 0.12, 0.30, 0.6, 0.85, 1], [0.05, 0.75, 1.0, 0.82, 0.42, 0.03])
    FL = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            u = g.uniform(0.02, 0.06)
            while u < 0.93:   # flakes struck off along both edges: a row of shallow bowls, and between them the edge is left in teeth
                w, h = half(u), thick(u); R = g.uniform(0.016, 0.030) * (0.45 + 0.55 * w / W); deep = g.uniform(0.0016, 0.0040) * (0.4 + 0.6 * h / T); z = z0 - L * u; lean = g.uniform(0.004, 0.034); over = g.uniform(-0.15, 0.35); cx = mid(u); n = nrm((sx * h, sy * w, 0))
                FL.append((np.array((cx + sx * w * 1.25, sy * -0.25 * h, z + lean)) + n * (R - deep), np.array((cx - sx * w * over, sy * h * (1 + over * 0.4), z - lean)) + n * (R - deep * 0.5), R)); u += R * g.uniform(0.85, 1.25) / L
    def f(p):
        u = (z0 - p[..., 2]) / L; c = np.clip(u, 0, 1); w = half(c) + 2e-4; h = thick(c) + 2e-4; x = np.abs(p[..., 0] - mid(c)); d = (x / w + np.abs(p[..., 1]) / h - 1) / np.sqrt(1 / w ** 2 + 1 / h ** 2); d = np.maximum(d, np.maximum(-u, u - 1) * L)
        for A, B, R in FL: e = (B - A).astype(np.float32); q = p - A.astype(np.float32); t = np.clip((q @ e) / (e @ e), 0, 1); d = np.maximum(d, R - np.linalg.norm(q - t[..., None] * e, axis=-1) + 0.00018 * np.sin(t * 50))
        return d
    k = 0.36; return f, z0, z1, (float(mid(k)), 0, z0 - L * k)
for i in range(7):
    f, z0, z1, pv = shard(i); xs = [pv[0] - SP[i][4], pv[0] + SP[i][4], SP[i][2] - 0.02, SP[i][2] + 0.02, SP[i][3] - 0.02, SP[i][3] + 0.02]; part(f'shard{i}', f, [(min(xs), -SP[i][5], z1), (max(xs), SP[i][5], z0)], 0.004, 0.00115, 1900, 'glass', pv)
def core(p): return ball(p, (0, 0.001, CZ - 0.004), 0.0585) + 0.0005 * noise(p, 130, 9)
part('moon', core, [(-0.06, -0.06, CZ - 0.064), (0.06, 0.062, CZ + 0.056)], 0.006, 0.0026, 1500, 'moon', (0, 0.001, CZ - 0.004))

if 'check' in args:
    f, lo, hi, *_ = PARTS['crescent']; G = np.stack(np.meshgrid(*[np.arange(lo[k], hi[k], 0.0018, dtype=np.float32) for k in range(3)], indexing='ij'), -1); c = f(G)
    for n, q in PARTS.items():
        if n not in ('crescent',): d = q[0](G); m = (c < 0) & (d < 0); print('CHECK', n, int(m.sum()), 'deepest %.1f mm' % (float(-(np.maximum(c, d)).min()) * 1000 if m.any() else 0), 'gap %.1f mm' % (float((np.maximum(c, 0) + np.maximum(d, 0)).min()) * 1000), flush=True)
    sys.exit()
# ---- build ---------------------------------------------------------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; made = []
only = [a[5:] for a in args if a.startswith('only=')]
for name, (f, lo, hi, H, tris, kind, piv) in PARTS.items():
    if only and not any(name.startswith(o) for o in only[0].split(',')): continue
    ax = [np.arange(lo[k], hi[k] + H, H, dtype=np.float32) for k in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(G).astype(np.float32); V, T, _, _ = marching_cubes(D, 0, spacing=(H,) * 3)
    # shade: what lies deeper than its neighbourhood is dark and dirty, what stands out is worn bare
    cav = gaussian_filter(D, 0.0045 / H) - D; fine = gaussian_filter(D, 0.0018 / H) - D; ix = tuple(np.clip(np.round(V / H).astype(int), 0, np.array(D.shape) - 1).T); cv, fn = cav[ix], fine[ix]; base = np.median(cv); hollow = np.clip(0.5 - (cv - base) / 0.0016 * -0.5, 0, 1); ridge = np.clip((fn - np.median(fn)) / 0.0005, -1, 1)
    V = V + lo
    if kind in ('glass', 'silver'):
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; _, lb = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(V),) * 2), directed=False); T = T[lb[T[:, 0]] == np.bincount(lb).argmax()]
    me = bpy.data.meshes.new(name); me.from_pydata((V - piv).tolist(), [], T.tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.stack([1 - 0.85 * np.clip(hollow * 1.0, 0, 1), np.clip(0.5 - 0.5 * ridge, 0, 1), np.clip(0.5 + 0.5 * ridge, 0, 1), np.ones(len(V))], 1).astype(np.float32).ravel()); me.color_attributes.active_color = a
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    bm = __import__('bmesh').new(); bm.from_mesh(me); __import__('bmesh').ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth_by_angle(angle=np.radians(20 if kind == 'glass' else 48 if kind == 'silver' else 180)) if kind != 'bone' else bpy.ops.object.shade_smooth()
    o.location = piv.tolist(); me.materials.append(bpy.data.materials.get(kind) or bpy.data.materials.new(kind)); made.append(o); print('N', name, len(o.data.polygons), [round(x, 3) for x in o.dimensions], flush=True)
bpy.context.view_layer.update()
if not only: bpy.ops.export_scene.gltf(filepath=out + '/moon.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=False, export_materials='EXPORT')
if preview:
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.11, 0.14, 1); sc.view_settings.view_transform = 'Standard'
    def mat(n, col, m, r):
        M = bpy.data.materials.get(n)
        if not M: return
        M.use_nodes = True; B = M.node_tree.nodes['Principled BSDF']; B.inputs['Metallic'].default_value = m; B.inputs['Roughness'].default_value = r; c = M.node_tree.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; s = M.node_tree.nodes.new('ShaderNodeSeparateColor'); M.node_tree.links.new(c.outputs[0], s.inputs[0]); x = M.node_tree.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = (*[v * 0.12 for v in col], 1); x.inputs[7].default_value = (*col, 1); M.node_tree.links.new(s.outputs[0], x.inputs[0]); M.node_tree.links.new(x.outputs[2], B.inputs['Base Color'])
    mat('bone', (0.50, 0.42, 0.30), 0, 0.55); mat('glass', (0.02, 0.022, 0.03), 0, 0.08); mat('silver', (0.25, 0.26, 0.30), 1, 0.35); mat('moon', (0.004, 0.004, 0.005), 0, 0.7)
    for loc, e, col, sz in (((0.8, 1.4, 0.4), 22, (1, 0.95, 0.88), 0.5), ((-1.2, 0.3, -0.9), 30, (0.6, 0.7, 1), 0.7), ((0.2, -1.4, -0.4), 8, (0.8, 0.8, 1), 0.8)):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.color = col; L.size = sz; q = bpy.data.objects.new('l', L); q.location = loc; from_ = __import__('mathutils').Vector(loc); q.rotation_euler = (__import__('mathutils').Vector((0, 0, -0.3)) - from_).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    from mathutils import Vector
    want = [a[5:] for a in args if a.startswith('shot=')]
    def shot(n, eye, to, fov, res, up='Y'):
        if want and n not in want[0].split(','): return
        c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); q = bpy.data.objects.new('c', c); q.location = eye; z = (Vector(eye) - Vector(to)).normalized(); xv = Vector((0, 0, 1) if up == 'Z' else (1, 0, 0) if up == 'X' else (0, 1, 0)).cross(z).normalized(); y = z.cross(xv); import mathutils; q.rotation_euler = mathutils.Matrix((xv, y, z)).transposed().to_euler(); sc.collection.objects.link(q); sc.camera = q; c.clip_start = 0.01; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{out}/{n}.png'; bpy.ops.render.render(write_still=True)
    shot('whole', (0, 2.2, -0.32), (0, 0, -0.32), 42, (1300, 420), 'X'); shot('hand_top', (-0.12, 0.62, 0.10), (0, 0, 0.02), 32, (900, 700), 'X'); shot('hand_low', (-0.25, -0.55, 0.05), (0, 0, 0.02), 32, (900, 700), 'X'); shot('hand_side', (-0.62, 0.22, -0.05), (0, 0, 0.0), 32, (900, 700), 'Y'); shot('blade', (0.25, 0.75, -0.62), (0, 0, -0.60), 38, (1300, 700), 'X')
