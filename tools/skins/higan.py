# SAYONARA "See You in the Next One" (src/combat/vmHigan.js): a revolver that grew. Stems braided round a vein, a bulb for a drum, an oni whose jaw is the hammer.
#   python -I higan.py outdir [only=a,b] [preview]
# Space of sayonara.glb: muzzle -Z, up +Y. The grip keeps the old volume: the hands are fitted to it. Vertex colour: R = light in the hollows, G = dirt, B = bare ridge.
import sys, numpy as np, bpy, bmesh
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
args = sys.argv[1:]; out = args[0]; only = next((a[5:].split(',') for a in args if a.startswith('only=')), None); preview = 'preview' in args
f32 = lambda v: np.array(v, np.float32)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = p - f32(c); r = f32(r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def noise(p, f, s=0.0): return np.sin(p[..., 0] * f + 1.3 + s + 1.7 * np.sin(p[..., 1] * f * 0.61 + s)) * np.sin(p[..., 1] * f * 1.13 + 2.1 + s + 1.3 * np.sin(p[..., 2] * f * 0.53)) * np.sin(p[..., 2] * f * 0.93 + 0.7 + s)
def curve(P, n=8):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def wire(p, C, R, k=0.001, flute=0.0, fn=5):   # a rod through points with its own thickness at each; ribbed along its length like a stem
    d = np.full(p.shape[:-1], 9.0, np.float32); A = (p[:, 0, 0, 0], p[0, :, 0, 1], p[0, 0, :, 2]); grid = all((np.diff(v) > 0).all() for v in A)
    for i in range(len(C) - 1):
        a, b = f32(C[i]), f32(C[i + 1]); pad = 0.0135; lo = np.minimum(a, b) - pad; hi = np.maximum(a, b) + pad
        if grid: m = tuple(slice(*np.searchsorted(A[j], (lo[j], hi[j]))) for j in range(3))      # only the box round this piece: the grid is regular
        else: m = ((p > lo) & (p < hi)).all(-1)
        if d[m].size == 0: continue
        q = p[m]; e = b - a; h = np.clip(((q - a) @ e) / (e @ e + 1e-12), 0, 1); w = q - a - h[..., None] * e; v = np.linalg.norm(w, axis=-1) - (R[i] + (R[i + 1] - R[i]) * h)
        if flute: u = e / (np.linalg.norm(e) + 1e-12); n1 = np.cross(u, f32((0.31, 0.87, 0.38))); n1 /= np.linalg.norm(n1); an = np.arctan2(w @ np.cross(u, n1), w @ n1); v = v + flute * R[i] * (0.6 * np.cos(an * fn) + 0.4 * np.cos(an * (fn * 2 + 1) + 1.0))
        d[m] = smin(d[m], v, k)
    return d
def rod(p, P, r0, r1=None, k=0.001, n=8): C = curve(P, n); r1 = r0 if r1 is None else r1; return wire(p, C, np.linspace(r0, r1, len(C)), k)
def poly(y, z, V):   # signed distance to a closed outline in (z, y)
    V = np.array(V, float); d = np.full(y.shape, 9.0); s = np.ones(y.shape); n = len(V)
    for i in range(n):
        a, b = V[i], V[i - 1]; e = b - a; wz, wy = z - a[0], y - a[1]; t = np.clip((wz * e[0] + wy * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(wz - t * e[0], wy - t * e[1])); c1, c2, c3 = y >= a[1], y < b[1], e[0] * wy > e[1] * wz; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return d * s
PARTS = {}
def part(name, f, lo, hi, h, tris, kind, piv=(0, 0, 0)): PARTS[name] = (f, np.array(lo, float), np.array(hi, float), h, tris, kind, np.array(piv, float))

# ---- grip: the old outline, bound in black cord over ray skin, the crossings stand up
GRIP = [(0.038, 0.030), (0.036, 0.004), (0.041, -0.022), (0.045, -0.040), (0.047, -0.064), (0.040, -0.076), (0.032, -0.090), (0.036, -0.098), (0.104, -0.098), (0.108, -0.080), (0.105, -0.058), (0.097, -0.030), (0.084, -0.004), (0.072, 0.018), (0.062, 0.036)]
def gripbody(p, inset=0.0):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; o = poly(y, z, GRIP) + 0.010 + inset; w = np.interp(y, [-0.10, -0.075, -0.05, 0.0, 0.035], [0.0215, 0.0215, 0.0180, 0.0172, 0.0160]) - inset - 0.010
    a, b = np.maximum(o, 0), np.maximum(np.abs(x) - w, 0); return np.hypot(a, b) + np.minimum(np.maximum(o, np.abs(x) - w), 0) - 0.010
def grip(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = gripbody(p, 0.0012); u = y * 0.93 - (z - 0.07) * 0.36; t = (u + 0.078) / 0.0165; on = np.clip((u + 0.072) / 0.004, 0, 1) * np.clip((0.026 - u) / 0.004, 0, 1); v = (z - 0.07 - np.interp(y, [-0.09, 0.03], [0.012, -0.018])) / 0.030
    tri = np.abs(((t + 0.5) % 1) - 0.5); lift = 0
    for g in (1, -1): q = np.abs(((t + g * v * 0.5 + 0.25) % 1) - 0.5) * 2; band = np.clip((0.62 - q) / 0.12, 0, 1); lift = np.maximum(lift, band * (0.0013 + 0.0006 * np.cos(np.pi * (t + g * 0.25)) * g) * (1 - 0.18 * np.cos(q * 34)))
    ray = 0.00022 * (np.sin(x * 1900) * np.sin(y * 1900) * np.sin(z * 1900) + 1); return d - on * np.maximum(lift, ray) + (1 - on) * 0.00025 * noise(p, 420)
part('grip', grip, (-0.028, -0.104, 0.022), (0.028, 0.042, 0.114), 0.00075, 5200, 'cord')

# ---- the frame and the barrel: stems. Each leaves the grip, goes round the drum and is braided forward to the flower
CY, CZ = 0.051, -0.0635
AX = lambda k: 0.0600 + 0.0085 * k      # the barrel rises a little to the old muzzle
def braid(i, cw, n=26, R=0.0142, amp=0.0027):   # four one way, four the other, each over one and under the next
    P = []
    for k in np.linspace(0, 1, n): a = i * np.pi / 2 + (1 if cw else -1) * (4.6 * k + 0.0); r = (R + (1 if cw else -1) * amp * np.cos(4 * a)) * (1.10 - 0.20 * k + 0.32 * max(0, k - 0.90) / 0.10); P.append((np.cos(a) * r * 0.92, AX(k) + np.sin(a) * r * 1.12, -0.130 - 0.203 * k))
    return P
def knots(n, r, seed): g = np.random.default_rng(seed); t = np.linspace(0, 1, n); R = np.full(n, r); return R * (1 + 0.10 * np.sin(t * 31 + seed) + sum(0.42 * np.exp(-((t - c) / 0.018) ** 2) for c in g.uniform(0.08, 0.92, 3)))
def stems(p):
    d = np.full(p.shape[:-1], 9.0, np.float32); g = np.random.default_rng(4)
    for cw in (True, False):
        for i in range(4): C = curve(braid(i, cw), 3); d = smin(d, wire(p, C, knots(len(C), 0.0043, i + 9 * cw) * np.linspace(1.08, 0.84, len(C)), flute=0.13), 0.0006)
    # over and under the drum: the thick ones, then the thin ones that are wound about them
    W = []
    for s, y, r in ((-1, 0.0850, 0.0048), (0, 0.0885, 0.0052), (1, 0.0850, 0.0046), (-1, 0.0165, 0.0050), (0, 0.0130, 0.0052), (1, 0.0165, 0.0048)):
        up = y > 0.05; x = s * 0.0098; m = 1 if up else -1; C = [(s * 0.0060, 0.034 if up else 0.020, 0.052), (s * 0.0105, 0.052 if up else 0.0145, 0.036), (x * 1.15, y - 0.010 * (up), 0.018), (x, y + 0.0010 * m, -0.006), (x * 0.86, y - 0.0012 * m, -0.040), (x * 1.08, y + 0.0004, -0.078), (x * 0.95, y - 0.0040 * m, -0.112), (x * 0.9, y - 0.0125 * m, -0.136)]; Q = curve(C, 6); W.append(Q); d = smin(d, wire(p, Q, knots(len(Q), r, int(y * 9999) + s), flute=0.12), 0.0010)
    for j in range(9):
        Q = W[j % 6]; a0 = g.uniform(0, 6.28); w = g.uniform(5, 9) * (1 if j % 2 else -1); t0, t1 = sorted(g.uniform(0.0, 1.0, 2)); t0, t1 = t0 * 0.4, 0.6 + t1 * 0.4; T = np.linspace(t0, t1, 46); B = np.array([[np.interp(t, np.linspace(0, 1, len(Q)), Q[:, c]) for c in range(3)] for t in T]); q = 0.0062 + 0.0008 * np.sin(T * 21 + j)
        d = smin(d, wire(p, B + np.stack([np.cos(a0 + w * T * 2) * q, np.sin(a0 + w * T * 2) * q, 0 * T], 1), np.interp(T, [t0, t0 + 0.1, t1 - 0.2, t1], [0.0006, 0.0014, 0.0013, 0.0003])), 0.0008)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; rr = np.hypot(x, y - CY); an = np.arctan2(y - CY, x)
    # behind the drum they have grown together into a socket: a plait laid in a ring; in front of it, a throat
    for z0, R, r, n, turns in ((0.0055, 0.0262, 0.0046, 3, 5), (0.0125, 0.0225, 0.0044, 3, 4), (-0.1285, 0.0172, 0.0040, 3, 5)):
        for i in range(n): t = np.linspace(0, 2 * np.pi, 73); f = turns * t / 1 + i * 2 * np.pi / n; q = R + 0.0026 * np.cos(f); d = smin(d, wire(p, np.stack([np.cos(t) * q, CY + (0.004 if z0 < -0.1 else 0) + np.sin(t) * q, z0 + 0.0040 * np.sin(f)], 1), np.full(73, r * 0.72), flute=0.10), 0.0009)
    core = np.maximum(rr - 0.0245, np.abs(z - 0.013) - 0.0060) - 0.002; d = smin(d, core, 0.003)
    # roots: out of the socket, down round the head of the grip and up round the mask
    for i in range(13):
        a = i / 13 * 2 * np.pi + 0.2; s = np.cos(a); o = g.uniform(-1, 1, 4); C = [(s * 0.021, CY + np.sin(a) * 0.021, 0.012), (s * 0.0185 + 0.001 * o[0], CY - 0.004 + np.sin(a) * 0.016, 0.025), (s * 0.0150 + 0.002 * o[1], 0.040 + np.sin(a) * 0.009, 0.040 + 0.003 * o[2]), (s * 0.0165, 0.026 + np.sin(a) * 0.006, 0.049 + 0.004 * np.sin(a)), (s * 0.0172 + 0.001 * o[3], 0.012 - 0.006 * abs(o[0]), 0.054 + 0.010 * np.sin(a))]; Q = curve(C, 6); d = smin(d, wire(p, Q, np.linspace(0.0040, 0.0009, len(Q)), flute=0.10), 0.0014)
    for e in (-1, 1):      # they hold the mask by its edges
        for C, r in (([(e * 0.017, 0.066, 0.010), (e * 0.0225, 0.078, 0.021), (e * 0.0205, 0.093, 0.0335), (e * 0.0130, 0.1035, 0.0400), (e * 0.0040, 0.1068, 0.0425)], 0.0030), ([(e * 0.018, 0.058, 0.014), (e * 0.0225, 0.068, 0.025), (e * 0.0195, 0.0765, 0.0360), (e * 0.0165, 0.0840, 0.0420)], 0.0024), ([(e * 0.010, 0.090, 0.006), (e * 0.0140, 0.1020, 0.018), (e * 0.0070, 0.1085, 0.0330), (-e * 0.0030, 0.1075, 0.0400)], 0.0030)): Q = curve(C, 8); d = smin(d, wire(p, Q, np.linspace(r, r * 0.25, len(Q)), flute=0.10), 0.0010)
    G = [(0, 0.014, -0.052), (0.0006, -0.002, -0.050), (-0.0006, -0.0165, -0.036), (0.0004, -0.0195, -0.012), (0, -0.0178, 0.008), (0, -0.006, 0.022), (0, 0.006, 0.036)]; Q = curve(G, 8); d = smin(d, wire(p, Q, knots(len(Q), 0.0036, 2), flute=0.12), 0.002); t = np.linspace(0, 1, len(Q)); d = smin(d, wire(p, Q + np.stack([np.cos(t * 26) * 0.0040, np.sin(t * 26) * 0.0030, np.sin(t * 26) * 0.0030], 1), np.interp(t, [0, 0.1, 0.8, 1], [0.0012, 0.0014, 0.0011, 0.0003])), 0.0007)
    # thorns: curved, all of them point back at the one who holds it
    def thorn(d, a, n, l): a = np.array(a, float); n = np.array(n, float); n /= np.linalg.norm(n); b = np.array((0, 0, 1.0)); return smin(d, wire(p, np.array([a, a + n * l * 0.5 + b * l * 0.12, a + n * l * 0.85 + b * l * 0.5]), [l * 0.24, l * 0.13, 0.0001]), 0.0010)
    for k, l in ((9, 0.0065), (17, 0.0080), (27, 0.0055), (35, 0.0070)): d = thorn(d, Q[k], (0.15 * (-1) ** k, -1, 0), l)
    for i in range(16): k = 0.06 + 0.86 * i / 15; a = i * 2.39; q = 0.0172 * (1.10 - 0.20 * k); d = thorn(d, (np.cos(a) * q * 0.92, AX(k) + np.sin(a) * q * 1.12, -0.130 - 0.203 * k), (np.cos(a), np.sin(a), 0), 0.0062 + 0.0030 * ((i * 7) % 5) / 4)
    for i in range(7): d = thorn(d, W[(1, 0, 2, 4, 1, 3, 5)[i]][(8, 14, 20, 12, 26, 22, 17)[i]], ((0, -.8, .8, 0, .2, -.8, .8)[i], (1, .7, .7, -1, 1, -.6, -.6)[i], 0), 0.0075)
    d = smax(d, -(np.maximum(rr - 0.0264, np.abs(z - CZ + 0.004) - 0.0585)), 0.0010)      # the room the drum turns in
    d = smax(d, -(np.maximum(np.maximum(np.abs(x) - 0.0150, np.abs(y - 0.070) - 0.013), np.abs(z - 0.054) - 0.022)), 0.002)      # where the jaw moves
    d = smax(d, -(np.hypot(x / 0.92, (y - AX(np.clip((-0.130 - z) / 0.203, 0, 1))) / 1.12) - 0.0088 + 9 * (z > -0.120)), 0.001)      # the bed of the vein
    return d + 0.00028 * noise(p, 420) + 0.00045 * noise(p, 120, 2)
part('stems', stems, (-0.036, -0.030, -0.345), (0.036, 0.100, 0.058), 0.00080, 21000, 'stem')

# thorns and the hooks that hold the plate
def plate(p):   # black lacquer, chipped at the edge; the old lettering lies on it
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; e = poly(y, z, [(-0.258, 0.034), (-0.248, 0.0225), (-0.105, 0.0215), (-0.092, 0.028), (-0.090, 0.040), (-0.100, 0.0475), (-0.246, 0.0480)]) + 0.0022 * np.clip(noise(p, 120, 3) + 0.5 * noise(p, 260, 1) - 0.55, 0, 1); d = np.maximum(e, np.abs(x - 0.0182) - 0.0020)
    rim = np.maximum(np.abs(e + 0.0014) - 0.0011, np.abs(x - 0.0198) - 0.0012); return np.minimum(smax(d, -9 + 0 * d, 0.001), rim)
part('plate', plate, (-0.024, 0.018, -0.262), (0.024, 0.052, -0.086), 0.0008, 3000, 'lacquer')

# ---- the drum: a bulb of six chambers, skin drawn over each, veins between them
def bulb(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, y); a = np.arctan2(y, x); w = np.interp(z, [-0.056, -0.050, -0.036, -0.005, 0.030, 0.044, 0.052, 0.058], [0.0085, 0.0150, 0.0215, 0.0232, 0.0225, 0.0200, 0.0140, 0.0080]); lobe = np.abs(np.cos(3 * a)); d = r - w * (0.835 + 0.165 * lobe ** 0.55)
    d = np.maximum(d * 0.8, np.abs(z) - 0.057); return d + 0.00022 * noise(p, 520)
part('bulb', bulb, (-0.027, -0.027, -0.060), (0.027, 0.027, 0.061), 0.0009, 3000, 'bulb', (0, 0, 0))
def husk(p):   # what is left of the outer skin: fibres that run from the root to the neck
    d = np.full(p.shape[:-1], 9.0, np.float32)
    for i in range(6):
        for j in (-1, 1):
            a = (i + 0.5) / 6 * 2 * np.pi; C = [(np.cos(a + j * 0.16 * np.sin(k * 5 + i)) * q, np.sin(a + j * 0.16 * np.sin(k * 5 + i)) * q, zz) for k, (q, zz) in enumerate(((0.0060, 0.0600), (0.0190, 0.0500), (0.0222, 0.0300), (0.0228, 0.0), (0.0214, -0.0330), (0.0150, -0.0510), (0.0075, -0.0590)))]; d = smin(d, rod(p, C, 0.0014, 0.0010, n=6), 0.0010)
    for z0, R in ((0.0565, 0.0085), (-0.0560, 0.0088)): q = np.hypot(np.hypot(p[..., 0], p[..., 1]) - R, p[..., 2] - z0) - 0.0024; d = smin(d, q, 0.002)
    return d + 0.0002 * noise(p, 600)
def vein(p): x, y, z = p[..., 0], p[..., 1], p[..., 2]; k = np.clip((-0.130 - z) / 0.203, 0, 1); an = np.arctan2(y - AX(k), x); r = 0.0098 + 0.0010 * np.sin(z * 210) + 0.0006 * np.sin(z * 470 + 2 * an); return smax(np.hypot(x / 0.92, (y - AX(k)) / 1.12) - r, np.abs(z + 0.232) - 0.1055, 0.004) + 0.0003 * noise(p, 300)
part('vein', vein, (-0.016, 0.044, -0.345), (0.016, 0.084, -0.122), 0.0010, 1400, 'bulb')
part('husk', husk, (-0.027, -0.027, -0.064), (0.027, 0.027, 0.064), 0.0008, 3600, 'stem', (0, 0, 0))

# ---- the oni: a small mask the stems have grown round. Faces the one who holds it (+Z). The jaw hangs on the axis of the hammer
S = 0.056; FC = np.array((0, 0.0865, 0.030))
def loc(p): q = (p - f32(FC)) / S; return np.stack([q[..., 0], q[..., 2], q[..., 1]], -1)      # x right, y toward the eye of the player, z up
def sym(q): r = q.copy(); r[..., 0] = np.abs(r[..., 0]); return r
def cap(q, a, b, r0, r1): a, b = f32(a), f32(b); e = b - a; h = np.clip(((q - a) @ e) / (e @ e), 0, 1); return np.linalg.norm(q - a - h[..., None] * e, axis=-1) - (r0 + (r1 - r0) * h)
def chain(q, P, R, k): d = cap(q, P[0], P[1], R[0], R[1]); return d if len(P) == 2 else [d := smin(d, cap(q, P[i], P[i + 1], R[i], R[i + 1]), k) for i in range(1, len(P) - 1)][-1]
def tilt(q, c, a): v = q - f32(c); s, k = np.sin(a), np.cos(a); r = v.copy(); r[..., 0] = v[..., 0] * k + v[..., 2] * s; r[..., 2] = -v[..., 0] * s + v[..., 2] * k; return r
def face(p, broken=False):
    q = loc(p); s = sym(q); d = ell(q, (0, -0.10, 0.13), (0.33, 0.36, 0.40)); d = smin(d, ell(s, (0.10, 0.10, 0.02), (0.22, 0.20, 0.20)), 0.08)
    d = smin(d, chain(s, [(0.030, 0.290, 0.095), (0.12, 0.300, 0.165), (0.235, 0.215, 0.285), (0.31, 0.08, 0.35)], [0.055, 0.062, 0.046, 0.02], 0.03), 0.030)
    d = smin(d, chain(s, [(0.045, 0.300, 0.150), (0.030, 0.265, 0.265), (0.060, 0.215, 0.350)], [0.030, 0.020, 0.010], 0.02), 0.020); d = smin(d, chain(s, [(0.12, 0.285, 0.205), (0.155, 0.215, 0.310)], [0.022, 0.008], 0.02), 0.020); d = smax(d, q[..., 2] - 0.365 + 0.02 * np.sin(q[..., 0] * 23) + 0.25 * np.abs(q[..., 0]), 0.02)
    d = smin(d, cap(q, (0, 0.285, 0.10), (0, 0.405, -0.035), 0.036, 0.050), 0.04); d = smin(d, ell(s, (0.058, 0.350, -0.055), (0.044, 0.05, 0.034)), 0.02); d = smax(d, -ell(s, (0.038, 0.385, -0.078), (0.018, 0.045, 0.018)), 0.008)
    d = smin(d, chain(s, [(0.10, 0.27, -0.045), (0.20, 0.235, 0.0), (0.300, 0.09, 0.075)], [0.030, 0.058, 0.030], 0.04), 0.032)
    for i in range(3): d = smax(d, -chain(s, [(0.085 + 0.03 * i, 0.345 - 0.02 * i, -0.075 - 0.02 * i), (0.170 + 0.03 * i, 0.275 - 0.015 * i, -0.065 - 0.018 * i), (0.255 + 0.015 * i, 0.150, 0.0 - 0.02 * i)], [0.010, 0.014, 0.006], 0.02), 0.022)      # it has been grinning a long time
    e = tilt(s, (0.150, 0.27, 0.070), 0.42); d = smin(d, ell(e, (0, -0.02, 0), (0.114, 0.105, 0.066)), 0.018); d = smax(d, -ell(e, (0, 0, 0), (0.094, 0.17, 0.045)), 0.010)
    LIP = [(0, 0.335, -0.135), (0.09, 0.315, -0.150), (0.18, 0.245, -0.125), (0.255, 0.13, -0.05), (0.285, 0.05, 0.03)]; d = smin(d, chain(s, LIP, [0.030, 0.030, 0.026, 0.020, 0.010], 0.02), 0.018)
    ax = np.abs(q[..., 0]); zc = np.interp(ax, [0, 0.09, 0.18, 0.255, 0.285, 0.36], [-0.140, -0.155, -0.132, -0.055, 0.02, 0.10]); d = smax(d, zc - 0.012 - q[..., 2], 0.012); d = smax(d, -ell(q, (0, -0.14, 0.13), (0.285, 0.36, 0.345)), 0.012); d = smax(d, -0.16 - q[..., 1], 0.01)
    if broken:   # the other brother: from the left brow down to the lip there is no face any more
        ln = q[..., 0] + 0.055 + 0.10 * (q[..., 2] - 0.05) + 0.035 * np.sin(q[..., 2] * 17) + 0.022 * np.sin(q[..., 2] * 41 + 1); d = smax(d, -np.maximum(ln, -0.155 - 0.3 * q[..., 0] - q[..., 2] + 0.02 * np.sin(q[..., 0] * 40)), 0.006)
        for a, b, c in ((-0.10, 9, 0.6), (-0.21, 13, 2.0)): w = q[..., 0] - a - 0.045 * np.sin(q[..., 2] * b + c); d = smax(d, -np.maximum(np.abs(w) - 0.007, 0.05 - q[..., 1]), 0.004)
    return (d + 0.0022 * noise(q, 38) + 0.0016 * noise(q, 83, 1)) * S
def jaw(p):
    q = loc(p + f32((0, 0.054, 0.027))); s = sym(q); L = [(0, 0.300, -0.33), (0.09, 0.275, -0.315), (0.18, 0.20, -0.265), (0.250, 0.09, -0.175), (0.275, -0.02, -0.06)]; d = chain(s, L, [0.044, 0.042, 0.038, 0.034, 0.030], 0.02); d = smin(d, ell(q, (0, 0.275, -0.42), (0.095, 0.080, 0.095)), 0.05); d = smin(d, chain(s, [(0.09, 0.23, -0.39), (0.24, 0.05, -0.21)], [0.040, 0.028], 0.05), 0.05)
    d = smin(d, chain(q, [(0, 0.23, -0.40), (0, 0.10, -0.50), (0, -0.05, -0.58)], [0.055, 0.050, 0.060], 0.03), 0.05)      # what it hangs on
    return (d + 0.0025 * noise(q, 38)) * S
def teeth(p, up):
    s = sym(p); L = np.array([(0, 0.335, -0.135), (0.09, 0.315, -0.150), (0.18, 0.245, -0.125), (0.255, 0.13, -0.05)] if up else [(0, 0.300, -0.33), (0.09, 0.275, -0.315), (0.18, 0.20, -0.265), (0.250, 0.09, -0.175)], float); d = np.full(p.shape[:-1], 9.0); seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    for i in range(6):
        t = 0.026 + 0.050 * i; c = np.array([np.interp(t, seg, L[:, k]) for k in range(3)]); fang = i == (2 if up else 3); n = (0.150 if up else 0.120) if fang else (0.052, 0.050, 0, 0.050, 0.044, 0.034)[i] if up else (0.040, 0.042, 0.044, 0, 0.038, 0.03)[i]; g = -1 if up else 1; c = c + np.array((0, -0.012, g * 0.014)); m = c + np.array((0.004, 0.016 if fang else 0, g * n * 0.55)); e = c + np.array((0, 0.0, g * n)); r = 0.026 if fang else 0.0225; d = np.minimum(d, smin(cap(s, c, m, r, r * 0.72), cap(s, m, e, r * 0.72, 0.003 if fang else r * 0.4), 0.008))
    return d * S
def horns(p, broken=False):   # laid back along the barrel, so they never stand in the line of sight
    q = p.copy()
    if not broken: q[..., 0] = np.abs(q[..., 0])
    C = curve([(0.0095, 0.1045, 0.030), (0.0165, 0.1125, 0.018), (0.0215, 0.1130, -0.004), (0.0205, 0.1080, -0.032), (0.0150, 0.1065, -0.060), (0.0120, 0.1090, -0.082)], 10); d = wire(q, C, np.interp(np.linspace(0, 1, len(C)), [0, 0.15, 0.6, 1], [0.0050, 0.0043, 0.0026, 0.0003])); return d + 0.00035 * np.sin(q[..., 2] * 1500 + q[..., 0] * 300) * np.clip((q[..., 2] + 0.07) * 16, 0, 1) + 0.0002 * noise(p, 400)
flo, fhi = FC + S * np.array((-0.42, -0.20, -0.20)), FC + S * np.array((0.42, 0.52, 0.48)); HP = np.array((0, 0.054, 0.027))
part('face', face, flo, fhi, 0.00052, 5200, 'mask'); part('faceB', lambda p: face(p, True), flo, fhi, 0.00052, 4200, 'mask')
part('jaw', jaw, flo - HP - np.array((0, 0.030, 0.012)), fhi - HP - np.array((0, 0.018, 0)), 0.00055, 2200, 'mask', (0, 0, 0))
part('teeth', lambda p: teeth(loc(p), True), flo, fhi, 0.00050, 1300, 'tooth'); part('teethJ', lambda p: teeth(loc(p + f32(HP)), False), flo - HP - np.array((0, 0.02, 0)), fhi - HP, 0.00050, 1200, 'tooth')
part('horns', horns, (-0.030, 0.096, -0.090), (0.030, 0.120, 0.040), 0.00065, 1800, 'horn'); part('hornB', lambda p: horns(p, True), (-0.004, 0.096, -0.090), (0.030, 0.120, 0.040), 0.00065, 1000, 'horn')
part('trigger', lambda p: smin(rod(p, [(0, 0.004, 0.003), (0, -0.006, 0.000), (0, -0.014, -0.0035), (0, -0.021, -0.0085)], 0.0026, 0.0006), rod(p, [(-0.002, 0.003, 0.003), (0.002, 0.003, 0.003)], 0.003), 0.002), (-0.008, -0.026, -0.014), (0.008, 0.010, 0.010), 0.0005, 420, 'horn')

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; made = []
for name, (f, lo, hi, H, tris, kind, piv) in PARTS.items():
    if only and name not in only: continue
    ax = [np.arange(lo[k], hi[k] + H, H, dtype=np.float32) for k in range(3)]; D = np.concatenate([f(np.stack(np.meshgrid(a, ax[1], ax[2], indexing='ij'), -1)).astype(np.float32) for a in np.array_split(ax[0], 8)]); V, T, _, _ = marching_cubes(D, 0, spacing=(H,) * 3)
    k = 0.0030 if kind != 'mask' else 0.0022; cav = gaussian_filter(D, k / H) - D; fine = gaussian_filter(D, 0.0010 / H) - D; ix = tuple(np.clip(np.round(V / H).astype(int), 0, np.array(D.shape) - 1).T); cv, fn = cav[ix], fine[ix]; nz = lambda v: (v - np.median(v)) / (np.percentile(np.abs(v - np.median(v)), 92) + 1e-9)
    c, e = nz(cv), nz(fn); V = V + lo; me = bpy.data.meshes.new(name); me.from_pydata((V - piv).tolist(), [], T[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.stack([np.clip(0.80 + 0.45 * np.minimum(c, 0.4) if False else 0.80 - 0.45 * np.clip(-c, -0.4, 1.4), 0.06, 1), np.clip(-e, 0, 1), np.clip(e, 0, 1), np.ones(len(V))], 1).astype(np.float32).ravel()); me.color_attributes.active_color = a
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    for q in o.data.polygons: q.use_smooth = True
    o.data.materials.append(bpy.data.materials.get(kind) or bpy.data.materials.new(kind)); made.append(o); print('N', name, len(o.data.polygons), [round(v, 4) for v in o.dimensions], flush=True)
if not only: bpy.ops.export_scene.gltf(filepath=out + '/higan.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=False, export_materials='EXPORT')
if preview:
    from mathutils import Vector, Matrix
    for o in made:
        if o.name in ('bulb', 'husk'): o.location = (0, 0.051, -0.072)
        if o.name in ('jaw', 'teethJ'): o.location = HP.tolist()
        if o.name == 'trigger': o.location = (0, 0.010, 0.003)
        if o.name in ('faceB', 'hornB'): o.hide_render = True
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.16, 0.16, 0.19, 1); sc.view_settings.view_transform = 'Standard'
    for n, col, mt, r in (('cord', (0.03, 0.02, 0.02), 0, 0.6), ('stem', (0.022, 0.026, 0.017), 0, 0.3), ('lacquer', (0.012, 0.008, 0.009), 0, 0.08), ('bulb', (0.30, 0.006, 0.012), 0, 0.12), ('mask', (0.42, 0.36, 0.28), 0, 0.35), ('tooth', (0.5, 0.38, 0.2), 0, 0.3), ('horn', (0.05, 0.03, 0.025), 0, 0.3)):
        M = bpy.data.materials.get(n)
        if not M: continue
        M.use_nodes = True; T = M.node_tree; B = T.nodes['Principled BSDF']; B.inputs['Metallic'].default_value = mt; B.inputs['Roughness'].default_value = r; v = T.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; sp = T.nodes.new('ShaderNodeSeparateColor'); mx = T.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*[c * 0.12 for c in col], 1); mx.inputs[7].default_value = (*col, 1); T.links.new(v.outputs[0], sp.inputs[0]); T.links.new(sp.outputs[0], mx.inputs[0]); T.links.new(mx.outputs[2], B.inputs['Base Color'])
    for l, e, col, sz in (((0.5, 0.7, 0.5), 9, (1, 0.95, 0.88), 0.3), ((-0.6, 0.3, -0.5), 9, (0.7, 0.78, 1), 0.4), ((-0.4, 0.1, 0.6), 4, (1, 0.8, 0.7), 0.4)):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.color = col; L.size = sz; q = bpy.data.objects.new('l', L); q.location = l; q.rotation_euler = (Vector((0, 0.03, -0.1)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    def shot(n, eye, to, fov, res):
        c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); c.clip_start = 0.01; q = bpy.data.objects.new('c', c); z = (Vector(eye) - Vector(to)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); q.matrix_world = Matrix(((x.x, y.x, z.x, eye[0]), (x.y, y.y, z.y, eye[1]), (x.z, y.z, z.z, eye[2]), (0, 0, 0, 1))); sc.collection.objects.link(q); sc.camera = q; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{out}/pv_{n}.png'; bpy.ops.render.render(write_still=True)
    shot('side', (-0.95, 0.08, -0.12), (0, 0.01, -0.12), 28, (1100, 560)); shot('fp', (-0.13, 0.20, 0.34), (0, 0.05, -0.05), 40, (900, 700))
