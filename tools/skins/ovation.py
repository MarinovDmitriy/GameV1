# VICTORIA "A Standing Ovation" (src/combat/vmOvation.js): a theatre that was made to be a gun. A grand piano for a body, an opera box at the back of it, and in the box the prima.
# Curtain, skirt, keys, strings and everything that moves are drawn by the runtime; here is what is turned, cast and cut.
#   python -I ovation.py outdir [only=a,b] [preview]
# Space of victoria.glb: muzzle -Z, up +Y. Grip and fore grip keep the old volume, the fingers of tools/skins/hands.mjs are cut out of them. Vertex colour: R = light in the hollows, G = dirt, B = bare ridge.
import sys, re, os, numpy as np, bpy, bmesh
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
args = sys.argv[1:]; out = args[0]; only = next((a[5:].split(',') for a in args if a.startswith('only=')), None); preview = 'preview' in args
f32 = lambda v: np.array(v, np.float32)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def curve(P, n=8):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def wire(p, C, R, k=0.001, pad=0.02):   # a rod through points with its own thickness at each
    R = np.broadcast_to(np.asarray(R, float), (len(C),)); d = np.full(p.shape[:-1], 9.0, np.float32)
    for i in range(len(C) - 1):
        a, b = f32(C[i]), f32(C[i + 1]); lo, hi = np.minimum(a, b) - pad, np.maximum(a, b) + pad; m = ((p > lo) & (p < hi)).all(-1)
        if not m.any(): continue
        q = p[m]; e = b - a; h = np.clip(((q - a) @ e) / (e @ e + 1e-12), 0, 1); v = np.linalg.norm(q - a - h[..., None] * e, axis=-1) - (R[i] + (R[i + 1] - R[i]) * h); d[m] = smin(d[m], v, k)
    return d
def rod(p, P, r0, r1=None, k=0.001, n=8): C = curve(P, n); return wire(p, C, np.linspace(r0, r0 if r1 is None else r1, len(C)), k)
def poly(y, z, V):   # signed distance to a closed outline in (z, y)
    V = np.array(V, float); d = np.full(y.shape, 9.0); s = np.ones(y.shape)
    for i in range(len(V)):
        a, b = V[i], V[i - 1]; e = b - a; wz, wy = z - a[0], y - a[1]; t = np.clip((wz * e[0] + wy * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(wz - t * e[0], wy - t * e[1])); c1, c2, c3 = y >= a[1], y < b[1], e[0] * wy > e[1] * wz; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return d * s
def slab(o, x, w, r): a, b = o + r, np.abs(x) - w + r; return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r      # outline o given the half thickness w, its edges rounded by r
def lancet(u, v, w, h):   # a pointed arch: u across, v up from the sill, w half width, h height of the straight part
    q = np.abs(u); arch = np.hypot(q + w * 0.55, np.maximum(v - h, 0)) - w * 1.55; return np.maximum(np.where(v > h, arch, q - w), -v)
def tip(w): return w * 1.4465    # how far the point stands above the straight part
PARTS = {}
def part(name, f, lo, hi, h, tris, kind, piv=(0, 0, 0)): PARTS[name] = (f, np.array(lo, float), np.array(hi, float), h, tris, kind, np.array(piv, float))

# ---- the hands that hold it (millimetres, src/combat/vmHands.js): nothing may stand where they are
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/combat/vmHands.js'), encoding='utf8').read(); H = eval(re.search(r'victoria: (\[\[.*?\]\]),\n', src).group(1))
def hand(p, h, grow=0.0):
    P = np.array(h[4:], float).reshape(-1, 3) / 1000; F = P[1:].reshape(5, 4, 3); k = h[0] / 1000; d = np.full(p.shape[:-1], 9.0, np.float32)
    for i, f in enumerate(F): r = np.array([0.0112, 0.0098, 0.0086, 0.0074]) * k * (1.12 if i == 0 else 0.92 if i == 4 else 1); d = np.minimum(d, wire(p, f, r, 0.002, 0.03))
    return d - grow


def torus(p, c, R, r): return np.hypot(np.hypot(p[..., 0] - c[0], p[..., 2] - c[2]) - R, p[..., 1] - c[1]) - r
def ball(p, c, r): return np.sqrt(((p - f32(c)) ** 2).sum(-1)) - r
def egg(p, c, r): q = (p - f32(c)) / f32(r); k = np.sqrt((q ** 2).sum(-1)); return (k - 1) * min(r)
def box(p, c, h, r): q = np.abs(p - f32(c)) - f32(h) + r; return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r

# ---- the opera box at the back: a round stage on the axis (0, SZ), its floor at FL, the rail of the curtain at RY
SZ, FL, RY = 0.0780, 0.0500, 0.1475
def rz(p): return np.hypot(p[..., 0], p[..., 2] - SZ), np.arctan2(p[..., 0], p[..., 2] - SZ)      # angle 0: toward the player
def tower(p):      # lacquer: the parapet with the pit behind it, the stage, the roof
    r, a = rz(p); y = p[..., 1]; d = poly(y, r, [(-0.02, 0.0110), (-0.02, FL), (0.0500, FL), (0.0530, 0.0465), (0.0538, 0.0420), (0.0512, 0.0375), (0.0520, 0.0350), (0.0470, 0.0290), (0.0370, 0.0265), (0.0350, 0.0245), (0.0240, 0.0190), (0.0160, 0.0110)])
    d = smax(d, -np.maximum(np.maximum(0.0425 - r, r - 0.0500), 0.0345 - y), 0.0006); d = smin(d, np.hypot(r - 0.0505, y - FL + 0.0002) - 0.0013, 0.0008)      # the pit, out of which they reach
    roof = np.maximum(np.maximum(r - 0.0505, RY + 0.0005 - y), y - RY - 0.0040 - 0.0110 * np.clip(1 - (r / 0.0505) ** 2, 0, 1) ** 0.65); roof = np.maximum(roof, -np.maximum(r - 0.0455, y - RY - 0.0025)); d = np.minimum(d, roof)
    back = np.maximum(np.maximum(np.abs(p[..., 0]) - 0.0215, np.abs(p[..., 2] - 0.0290) - 0.0060), np.maximum(y - RY - 0.0030, 0.030 - y)); d = smin(d, smax(back, 0.0440 - r, 0.001), 0.0016)
    return smax(d, -hand(p, H[0], 0.0004), 0.002)
part('tower', tower, (-0.0570, 0.008, 0.0200), (0.0570, 0.166, 0.1350), 0.00080, 2600, 'lacquer')
def trim(p):      # brass: rails, columns, ribs of the roof, garlands on the parapet, the hoods of the footlights
    r, a = rz(p); y = p[..., 1]; q = p - f32((0, 0, SZ)); s = np.stack([np.abs(q[..., 0]), y, q[..., 2]], -1)
    d = np.hypot(r - 0.0520, y - FL - 0.0010) - 0.0014; d = np.minimum(d, np.hypot(r - 0.0420, y - FL - 0.0004) - 0.0011); d = np.minimum(d, np.hypot(r - 0.0512, y - RY + 0.0010) - 0.0017); d = smin(d, np.hypot(r - 0.0512, y - RY - 0.0040) - 0.0012, 0.0006); d = np.minimum(d, np.hypot(r - 0.0465, y - RY + 0.0036) - 0.0009); d = np.minimum(d, np.hypot(r - 0.0522, y - 0.0362) - 0.0010)
    for k in range(2): A = [1.72, 2.36][k]; c = f32((np.sin(A) * 0.0505, 0, np.cos(A) * 0.0505)); v = np.hypot(s[..., 0] - c[0], s[..., 2] - c[2]); R = np.interp(y, [FL, 0.054, 0.056, 0.060, 0.090, 0.136, 0.139, 0.142, RY], [0.0030, 0.0028, 0.0017, 0.0021, 0.0018, 0.0014, 0.0024, 0.0020, 0.0030]); d = smin(d, np.maximum(v - R, np.maximum(FL - y, y - RY)), 0.0006)      # four thin columns, behind and beside her
    t = ((a / (2 * np.pi) * 12 + 0.5) % 1 - 0.5) * 2 * np.pi / 12; top = RY + 0.0042 + 0.0110 * np.clip(1 - (r / 0.0505) ** 2, 0, 1) ** 0.65; d = smin(d, np.maximum(np.hypot(r * np.sin(t), y - top) - 0.0009, r - 0.0505), 0.0004); d = smin(d, np.where(r < 0.012, wire(p, np.array([(0, RY + 0.0135, SZ), (0, RY + 0.0180, SZ), (0, RY + 0.0200, SZ), (0, RY + 0.0270, SZ)]), [0.0042, 0.0014, 0.0026, 0.0004], 0.001), 9), 0.0010)
    # a frieze of leaning leaves on the ring, garlands under the parapet that hang from twelve nails
    t = ((a / (2 * np.pi) * 36) % 1 - 0.5) * 2 * np.pi / 36; h = np.clip((y - RY - 0.0040) / 0.0060, 0, 1); d = smin(d, np.maximum(np.hypot(r * np.sin(t) + 0.0010 * h, (r - 0.0512 - 0.0014 * h * h)) - 0.0019 * (1 - h) ** 0.6, np.maximum(RY + 0.0040 - y, y - RY - 0.0100)), 0.0006)
    t = ((a / (2 * np.pi) * 12) % 1 - 0.5); u = t * 2 * np.pi / 12 * r; ys = 0.0404 + 0.0045 * (t * 2) ** 2; d = np.minimum(d, np.hypot(y - ys, r - 0.0532) - 0.0011 - 0.0006 * (1 - (2 * t) ** 2) * (0.5 + 0.5 * np.cos(u * 3400))); t = ((a / (2 * np.pi) * 12 + 0.5) % 1 - 0.5) * 2 * np.pi / 12 * r; d = np.minimum(d, np.sqrt(t * t + (y - 0.0449) ** 2 + (r - 0.0530) ** 2) - 0.0019); d = smin(d, np.maximum(np.hypot(t, r - 0.0532) - 0.0007, np.maximum(y - 0.0440, 0.0388 - y)), 0.0004)
    for i in range(7):      # shells: light falls out of them on her, not on you
        A = (i - 3) * 0.36; c = f32((np.sin(A) * 0.0395, FL, np.cos(A) * 0.0395 + SZ)); e = f32((np.sin(A), 0, np.cos(A))); v = p - c; k = v @ e; h = v[..., 1]; w = v[..., 0] * e[2] - v[..., 2] * e[0]; R = np.sqrt((k + 0.0030) ** 2 + (h - 0.0004) ** 2 + (w * 0.92) ** 2); fl = 0.00035 * np.cos(np.arctan2(w, h + 0.001) * 9); d = np.minimum(d, np.maximum(np.maximum(np.abs(R - 0.0050 - fl) - 0.0006, -k - 0.0006), -h - 0.0002))
    return smax(d, -hand(p, H[0], 0.0004), 0.002)
part('trim', trim, (-0.0570, 0.0330, 0.0230), (0.0570, 0.1760, 0.1340), 0.00055, 6800, 'brass')

# ---- the case: a grand piano seen as a gun. Straight on the player's side of the lid, S-curved toward the muzzle, open on top
SIDE = [(0.040, 0.1030), (-0.330, 0.1030), (-0.372, 0.1010), (-0.402, 0.0960), (-0.410, 0.0880), (-0.402, 0.0790), (-0.352, 0.0735), (-0.300, 0.0670), (-0.252, 0.0560), (-0.228, 0.0420), (-0.214, 0.0290), (-0.198, 0.0240), (-0.152, 0.0235), (-0.146, 0.006), (-0.1435, -0.012), (-0.049, -0.012), (-0.045, 0.004), (-0.038, 0.0165), (0.016, 0.0175), (0.050, 0.0220), (0.0550, 0.040)]
CW = lambda z: np.interp(z, [-0.412, -0.395, -0.370, -0.340, -0.310, -0.280, -0.250, -0.215, -0.170, 0.05], [0.0075, 0.0118, 0.0140, 0.0156, 0.0182, 0.0212, 0.0236, 0.0244, 0.0226, 0.0226])
def panel(y, z): c = np.maximum(np.abs(z + 0.0720) - 0.0840 + 0.009, 0); e = np.maximum(np.abs(y - 0.0655) - 0.0215 + 0.009, 0); return np.maximum(np.hypot(c, e) - 0.009, np.maximum(np.abs(z + 0.0720) - 0.0840, np.abs(y - 0.0655) - 0.0215))
WELL = (-0.372, -0.012, 0.0850)
def case(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); o = poly(y, z, SIDE); w = CW(z) * np.interp(y, [-0.012, 0.010, 0.024, 0.1035], [0.88, 0.92, 1, 1]); d = slab(o, x, w, 0.0036); wl = np.maximum(np.maximum(ax - w + 0.0034, 0.0850 - y), np.maximum(z - WELL[1], WELL[0] - z)); d = smax(d, -wl, 0.0008)
    d = smin(d, np.hypot(np.maximum(np.abs(o + 0.0042) - 0.0006, 0), ax - w + 0.0004) - 0.0011 + 9 * (y < 0.094), 0.0006); d = smax(d, -np.maximum(panel(y, z), 0.0196 - ax), 0.0004)      # a moulding under the rim; the bed of the name
    d = smin(d, np.hypot(np.maximum(np.abs(o + 0.0040) - 0.0004, 0), ax - w + 0.0002) - 0.0010 + 9 * (y > 0.092) + 9 * (z > -0.160), 0.0006); d = smax(d, -(np.hypot(o + 0.0072, ax - w - 0.0002) - 0.0008 + 9 * (z > -0.160)), 0.0004)
    s = np.stack([ax, y, z], -1); d = smin(d, box(s, (0.0150, 0.0262, -0.0720), (0.0170, 0.0024, 0.0755), 0.0012), 0.0014)      # the key bed and its cheeks
    for zc in (-0.1455, 0.0015): C = [(0.0215, 0.0400, zc), (0.0290, 0.0385, zc), (0.0318, 0.0330, zc), (0.0310, 0.0262, zc)]; d = smin(d, rod(s, C, 0.0026, 0.0022), 0.0016)
    d = smin(d, rod(p, [(0, 0.020, -0.0450), (0, -0.012, -0.0465), (0, -0.0310, -0.0330), (0, -0.0350, -0.0120), (0, -0.0300, 0.0060), (0, -0.0200, 0.0180), (0, -0.0060, 0.0260)], 0.0030, 0.0028), 0.0030)
    # the prompter's box: a low hood under the stage, on the side of the magazine. The arm lives in it
    h = np.maximum(np.hypot((z + 0.0300) / 1.15, np.maximum(y - 0.0060, 0) * 1.1) - 0.0125, np.maximum(-0.0065 - y, np.abs(ax) - 0.0245)); d = smin(d, h, 0.0020); d = smax(d, -np.maximum(np.maximum(np.hypot((z + 0.0300) / 1.15, np.maximum(y - 0.0045, 0) * 1.1) - 0.0095, 0.012 - ax), -0.0045 - y), 0.0006)
    d = smax(d, -np.maximum(np.maximum(ax - 0.0166, np.abs(z + 0.0950) - 0.0420), y - 0.0150), 0.0006); r, a = rz(p); d = smax(d, -np.maximum(r - 0.0480, 0.030 - y), 0.0008)
    return smax(d, -hand(p, H[0], 0.0004), 0.002)
part('case', case, (-0.035, -0.040, -0.416), (0.035, 0.110, 0.058), 0.00090, 5200, 'lacquer')
def harp(p):      # the iron frame of the strings, gilded once: holes, braces, pins. The strings themselves are drawn by the runtime
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); w = CW(z) - 0.0028; pl = np.maximum(np.maximum(ax - w, np.abs(y - 0.0872) - 0.0012), np.maximum(z + 0.010, -0.374 - z)); d = pl
    for zc, R in ((-0.245, 0.0080), (-0.275, 0.0070), (-0.303, 0.0060), (-0.329, 0.0050), (-0.351, 0.0040)): h = np.hypot(np.abs(x) * 0.8 - 0.0 , z - zc) - R; d = smax(d, -h, 0.0008); d = smin(d, np.hypot(h - 0.0010, y - 0.0884) - 0.0008, 0.0004)
    for x0, x1 in ((0.0, 0.0), (0.0150, 0.0080)): xx = np.interp(z, [-0.37, -0.20], [x1, x0]); d = smin(d, np.maximum(np.hypot((ax - xx) * 1.0, y - 0.0890) - 0.0016, np.maximum(z + 0.150, -0.372 - z)), 0.0010)
    d = smin(d, np.maximum(np.hypot(y - 0.0890, z + 0.0200) - 0.0022, ax - w), 0.0010); d = smin(d, np.maximum(np.hypot(y - 0.0890, z + 0.150) - 0.0018, ax - w), 0.0010)
    for i in range(9): xi = (i - 4) * 0.0042; d = smin(d, wire(p, np.array([(xi, 0.0870, -0.0145 - 0.004 * (i % 2)), (xi, 0.0960, -0.0145 - 0.004 * (i % 2))]), 0.0009, 0.0005), 0.0003)
    return d
part('harp', harp, (-0.026, 0.0850, -0.378), (0.026, 0.0980, -0.006), 0.00065, 2200, 'brass')
def lyre(p):      # the lyre of the pedals, laid on the flank; one of its strings has sprung
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; s = np.stack([np.abs(x) - CW(z), y - 0.0690, np.abs(z + 0.2010)], -1); t = np.stack([np.abs(x) - CW(z), y - 0.0690, z + 0.2010], -1); d = np.full(x.shape, 9.0)
    d = smin(d, rod(s, [(0.0006, -0.0170, 0.0020), (0.0008, -0.0150, 0.0085), (0.0010, -0.0060, 0.0125), (0.0010, 0.0050, 0.0098), (0.0008, 0.0140, 0.0072), (0.0010, 0.0205, 0.0110), (0.0008, 0.0195, 0.0150), (0.0006, 0.0160, 0.0140)], 0.0021, 0.0009, 0.0006), 0.0006); d = smin(d, rod(s, [(0.0008, 0.0118, 0.0), (0.0008, 0.0122, 0.0085)], 0.0014), 0.0006); d = smin(d, box(s, (0.0003, -0.0185, 0.0), (0.0016, 0.0020, 0.0078), 0.0008), 0.0008)
    for i in range(5): zi = (i - 2) * 0.0028; d = np.minimum(d, wire(t, np.array([(0.0010, -0.0170, zi * 0.8), (0.0011, 0.0120, zi)]) if i != 3 else curve([(0.0010, -0.0170, zi * 0.8), (0.0014, -0.0060, zi + 0.001), (0.0034, 0.0000, zi + 0.0050), (0.0040, 0.0030, zi + 0.0020)], 5), 0.00055, 0.0002))
    return smin(d, ball(s, (0.0010, -0.0060, 0.0), 0.0) + 9, 0.0002)
part('lyre', lyre, (-0.0290, 0.0470, -0.2210), (0.0290, 0.0920, -0.1810), 0.00055, 1000, 'brass')
LH = np.array((0.0222, 0.1040, 0.0))      # the hinge of the lid, along z
def lid(p):
    x, y, z = p[..., 0] + LH[0], p[..., 1], p[..., 2]; w = CW(z) + 0.0016; o = np.maximum(np.maximum(-x - w, x - np.minimum(w, 0.0238)), np.maximum(z - 0.0190, -0.4130 - z)); yy = y - 0.0024; d = np.hypot(np.maximum(o + 0.0014, 0), np.maximum(np.abs(yy) - 0.0004, 0)) - 0.0014 + np.minimum(np.maximum(o + 0.0014, np.abs(yy) - 0.0004), 0)
    d = smin(d, np.hypot(np.where(np.abs(o + 0.0052) < 0.01, o + 0.0052, 9), yy - 0.0014) - 0.0006, 0.0004); return smax(d, -(np.hypot(np.abs(z + 0.150) - 0.0, yy - 0.0020) - 0.0005), 0.0003)
part('lid', lid, (-0.050, -0.002, -0.418), (0.006, 0.008, 0.030), 0.00070, 800, 'lacquer')

# ---- her name: the fat face of a playbill, cut into the lacquer and leafed with gold that is mostly gone
def letter(u, v, S):   # strokes [points, half widths]; the depth follows the distance to the edge, so every groove is a V
    d = np.full(u.shape, 9.0)
    for P, R in S:
        P = np.array(P, float) * (XS, 1); C = curve(P, 9) if len(P) > 2 else np.array([P[0] + (P[1] - P[0]) * t for t in np.linspace(0, 1, 7)]); W = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, len(R)), R); W = np.where(W > 0.044, 0.066 + (W - 0.044) * 1.5, W * 0.72)
        for i in range(len(C) - 1): a, b = C[i], C[i + 1]; e = b - a; t = np.clip(((u - a[0]) * e[0] + (v - a[1]) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(u - a[0] - t * e[0], v - a[1] - t * e[1]) - (W[i] + (W[i + 1] - W[i]) * t))
    return d
XS = 0.735; TK, TN = [0.074, 0.060, 0.058, 0.060, 0.074], [0.040, 0.030, 0.030, 0.034]; se = lambda x, y, w=0.17: ([(x - w, y), (x + w, y)], [0.010, 0.030, 0.036, 0.030, 0.010])
FONT = {'V': (0.84, [([(0.12, 0.97), (0.44, 0.02)], TK), ([(0.76, 0.97), (0.45, 0.02)], TN), se(0.12, 0.985), se(0.76, 0.985, 0.13)]), 'I': (0.28, [([(0.14, 0.98), (0.14, 0.02)], TK), se(0.14, 0.985), se(0.14, 0.015)]),
        'C': (0.70, [([(0.68, 0.76), (0.60, 0.92), (0.42, 0.985), (0.18, 0.80), (0.09, 0.50), (0.18, 0.20), (0.42, 0.015), (0.62, 0.08), (0.70, 0.24)], [0.050, 0.030, 0.045, 0.066, 0.070, 0.062, 0.040, 0.026, 0.020])]),
        'T': (0.76, [([(0.38, 0.96), (0.38, 0.02)], TK), ([(0.02, 0.97), (0.74, 0.97)], [0.034, 0.030, 0.030, 0.034]), ([(0.03, 0.97), (0.00, 0.80)], [0.034, 0.012]), ([(0.73, 0.97), (0.76, 0.80)], [0.034, 0.012]), se(0.38, 0.015)]),
        'O': (0.86, [([(0.43, 1.05), (0.16, 0.76), (0.08, 0.50), (0.16, 0.24), (0.43, -0.05)], [0.022, 0.058, 0.068, 0.058, 0.022]), ([(0.43, 1.05), (0.70, 0.76), (0.78, 0.50), (0.70, 0.24), (0.43, -0.05)], [0.022, 0.046, 0.054, 0.046, 0.022])]),
        'R': (0.76, [([(0.14, 0.98), (0.14, 0.02)], TK), se(0.14, 0.015), ([(0.02, 0.98), (0.36, 0.985), (0.60, 0.86), (0.56, 0.62), (0.18, 0.49)], [0.030, 0.034, 0.060, 0.050, 0.024]), ([(0.32, 0.50), (0.54, 0.22), (0.78, 0.00)], [0.040, 0.062, 0.020])]),
        'A': (0.84, [([(0.12, 0.02), (0.43, 1.00)], TN), ([(0.42, 1.00), (0.74, 0.02)], TK), ([(0.24, 0.40), (0.43, 0.28), (0.64, 0.40)], [0.024, 0.030, 0.024]), se(0.10, 0.015, 0.12), se(0.75, 0.015)])}
NH = 0.0310; GAP = 0.175
def name(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); pn = panel(y, z); W = sum(FONT[c][0] for c in 'VICTORIA') + GAP * 7; L = W * XS * NH; g = np.full(x.shape, 9.0)
    for s in (-1, 1):
        u = (z + 0.0720) * -s + L / 2; v = (y - 0.0655) / NH + 0.5; at = 0; u = u / NH
        for c in 'VICTORIA':
            w, S = FONT[c]; m = (np.sign(x + 1e-9) == s) & (u > (at - 0.25) * XS) & (u < (at + w + 0.25) * XS) & (np.abs(v - 0.5) < 0.64) & (ax > 0.012)
            if m.any(): g[m] = np.minimum(g[m], letter(u[m] - at * XS, v[m], S))
            at += w + GAP
    g = g * NH; d = np.maximum(pn + 0.0003, np.maximum(ax - 0.0222, 0.0170 - ax)); line = np.abs(pn + 0.0030) - 0.00045; d = np.maximum(d, -(np.maximum(line, 0.0216 - ax))); return np.maximum(d, (ax - 0.0222 + np.clip(-g * 1.60, -0.001, 0.0036)) * 0.62)
part('name', name, (-0.0240, 0.0420, -0.1580), (0.0240, 0.0890, 0.0140), 0.00050, 5600, 'name')

# ---- the grip: ebony turned with a slow screw, the fore grip: the belly of the case, hollowed by fingers
GRIP = [(0.024, 0.026), (0.021, -0.018), (0.030, -0.040), (0.0425, -0.062), (0.052, -0.085), (0.060, -0.104), (0.070, -0.110), (0.112, -0.107), (0.1185, -0.094), (0.110, -0.068), (0.095, -0.046), (0.083, -0.026), (0.078, -0.004), (0.082, 0.026)]

def grip(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; w = np.interp(y, [-0.110, -0.07, -0.03, 0.02], [0.0150, 0.0142, 0.0150, 0.0170]); o = poly(y, z, GRIP); d = slab(o + 0.0006, x, w - 0.0006, 0.0105); mid = np.interp(y, [-0.11, -0.085, -0.062, -0.040, -0.018, 0.026], [0.088, 0.0850, 0.0755, 0.0610, 0.0510, 0.0520])
    a = np.arctan2(x, z - mid); f = ((a / (2 * np.pi) * 5 + y / 0.060) % 1 - 0.5) * 2; on = np.clip((0.010 - y) / 0.006, 0, 1) * np.clip((y + 0.0965) / 0.004, 0, 1); d = d - on * (0.0013 * (1 - f * f) - 0.0004); cap = np.maximum(np.abs(slab(o, x, w, 0.0105) + 0.0002) - 0.0014, np.abs(y + 0.1000 + 0.09 * (z - 0.085)) - 0.0026); return smax(smin(d, cap, 0.0006), -hand(p, H[0], -0.0012), 0.0016)
part('grip', grip, (-0.022, -0.114, 0.016), (0.022, 0.030, 0.124), 0.00080, 1700, 'wood')
def keel(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; o = poly(y, z, [(-0.206, 0.034), (-0.198, 0.010), (-0.206, -0.014), (-0.226, -0.0215), (-0.258, -0.0185), (-0.290, -0.0040), (-0.325, 0.0220), (-0.360, 0.0560), (-0.330, 0.064), (-0.232, 0.050)]); w = np.interp(z, [-0.400, -0.36, -0.300, -0.250, -0.205], [0.0040, 0.0120, 0.0190, 0.0235, 0.0215]) * np.interp(y, [-0.022, 0.0, 0.03, 0.06], [0.80, 1.0, 1.02, 0.92]); d = slab(o, x, w, 0.0125 * np.interp(z, [-0.40, -0.34], [0.3, 1]))
    for k in (0.0, 0.0050): d = smax(d, -(np.hypot(np.abs(o + 0.0080 + k) - 0.0002, np.maximum(w - 0.0008 - np.abs(x), 0)) - 0.0006), 0.0004)
    return smax(d, -hand(p, H[1], -0.0004), 0.0030)
part('keel', keel, (-0.030, -0.027, -0.366), (0.030, 0.068, -0.192), 0.00085, 1500, 'wood')

# ---- the barrel: the leg of the piano. Fluted, waisted, with brass collars; at the mouth the bell of a horn
def leg(p):
    x, y, z = p[..., 0], p[..., 1] - 0.0885, p[..., 2]; r = np.hypot(x, y); an = np.arctan2(y, x); R = np.interp(z, [-0.560, -0.545, -0.500, -0.450, -0.425, -0.415, -0.400, -0.38], [0.0064, 0.0068, 0.0082, 0.0104, 0.0116, 0.0088, 0.0098, 0.0098]); fl = np.clip((z + 0.550) / 0.012, 0, 1) * np.clip((-0.428 - z) / 0.012, 0, 1); d = (r - R + 0.0011 * fl * np.abs(np.cos(an * 5)) ** 3) * 0.8; d = np.maximum(d, np.maximum(z + 0.385, -0.566 - z)); return smax(d, -np.maximum(r - 0.0042, z + 0.52), 0.0005)
part('leg', leg, (-0.015, 0.073, -0.570), (0.015, 0.104, -0.384), 0.00060, 1300, 'lacquer')
def bell(p):
    x, y, z = p[..., 0], p[..., 1] - 0.0885, p[..., 2]; r = np.hypot(x, y); an = np.arctan2(y, x); d = np.full(r.shape, 9.0)
    for z0, R, b in ((-0.4120, 0.0100, 0.0022), (-0.4175, 0.0094, 0.0014), (-0.4260, 0.0118, 0.0016), (-0.5480, 0.0072, 0.0015), (-0.5560, 0.0070, 0.0024)): d = smin(d, np.hypot(r - R, z - z0) - b, 0.0008)
    R = np.interp(z, [-0.6060, -0.6040, -0.6000, -0.5930, -0.5800, -0.5560], [0.0172, 0.0166, 0.0140, 0.0108, 0.0084, 0.0072]); d = smin(d, np.maximum(np.abs(r - R) * 0.72 - 0.0008, np.maximum(z + 0.555, -0.6060 - z)), 0.0006); d = smin(d, np.hypot(r - 0.0174, z + 0.6056) - 0.0012, 0.0006); t = ((an / (2 * np.pi) * 8) % 1 - 0.5) * 2 * np.pi / 8; k = np.clip((-0.572 - z) / 0.03, 0, 1); return smin(d, np.maximum(np.hypot(r * np.sin(t), r - R - 0.0004) - 0.0010 * (1 - 0.4 * k), np.maximum(z + 0.560, -0.6050 - z)), 0.0005)
part('bell', bell, (-0.020, 0.068, -0.609), (0.020, 0.109, -0.408), 0.00060, 2000, 'brass')

# ---- the magazine: a metronome that keeps her time. Hangs on the node `mag`
MP = np.array((0, -0.008, -0.0976)); MAG = [(-0.1330, 0.0115), (-0.0570, 0.0115), (-0.0585, -0.030), (-0.0680, -0.062), (-0.0860, -0.100), (-0.1130, -0.1430), (-0.1270, -0.1500), (-0.1770, -0.1200), (-0.1780, -0.1080), (-0.1560, -0.0650), (-0.1420, -0.030)]
MC = curve([(0, 0.0, -0.0955), (0, -0.030, -0.1000), (0, -0.065, -0.1120), (0, -0.100, -0.1290), (0, -0.140, -0.1530)], 12); MS = np.r_[0, np.cumsum(np.linalg.norm(np.diff(MC, axis=0), axis=1))]
def mc(y, z):   # along the bent middle and across it
    best = np.full(y.shape, 9.0); U = np.zeros(y.shape); V = np.zeros(y.shape)
    for i in range(len(MC) - 1):
        a, b = MC[i, 1:], MC[i + 1, 1:]; e = b - a; L = np.hypot(*e); e = e / L; dy, dz = y - a[0], z - a[1]; s = np.clip(dy * e[0] + dz * e[1], -9 if i == 0 else 0, 9 if i == len(MC) - 2 else L); n = dy * e[1] - dz * e[0]; D = np.hypot(dy - s * e[0], dz - s * e[1]); m = D < best; best = np.where(m, D, best); U = np.where(m, MS[i] + s, U); V = np.where(m, n, V)
    return U, V

def mag(p):
    x, y, z = p[..., 0], p[..., 1] + MP[1], p[..., 2] + MP[2]; ax = np.abs(x); o = poly(y, z, MAG); d = slab(o, x, np.interp(y, [-0.15, -0.02, 0.01], [0.0148, 0.0156, 0.0150]), 0.0030); U, V = mc(y, z); w = np.interp(U, [0.030, 0.120], [0.0105, 0.0165]); g = np.maximum(np.abs(V) - w, np.abs(U - 0.0750) - 0.0480); d = smax(d, -np.maximum(g, 0.0112 - ax), 0.0006); d = smin(d, np.hypot(np.where(np.abs(g) < 0.004, g, 9) - 0.0010, ax - 0.0152) - 0.0008, 0.0004)
    for s0 in (0.0120, 0.1330): d = smin(d, np.maximum(d - 0.0012, np.abs(U - s0) - 0.0024), 0.0008)
    d = smin(d, np.maximum(d - 0.0018, np.abs(U - 0.147) - 0.0042), 0.0012); return smax(d, -np.maximum(np.maximum(ax - 0.0118, np.abs(z + 0.095) - 0.030), -0.001 - y), 0.0005)
part('mag', mag, np.array((-0.020, -0.174, -0.186)) - MP, np.array((0.020, 0.014, -0.050)) - MP, 0.00080, 1800, 'lacquer')
part('trigger', lambda p: smin(rod(p, [(0, 0.004, 0.003), (0, -0.006, 0.0005), (0, -0.015, -0.0030), (0, -0.0225, -0.0085)], 0.0027, 0.0006), rod(p, [(-0.003, 0.003, 0.003), (0.003, 0.003, 0.003)], 0.003), 0.002), (-0.008, -0.027, -0.014), (0.008, 0.010, 0.010), 0.0005, 360, 'brass')

# ---- the prima. Every piece has its joint in the origin; the runtime hangs them on one another. K: how large her head is against the plan
K = 1.24
def scaled(f, k=K): return lambda p: f(p / k) * k
def face(p, fat=0.0):      # the outline of a beautiful face: ellipsoid, brow, cheek, nose, lips, chin
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; s = np.stack([np.abs(x), y, z], -1); d = egg(p, (0, 0.0004, 0.0008), (0.0090, 0.0126, 0.0116)); d = smin(d, egg(p, (0, -0.0078, 0.0040), (0.0058, 0.0052, 0.0066)), 0.0040)
    d = smin(d, ball(s, (0.0046, -0.0030, 0.0072), 0.0032), 0.0030); d = smin(d, ball(p, (0, -0.0113, 0.0082), 0.0020), 0.0026); d = smin(d, rod(s, [(0.0006, 0.0038, 0.0112), (0.0034, 0.0046, 0.0105), (0.0066, 0.0034, 0.0078)], 0.0009, 0.0006), 0.0016)
    d = smin(d, rod(p, [(0, 0.0032, 0.0115), (0, 0.0006, 0.0126), (0, -0.0024, 0.0142)], 0.0007, 0.0010, 0.001, 6), 0.0014); d = smin(d, ball(s, (0.0010, -0.0029, 0.0128), 0.0008), 0.0010)
    d = smin(d, rod(s, [(0, -0.0060, 0.01285), (0.0009, -0.0058, 0.0127), (0.0027, -0.0066, 0.0112)], 0.0008, 0.0002, 0.0005, 6), 0.0007); d = smin(d, rod(s, [(0, -0.0077, 0.0125), (0.0012, -0.0076, 0.0121), (0.0025, -0.0068, 0.0111)], 0.0010, 0.0002, 0.0005, 6), 0.0008); return d - fat
EYES = [(0.0038, 0.0010, 0.0086), 0.0029]
def mask(p):      # a finger too small for her, and hung a little crooked
    c, s = np.cos(0.085), np.sin(0.085); x, y, z = p[..., 0] - 0.0004, p[..., 1] + 0.0002, p[..., 2] - 0.0009; q = np.stack([x * c + y * s, y * c - x * s, z], -1); d = face(q); sx = np.stack([np.abs(q[..., 0]), q[..., 1], q[..., 2]], -1)
    d = np.maximum(d, -(d + 0.0011)); rim = np.maximum(0.0030 + 0.05 * np.abs(q[..., 0]) - q[..., 2], np.hypot(q[..., 0] / 0.0083, (q[..., 1] + 0.0004) / 0.0122) * 0.0083 - 0.0083); d = smax(d, rim, 0.0005)
    X, Y = sx[..., 0], q[..., 1]; al = (X - 0.0038) / 0.0025; lens = np.maximum(Y - 0.0010 - 0.0012 * (1 - al * al) - 0.0003 * al, 0.0010 - 0.0009 * (1 - al * al) + 0.0003 * al - Y); d = smax(d, -np.maximum(lens, 0.004 - q[..., 2]), 0.0002)      # almond holes
    sm = rod(sx, [(0.0, -0.0068, 0.0130), (0.0024, -0.0067, 0.0118), (0.0044, -0.0054, 0.0100), (0.0064, -0.0028, 0.0074)], 0.00042, 0.00030, 0.0003, 8); d = smax(d, -sm, 0.0002)      # the smile goes on where the mouth ends
    ch = np.maximum(np.maximum((q[..., 0] + 0.0052) * -0.6 + (0.0058 - q[..., 1]) * 0.8, q[..., 0] + 0.0030 + 0.3 * (q[..., 1] - 0.006)), 0.0075 - q[..., 1]); return smax(d, -ch, 0.0002)      # and at the temple a shard is missing
part('mask', scaled(mask), (-0.0135, -0.0185, 0.0), (0.0135, 0.0185, 0.0220), 0.00026, 3000, 'porcelain')
def stitch(p):
    d = np.full(p.shape[:-1], 9.0); c, s = np.cos(0.085), np.sin(0.085); C = curve([(0.0, -0.0068, 0.0136), (0.0024, -0.0067, 0.0124), (0.0044, -0.0054, 0.0106), (0.0064, -0.0028, 0.0080)], 8)
    for sg in (-1, 1):
        for i, k in enumerate((3, 7, 11, 15, 19, 22)):
            m = C[k]; t = C[min(k + 1, len(C) - 1)] - C[k - 1]; t /= np.linalg.norm(t); n = np.array((-t[1], t[0], 0)) * (0.00115 + 0.0002 * (i % 2)); sl = t * 0.0004 * (1 if i % 2 else -0.6); P = [m + n + sl - (0, 0, 0.0007), m + n * 0.5 + (0, 0, 0.0003), m - n * 0.5 + (0, 0, 0.0003), m - n - sl - (0, 0, 0.0007)]; Q = []
            for a in P: a = np.array(a) * (sg, 1, 1); Q.append((a[0] * c - a[1] * s + 0.0004, a[1] * c + a[0] * s - 0.0002, a[2] + 0.0009))
            d = np.minimum(d, wire(p, np.array(Q), 0.00024, 0.0002))
    return d
part('stitch', scaled(stitch), (-0.0105, -0.0125, 0.0060), (0.0105, 0.0010, 0.0190), 0.00020, 800, 'thread')
def head(p):      # what the mask hangs on: no face, a hollow with two eyes in it; hair drawn back so hard that it shines
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; s = np.stack([np.abs(x), y, z], -1); d = egg(p, (0, 0.0004, -0.0006), (0.0092, 0.0126, 0.0110)); d = smin(d, egg(p, (0, -0.0078, 0.0020), (0.0056, 0.0052, 0.0060)), 0.0040); d = smax(d, -egg(s, (0.0038, 0.0010, 0.0100), (0.0034, 0.0030, 0.0040)), 0.0010); d = smin(d, rod(p, [(0, -0.0060, -0.0030), (0, -0.0140, -0.0030), (0, -0.0190, -0.0020)], 0.0040, 0.0042), 0.0030); return d
part('head', scaled(head), (-0.0125, -0.0230, -0.0140), (0.0125, 0.0150, 0.0130), 0.00040, 900, 'flesh')
def hair(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); d = egg(p, (0, 0.0012, -0.0010), (0.0100, 0.0134, 0.0122)); edge = z - 0.0072 + 0.90 * np.maximum(0.0085 - y, 0) - 0.10 * ax; d = smax(d, edge, 0.0010); d = smax(d, -0.0075 - y - 0.4 * z, 0.0010); g = np.arctan2(x, y + 0.004); d = d - 0.00022 * np.cos(g * 34 + z * 260)
    b = f32((0, 0.0138, -0.0074)); v = p - b; r = np.sqrt((v ** 2).sum(-1)); t = np.arctan2(v[..., 0], v[..., 1]); bun = r - 0.0060 - 0.00045 * np.cos(3 * t + 900 * r * 0.5 + v[..., 2] * 500); d = smin(d, bun, 0.0008)
    for i in range(3): A = [-0.7, 0.05, 0.9][i]; d = smin(d, rod(p, [(np.sin(A) * 0.0060, 0.0040, -0.0112), (np.sin(A) * 0.0100, -0.0060, -0.0120), (np.sin(A) * 0.0088, -0.0150, -0.0095), (np.sin(A) * 0.0120, -0.0220, -0.0100)], 0.0007, 0.0001), 0.0006)      # what has come loose
    return d
part('hair', scaled(hair), (-0.0140, -0.0240, -0.0160), (0.0140, 0.0215, 0.0125), 0.00036, 1500, 'hair')
def comb(p):      # a comb of black feathers of brass: rays, uneven, one is broken off
    d = np.full(p.shape[:-1], 9.0)
    for i in range(9): A = (i - 4) * 0.27; L = (0.0052 + 0.0034 * np.cos(A * 1.3) + 0.0010 * (i % 2)) * (0.45 if i == 6 else 1); o = np.array((np.sin(A) * 0.0092, 0.0014 + np.cos(A) * 0.0126, 0.0006)); e = np.array((np.sin(A * 1.15), np.cos(A * 1.15), -0.28)); d = smin(d, wire(p, np.array([o - e * 0.001, o + e * L * 0.5, o + e * L]), [0.0007, 0.0005, 0.00025], 0.0003), 0.0003); d = np.minimum(d, ball(p, o + e * (L if i != 6 else 0), 0.0008))
    return smin(d, rod(p, [(np.sin(a) * 0.0099, 0.0014 + np.cos(a) * 0.0131, 0.0006) for a in np.linspace(-1.25, 1.25, 9)], 0.0007, 0.0007, 0.0005, 4), 0.0004)
part('comb', scaled(comb), (-0.0200, 0.0030, -0.0060), (0.0200, 0.0300, 0.0030), 0.00034, 700, 'brass')
SH = np.array((0.0158, 0.0360, -0.0010)); NK = np.array((0, 0.0430, 0.0010))      # shoulders and the root of the neck over the waist
def torso(p):      # a bodice laced to the throat. Nothing of her is bare but the mask and the hands
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; s = np.stack([np.abs(x), y, z], -1); Y = [-0.004, 0.0, 0.008, 0.018, 0.026, 0.033, 0.0375, 0.0410, 0.0460]; rx = np.interp(y, Y, [0.0100, 0.0082, 0.0086, 0.0112, 0.0132, 0.0142, 0.0118, 0.0058, 0.0050]); rz_ = np.interp(y, Y, [0.0088, 0.0068, 0.0072, 0.0092, 0.0100, 0.0086, 0.0070, 0.0054, 0.0050]); d = (np.hypot(x / rx, z / rz_) - 1) * np.minimum(rx, rz_) * 0.8; d = np.maximum(d, np.maximum(-0.004 - y, y - 0.0460)); d = smin(d, egg(s, (0.0052, 0.0262, 0.0062), (0.0048, 0.0050, 0.0044)), 0.0036)
    th = np.arctan2(x / rx, z / rz_); d = d - 0.00035 * np.clip(np.cos(th * 12), 0.2, 1) * np.clip((0.034 - y) / 0.004, 0, 1); d = smin(d, np.maximum(np.maximum(np.abs(x) - 0.0009, -z), np.maximum(-y, y - 0.034)) + 9 * (z < 0) + np.maximum(d - 0.0008, 0) * 0 + np.maximum(d, -0.0004), 0.0004)
    for i in range(7): yb = 0.004 + i * 0.0048; zb = np.interp(yb, Y, [0.0088, 0.0068, 0.0072, 0.0092, 0.0100, 0.0086, 0.0070, 0.0054, 0.0050]) + 0.0006 + (0.0012 if 0.020 < yb < 0.031 else 0); d = np.minimum(d, ball(p, (0, yb, zb), 0.0011))
    return d
part('torso', torso, (-0.0175, -0.0050, -0.0125), (0.0175, 0.0470, 0.0150), 0.00045, 1400, 'cloth')
def ruff(p):      # a black ruff: the head lies on it as on a plate
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, z); t = np.arctan2(x, z); k = np.clip((r - 0.0060) / 0.0110, 0, 1); d = np.full(r.shape, 9.0)
    for j, (h, R) in enumerate(((0.0, 0.0172), (0.0032, 0.0142))): d = np.minimum(d, np.maximum(np.abs(y - h + 0.0040 * k * k - 0.0020 * k * np.sin(t * (17 - 2 * j) + j)) * 0.5 - 0.00045, np.maximum(r - R - 0.0006 * np.sin(t * 5 + j), 0.0050 - r)))
    return d
part('ruff', ruff, (-0.0190, -0.0085, -0.0190), (0.0190, 0.0070, 0.0190), 0.00042, 1500, 'cloth')
UA, FA = 0.0300, 0.0310
def upper(p):
    y = -p[..., 1]; r = np.hypot(p[..., 0], p[..., 2]); a = np.arctan2(p[..., 0], p[..., 2]); d = np.maximum(r - np.interp(y, [0, 0.012, 0.026, 0.030], [0.0050, 0.0036, 0.0030, 0.0032]), np.maximum(-y, y - 0.0275)) * 0.85; d = smin(d, egg(p, (0.0008, -0.0020, 0), (0.0064, 0.0068, 0.0062)) - 0.0005 * np.cos(a * 11), 0.0014); return d
part('upper', upper, (-0.0080, -0.0330, -0.0080), (0.0085, 0.0070, 0.0080), 0.00045, 480, 'cloth')
part('elbow', lambda p: np.minimum(ball(p, (0, 0, 0), 0.0031), np.hypot(np.hypot(p[..., 0], p[..., 2]) - 0.0030, p[..., 1] - 0.0024) - 0.0006), (-0.0045, -0.0045, -0.0045), (0.0045, 0.0045, 0.0045), 0.00040, 160, 'porcelain')
def fore(p):
    y = -p[..., 1]; r = np.hypot(p[..., 0], p[..., 2]); a = np.arctan2(p[..., 0], p[..., 2]); d = np.maximum(r - np.interp(y, [0, 0.010, 0.024, 0.031], [0.0029, 0.0031, 0.0022, 0.0020]), np.maximum(0.0024 - y, y - 0.0300)) * 0.85; k = np.clip((y - 0.0245) / 0.0060, 0, 1); return np.minimum(d, np.maximum(np.abs(r - 0.0021 - 0.0036 * k * k - 0.0007 * k * np.sin(a * 9)) * 0.6 - 0.0004, np.maximum(0.0242 - y, y - 0.0306 - 0.0008 * np.sin(a * 9 + 1))))
part('fore', fore, (-0.0075, -0.0335, -0.0075), (0.0075, 0.0, 0.0075), 0.00042, 560, 'cloth')
def fine(p):      # her hand: fingers a joint too long, held as she was taught
    d = rod(p, [(0, 0.001, 0), (0, -0.0040, 0)], 0.0016, 0.0017); d = smin(d, egg(p, (0, -0.0062, 0.0002), (0.0030, 0.0046, 0.0013)), 0.0010)
    for i, (x0, L, b, sp) in enumerate(((-0.0021, 0.0125, 0.10, -0.16), (-0.0007, 0.0140, 0.42, -0.03), (0.0007, 0.0132, 0.50, 0.06), (0.0020, 0.0110, 0.22, 0.20))): P = [(x0, -0.0092, 0), (x0 + sp * L * 0.40, -0.0092 - L * 0.42, b * 0.0024), (x0 + sp * L * 0.75, -0.0092 - L * 0.76, b * 0.0080), (x0 + sp * L, -0.0092 - L * 0.98, b * 0.0140)]; d = smin(d, rod(p, P, 0.00082, 0.00036, 0.0004, 5), 0.0005)
    return smin(d, rod(p, [(-0.0014, -0.0040, 0.0004), (-0.0036, -0.0072, 0.0022), (-0.0036, -0.0112, 0.0040)], 0.0010, 0.0005, 0.0004, 5), 0.0008)
part('fine', scaled(fine, 1.12), (-0.0070, -0.0275, -0.0035), (0.0080, 0.0030, 0.0110), 0.00030, 760, 'porcelain')

# ---- one of the audience: a gloved hand, wrist in the origin, fingers up, the palm toward +x (they clap along x)
def glove(p):
    q = np.stack([p[..., 2], p[..., 1], p[..., 0]], -1); d = rod(q, [(0, -0.040, 0), (0, -0.016, 0), (0, 0.0, 0)], 0.0050, 0.0042); d = smin(d, egg(q, (0.0004, 0.0100, 0.0), (0.0074, 0.0110, 0.0036)), 0.0030)
    for x0, y0, L, sp in ((-0.0058, 0.0165, 0.0190, -0.16), (-0.0018, 0.0185, 0.0222, -0.04), (0.0024, 0.0180, 0.0205, 0.07), (0.0062, 0.0155, 0.0160, 0.22)): P = [(x0, y0 - 0.002, 0), (x0 + sp * L * 0.4, y0 + L * 0.42, 0.0004), (x0 + sp * L * 0.75, y0 + L * 0.74, 0.0014), (x0 + sp * L, y0 + L, 0.0034)]; d = smin(d, rod(q, P, 0.0021, 0.0011, 0.0006, 6), 0.0012); d = smin(d, ball(q, P[1], 0.0021), 0.0008)
    d = smin(d, rod(q, [(-0.0040, 0.0050, 0.0010), (-0.0095, 0.0115, 0.0040), (-0.0115, 0.0195, 0.0066)], 0.0028, 0.0014, 0.0008, 6), 0.0020); y = q[..., 1]; r = np.hypot(q[..., 0], q[..., 2]); a = np.arctan2(q[..., 0], q[..., 2]); d = d - 0.0004 * np.clip((0.002 - y) / 0.006, 0, 1) * np.sin(y * 1500 + 2.0 * np.sin(a * 2)); return d
part('glove', glove, (-0.0080, -0.0400, -0.0165), (0.0110, 0.0440, 0.0135), 0.00060, 540, 'glove')

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; made = []
def matl(o, kind): o.data.materials.append(bpy.data.materials.get(kind) or bpy.data.materials.new(kind))
for name_, (f, lo, hi, H_, tris, kind, piv) in PARTS.items():
    if only and name_ not in only: continue
    cache = f'{out}/{name_}.npz'
    if not only and os.path.exists(cache):      # cast before: only=a,b casts anew
        q = np.load(cache); me = bpy.data.meshes.new(name_); me.from_pydata(q['v'].tolist(), [], q['f'].tolist()); o = bpy.data.objects.new(name_, me); sc.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', q['c'].ravel()); me.color_attributes.active_color = a
        for k in me.polygons: k.use_smooth = True
        matl(o, kind); made.append(o); continue
    ax = [np.arange(lo[k], hi[k] + H_, H_, dtype=np.float32) for k in range(3)]; D = np.concatenate([np.asarray(f(np.stack(np.meshgrid(a, ax[1], ax[2], indexing='ij'), -1))).astype(np.float32) for a in np.array_split(ax[0], 8)]); D = np.pad(np.clip(D, -0.05, 0.05), 1, constant_values=0.01); V, T, _, _ = marching_cubes(D, 0, spacing=(H_,) * 3)
    cav = gaussian_filter(D, 0.0030 / H_) - D; fine = gaussian_filter(D, 0.0010 / H_) - D; ix = tuple(np.clip(np.round(V / H_).astype(int), 0, np.array(D.shape) - 1).T); cv, fn = cav[ix], fine[ix]; nz = lambda v: (v - np.median(v)) / (np.percentile(np.abs(v - np.median(v)), 92) + 1e-9)
    c, e = nz(cv), nz(fn); V = V + lo - H_; me = bpy.data.meshes.new(name_); me.from_pydata((V - piv).tolist(), [], T[:, ::-1].tolist()); o = bpy.data.objects.new(name_, me); sc.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.stack([np.clip(0.80 - 0.45 * np.clip(-c, -0.4, 1.4), 0.06, 1), np.clip(-e, 0, 1), np.clip(e, 0, 1), np.ones(len(V))], 1).astype(np.float32).ravel()); me.color_attributes.active_color = a
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); isl, seen = [], set()      # crumbs that the cuts have left hanging in the air
    for v in bm.verts:
        if v in seen: continue
        st, L = [v], []; seen.add(v)
        while st:
            q = st.pop(); L.append(q)
            for ed in q.link_edges:
                w = ed.other_vert(q)
                if w not in seen: seen.add(w); st.append(w)
        isl.append(L)
    big = max(map(len, isl)); bmesh.ops.delete(bm, geom=[v for L in isl if len(L) < big * 0.02 for v in L], context='VERTS'); bm.to_mesh(me); bm.free(); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    for q in o.data.polygons: q.use_smooth = True
    q = o.data; c = np.empty(len(q.vertices) * 4, np.float32); q.color_attributes['Color'].data.foreach_get('color', c); np.savez(cache, v=np.array([k.co[:] for k in q.vertices], np.float32), f=np.array([k.vertices[:] for k in q.polygons]), c=c.reshape(-1, 4))
    matl(o, kind); made.append(o); print('N', name_, len(o.data.polygons), len(isl), [round(v, 4) for v in o.dimensions], flush=True)
if not only: bpy.ops.export_scene.gltf(filepath=out + '/ovation.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=False, export_materials='EXPORT')
if preview:
    from mathutils import Vector, Matrix
    W = np.array((0, 0.0560, SZ + 0.006)); put = {'mag': MP, 'trigger': (0, 0.016, -0.0016), 'lid': LH, 'torso': W, 'ruff': W + NK, 'upper': W + SH, 'elbow': W + SH - (0, UA, 0), 'fore': W + SH - (0, UA, 0), 'fine': W + SH - (0, UA + FA, 0), 'glove': (-0.09, 0.05, 0.08)}
    for n in ('mask', 'stitch', 'head', 'hair', 'comb'): put[n] = W + NK + (0, 0.0225, 0.0010)
    for o in made: o.location = tuple(float(v) for v in put.get(o.name, (0, 0, 0)))
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.22, 0.22, 0.25, 1); sc.view_settings.view_transform = 'Standard'
    for n, col, mt, r in (('lacquer', (0.03, 0.025, 0.03), 0, 0.12), ('brass', (0.42, 0.29, 0.12), 0.9, 0.35), ('name', (0.10, 0.07, 0.05), 0.2, 0.25), ('wood', (0.05, 0.03, 0.03), 0, 0.4), ('porcelain', (0.62, 0.58, 0.54), 0, 0.2), ('thread', (0.01, 0.01, 0.01), 0, 0.6), ('flesh', (0.10, 0.03, 0.04), 0, 0.5), ('hair', (0.03, 0.02, 0.02), 0, 0.3), ('cloth', (0.12, 0.02, 0.05), 0, 0.7), ('glove', (0.08, 0.05, 0.09), 0, 0.4)):
        M = bpy.data.materials.get(n)
        if M: M.use_nodes = True; B = M.node_tree.nodes['Principled BSDF']; B.inputs['Metallic'].default_value = mt; B.inputs['Roughness'].default_value = r; B.inputs['Base Color'].default_value = (*col, 1)
    for l, e, col, sz in (((0.5, 0.7, 0.5), 12, (1, 0.95, 0.88), 0.3), ((-0.6, 0.4, -0.3), 14, (0.8, 0.84, 1), 0.4), ((-0.4, 0.1, 0.6), 7, (1, 0.9, 0.85), 0.4)):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.color = col; L.size = sz; q = bpy.data.objects.new('l', L); q.location = l; q.rotation_euler = (Vector((0, 0.03, -0.1)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    def shot(n, eye, to, fov, res):
        c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); c.clip_start = 0.01; q = bpy.data.objects.new('c', c); z = (Vector(eye) - Vector(to)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); q.matrix_world = Matrix(((x.x, y.x, z.x, eye[0]), (x.y, y.y, z.y, eye[1]), (x.z, y.z, z.z, eye[2]), (0, 0, 0, 1))); sc.collection.objects.link(q); sc.camera = q; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{out}/pv_{n}.png'; bpy.ops.render.render(write_still=True)
    for a in [a[5:] for a in args if a.startswith('shot=')] or ['side', 'fp', 'prima', 'face', 'top']: shot(a, *dict(side=((-1.35, 0.10, -0.22), (0, 0.0, -0.22), 34, (1300, 520)), fp=((-0.231, 0.18, 0.48), (0, 0.05, 0.02), 26, (900, 700)), prima=((-0.11, 0.135, 0.33), (0, 0.10, 0.08), 26, (800, 800)), face=((-0.02, 0.125, 0.21), (0, 0.120, 0.08), 20, (800, 800)), top=((-0.35, 0.45, -0.35), (0, 0.06, -0.12), 40, (1100, 700)))[a])
