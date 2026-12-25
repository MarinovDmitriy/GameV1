# The butcher's table of the hall (src/ui/caskets.js, shambles): one set, carved out of distance fields, painted by position, lit once by a lamp that stands to the left.
#   python -I shambles.py outdir [geo] [paint] [light] [pack] [only=part,part]      no stage named: all of them. Everything in between lies in outdir, so a coat of paint costs a minute
# Metres, y up, the reader stands at +z. Parts: blockL blockR (the split is torn, not sawn), table (legs, apron, shelf), wire, bucket, cloth, trade (rings, nails, tags, thimble), cleaver (own space: edge at y 0, handle along +x).
# Out: shambles.glb (positions and uv only), shambles_a colour, shambles_n normal in object space, shambles_m roughness/metal/wet, shambles_l light: r = block open and cleaver gone, g = all in place, b = the dark room; shambles_f the floor under it.
import sys, os, time, numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
args = sys.argv[1:]; out = args[0]; only = next((a[5:].split(',') for a in args if a.startswith('only=')), None); st = [a for a in args[1:] if '=' not in a] or ['geo', 'paint', 'light', 'pack']; os.makedirs(out, exist_ok=True); t0 = time.time()
say = lambda *a: print(f'{time.time() - t0:5.0f}s', *a, flush=True)
W, D, Y, H = 1.36, 0.74, 0.46, 0.27; F4 = np.float32
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
_T = np.random.default_rng(3).random((48, 48, 48)).astype(F4)
def vn(p, f, s=0):   # value noise, 0..1
    q = p * np.array(f if np.ndim(f) else (f,) * 3, F4) + np.array((s * 7.31, s * 3.77, s * 5.13), F4); i = np.floor(q); t = q - i; q = i + t * t * (3 - 2 * t); return map_coordinates(_T, [np.mod(q[..., k], 48) for k in range(3)], order=1, mode='grid-wrap')
def fbm(p, f, s=0, o=3):
    f = np.array(f if np.ndim(f) else (f,) * 3, F4); a = w = 0; k = 1.0
    for i in range(o): a = a + k * vn(p, f * 2.03 ** i, s + i * 1.7); w += k; k *= 0.5
    return a / w
def curve(P, n=8):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def wire(p, C, R, k=0.0006, pad=0.02):
    R = np.broadcast_to(np.asarray(R, float), (len(C),)); d = np.full(p.shape[:-1], 9.0, F4)
    for i in range(len(C) - 1):
        a, b = np.array(C[i], F4), np.array(C[i + 1], F4); m = ((p > np.minimum(a, b) - pad) & (p < np.maximum(a, b) + pad)).all(-1)
        if not m.any(): continue
        q = p[m]; e = b - a; h = np.clip(((q - a) @ e) / (e @ e + 1e-12), 0, 1); d[m] = smin(d[m], np.linalg.norm(q - a - h[..., None] * e, axis=-1) - (R[i] + (R[i + 1] - R[i]) * h), k)
    return d
def rbox(q, h, r): a = np.abs(q) - np.array(h, F4) + r; return np.linalg.norm(np.maximum(a, 0), axis=-1) + np.minimum(a.max(-1), 0) - r
def poly(x, y, V):
    V = np.array(V, float); d = np.full(x.shape, 9.0); s = np.ones(x.shape)
    for i in range(len(V)):
        a, b = V[i], V[i - 1]; e = b - a; wx, wy = x - a[0], y - a[1]; t = np.clip((wx * e[0] + wy * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(wx - t * e[0], wy - t * e[1])); c1, c2, c3 = y >= a[1], y < b[1], e[0] * wy > e[1] * wx; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return d * s

# ---- maps: the top as the work has left it, and what ran down the front and the right end
MM = 0.001; gx, gz = np.arange(-0.74, 0.74, MM), np.arange(-0.42, 0.42, MM); GX, GZ = np.meshgrid(gx, gz, indexing='ij'); GP = np.stack([GX, 0 * GX, GZ], -1).astype(F4)
def lines(R, n, a0, a1, L0, L1, w0, w1, cx=-0.04, cz=0.08, sx=0.26, sz=0.17):   # cuts of a knife: (depth, wound)
    G = np.zeros(GX.shape, F4)
    for i in range(n):
        x, z = R.normal(cx, sx), R.normal(cz, sz); a = R.normal(a0, a1); l = np.exp(R.uniform(np.log(L0), np.log(L1))) / 2; w = np.exp(R.uniform(np.log(w0), np.log(w1))); dep = R.uniform(0.3, 1) ** 1.6; bow = R.normal(0, 0.05)
        i0, i1 = np.clip([(x - l - 0.02 + 0.74) / MM, (x + l + 0.02 + 0.74) / MM], 0, len(gx)).astype(int); j0, j1 = np.clip([(z - l - 0.02 + 0.42) / MM, (z + l + 0.02 + 0.42) / MM], 0, len(gz)).astype(int)
        if i1 <= i0 or j1 <= j0: continue
        X, Z = GX[i0:i1, j0:j1] - x, GZ[i0:i1, j0:j1] - z; u = X * np.cos(a) + Z * np.sin(a); v = -X * np.sin(a) + Z * np.cos(a) - bow * (u * u / l); k = np.clip(1 - np.abs(v) / (w * np.sqrt(np.clip(1 - (u / l) ** 2, 1e-4, 1))), 0, 1) * (np.abs(u) < l) * dep; G[i0:i1, j0:j1] = np.maximum(G[i0:i1, j0:j1], k)
    return G
R = np.random.default_rng(12); CUT = np.maximum(lines(R, 300, 1.45, 0.38, 0.05, 0.34, 0.0010, 0.0021), 0.8 * lines(R, 90, 0.1, 0.3, 0.04, 0.2, 0.0009, 0.0016)); CHOP = lines(R, 34, 1.3, 0.45, 0.07, 0.17, 0.0028, 0.0055, sx=0.17, sz=0.12)   # the knife; the cleaver
HOL = 0.088 * np.exp(-((GX + 0.06) / 0.36) ** 2 - ((GZ - 0.12) / 0.25) ** 2) * (0.75 + 0.5 * vn(GP, 5, 2)) + 0.052 * np.exp(-((GX + 0.07) / 0.25) ** 2) * sst(0.06, 0.37, GZ) + 0.022 * np.exp(-((GX - 0.40) / 0.15) ** 2 - ((GZ - 0.2) / 0.2) ** 2) + 0.010 * (fbm(GP, 9, 4) - 0.5)
TOP = H + 0.012 - 0.030 * (GZ + 0.37) / 0.74 - HOL - 0.0060 * CHOP - 0.0032 * CUT
def at(M, a, b, a0, b0): return map_coordinates(M, [(a - a0) / MM, (b - b0) / MM], order=1, mode='nearest')
topm = lambda M, p: at(M, p[..., 0], p[..., 2], -0.74, -0.42)
U0, V0 = -0.76, 0.0
def runs(seed, n, spots, floor=0.0):   # blood that ran: (thickness, how fresh)
    r = np.random.default_rng(seed); u = np.arange(U0, 0.76, MM); v = np.arange(V0, 0.80, MM); T = np.zeros((len(u), len(v)), F4)
    for i in range(n):
        c, s = spots[r.integers(len(spots))]; x = r.normal(c, s); y = Y + H + 0.03; w = np.exp(r.uniform(np.log(0.0011), np.log(0.0062))); L = np.clip(r.exponential(0.16) * (0.5 + w / 0.003), 0.04, 0.72); end = y - L; dx = r.normal(0, 0.05); ph = r.uniform(0, 9); lean = r.normal(0, 0.05)
        while y > max(end, floor):
            f = (y - end) / L; dx += r.normal(0, 0.05) - dx * 0.10; x += MM * (dx + lean); ww = w * (0.55 + 0.55 * f + 0.45 * np.exp(-((y - end) / 0.011) ** 2) + 0.18 * np.sin(y * 90 + ph)); i0, i1 = int((x - ww * 1.6 - U0) / MM), int((x + ww * 1.6 - U0) / MM) + 2; j = int(y / MM)
            if 0 < i0 and i1 < len(u) and j < len(v): T[i0:i1, j] = np.maximum(T[i0:i1, j], np.clip(1.25 - np.abs(u[i0:i1] - x) / ww, 0, 1))
            y -= MM
    return gaussian_filter(T, 0.7)
RUNF = runs(5, 62, [(-0.16, 0.05), (-0.03, 0.03), (0.02, 0.012), (-0.27, 0.05), (0.12, 0.06), (0.40, 0.05), (-0.5, 0.08), (0.3, 0.2)]); RUNS = runs(8, 22, [(0.16, 0.05), (0.02, 0.05), (-0.2, 0.1), (0.28, 0.03)])
runf = lambda p: at(RUNF, p[..., 0], p[..., 1], U0, V0); runr = lambda p: at(RUNS, p[..., 2], p[..., 1], U0, V0)

# ---- the block: thick staves of end grain, glued once, pegged later, worked hollow
XF, XB = np.array([-0.52, -0.31, -0.13, 0.115, 0.29, 0.50]), np.array([-0.45, -0.22, 0.06, 0.24, 0.42]); ZM = -0.03
def stave(p):   # its number, how far it stands out, distance to the nearest joint
    x = p[..., 0] + 0.006 * (vn(p, (2, 5, 2), 8) - 0.5); f = p[..., 2] > ZM; i = np.where(f, np.searchsorted(XF, x), 20 + np.searchsorted(XB, x)); dj = np.minimum(np.where(f, np.abs(x[..., None] - XF).min(-1), np.abs(x[..., None] - XB).min(-1)), np.abs(p[..., 2] - ZM)); return i, dj
SR = np.random.default_rng(31).random((40, 6)); CK = [(-0.415, 0.0, 0.17, 0.0036), (-0.262, 0.11, 0.30, 0.0046), (0.200, 0.04, 0.30, 0.0062), (0.395, 0.0, 0.13, 0.0036), (0.612, 0.14, 0.30, 0.0034)]
JT = lambda p, i: 0.12 + 0.88 * sst(0.45, 0.75, vn(np.stack([0.0 * p[..., 1] + (i % 40) * 0.37, p[..., 1] * 7, 0 * p[..., 1]], -1).astype(F4), 1.0, 9))   # a joint is open here and tight there
R = np.random.default_rng(44); CHIP = []
for i in range(36):
    s = R.random(); x, z = (R.uniform(-0.68, 0.68), D / 2) if s < 0.6 else (W / 2 * (1 if s < 0.86 else -1), R.uniform(-0.36, 0.36)); up = R.random() < 0.74; q = R.uniform(0.008, 0.024) * (1.5 if R.random() < 0.15 else 1); CHIP.append((x, Y + (H - 0.012 if up else 0.0), z, q * R.uniform(0.7, 1.7) if s < 0.6 else q * 0.7, q * R.uniform(1.0, 2.6), q * R.uniform(0.7, 1.7) if s >= 0.6 else q * 0.7, up))
def block(p, fine=True):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; i, dj = stave(p); o = 0.0065 * (SR[i % 40, 0] - 0.5) + 0.008 * (vn(p, (3, 2, 3), 1) - 0.5) + 0.0022 * (fbm(p, (90, 7, 90), 3, 2) - 0.5) * 2 - 0.0042 * np.exp(-(dj / 0.0022) ** 2) * JT(p, i) - 0.004 * sst(Y + 0.16, Y, y)
    r = 0.030 + 0.03 * vn(p, 4, 5); a, b = np.abs(x) - W / 2 + r, np.abs(z) - D / 2 + r; d = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r - o; top = topm(TOP, p)
    for u0, y0, y1, w in CK: u = u0 + 0.010 * (vn(np.stack([0 * y, y, 0 * y], -1), 16, u0 * 40) - 0.5) + 0.003 * (vn(np.stack([0 * y, y, 0 * y], -1), 70, u0 * 40) - 0.5); g = w * np.clip(np.minimum(y - Y - y0, Y + y1 - y) / 0.09, 0, 1) - np.abs(x - u); d = smax(d, np.minimum(g, z - D / 2 + 0.045), 0.0012)
    d = smax(d, y - Y - top, 0.010 + 0.022 * vn(p, 7, 6)); d = smax(d, Y - y + 0.006 * (vn(p, 9, 7) - 0.5), 0.010)
    for cx, cy, cz, rx, ry, rz, up in CHIP:
        yy = Y + topm(TOP, np.array([[cx * 0.98, 0, cz * 0.97]], F4))[0] + 0.004 if up else cy; m = (np.abs(x - cx) < rx * 2) & (np.abs(y - yy) < ry * 2) & (np.abs(z - cz) < rz * 2)
        if m.any(): q = p[m]; e = np.sqrt(((q[:, 0] - cx) / rx) ** 2 + ((q[:, 1] - yy) / ry) ** 2 + ((q[:, 2] - cz) / rz) ** 2) - 1 + 0.5 * (fbm(q, (120, 25, 120), 9, 2) - 0.5); d[m] = smax(d[m], -e * min(rx, rz), 0.002)
    return d
def seam(p): y, z = p[..., 1], p[..., 2]; q = np.stack([0 * y, y, z], -1); return 0.012 + 0.030 * (vn(q, (0, 4, 5), 2) - 0.5) + 0.024 * (vn(q, (0, 3, 24), 3) - 0.5) + 0.016 * np.abs(vn(q, (0, 7, 62), 4) - 0.5) + 0.007 * (vn(q, (0, 14, 190), 5) - 0.5)
half = lambda s: lambda p: smax(block(p), s * (p[..., 0] - seam(p)) + 0.0011, 0.002)

# ---- what it stands on
LEG = [(-0.525, 0.255, 1.0, 0.0, 0.02), (0.525, 0.255, 1.06, 0.012, -0.015), (-0.525, -0.255, 0.93, -0.008, 0.0), (0.525, -0.255, 1.0, 0.006, 0.01)]; PY = [0, 0.02, 0.055, 0.085, 0.105, 0.125, 0.19, 0.245, 0.285, 0.305, 0.325, 0.345, 0.48]; PR = [0.058, 0.074, 0.080, 0.062, 0.050, 0.060, 0.074, 0.062, 0.046, 0.052, 0.074, 0.080, 0.080]
def leg(p, i):
    cx, cz, k, dy, lean = LEG[i]; y = p[..., 1]; o = 0.0
    if i == 1: o = 0.011 * sst(0.232, 0.222, y + 0.5 * (p[..., 0] - cx) + 0.012 * (vn(p, (40, 8, 40), 3) - 0.5))   # it broke here once
    x, z = p[..., 0] - cx - lean * (0.4 - y) - o, p[..., 2] - cz + o * 0.5; a = np.arctan2(z, x); r = np.interp(y + dy, PY, PR) * k; sq = np.maximum(np.abs(x), np.abs(z)) ; ro = np.hypot(x, z); ro = mix(ro, np.minimum(sq * 1.12, ro + 0.01), sst(0.335, 0.35, y))
    d = (ro - r - 0.006 * (vn(p, (11, 6, 11), 20 + i) - 0.5) - 0.0020 * (fbm(p, (150, 9, 150), i, 2) - 0.5) + 0.011 * np.clip(vn(p, 13, 30 + i) - 0.74, 0, 1) * 4) * 0.8
    if i == 1: g = y + 0.5 * (p[..., 0] - cx) - 0.227 + 0.012 * (vn(p, (40, 8, 40), 3) - 0.5); d = smax(d, 0.0022 - np.abs(g), 0.0015)
    if i == 0: d = smax(d, -(np.hypot(p[..., 0] - cx + 0.05, (p[..., 2] - cz - 0.045)) - 0.026 - 0.09 * np.abs(y - 0.19)), 0.004)   # an old bite
    return np.maximum(d, -y)
PL = [(-0.232, 0.044, -0.60, 0.57, 0.004), (-0.137, 0.046, -0.585, 0.60, -0.006), (-0.036, 0.050, -0.61, 0.58, 0.002), (0.066, 0.046, -0.59, 0.605, -0.004), (0.166, 0.047, -0.60, 0.30, 0.007)]
def table(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = np.full(x.shape, 9.0, F4)
    for i in range(4): m = np.hypot(x - LEG[i][0], z - LEG[i][1]) < 0.13; d[m] = np.minimum(d[m], leg(p[m], i))
    n = 0.0016 * (fbm(p, (8, 130, 130), 12, 2) - 0.5); w1 = 0.022 * (vn(p, (4, 0, 4), 14) - 0.5); g = np.exp(-((x - 0.17) / 0.05) ** 2) * 0.03 * (z > 0)
    for e in (-1, 1): q = np.stack([x, y - 0.415 - 0.5 * w1 - 0.5 * g, z - e * 0.268], -1); d = np.minimum(d, rbox(q, (0.50, 1, 0.017), 0.005) + 0 * x if False else smax(np.maximum(np.abs(x) - 0.50, np.abs(z - e * 0.268) - 0.017), np.abs(y - 0.415 - 0.5 * w1 - 0.5 * g) - 0.052 + 0.5 * w1 + 0.5 * g, 0.008) - n)
    for e in (-1, 1): d = np.minimum(d, smax(np.maximum(np.abs(z) - 0.23, np.abs(x - e * 0.545) - 0.016), np.abs(y - 0.415) - 0.050 + w1, 0.008) - n)
    for e in (-1, 1): d = np.minimum(d, smax(np.maximum(np.abs(z) - 0.24, np.abs(x - e * 0.53) - 0.018), np.abs(y - 0.104) - 0.020, 0.006) - n)
    for i, (cz, hw, x0, x1, dy) in enumerate(PL):
        yy = y - 0.137 - dy - 0.012 * (vn(np.stack([x, 0 * x, 0 * x + cz], -1), 3, i) - 0.5) - 0.05 * (z - cz) * (SR[i, 1] - 0.5); e0, e1 = x0 + 0.006 * (vn(p, (0, 30, 60), i) - 0.5), x1 + (0.075 if i == 4 else 0.006) * (vn(p, (0, 20, 95), i + 5) - 0.5); q = smax(smax(np.abs(z - cz) - hw + 0.004 * (vn(p, (9, 0, 0), i) - 0.5), np.abs(yy) - 0.0115, 0.006), np.maximum(e0 - x, x - e1), 0.003); d = np.minimum(d, q - n)
    return d
HX = lambda t: (LEG[1][0] + LEG[1][4] * 0.18, 0.186 + t * 0.0098 + 0.0022 * np.sin(t * 2.1), LEG[1][1])
def wirep():
    C = []; 
    for t in np.linspace(-0.4, 8.3, 230): c = HX(t); r = np.interp(c[1] + 0.012, PY, PR) * 1.06 + 0.0055 + 0.0014 * np.sin(t * 23) + (0.006 if c[1] < 0.222 else 0) * max(0, np.cos(t * 6.283)); C.append((c[0] + r * np.cos(t * 6.283 + 0.9), c[1], c[2] + r * np.sin(t * 6.283 + 0.9)))
    e = C[-1]; C2 = curve([e, (e[0] - 0.012, e[1] + 0.006, e[2] + 0.014), (e[0] - 0.006, e[1] + 0.022, e[2] + 0.028), (e[0] - 0.02, e[1] + 0.030, e[2] + 0.026)]); return C, C2
WC, WC2 = wirep(); wiref = lambda p: np.minimum(wire(p, WC, 0.0026, pad=0.014), wire(p, WC2, 0.0024, pad=0.014))

# ---- the bucket. Somebody has laid a cloth over it, and it does not lie flat
BK = np.array((-0.845, 0.0015, 0.235))   # it stands on the floor, where you can see that it is covered
def bprof(p): q = p - BK.astype(F4); a = np.arctan2(q[..., 2], q[..., 0]); y = q[..., 1]; R_ = 0.103 + 0.033 * y / 0.2; R_ = R_ - 0.017 * np.exp(-(((a - 1.95) / 0.34) ** 2) - ((y - 0.085) / 0.04) ** 2) - 0.010 * np.exp(-((a - 0.75) / 0.25) ** 2 - ((y - 0.14) / 0.03) ** 2) + 0.0035 * np.sin(a * 2 + 1) * y / 0.2 + 0.0016 * (vn(p, 26, 4) - 0.5); return q, a, y, np.hypot(q[..., 0], q[..., 2]), R_
EAR = [(np.cos(a), np.sin(a)) for a in (0.30, 0.30 + np.pi)]; BAIL = curve([(BK[0] + EAR[0][0] * 0.139, BK[1] + 0.186, BK[2] + EAR[0][1] * 0.139), (BK[0] + 0.120, BK[1] + 0.150, BK[2] + 0.115), (BK[0] + 0.02, BK[1] + 0.112, BK[2] + 0.158), (BK[0] - 0.085, BK[1] + 0.128, BK[2] + 0.118), (BK[0] + EAR[1][0] * 0.139, BK[1] + 0.186, BK[2] + EAR[1][1] * 0.139)], 10)
def bucket(p):
    q, a, y, r, R_ = bprof(p); d = smax(np.abs(r - R_) - 0.0027, np.abs(y - 0.1) - 0.1, 0.001); d = np.minimum(d, np.maximum(r - R_, np.abs(y - 0.012) - 0.004)); d = smin(d, np.hypot(r - R_ - 0.002, y - 0.200 - 0.003 * np.sin(a * 3)) - 0.0052, 0.002)
    for yy in (0.050, 0.152): d = smin(d, np.hypot(r - R_, y - yy) - 0.0036, 0.003)
    return np.minimum(np.minimum(d, wire(p, BAIL, 0.0032)), np.minimum(*[np.linalg.norm(p - np.array((BK[0] + c * 0.138, BK[1] + 0.183, BK[2] + s * 0.138), F4), axis=-1) - 0.010 for c, s in EAR]))
FG = [((-0.055, 0.030), (-0.030, -0.045)), ((-0.020, 0.052), (-0.006, -0.03)), ((0.018, 0.056), (0.012, -0.035)), ((0.050, 0.040), (0.030, -0.04)), ((0.078, -0.012), (0.03, -0.055))]
def clothh(q):
    x, z = q[..., 0], q[..., 2]; h = 0.176 - 0.10 * (x * x + z * z) / 0.0169 * 0.12
    for i, (a, b) in enumerate(FG): a, b = np.array(a), np.array(b); e = b - a; t = np.clip(((x - a[0]) * e[0] + (z - a[1]) * e[1]) / (e @ e), 0, 1); dd = np.hypot(x - a[0] - t * e[0], z - a[1] - t * e[1]); h = np.maximum(h, h * 0 + 0.150 + (0.060 + 0.007 * np.sin(i * 2.4)) * np.exp(-(dd / 0.0155) ** 2) * (0.72 + 0.28 * np.sin(np.pi * (0.25 + 0.6 * t))) + 0.028 * np.exp(-(dd / 0.05) ** 2))
    return h + 0.004 * (vn(q, 60, 2) - 0.5) + 0.0035 * np.sin(x * 90 + 9 * vn(q, 20, 3))
def cloth(p):
    q, a, y, r, R_ = bprof(p); fold = 0.0060 * np.sin(a * 17 + 5 * vn(p, 12, 8)) * sst(0.21, 0.10, y) + 0.0035 * (vn(p, 45, 1) - 0.5); s = sst(0.95, 1.35, a) * sst(3.05, 2.55, a); h = clothh(q); h = h + (np.maximum(h, 0.2085) - h) * sst(0.1, 0.9, s) * sst(-0.040, -0.008, r - R_); d = smax((np.abs(y - h) - 0.0028) * 0.8, r - R_ + 0.002 - 0.006 * sst(0.1, 0.9, s) * (y > 0.203), 0.003); lo = 0.062 + 0.055 * vn(p, (24, 0, 24), 6) + 0.10 * (1 - s)
    k = smax(np.abs(r - R_ - 0.010 - fold) - 0.0024, np.maximum(lo - y, y - 0.2085), 0.002); over = np.hypot(np.maximum(np.abs(r - R_ - 0.001) - 0.010, 0), np.maximum(np.abs(y - 0.2095) - 0.002, 0)) - 0.0024; flap = np.maximum(np.minimum(k, over), (0.5 - s) * 0.05); return smin(d, flap, 0.004)

# ---- small things of the trade
AZ = 0.268 + 0.017; NAIL = [((-0.355, 0.418, AZ - 0.01), (-0.357, 0.424, AZ + 0.024)), ((-0.075, 0.409, AZ - 0.01), (-0.073, 0.413, AZ + 0.022)), ((0.245, 0.432, AZ - 0.01), (0.247, 0.437, AZ + 0.018)), ((0.345, 0.424, AZ - 0.01), (0.344, 0.43, AZ + 0.02))]
LINE = curve([(-0.357, 0.422, AZ + 0.016), (-0.30, 0.3985, AZ + 0.015), (-0.215, 0.386, AZ + 0.015), (-0.13, 0.392, AZ + 0.015), (-0.073, 0.411, AZ + 0.014)], 10); RG = [(0.17, 0.0125, 0.0019, 0.3), (0.27, 0.0145, 0.0026, -0.5), (0.36, 0.0118, 0.0016, 0.9), (0.45, 0.0138, 0.0034, 0.2), (0.53, 0.0122, 0.0018, -0.8), (0.63, 0.0150, 0.0024, 0.5), (0.80, 0.0126, 0.0020, -0.2)]
TAG = [(0.246, 0.434, 0.10, 0.30, 0.0), (0.344, 0.427, -0.06, -0.25, 1.0)]; TH = np.array((0.335, 0, 0.255)); TH[1] = Y + topm(TOP, np.array([[TH[0], 0, TH[2]]], F4))[0] - 0.001
def ringf(p, i): s, r, t, a = RG[i]; c = LINE[int(s * (len(LINE) - 1))]; q = p - np.array((c[0], c[1] - r + t * 0.3, c[2]), F4); u = q[..., 0] * np.cos(a) + q[..., 2] * np.sin(a); v = -q[..., 0] * np.sin(a) + q[..., 2] * np.cos(a); d = np.hypot(np.hypot(u, q[..., 1]) - r, v * (0.55 if i in (1, 3) else 1)) - t; return np.minimum(d, np.linalg.norm(np.stack([u, q[..., 1] + r + 0.002, v], -1), axis=-1) - 0.0042) if i == 5 else d
def tagq(p, i): x, y, a, yaw, s = TAG[i]; q = p - np.array((x, y - 0.034, AZ + 0.012), F4); u = q[..., 0] * np.cos(a) + q[..., 1] * np.sin(a); v = -q[..., 0] * np.sin(a) + q[..., 1] * np.cos(a); w = q[..., 2] - 0.10 * u * (0.5 + 0.0) * (1 if yaw > 0 else -1) - 2.2 * v * v * (0.8 + s) * 0.6 - 0.006; return u, v, w
def tagf(p, i): u, v, w = tagq(p, i); d = np.maximum(np.maximum(np.abs(u) - 0.029, np.abs(v + 0.032) - 0.045), (np.abs(u) * 0.8 + v - 0.026)); d = np.maximum(d + 0.0012 * (vn(p, 130, i) - 0.5), np.abs(w) - 0.0012); d = np.maximum(d, 0.0034 - np.hypot(u, v - 0.004)); s = curve([(TAG[i][0], TAG[i][1] + 0.001, AZ + 0.010), (TAG[i][0] + 0.005, TAG[i][1] - 0.016, AZ + 0.017), (TAG[i][0] - 0.001, TAG[i][1] - 0.031, AZ + 0.016)]); return np.minimum(d, wire(p, s, 0.0011))
def trade(p):
    d = np.full(p.shape[:-1], 9.0, F4)
    for a, b in NAIL: d = np.minimum(d, wire(p, [a, b], [0.0030, 0.0027])); d = np.minimum(d, np.maximum(np.linalg.norm(p - np.array(b, F4), axis=-1) - 0.0068, np.abs(p[..., 2] - b[2]) - 0.0018))
    d = np.minimum(d, wire(p, LINE, 0.0011))
    for i in range(len(RG)): d = np.minimum(d, ringf(p, i))
    for i in range(2): d = np.minimum(d, tagf(p, i))
    q = p - TH.astype(F4); r = np.hypot(q[..., 0], q[..., 2]); y = q[..., 1]; rr = 0.0125 - 0.10 * y; o = smax(r - rr, y - 0.027, 0.006); d = np.minimum(d, np.maximum(np.maximum(o, -smax(r - rr + 0.0018, y - 0.025, 0.004)), -y)); return np.minimum(d, np.hypot(r - 0.0128, y - 0.0018) - 0.0018)

# ---- the cleaver, in its own space
BL = [(-0.200, 0.004), (-0.10, 0.0), (0.05, -0.001), (0.168, 0.010), (0.176, 0.06), (0.174, 0.142), (0.150, 0.170), (0.10, 0.181), (-0.05, 0.189), (-0.185, 0.196), (-0.212, 0.180), (-0.217, 0.10)]; NT = [(-0.142, 0.0085), (-0.061, 0.0050), (-0.047, 0.0035), (0.031, 0.0105), (0.094, 0.0042), (0.128, 0.0062)]
def edge(x): e = 0.004 * np.sin(x * 14) * 0.4 + 0.0007 * np.sin(x * 300); return e + sum(w * np.clip(1 - np.abs(x - c) / (w * 0.75), 0, 1) for c, w in NT)
def cleaver(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; o = poly(x, y, BL); o = np.maximum(o, edge(x) - y); th = np.interp(y, [-0.01, 0, 0.034, 0.038, 0.13, 0.2], [0.0003, 0.0004, 0.0040, 0.0050, 0.0080, 0.0110]); ham = 0.0011 * (vn(p, (48, 48, 0), 5) - 0.5) * sst(0.036, 0.05, y); bev = 0.0022 * sst(-0.006, 0, o) * (y > 0.03)
    d = smax(o + 0.0012 * (vn(p, 60, 1) - 0.5) * (y > 0.12), np.abs(z) - th + ham + bev, 0.0012); d = np.maximum(d, 0.0125 - np.hypot(x + 0.170, y - 0.150))
    cy = 0.155 - 0.10 * np.clip(x - 0.30, 0, 1) ** 1.5; ry = np.interp(x, [0.165, 0.19, 0.24, 0.30, 0.36, 0.395, 0.42], [0.0175, 0.0205, 0.0215, 0.0195, 0.0205, 0.0255, 0.0200]); rz = ry * 0.72; e = np.hypot((y - cy) / ry, z / rz); h = smax((e - 1) * rz + 0.0009 * (fbm(p, (12, 160, 160), 3, 2) - 0.5), np.maximum(0.186 - x + 0.4 * np.abs(y - cy), x - 0.416), 0.006); h = smax(h, 0.0010 - np.abs(np.abs(z) - 0.0052), 0.0008); tang = np.maximum(np.maximum(np.abs(y - cy) - ry + 0.0005, np.abs(z) - 0.0048), np.maximum(0.15 - x, x - 0.418)); tang = np.where(x < 0.19, np.maximum(np.maximum(np.abs(y - 0.152) - np.interp(x, [0.15, 0.19], [0.028, 0.019]), np.abs(z) - 0.0058), 0.15 - x), tang); d = np.minimum(np.minimum(d, h), tang)
    for rx in (0.215, 0.292, 0.372): d = np.minimum(d, np.maximum(np.hypot(x - rx, y - (0.155 - 0.10 * max(0, rx - 0.30) ** 1.5)) - 0.0058, np.abs(z) - np.interp(rx, [0.2, 0.29, 0.38], [0.0163, 0.0148, 0.0163])))
    return d
#        field, box, step, triangles, density of the picture
PARTS = {'blockL': (half(1), (-0.72, 0.43, -0.41), (0.09, 0.78, 0.41), 0.0032, 5600, 1.0), 'blockR': (half(-1), (-0.09, 0.43, -0.41), (0.72, 0.78, 0.41), 0.0032, 5600, 1.0), 'table': (table, (-0.65, -0.004, -0.35), (0.65, 0.478, 0.35), 0.0038, 7800, 0.72), 'wire': (wiref, (0.43, 0.165, 0.15), (0.63, 0.31, 0.37), 0.0012, 1900, 0.6),
    'bucket': (bucket, (-1.0, -0.004, 0.08), (-0.69, 0.216, 0.41), 0.0018, 3700, 0.95), 'cloth': (cloth, (-1.0, 0.04, 0.08), (-0.69, 0.251, 0.41), 0.0018, 3900, 1.2), 'trade': (trade, (-0.375, 0.29, 0.24), (0.40, 0.76, 0.345), 0.0011, 4600, 2.2), 'cleaver': (cleaver, (-0.225, -0.006, -0.026), (0.425, 0.205, 0.026), (0.0014, 0.0014, 0.0006), 3600, 1.6)}

import bpy, bmesh
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def blobs(f, lo, hi, h, B=8):   # the field in a box: roughly everywhere, finely only in the cubes the surface can pass through
    lo, hi, h = np.array(lo), np.array(hi), np.broadcast_to(np.array(h, float), 3); c = np.ceil((hi - lo) / h / B).astype(int); G = lambda i, st_: lo + h * st_ * i; I = np.stack(np.meshgrid(*[np.arange(k + 1) for k in c], indexing='ij'), -1); R_ = np.concatenate([f(q.astype(F4)) for q in np.array_split((lo + h * B * I).reshape(-1, 3), max(1, I.size // 600000))]).reshape(I.shape[:3]); A = np.empty(c * B, F4)
    n = np.min([np.abs(R_[i:c[0] + i, j:c[1] + j, k:c[2] + k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)], 0); A[:] = np.repeat(np.repeat(np.repeat(np.where(R_[:-1, :-1, :-1] < 0, -0.05, 0.05), B, 0), B, 1), B, 2); near = np.argwhere(n < np.linalg.norm(h) * B * 0.62); o = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing='ij'), -1)
    for s in range(0, len(near), 400): q = near[s:s + 400]; X = q[:, None, None, None] * B + o; A[X[..., 0], X[..., 1], X[..., 2]] = f((lo + h * X).reshape(-1, 3).astype(F4)).reshape(X.shape[:-1])
    return A, lo, h
if 'geo' in st:
    from skimage.measure import marching_cubes
    for name, (f, lo, hi, h, tris, _) in PARTS.items():
        if only and name not in only: continue
        A, lo, h = blobs(f, lo, hi, h); V, T, _, _ = marching_cubes(np.pad(A, 1, constant_values=0.05), 0, spacing=h); V = V + lo - h; fresh(); me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], T[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces) if bm.calc_volume(signed=True) < 0 else None; isl, seen = [], set()
        for v in bm.verts:
            if v in seen: continue
            S, L = [v], []; seen.add(v)
            while S:
                q = S.pop(); L.append(q)
                for e in q.link_edges:
                    w = e.other_vert(q)
                    if w not in seen: seen.add(w); S.append(w)
            isl.append(L)
        big = max(map(len, isl)); bmesh.ops.delete(bm, geom=[v for L in isl if len(L) < (120 if name in ('trade', 'table', 'cleaver') else big * 0.02) for v in L], context='VERTS'); bm.to_mesh(me); bm.free()
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d'); me = o.data; V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); I = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', I); np.savez(f'{out}/g_{name}.npz', V=V.reshape(-1, 3), T=I.reshape(-1, 3)); say(name, A.shape, len(isl), len(I) // 3)
    # one sheet for all of them
    fresh(); O = []
    for name in PARTS: g = np.load(f'{out}/g_{name}.npz'); me = bpy.data.meshes.new(name); me.from_pydata(g['V'].tolist(), [], g['T'].tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.uv_layers.new(name='UVMap'); O.append(o)
    for o in O:
        for q in O: q.select_set(q is o)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(72), island_margin=0.0, area_weight=0.6, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        me = o.data; uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2); V = np.array([v.co for v in me.vertices]); T = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', T); T = T.reshape(-1, 3); a3 = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1).sum(); e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; a2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum(); me.uv_layers[0].data.foreach_set('uv', (uv * np.sqrt(a3 / a2) * PARTS[o.name][5]).ravel())
    for q in O: q.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=0.0022, margin_method='FRACTION', rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); K = {}
    for o in O: me = o.data; uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); T = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', T); K[o.name + '_u'] = uv.reshape(-1, 3, 2); K[o.name + '_t'] = T.reshape(-1, 3); K[o.name + '_v'] = np.array([v.co for v in me.vertices])
    only = None   # the sheet is laid out anew: every part has to be painted again
    np.savez(f'{out}/set.npz', **K); u = np.concatenate([K[n + '_u'].reshape(-1, 2) for n in PARTS]); e1, e2 = [np.concatenate([K[n + '_u'][:, j] - K[n + '_u'][:, 0] for n in PARTS]) for j in (1, 2)]; say('sheet', u.min(0), u.max(0), 'filled', np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2)

# ---- paint: every point of the sheet is looked up on the true surface and coloured there
RES = 1536
def raster():
    K = np.load(f'{out}/set.npz'); P = np.zeros((RES, RES, 3), F4); N = np.zeros((RES, RES, 3), F4); I = np.full((RES, RES), -1, np.int8)
    for k, name in enumerate(PARTS):
        V, T, U = K[name + '_v'], K[name + '_t'], K[name + '_u'] * RES - 0.5; nn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); vn_ = np.zeros_like(V)
        for j in range(3): np.add.at(vn_, T[:, j], nn)
        vn_ /= np.linalg.norm(vn_, axis=1, keepdims=True) + 1e-12
        for t, u in zip(T, U):
            x0, y0 = np.floor(u.min(0)).astype(int); x1, y1 = np.ceil(u.max(0)).astype(int) + 1; x0, y0 = max(x0, 0), max(y0, 0); X, Y_ = np.meshgrid(np.arange(x0, min(x1, RES)), np.arange(y0, min(y1, RES))); a, b, c = u; den = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if abs(den) < 1e-9 or X.size == 0: continue
            w1 = ((X - a[0]) * (c[1] - a[1]) - (Y_ - a[1]) * (c[0] - a[0])) / den; w2 = ((b[0] - a[0]) * (Y_ - a[1]) - (b[1] - a[1]) * (X - a[0])) / den; w0 = 1 - w1 - w2; m = np.minimum(np.minimum(w0, w1), w2) > -0.02
            if m.any(): w = np.stack([w0[m], w1[m], w2[m]], -1); P[Y_[m], X[m]] = w @ V[t]; N[Y_[m], X[m]] = w @ vn_[t]; I[Y_[m], X[m]] = k
    return P, N / (np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9), I
C3 = lambda *c: np.array(c, F4)
def lay(c, k, col): return c + (np.asarray(col, F4) - c) * np.clip(k, 0, 1)[..., None]
def grain(p, i, light, dark):   # solid wood: rings round a heart that lies somewhere beside the piece, and long fibres
    s = SR[i % 40]; cx, cz = p[..., 0] + (s[:, 1] - 0.5) * 1.1 + 0.02 * (fbm(p, (5, 0.7, 5), 1) - 0.5), p[..., 2] + 0.25 + s[:, 2] * 0.5; r = np.hypot(cx, cz) * (120 + 70 * s[:, 3]) + 2.2 * fbm(p, (9, 1.2, 9), 3) ; f = r - np.floor(r); ring = np.where(f < 0.78, f / 0.78, (1 - f) / 0.22) ** 1.6; fib = fbm(p, (420, 16, 420), 5, 2); c = mix(C3(*light), C3(*dark), np.clip(0.18 + 0.50 * ring + 0.60 * (fib - 0.5), 0, 1)[..., None]); c = lay(c, np.full(len(c), 0.30), (c @ C3(0.35, 0.5, 0.15))[..., None] * C3(1.0, 0.985, 0.95)); return c * (0.82 + 0.36 * s[:, 4])[..., None] * (0.86 + 0.28 * fbm(p, 6, 9))[..., None]
OLD = C3(0.105, 0.030, 0.026); WET = C3(0.23, 0.016, 0.020); BLK = C3(0.045, 0.026, 0.022)
def gore(c, ro, t, p, old=0.6):   # dried blood: thin at the middle, dark and raised where it dried at the rim
    n = fbm(p, 60, 2); k = sst(0.12, 0.34, t); rim = k * (1 - sst(0.40, 0.75, t)); c = lay(c, k * (0.80 + 0.2 * n), mix(OLD * 1.25, WET * 0.75, (sst(0.45, 0.72, n) * (1 - old))[..., None])); return lay(c, rim * 0.75, BLK * 0.9), mix(ro, 0.34 + 0.25 * n, k), k
def paint_block(p, n, cv, face):
    i, dj = stave(p); y = p[..., 1] - Y; hol = topm(HOL, p); up = sst(0.45, 0.85, n[..., 1]) * (1 - face) * (y > 0.08); c = grain(p, i, (0.375, 0.305, 0.240), (0.205, 0.153, 0.118)); ro = np.full(len(p), 0.72); c = lay(c, 0.55 * sst(0.45, 0.8, fbm(p, (6, 2, 6), 51)), (0.30, 0.275, 0.245)); c = lay(c, 0.7 * sst(0.5, 0.75, fbm(p, (9, 3, 9), 52)), (0.135, 0.095, 0.072)); q = np.stack([p[..., 0], 0 * y, p[..., 2]], -1)
    fr = sst(0.5, 0.8, n[..., 2]) * (1 - face); ri = sst(0.5, 0.8, n[..., 0]) * (1 - face); big = fbm(p, (4, 2.2, 4), 21); hand = sst(0.06, 0.27, y + 0.16 * (big - 0.5)); c = lay(c, 0.85 * (fr + ri) * hand * (0.5 + big * 0.6), (0.155, 0.092, 0.052)); ro = mix(ro, 0.42, hand * 0.7)   # what aprons and forearms have left along the rim
    c = lay(c, 0.55 * sst(0.10, 0.0, y) * (0.4 + big), (0.075, 0.060, 0.050)); c = lay(c, sst(0.0035, 0.0006, dj) * 0.85 * JT(p, i) * (1 - face), BLK)
    soak = sst(0.016, 0.052, hol + 0.034 * (fbm(q, 14, 6) - 0.5)); c = lay(c, up * (0.35 + 0.5 * sst(0.0, 0.02, hol)), (0.215, 0.140, 0.096)); c = lay(c, up * soak * 0.93, mix(OLD, C3(0.060, 0.026, 0.022), fbm(q, 22, 4)[..., None])); ro = mix(ro, 0.36 + 0.3 * fbm(q, 40, 1), up * soak); c = lay(c, up * sst(0.012, 0.0, hol) * 0.25, (0.32, 0.235, 0.15))
    cut, ch = topm(CUT, p), topm(CHOP, p); raw = sst(0.0, 0.25, np.maximum(cut, ch)) * up; c = lay(c, raw * (1 - soak) * 0.5, (0.42, 0.33, 0.245)); c = lay(c, up * sst(0.22, 0.6, np.maximum(cut, ch * 1.2)) * (0.35 + 0.65 * sst(0.0, 0.04, hol)), (0.050, 0.012, 0.011))
    wet = up * sst(0.048, 0.070, hol + 0.03 * (fbm(q, 18, 12) - 0.5)); c = lay(c, wet * 0.75, WET * 0.62); ro = mix(ro, 0.13, wet)
    st_ = sst(0.20, 0.66, y / 0.24 + 1.1 * (fbm(p, (13, 3.5, 13), 33) - 0.5)) * sst(0.016, 0.050, topm(HOL, np.stack([p[..., 0], 0 * y, np.where(fr > 0.3, 0.33, p[..., 2])], -1))); c = lay(c, st_ * (fr + ri) * 0.88, OLD * 0.85); ro = mix(ro, 0.42, st_ * (fr + ri))
    t = np.maximum(runf(p) * fr, runr(p) * ri); c, ro, k = gore(c, ro, t, p, 0.45); c = lay(c, 0.5 * sst(0.15, 0.9, cv) * (1 - k) * (1 - soak * up) * (1 - face), (0.43, 0.34, 0.25)); c = c * (1 - 0.6 * np.clip(-cv, 0, 1))[..., None]
    if face.any():   # torn: pale long fibres, brown where the damp got in, blood that found the crack before we did
        z = p[..., 2]; f = fbm(p, (260, 9, 260), 40, 3); b = grain(p, i, (0.54, 0.42, 0.30), (0.30, 0.20, 0.13)) * (0.62 + 0.75 * f)[..., None]; b = lay(b, 0.75 * sst(0.45, 0.8, fbm(p, (14, 2.5, 14), 44)), (0.17, 0.09, 0.06)); down = sst(0.0, 0.17, topm(TOP, p) - y + 0.10 * (fbm(p, (0, 3, 30), 46) - 0.5)); b = lay(b, (1 - down) * 0.92, OLD * 0.9); s2 = sst(0.62, 0.72, fbm(p, (0, 2.5, 46), 47)) * sst(0.24, 0.08, topm(TOP, p) - y); b = lay(b, s2 * 0.85, WET * 0.8); c = c + (b - c) * face[..., None]; ro = mix(ro, 0.8 - 0.45 * s2, face)
    return c, ro, 0 * ro
def paint_table(p, n, cv):
    x, y, z = p.T; c = grain(p * np.array((1, 1, 1), F4), (np.abs(x) > 0.44).astype(int) * 3 + (z > 0) * 5 + 7, (0.30, 0.215, 0.150), (0.120, 0.080, 0.056)); hz = (np.abs(x) < 0.50) & (np.hypot(np.abs(x) - 0.525, np.abs(z) - 0.255) > 0.09); q = np.stack([p[:, 1], p[:, 0], p[:, 2]], -1); pl = np.searchsorted([-0.185, -0.087, 0.015, 0.117], z) + 11; c2 = grain(q, np.where(y < 0.2, pl, 17 + (z > 0)), (0.36, 0.275, 0.20), (0.150, 0.105, 0.075)); c = np.where(hz[:, None], c2, c); ro = 0.66 + 0.2 * (fbm(p, 20, 4) - 0.5)
    c = lay(c, 0.5 * sst(0.1, 0.8, cv), (0.42, 0.29, 0.18)); foot = sst(0.10, 0.0, y + 0.08 * (fbm(p, 14, 8) - 0.5)); c = lay(c, 0.8 * foot, (0.075, 0.058, 0.046)); sh = (y < 0.2) & hz; damp = sst(0.45, 0.75, fbm(p, (5, 5, 5), 15)) * sh; c = lay(c, damp * 0.65, (0.07, 0.045, 0.035))
    t = runf(p) * sst(0.5, 0.8, n[:, 2]) * (z > 0.2) * (y > 0.02); c, ro, _ = gore(c, ro, t, p, 0.55); drop = np.zeros(len(p)); r = np.random.default_rng(4)
    for i in range(16): a, b = r.normal(-0.02 if i < 11 else 0.3, 0.10), r.uniform(-0.05, 0.21); s = 0.004 * np.exp(r.uniform(0, 1.9)); drop = np.maximum(drop, 1.2 - np.hypot((x - a) * r.uniform(0.6, 1), z - b) / s * (0.8 + 0.4 * vn(p, 60, i)))
    c, ro, _ = gore(c, ro, drop * sh * (n[:, 1] > 0.5), p, 0.4); c = lay(c, sst(0.0050, 0.002, np.abs(y + 0.5 * (x - 0.525) - 0.227)) * (np.hypot(x - 0.525, z - 0.255) < 0.1) * 0.9, (0.36, 0.25, 0.16)); return c * (1 - 0.6 * np.clip(-cv, 0, 1))[:, None], ro, 0 * ro
def rust(p, s=0): a = fbm(p, 70, s); return mix(C3(0.115, 0.062, 0.043), C3(0.235, 0.125, 0.074), sst(0.35, 0.7, a)[..., None])
def paint_iron(p, n, cv, base=(0.20, 0.19, 0.185), much=0.5): c = np.broadcast_to(C3(*base), p.shape).copy() * (0.8 + 0.4 * fbm(p, 120, 1))[:, None]; k = sst(1 - much, 1.15 - much, fbm(p, 45, 7) + 0.25 * fbm(p, 200, 3)); return lay(lay(c, k * 0.9, rust(p)), 0.5 * sst(0.2, 0.9, cv) * (1 - k), (0.48, 0.46, 0.44)), mix(0.38, 0.85, k), 1 - 0.85 * k
def paint_bucket(p, n, cv):
    q, a, y, r, R_ = bprof(p); en = np.broadcast_to(C3(0.150, 0.172, 0.180), p.shape) * (0.85 + 0.3 * fbm(p, 9, 2))[:, None]; dent = np.exp(-(((a - 1.95) / 0.40) ** 2) - ((y - 0.085) / 0.05) ** 2) + np.exp(-((a - 0.75) / 0.3) ** 2 - ((y - 0.14) / 0.035) ** 2); lost = sst(0.60, 0.68, fbm(p, 24, 5) * 0.75 + 0.30 * dent + 0.16 * sst(0.02, 0.0, y) + 0.20 * sst(0.186, 0.2, y) + 0.10 * np.clip(cv, 0, 1)); halo = sst(0.52, 0.62, fbm(p, 24, 5) * 0.75 + 0.30 * dent + 0.16 * sst(0.02, 0.0, y) + 0.20 * sst(0.186, 0.2, y)) * (1 - lost); c = lay(en, halo * 0.6, (0.17, 0.085, 0.045)); c = lay(c, lost, rust(p, 2) * (0.65 + 0.7 * fbm(p, 150, 4))[:, None]); weep = sst(0.55, 0.75, fbm(np.stack([a * 0.13, y * 0.09, 0 * y], -1).astype(F4), 130, 9)) * sst(0.0, 0.1, 0.2 - y); c = lay(c, weep * 0.45, (0.19, 0.085, 0.038)); ro = mix(np.full(len(p), 0.24), 0.86, np.maximum(lost, weep * 0.5))
    t = np.clip(1.15 - np.abs(((a * 0.12 + 0.004 * np.sin(y * 60)) % 0.041) - 0.012) / 0.0035, 0, 1) * (vn(np.stack([np.floor(a * 0.12 / 0.041), 0 * a, 0 * a], -1).astype(F4), 1.7, 3) * 0.26 > 0.2 - y) * (r > R_ - 0.001); c, ro, _ = gore(c, ro, t, p, 0.5); return c * (1 - 0.5 * np.clip(-cv, 0, 1))[:, None], ro, lost * 0.25
def paint_cloth(p, n, cv):
    q, a, y, r, R_ = bprof(p); wv = 0.5 + 0.5 * np.sin((q[:, 0] + q[:, 1]) * 2600) * np.sin((q[:, 2] - q[:, 1]) * 2600); c = np.broadcast_to(C3(0.44, 0.40, 0.335), p.shape) * (0.72 + 0.35 * fbm(p, 16, 3) + 0.10 * wv)[:, None]; ins = r < R_ - 0.004; h = clothh(q); lift = sst(0.165, 0.205, h); wet = np.where(ins, sst(0.42, 0.62, fbm(p, 20, 6) + 0.28 * sst(0.10, 0.04, np.hypot(q[:, 0], q[:, 2] - 0.02))), sst(0.60, 0.80, fbm(p, 14, 7) + 0.30 * sst(0.16, 0.06, y))); c = lay(c, wet * 0.93, mix(OLD * 1.1, WET * 0.7, fbm(p, 26, 1)[:, None])); edge_ = sst(0.30, 0.42, np.where(ins, fbm(p, 20, 6) + 0.28 * sst(0.10, 0.04, np.hypot(q[:, 0], q[:, 2] - 0.02)), fbm(p, 14, 7) + 0.30 * sst(0.16, 0.06, y) - 0.18)) * (1 - wet); c = lay(c, edge_ * 0.45, (0.23, 0.105, 0.065)); c = lay(c, (ins * lift * 0.30) * wet, (0.24, 0.07, 0.055)); return c * (1 - 0.65 * np.clip(-cv, 0, 1))[:, None], mix(0.85, 0.28, wet), 0 * wet
def paint_trade(p, n, cv):
    c, ro, me = paint_iron(p, n, cv, much=0.55); GOLD = [(0.62, 0.42, 0.16), (0.55, 0.53, 0.50), (0.60, 0.38, 0.15), (0.42, 0.30, 0.16), (0.64, 0.45, 0.19), (0.52, 0.50, 0.47), (0.58, 0.36, 0.17)]
    for i, g in enumerate(GOLD): m = ringf(p, i) < 0.0016; c[m] = C3(*g) * (0.55 + 0.6 * fbm(p[m], 260, i))[:, None]; ro[m] = 0.24; me[m] = 1
    s, r_, t_, a_ = RG[5]; cc = LINE[int(s * (len(LINE) - 1))]; m = np.linalg.norm(p - np.array((cc[0], cc[1] - 2 * r_ + 0.0007 - 0.002, cc[2]), F4), axis=-1) < 0.0052; c[m] = C3(0.20, 0.01, 0.03); ro[m] = 0.06; me[m] = 0
    m = np.linalg.norm(p - TH.astype(F4) - np.array((0, 0.012, 0), F4), axis=-1) < 0.024; q = (p - TH.astype(F4))[m]; an = np.arctan2(q[:, 2], q[:, 0]); dim = (np.sin(an * 16 + 3.14 * np.round(q[:, 1] / 0.0032)) > 0.55) & (np.cos(q[:, 1] / 0.0032 * 6.283) > 0) & (q[:, 1] > 0.007); c[m] = C3(0.50, 0.47, 0.42) * (0.7 + 0.5 * fbm(p[m], 200, 1))[:, None] * np.where(dim, 0.35, 1)[:, None]; ro[m] = 0.3; me[m] = 0.9
    for i, txt in enumerate(TAGIMG()): u, v, w = tagq(p, i); m = (np.abs(w) < 0.0034) & (np.abs(u) < 0.032) & (v < 0.029) & (v > -0.080); b = C3(0.56, 0.47, 0.33) * (0.66 + 0.5 * fbm(p[m], 30, i))[:, None]; b = lay(b, 0.7 * sst(0.020, 0.030, np.maximum(np.abs(u[m]), np.abs(v[m] + 0.032) - 0.014)), (0.27, 0.175, 0.095)); ink = map_coordinates(txt, [(0.013 - v[m]) / 0.09 * txt.shape[0], (u[m] + 0.029) / 0.058 * txt.shape[1]], order=1, cval=0); b = lay(b, ink * 0.92 * (n[m, 2] > 0), (0.055, 0.040, 0.045)); st_ = sst(0.66, 0.72, fbm(p[m], 30, 60 + i * 3) + 0.10 * (v[m] < -0.05)); b = lay(b, st_ * 0.85, OLD * 1.4); c[m] = b; ro[m] = 0.85; me[m] = 0
    m = wire(p, LINE, 0.0011) < 0.0004; c[m] = C3(0.30, 0.25, 0.18) * (0.6 + 0.6 * fbm(p[m], 200, 1))[:, None]; me[m] = 0; ro[m] = 0.9; return c, ro, me
def TAGIMG():
    from PIL import Image, ImageDraw, ImageFont; import glob
    F = next(iter(sorted(glob.glob('/usr/share/fonts/**/*Italic*.ttf', recursive=True))), None); L = []
    for big, small, cross in (('Ilse', 'left', False), ('Anton', 'both', True)):
        im = Image.new('L', (464, 720)); d = ImageDraw.Draw(im); f = lambda s: ImageFont.truetype(F, s) if F else ImageFont.load_default(s); d.text((36, 170), big, 255, font=f(150)); d.text((60, 350), small, 235, font=f(96)); d.line((30, 330, 420, 318), 180, 5); d.line((30, 470, 400, 462), 180, 5)
        if cross: d.line([(50, 420), (150, 400), (270, 414), (330, 392)], 255, 13); d.text((90, 480), 'one', 255, font=f(110))
        L.append(gaussian_filter(np.asarray(im.rotate(4 if cross else -5), F4) / 255, 1.0))
    return L
def paint_cleaver(p, n, cv):
    x, y, z = p.T; b = x < 0.186; q = np.stack([x, y, np.sign(z) * 0.03], -1); c = np.broadcast_to(C3(0.105, 0.100, 0.102), p.shape) * (0.62 + 0.75 * fbm(q, 34, 1))[:, None]; ro = 0.50 + 0.25 * (fbm(q, 60, 2) - 0.5); me = np.full(len(p), 0.8); scale = sst(0.50, 0.60, fbm(q, 42, 11)); c = lay(c, scale * 0.6, (0.215, 0.205, 0.200)); ro = mix(ro, 0.36, scale)
    e = y - edge(x); bev = sst(0.040, 0.034, e + 0.005 * (vn(q, 50, 5) - 0.5)); gr = fbm(q @ np.array(((0.95, 0.3, 0), (-0.3, 0.95, 0), (0, 0, 1)), F4), (900, 14, 0), 3, 2); c = lay(c, bev, C3(0.60, 0.59, 0.58)); c = c * mix(1, 0.72 + 0.56 * gr, bev)[:, None]; ro = mix(ro, 0.20 + 0.22 * gr, bev); me = mix(me, 1, bev); hon = sst(0.0075, 0.005, e); c = lay(c, hon, (0.80, 0.79, 0.78)); ro = mix(ro, 0.13, hon)
    sc = np.zeros(len(p)); r = np.random.default_rng(6)
    for i in range(46): a = r.normal(0.12, 0.5); x0, y0, l = r.uniform(-0.2, 0.17), r.uniform(0.01, 0.19), r.uniform(0.01, 0.07); u = (x - x0) * np.cos(a) + (y - y0) * np.sin(a); v = -(x - x0) * np.sin(a) + (y - y0) * np.cos(a); sc = np.maximum(sc, (np.abs(u) < l) * np.clip(1 - np.abs(v) / 0.0006, 0, 1) * r.uniform(0.3, 1))
    c = lay(c, sc * 0.6, (0.50, 0.49, 0.48)); ru = sst(0.55, 0.70, fbm(q, 17, 21) * 0.8 + 0.26 * fbm(q, 120, 4) + 0.10 * sst(0.10, 0.19, y)) * (1 - 0.8 * bev); c = lay(c, ru * 0.92, rust(q, 5)); ro = mix(ro, 0.9, ru); me = me * (1 - 0.9 * ru); c = lay(c, 0.55 * sst(0.2, 0.8, cv) * (y > 0.04) * (1 - ru), (0.40, 0.385, 0.375))
    bl = sst(0.0, 0.02, 0.062 + 0.075 * (fbm(q, (22, 9, 0), 31) - 0.5) + 0.028 * np.exp(-((x - 0.02) / 0.05) ** 2) - e); film = bl * sst(0.53, 0.60, fbm(q, (34, 17, 0), 32) + 0.03); rim = np.clip(1 - np.abs(film - 0.35) / 0.3, 0, 1); c = lay(c, film * 0.88, mix(OLD * 1.0, WET * 0.60, sst(0.55, 0.75, fbm(q, 30, 8))[:, None])); c = lay(c, rim * 0.6, BLK); ro = mix(ro, 0.30, film); me = me * (1 - 0.85 * film)
    r = np.random.default_rng(17)
    for i in range(15):   # hair
        x0, y0 = r.normal(0.03, 0.055), r.uniform(0.004, 0.030); C = [(x0, y0)]; a = r.uniform(0.5, 2.6)
        for k in range(16): a += r.normal(0, 0.22); C.append((C[-1][0] + 0.0048 * np.cos(a), C[-1][1] + 0.0048 * np.sin(a) * (0.9 if k < 9 else -0.3)))
        dd = np.full(len(p), 9.0); C = np.array(C); m = (z > 0) & (x > C[:, 0].min() - 0.003) & (x < C[:, 0].max() + 0.003) & (y < C[:, 1].max() + 0.003)
        for a_, b_ in zip(C[:-1], C[1:]): e_ = b_ - a_; t = np.clip(((x[m] - a_[0]) * e_[0] + (y[m] - a_[1]) * e_[1]) / (e_ @ e_), 0, 1); dd[m] = np.minimum(dd[m], np.hypot(x[m] - a_[0] - t * e_[0], y[m] - a_[1] - t * e_[1]))
        k = sst(0.0007, 0.0002, dd); c = lay(c, k * 0.9, (0.040, 0.024, 0.018)); me = me * (1 - k); ro = mix(ro, 0.5, k)
    h = ~b & (np.abs(z) > 0.0052); w = grain(np.stack([y, x, z], -1).astype(F4) * 1.0, np.full(len(p), 9), (0.27, 0.165, 0.095), (0.085, 0.050, 0.033)); w = lay(w, 0.5 * sst(0.4, 0.7, fbm(p, 24, 3)), (0.060, 0.034, 0.026)); w = lay(w, 0.4 * sst(0.2, 0.8, cv), (0.36, 0.24, 0.145)); w = lay(w, 0.85 * sst(0.24, 0.19, x + 0.05 * (fbm(p, 30, 5) - 0.5)), OLD); c = np.where(h[:, None], w, c); ro = np.where(h, 0.42, ro); me = np.where(h, 0, me)
    for rx in (0.215, 0.292, 0.372): m = (np.hypot(x - rx, y - (0.155 - 0.10 * max(0, rx - 0.30) ** 1.5)) < 0.0064) & (np.abs(z) > 0.012); c[m] = C3(0.50, 0.34, 0.15) * (0.6 + 0.6 * fbm(p[m], 200, 2))[:, None]; me[m] = 1; ro[m] = 0.34
    return c * (1 - 0.5 * np.clip(-cv, 0, 1) * (y > 0.04))[:, None], ro, me
def spread(A, m): i = distance_transform_edt(~m, return_distances=False, return_indices=True); return A[i[0], i[1]]
def save(name, A, size=None, q=88, **k):
    from PIL import Image
    im = Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8)[::-1]); im = im if not size or size == im.size[0] else im.resize((size, size), Image.LANCZOS); im.save(f'{out}/{name}.webp', quality=q, method=6, **k); return os.path.getsize(f'{out}/{name}.webp') // 1024
if 'paint' in st:
    P, N, I = raster(); say('laid out', (I >= 0).mean()); COL, NO, RM = np.zeros((RES, RES, 3), F4), np.zeros((RES, RES, 3), F4), np.zeros((RES, RES, 3), F4)
    if only: z = np.load(f'{out}/paint.npz'); COL, NO, RM = z['c'], z['n'], z['m']
    for k, name in enumerate(PARTS):
        if only and name not in only: continue
        f = PARTS[name][0]; m = I == k; p0, n0 = P[m], N[m]; C_, N_, M_ = [], [], []; lim = {'trade': 0.0012, 'wire': 0.0012, 'cleaver': 0.0014, 'bucket': 0.002, 'cloth': 0.002}.get(name, 0.005); fe = {'trade': 0.0004, 'wire': 0.0004, 'cleaver': 0.0004, 'bucket': 0.0007, 'cloth': 0.0009}.get(name, 0.0008); ce = {'trade': 0.001, 'wire': 0.001, 'cleaver': 0.0024, 'bucket': 0.003, 'cloth': 0.004}.get(name, 0.0060)
        for s in range(0, len(p0), 120000):
            p, n = p0[s:s + 120000].copy(), n0[s:s + 120000]; go = np.zeros(len(p))
            for _ in range(4): dd = np.clip(f(p), -lim, lim); nt = np.clip(go + dd, -lim, lim); p -= (n * (nt - go)[:, None]).astype(F4); go = nt
            E3 = np.eye(3, dtype=F4); g = np.stack([f(p + E3[j] * fe) - f(p - E3[j] * fe) for j in range(3)], -1); l = np.linalg.norm(g, axis=1, keepdims=True); g = np.where((l > 1e-6) & ((g * n).sum(1, keepdims=True) > 0.05 * l), g / (l + 1e-9), n); g = g + 0.25 * n; g /= np.linalg.norm(g, axis=1, keepdims=True); cv = (sum(f(p + E3[j] * ce) + f(p - E3[j] * ce) for j in range(3)) - 6 * f(p)) / ce * 1.1
            if name[:5] == 'block': face = sst(0.0035, 0.0015, np.abs(p[:, 0] - seam(p) + (0.0011 if name == 'blockL' else -0.0011))); c, ro, me = paint_block(p, g, cv, face)
            else: c, ro, me = {'table': paint_table, 'wire': paint_iron, 'bucket': paint_bucket, 'cloth': paint_cloth, 'trade': paint_trade, 'cleaver': paint_cleaver}[name](p, g, cv)
            C_.append(c); N_.append(g); M_.append(np.stack([ro, me, 0 * ro], -1))
        COL[m], NO[m], RM[m] = np.concatenate(C_), np.concatenate(N_), np.concatenate(M_); say('painted', name, m.sum())
    m = I >= 0; COL, NO, RM = [spread(a, m) for a in (COL, NO, RM)]; np.savez(f'{out}/paint.npz', c=COL, n=NO, m=RM, i=I); say('a', save('shambles_a', COL, q=84), 'n', save('shambles_n', NO * 0.5 + 0.5, 1024, q=80), 'm', save('shambles_m', RM, 1024, q=74))

# ---- light: baked once with everything in its place, once with the block open and the cleaver gone, once by the dark room alone
SUN = np.array((-0.74, 0.47, 0.60))
def pose(o, name, open_):
    from mathutils import Matrix, Euler, Vector
    if name == 'cleaver': o.matrix_world = Matrix.Translation((0.02, CLY, 0.09)) @ Euler((0, -0.42, 0.20)).to_matrix().to_4x4()
    elif open_ and name[:5] == 'block': e = 1 if name[-1] == 'R' else -1; o.matrix_world = Matrix.Translation((e * 0.27, -0.02, 0)) @ Matrix.Translation((0, Y, 0)) @ Matrix.Rotation(-e * 0.17, 4, 'Z') @ Matrix.Translation((0, -Y, 0))
    else: o.matrix_world = Matrix.Identity(4)
CLY = Y + H - 0.088
if 'light' in st:
    from mathutils import Vector, Matrix
    K = np.load(f'{out}/set.npz'); z = np.load(f'{out}/paint.npz'); LR = 1024; FR = 512
    def scene(mode):
        sc = fresh(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 48 if mode[:4] != 'room' else 64; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 3; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1) if mode[:4] == 'room' else (0, 0, 0, 1); O = []
        nim = bpy.data.images.new('n', RES, RES, float_buffer=True, is_data=True); nim.pixels.foreach_set(np.dstack([z['n'] * 0.5 + 0.5, np.ones((RES, RES))]).astype(F4).ravel()); tgt = bpy.data.images.new('t', LR, LR, float_buffer=True, is_data=True); ft = bpy.data.images.new('f', FR, FR, float_buffer=True, is_data=True)
        def mat(img, nrm, alb=0.35):
            m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs['Color'].default_value = (alb,) * 3 + (1,); t.links.new(b.outputs[0], o.inputs[0]); ti = t.nodes.new('ShaderNodeTexImage'); ti.image = img; t.nodes.active = ti
            if nrm: i = t.nodes.new('ShaderNodeTexImage'); i.image = nim; k = t.nodes.new('ShaderNodeNormalMap'); k.space = 'OBJECT'; k.inputs['Strength'].default_value = 1; t.links.new(i.outputs[0], k.inputs['Color']); t.links.new(k.outputs[0], b.inputs['Normal'])
            return m
        M1, M0, MF = mat(tgt, True), mat(tgt, False), mat(ft, False, 0.05)
        for name in PARTS:
            if name == 'cleaver' and mode in ('open', 'roomopen'): continue
            me = bpy.data.meshes.new(name); me.from_pydata(K[name + '_v'].tolist(), [], K[name + '_t'].tolist()); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', K[name + '_u'].ravel()); me.materials.append(M1); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); [setattr(q, 'use_smooth', True) for q in me.polygons]; pose(o, name, mode in ('open', 'roomopen')); O.append(o)
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0.0, 0.02), rotation=(-np.pi / 2, 0, 0)); f = bpy.context.object; f.scale = (2.4, 1.8, 1); f.data.materials.append(MF)
        if mode == 'shut':   # stand-ins for the two hands
            for a, b, r in [((-0.36, Y + H + 0.035, 0.15), (-0.375, Y + H + 0.02, 0.30), 0.040), ((-0.375, Y + H + 0.01, 0.30), (-0.38, Y + H - 0.03, 0.40), 0.036)]: bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=[(p + q) / 2 for p, q in zip(a, b)]); o = bpy.context.object; o.scale = (r, r * 0.6, np.linalg.norm(np.subtract(a, b)) / 2 + r * 0.6); o.data.materials.append(M0)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.036, depth=0.26); o = bpy.context.object; o.data.materials.append(M0); c = next(q for q in O if q.name == 'cleaver').matrix_world; o.matrix_world = c @ Matrix.Translation((0.275, 0.25, 0.0)) @ Matrix.Rotation(np.pi / 2, 4, 'X')
        if mode[:4] != 'room': L = bpy.data.lights.new('l', 'SUN'); L.energy = np.pi; L.angle = 0.045; q = bpy.data.objects.new('l', L); q.rotation_euler = Vector(SUN).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(q)
        sc.render.bake.margin = 0; sc.render.bake.use_clear = False
        for o in sc.objects: o.select_set(False)
        def bake(L, img, n): 
            for o in L: o.select_set(True)
            bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=False, margin=0)
            for o in L: o.select_set(False)
            a = np.empty(n * n * 4, F4); img.pixels.foreach_get(a); return a.reshape(n, n, 4)[..., 0]
        return bake(O, tgt, LR), bake([f], ft, FR)
    from PIL import Image
    mk = np.asarray(Image.fromarray(((z['i'] >= 0) * 255).astype(np.uint8)).resize((LR, LR), Image.NEAREST)) > 0; r = {}
    for m in ('open', 'shut', 'room', 'roomopen'): r[m] = scene(m); say('lit', m, r[m][0].max())
    ci = np.asarray(Image.fromarray((z['i'] == list(PARTS).index('cleaver')).astype(np.uint8) * 255).resize((LR, LR), Image.NEAREST)) > 0; a = {m: np.where(ci, r['shut'][0], r[m][0]) if m == 'open' else r[m][0] for m in r}
    sm = np.zeros((RES, RES), F4); P_, N_, I_ = raster()   # the torn faces are seen only when it lies open: their light is of that hour, with a little of it thrown back from the right
    for k, name in ((0, 'blockL'), (1, 'blockR')): m = I_ == k; q = P_[m]; sm[m] = np.abs(q[:, 0] - seam(q)) < 0.007
    sm = np.asarray(Image.fromarray((sm * 255).astype(np.uint8)).resize((LR, LR), Image.NEAREST)) > 0; nn = np.asarray(Image.fromarray(((z['n'] @ C3(0.80, 0.25, 0.55)).clip(0, 1) * 255).astype(np.uint8)).resize((LR, LR), Image.BILINEAR)) / 255; a['room'] = np.where(sm, a['roomopen'], a['room']); a['open'] = np.where(sm, a['open'] + 0.62 * nn * a['roomopen'], a['open'])
    L = np.stack([np.sqrt(np.clip(spread(a[m], mk & (a[m] >= 0)), 0, 1)) for m in ('open', 'shut', 'room')], -1); np.savez(f'{out}/light.npz', l=L, f=np.stack([r[m][1] for m in ('open', 'shut', 'room')], -1)); say('l', save('shambles_l', L, q=80))
if 'pack' in st:
    # the floor: what fell through, and the shadow of the whole thing
    f = np.load(f'{out}/light.npz')['f']; n = len(f); g = np.linspace(-0.5, 0.5, n); Xf, Zf = np.meshgrid(g * 2.4, -g * 1.8 + 0.02); p = np.stack([Xf, 0 * Xf, Zf], -1).astype(F4); sun = gaussian_filter(f[..., 1], 1.0) / 0.68; amb = f[..., 2]; sh = 1 - np.clip(0.75 * sun + 0.40 * amb ** 1.4, 0, 1); pud = np.zeros_like(Xf); r = np.random.default_rng(9)
    for x, z_, s in [(-0.10, 0.40, 0.075), (-0.02, 0.36, 0.05), (0.42, 0.40, 0.035), (-0.05, 0.18, 0.07)] + [(r.normal(-0.02, 0.22), r.normal(0.42, 0.08), 0.004 * np.exp(r.uniform(0, 1.6))) for _ in range(26)]: pud = np.maximum(pud, 1.35 - np.hypot(Xf - x, (Zf - z_) * 1.1) / s * (0.7 + 0.6 * fbm(p, 16, x * 9)))
    k = sst(0.25, 0.42, pud); e = sst(0.0, 0.10, 0.5 - np.maximum(np.abs(g)[None], np.abs(g)[:, None])); al = np.clip(np.maximum(sh * 0.96, k * 0.9), 0, 1) * e; col = lay(np.zeros((n, n, 3), F4), k * (1 - 0.8 * sh), (0.115, 0.018, 0.018)); say('f', save('shambles_f', np.dstack([col, al]), q=80))
    import json, struct; K = np.load(f'{out}/set.npz'); B, VW, AC, ME, NO_ = b'', [], [], [], []   # 16 bits a number is plenty (KHR_mesh_quantization)
    for name in PARTS:
        V, T, U = K[name + '_v'], K[name + '_t'], K[name + '_u'].reshape(-1, 2); key = np.concatenate([V[T.ravel()], U], 1).round(6); _, fi, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v, u = key[fi, :3], key[fi, 3:]; c, e = (v.max(0) + v.min(0)) / 2, float((v.max(0) - v.min(0)).max() / 2); inv = inv.ravel(); assert len(v) < 65536
        for a, t, n, typ, ct, ex in ((np.pad(np.round((v - c) / e * 32767), ((0, 0), (0, 1))).astype('<i2'), 34962, len(v), 'VEC3', 5122, {'normalized': True, 'min': np.round((v - c) / e * 32767).min(0).tolist(), 'max': np.round((v - c) / e * 32767).max(0).tolist()}), (np.round(np.stack([u[:, 0], 1 - u[:, 1]], 1) * 65535).astype('<u2'), 34962, len(v), 'VEC2', 5123, {'normalized': True}), (inv.astype('<u2'), 34963, len(inv), 'SCALAR', 5123, {})):
            b = a.tobytes(); VW.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), 'target': t, **({'byteStride': a.shape[1] * 2} if t == 34962 else {})}); AC.append({'bufferView': len(VW) - 1, 'componentType': ct, 'count': n, 'type': typ, **ex}); B += b + b'\0' * (-len(b) % 4)
        n = len(AC); ME.append({'name': name, 'primitives': [{'attributes': {'POSITION': n - 3, 'TEXCOORD_0': n - 2}, 'indices': n - 1}]}); NO_.append({'name': name, 'mesh': len(ME) - 1, 'translation': c.tolist(), 'scale': [e] * 3})
    j = json.dumps({'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(NO_)))}], 'nodes': NO_, 'meshes': ME, 'accessors': AC, 'bufferViews': VW, 'buffers': [{'byteLength': len(B)}]}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(out + '/shambles.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + B); say('glb', os.path.getsize(out + '/shambles.glb') // 1024)
