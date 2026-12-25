# VICTORIA "She Never Looks Away" (src/combat/vmSeraph.js): a seraph that was made to be a gun. A rose window whose middle is an eye stands at the back of it,
# lancet windows in the flanks, a reliquary for a magazine, her name cut into the iron. Feathers, eye, lids and light are drawn by the runtime; here is what is cast, cut and glazed.
#   python -I seraph.py outdir [only=a,b] [preview]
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

# ---- the rose: in its own space a = across, b = up, c = out of it, toward the one who holds it
E = np.array((0, 0.0840, 0.1040)); TI = 0.27; RB = 0.0260
def rose(p): q = p - f32(E); s, c = np.sin(TI), np.cos(TI); return np.stack([q[..., 0], q[..., 1] * c - q[..., 2] * s, q[..., 1] * s + q[..., 2] * c], -1)
def unrose(q): s, c = np.sin(TI), np.cos(TI); q = np.asarray(q, float); return np.stack([q[..., 0], q[..., 1] * c + q[..., 2] * s, -q[..., 1] * s + q[..., 2] * c], -1) + E
R1, R2, R3 = 0.0322, 0.0500, 0.0445; PU, PW = [R1, 0.0385, 0.0425, 0.0465, R2], [0.0086, 0.0120, 0.0102, 0.0056, 0.0]
def petal(r, a): t = np.abs(((a / (2 * np.pi) * 8) % 1) - 0.5) * 2 * np.pi / 8; s = r * np.sin(t); u = r * np.cos(t); return np.maximum(np.maximum(s - np.interp(u, PU, PW), R1 + 0.0010 - u), u - R2)
def wheel(p):
    q = rose(p); a, b, c = q[..., 0], q[..., 1], q[..., 2]; r = np.hypot(a, b); an = np.arctan2(b, a); g = petal(r, an); far = r - 0.060      # eight pointed petals; the outline follows them, and the notch between the two upper ones is where you aim
    d = smax(np.maximum(g - 0.0031, far), np.abs(c + 0.0004) - 0.0030, 0.0008); d = np.minimum(d, np.maximum(np.maximum(r - 0.0405, R1 - 0.001 - r), np.abs(c + 0.0002) - 0.0030)); d = smin(d, np.hypot(g - 0.0030, c - 0.0014) - 0.0014, 0.0006); d = smin(d, np.maximum(np.hypot(g - 0.0008, c - 0.0030) - 0.0007, far), 0.0004)
    d = smin(d, np.hypot(r - R1 + 0.0004, (c - 0.0052) * 0.8) - 0.0019, 0.0006); d = smin(d, np.hypot(r - R1 - 0.0021, c - 0.0040) - 0.0009, 0.0005)
    t = ((an / (2 * np.pi) * 8 + 0.5) % 1 - 0.5) * 2 * np.pi / 8; u, v = r * np.cos(t), r * np.sin(t); t2 = ((an / (2 * np.pi) * 8) % 1 - 0.5) * 2 * np.pi / 8; u2, v2 = r * np.cos(t2), np.abs(r * np.sin(t2))
    for k, z0 in ((0.0366, 0.0040), (0.0412, 0.0034)): d = smin(d, np.sqrt((u - k) ** 2 + v ** 2 + (c - z0) ** 2) - (0.0017 if k < 0.04 else 0.0012), 0.0003)      # nails on every bar, a thorn in every notch
    w = np.clip((u - 0.0430) / 0.0110, 0, 1); d = smin(d, np.maximum(np.hypot(v, c + 0.0006 + 0.0070 * w * w) - 0.0022 * (1 - w) ** 0.8, np.maximum(0.0420 - u, u - 0.0540)), 0.0010)
    h = np.clip((0.0122 - v2) / 0.0075, 0, 1); d = smin(d, np.maximum(np.hypot(u2 - 0.0415 - 0.0014 * h, c - 0.0006) - 0.0016 * (1 - 0.72 * h), np.maximum(0.0040 - v2, v2 - 0.0118)), 0.0006)      # cusps
    # what holds it: a cup of black iron behind, with ribs that run forward into the frame
    k = np.clip(-c / 0.062, 0, 1); rr = np.hypot(a * (1 + 0.55 * k), b + 0.004 * k); cup = np.maximum(rr - (R3 - 0.0012) * np.sqrt(np.clip(1 - 0.72 * k ** 2.2, 0, 1)), np.maximum(c + 0.0008, -c - 0.062)); cup = np.minimum(cup, np.maximum(cup - 0.0022, np.abs(v) - 0.0022)); d = smin(d, cup, 0.0010)
    d = smax(d, -(np.sqrt(a * a + b * b + c * c) - 0.0318), 0.0008); d = smax(d, -np.maximum(g + 0.0006, -c - 0.0035), 0.0005); return d
part('wheel', wheel, (-0.062, 0.022, 0.030), (0.062, 0.146, 0.128), 0.00070, 6200, 'metal')

# ---- the frame: long, thin walled, everything on it points forward
SIDE = [(0.070, 0.106), (0.020, 0.1055), (-0.160, 0.1035), (-0.226, 0.0985), (-0.236, 0.074), (-0.236, 0.034), (-0.226, 0.026), (-0.152, 0.0235), (-0.146, 0.006), (-0.1435, -0.012), (-0.049, -0.012), (-0.045, 0.004), (-0.038, 0.0165), (0.016, 0.0175), (0.050, 0.026), (0.084, 0.0165), (0.098, 0.0205), (0.111, 0.0325), (0.117, 0.0450), (0.100, 0.0520)]
WIN = [(-0.1690, 0.0365, 0.0082, 0.0300), (-0.1905, 0.0345, 0.0092, 0.0385), (-0.2120, 0.0365, 0.0082, 0.0290)]     # z, sill, half width, straight height
def panel(y, z): c = np.clip((-0.1375 - z) / 0.0165, 0, 1); e = np.clip((z - 0.0035) / 0.0165, 0, 1); return np.maximum(np.abs(y - 0.0600) - 0.0262 * np.minimum(1 - c ** 1.7, 1 - e ** 1.7), np.maximum(z - 0.0195, -0.1535 - z))
def frame(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); o = poly(y, z, SIDE); w = np.interp(y, [-0.012, 0.010, 0.030, 0.0325, 0.0875, 0.0920, 0.1060], [0.0198, 0.0205, 0.0222, 0.0215, 0.0215, 0.0222, 0.0075]); w = w * np.interp(z, [-0.236, -0.150, 0.045, 0.090, 0.130], [0.94, 1, 1, 0.92, 0.42]); d = slab(o, x, w, 0.0028); pn = panel(y, z)
    for zc, y0, hw, h in WIN:      # three lancets with stepped jambs. The panes stand 3 mm inside
        g = lancet(z - zc, y - y0, hw, h); d = smin(d, np.hypot(np.maximum(np.abs(g - 0.0008) - 0.0004, 0), np.maximum(ax - 0.0236, 0)) - 0.0010 + 9 * (ax < 0.018), 0.0006); d = smax(d, -np.maximum(g + 0.0004, 0.0165 - ax), 0.0004); d = smax(d, -np.maximum(g + 0.0018, 0.0120 - ax), 0.0004)
        d = np.minimum(d, np.maximum(np.hypot(z - zc, ax - 0.0176) - 0.0010, g)); d = np.minimum(d, np.maximum(np.hypot(y - y0 - h, ax - 0.0176) - 0.0009, g))
    s = np.stack([ax, y, z], -1)
    for zc in (-0.1577, -0.1797, -0.2013, -0.2232): d = smin(d, rod(s, [(0.0216, 0.0270, zc), (0.0238, 0.050, zc), (0.0222, 0.086, zc), (0.0120, 0.1030, zc)], 0.0019, 0.0013), 0.0008)      # buttresses between them
    d = smin(d, rod(s, [(0.0190, 0.0300, -0.232), (0.0225, 0.0285, -0.150), (0.0222, 0.0275, -0.050), (0.0205, 0.0290, 0.020), (0.0180, 0.0330, 0.075), (0.0080, 0.0330, 0.122)], 0.0020, 0.0014), 0.0010); d = smin(d, np.maximum(np.abs(slab(o, x, w, 0.0028)) - 0.0016, np.abs(y + 0.0085) - 0.0022) + 9 * (z > -0.03), 0.0008)
    # the bed of the name and the bead round it
    d = smax(d, -np.maximum(pn, 0.0188 - ax), 0.0004); d = smin(d, np.hypot(np.where(np.abs(pn) < 0.02, pn, 9) - 0.0012, ax - 0.0214) - 0.0016, 0.0005); d = smin(d, np.hypot(np.where(np.abs(pn) < 0.02, pn, 9) - 0.0040, ax - 0.0216) - 0.0007, 0.0005)
    for zc in (-0.0420, 0.0080): d = smax(d, -np.maximum(np.maximum(np.abs(z - zc - 0.10 * (y - 0.03)) - 0.0005, np.abs(y - 0.022) - 0.005), 0.0185 - ax), 0.0004)
    for zc, yc in ((-0.0270, 0.0222), (-0.0050, 0.0222), (0.0260, 0.0245), (-0.1400, 0.0160), (-0.0560, 0.0160)): d = smin(d, np.sqrt((z - zc) ** 2 + (y - yc) ** 2 + ((ax - 0.0205) * 1.3) ** 2) - 0.0021, 0.0004)
    # along the ridge a rope, and crockets that lean back toward the wheel
    C = np.array([(0.0011 * np.cos(t * 95), 0.1062 + 0.0011 * np.sin(t * 95) - 0.030 * max(0, t - 0.62) ** 2, 0.050 - 0.270 * t) for t in np.linspace(0, 1, 130)]); d = smin(d, wire(p, C, 0.0018, 0.0005, 0.006), 0.0007); d = smin(d, wire(p, C * f32((-1, 1, 1)), 0.0014, 0.0005, 0.006), 0.0005)
    for i in range(9): zc = 0.018 - 0.0265 * i; h = 0.0085 - 0.0003 * i; y0 = 0.1050 - (0.0035 if i > 7 else 0); d = smin(d, rod(p, [(0, y0, zc - 0.004), (0, y0 + h * 0.65, zc - 0.0030), (0, y0 + h, zc + 0.0025), (0, y0 + h * 0.72, zc + 0.0058)], 0.0021, 0.0010, 0.0005, 5), 0.0011)
    # the guard of the trigger, the drop under the wheel, the shackles of the wings
    d = smin(d, rod(p, [(0, 0.020, -0.0450), (0, -0.012, -0.0465), (0, -0.0310, -0.0330), (0, -0.0350, -0.0120), (0, -0.0300, 0.0060), (0, -0.0200, 0.0180), (0, -0.0060, 0.0260)], 0.0030, 0.0028), 0.0030); d = smin(d, rod(p, [(0, -0.0330, -0.0300), (0, -0.0400, -0.0230), (0, -0.0420, -0.0130)], 0.0022, 0.0004), 0.0014)
    for e, r0 in ((0.0, 0.0034), (0.0090, 0.0026)): d = smin(d, rod(s, [(e * 1.5, 0.0430, 0.1165), (e * 1.35, 0.0310, 0.1120), (e * 1.15, 0.0180, 0.0980), (e, 0.0020, 0.0850), (e * 0.8, -0.0120, 0.0835 - e * 0.5)], r0, 0.0010), 0.0022)      # claws that go down from the wheel into the grip
    for c, n, R in (((0.0250, 0.0960, 0.0540), (0.75, 0.45, -0.45), 0.0105), ((0.0235, 0.0400, 0.0560), (0.90, -0.10, -0.42), 0.0088)):      # iron rings through which the shoulders come out
        n = np.array(n) / np.linalg.norm(n); v = s - f32(c); h = v @ n; rr = np.sqrt(np.maximum((v ** 2).sum(-1) - h * h, 0)); d = smin(d, np.hypot(rr - R, h) - 0.0024, 0.0016); d = smin(d, np.maximum(rr - R, np.abs(h + 0.004) - 0.004), 0.002)
        for i in range(5): t = i * 1.2566 + 0.4; e1 = np.cross(n, (0, 1, 0)); e1 /= np.linalg.norm(e1); e2 = np.cross(n, e1); d = smin(d, np.linalg.norm(v - f32((e1 * np.cos(t) + e2 * np.sin(t)) * R + n * 0.0022), axis=-1) - 0.0014, 0.0003)
    d = smax(d, -np.maximum(np.maximum(ax - 0.0166, np.abs(z + 0.0950) - 0.0420), y - 0.0150), 0.0006); q = rose(p); d = smax(d, -(np.sqrt((q ** 2).sum(-1)) - 0.0330), 0.001); d = smax(d, -(np.maximum(np.hypot(q[..., 0], q[..., 1]) - 0.047, -q[..., 2] - 0.004)), 0.001)      # room for the magazine and for the eye
    return smax(d, -hand(p, H[0], 0.0004), 0.002)
part('frame', frame, (-0.034, -0.045, -0.242), (0.034, 0.120, 0.136), 0.00080, 7300, 'metal')

# ---- her name, cut with a chisel: tall narrow capitals, the O an almond like an eye. Read from both sides
def letter(u, v, S):   # strokes [points, half widths]; the depth follows the distance to the edge, so every groove is a V
    d = np.full(u.shape, 9.0)
    for P, R in S:
        P = np.array(P, float) * (XS, 1); C = curve(P, 9) if len(P) > 2 else np.array([P[0] + (P[1] - P[0]) * t for t in np.linspace(0, 1, 7)]); W = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, len(R)), R)
        for i in range(len(C) - 1): a, b = C[i], C[i + 1]; e = b - a; t = np.clip(((u - a[0]) * e[0] + (v - a[1]) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(u - a[0] - t * e[0], v - a[1] - t * e[1]) - (W[i] + (W[i + 1] - W[i]) * t))
    return d
XS = 0.62; TK, TN = [0.074, 0.060, 0.058, 0.060, 0.074], [0.040, 0.030, 0.030, 0.034]; se = lambda x, y, w=0.17: ([(x - w, y), (x + w, y)], [0.010, 0.030, 0.036, 0.030, 0.010])
FONT = {'V': (0.84, [([(0.12, 0.97), (0.44, 0.02)], TK), ([(0.76, 0.97), (0.45, 0.02)], TN), se(0.12, 0.985), se(0.76, 0.985, 0.13)]), 'I': (0.28, [([(0.14, 0.98), (0.14, 0.02)], TK), se(0.14, 0.985), se(0.14, 0.015)]),
        'C': (0.70, [([(0.68, 0.76), (0.60, 0.92), (0.42, 0.985), (0.18, 0.80), (0.09, 0.50), (0.18, 0.20), (0.42, 0.015), (0.62, 0.08), (0.70, 0.24)], [0.050, 0.030, 0.045, 0.066, 0.070, 0.062, 0.040, 0.026, 0.020])]),
        'T': (0.76, [([(0.38, 0.96), (0.38, 0.02)], TK), ([(0.02, 0.97), (0.74, 0.97)], [0.034, 0.030, 0.030, 0.034]), ([(0.03, 0.97), (0.00, 0.80)], [0.034, 0.012]), ([(0.73, 0.97), (0.76, 0.80)], [0.034, 0.012]), se(0.38, 0.015)]),
        'O': (0.86, [([(0.43, 1.05), (0.16, 0.76), (0.08, 0.50), (0.16, 0.24), (0.43, -0.05)], [0.022, 0.058, 0.068, 0.058, 0.022]), ([(0.43, 1.05), (0.70, 0.76), (0.78, 0.50), (0.70, 0.24), (0.43, -0.05)], [0.022, 0.046, 0.054, 0.046, 0.022]), ([(0.43, 0.66), (0.43, 0.50), (0.43, 0.34)], [0.006, 0.058, 0.006])]),
        'R': (0.76, [([(0.14, 0.98), (0.14, 0.02)], TK), se(0.14, 0.015), ([(0.02, 0.98), (0.36, 0.985), (0.60, 0.86), (0.56, 0.62), (0.18, 0.49)], [0.030, 0.034, 0.060, 0.050, 0.024]), ([(0.32, 0.50), (0.54, 0.22), (0.78, 0.00)], [0.040, 0.062, 0.020])]),
        'A': (0.84, [([(0.12, 0.02), (0.43, 1.00)], TN), ([(0.42, 1.00), (0.74, 0.02)], TK), ([(0.24, 0.40), (0.43, 0.28), (0.64, 0.40)], [0.024, 0.030, 0.024]), se(0.10, 0.015, 0.12), se(0.75, 0.015)])}
NH = 0.0385; GAP = 0.17
def name(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); pn = panel(y, z); W = sum(FONT[c][0] for c in 'VICTORIA') + GAP * 7; L = W * XS * NH; g = np.full(x.shape, 9.0)
    for s in (-1, 1):
        u = (z + 0.0670) * -s + L / 2; v = (y - 0.0600) / NH + 0.5; at = 0; u = u / NH
        for c in 'VICTORIA':
            w, S = FONT[c]; m = (np.sign(x + 1e-9) == s) & (u > (at - 0.25) * XS) & (u < (at + w + 0.25) * XS) & (np.abs(v - 0.5) < 0.64) & (ax > 0.012)
            if m.any(): g[m] = np.minimum(g[m], letter(u[m] - at * XS, v[m], S))
            at += w + GAP
    g = g * NH; d = np.maximum(pn - 0.0004, np.maximum(ax - 0.0208, 0.0165 - ax)); line = np.abs(pn + 0.0022) - 0.00035      # a hairline inside the bead
    d = np.maximum(d, -(np.maximum(line, 0.0204 - ax))); return np.maximum(d, (ax - 0.0208 + np.clip(-g * 1.75, -0.001, 0.0034)) * 0.62)
part('name', name, (-0.0225, 0.030, -0.157), (0.0225, 0.090, 0.023), 0.00050, 7700, 'name')

# ---- the grip: horn, cut into small feathers that lie down toward the hand
GRIP = [(0.024, 0.026), (0.021, -0.018), (0.030, -0.040), (0.0425, -0.062), (0.052, -0.085), (0.060, -0.104), (0.070, -0.110), (0.112, -0.107), (0.1185, -0.094), (0.110, -0.068), (0.095, -0.046), (0.083, -0.026), (0.078, -0.004), (0.082, 0.026)]
def grip(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; w = np.interp(y, [-0.110, -0.07, -0.03, 0.02], [0.0150, 0.0142, 0.0150, 0.0170]); o = poly(y, z, GRIP); d = slab(o + 0.0009, x, w - 0.0009, 0.0105)
    mid = np.interp(y, [-0.11, -0.085, -0.062, -0.040, -0.018, 0.026], [0.088, 0.0850, 0.0755, 0.0610, 0.0510, 0.0520]); v = (z - mid + np.sign(z - mid) * np.maximum(w - np.abs(x), 0)) / 0.0125; u = (0.016 - y) / 0.0118; lift = np.zeros(x.shape)
    for k in range(3): r = np.floor(u) - k; t = (u - r) / 1.75; q = np.abs(((v + 0.5 * (r % 2)) % 1) - 0.5) * 2; wd = np.clip(1 - np.clip((t - 0.30) / 0.70, 0, 1) ** 2.0, 0, 1) ** 0.6; lift = np.maximum(lift, np.where((t < 1) & (q < wd * 1.02), 0.0004 + 0.0012 * t + 0.0005 * np.exp(-(q / 0.10) ** 2) - 0.0004 * (q / np.maximum(wd, 0.05)) ** 4, 0))
    on = np.clip((0.012 - y) / 0.004, 0, 1) * np.clip((y + 0.0975) / 0.003, 0, 1) * np.clip((-o - 0.0004) / 0.004 + 0.4, 0, 1); cap = np.maximum(np.abs(slab(o, x, w, 0.0105) + 0.0002) - 0.0012, np.abs(y + 0.1000 + 0.09 * (z - 0.085)) - 0.0022); return smax(smin(d - on * lift, cap, 0.0006), -hand(p, H[0], -0.0012), 0.0016)
part('grip', grip, (-0.022, -0.114, 0.016), (0.022, 0.030, 0.124), 0.00070, 2600, 'horn')

# ---- the fore grip: a keel of the same horn under the feathers, hollowed by the fingers that have held it
def keel(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; o = poly(y, z, [(-0.206, 0.034), (-0.198, 0.010), (-0.206, -0.014), (-0.226, -0.0215), (-0.258, -0.0185), (-0.290, -0.0040), (-0.325, 0.0180), (-0.372, 0.0440), (-0.400, 0.0560), (-0.330, 0.060), (-0.232, 0.050)]); w = np.interp(z, [-0.400, -0.36, -0.300, -0.250, -0.205], [0.0040, 0.0120, 0.0195, 0.0245, 0.0215]) * np.interp(y, [-0.022, 0.0, 0.03, 0.06], [0.80, 1.0, 1.02, 0.86]); d = slab(o, x, w, 0.0115 * np.interp(z, [-0.40, -0.34], [0.3, 1]))
    rib = np.abs(((-z - 0.206 - 0.55 * (y + 0.02)) / 0.0145 + 0.5) % 1 - 0.5) * 0.0145; d = smin(d, np.maximum(d - 0.0010, rib - 0.0014), 0.0010); d = smin(d, np.maximum(d - 0.0018, np.abs(x) - 0.0016), 0.0014); return smax(d, -hand(p, H[1], -0.0004), 0.0030)
part('keel', keel, (-0.030, -0.027, -0.406), (0.030, 0.064, -0.192), 0.00080, 1500, 'horn')

# ---- the barrel: collars, ribs under the feathers, a slim tube wound like a tendril, four lancets at the mouth
AX = lambda z: np.interp(z, [-0.61, -0.47, -0.23], [0.0890, 0.0870, 0.0660])
def barrel(p):
    x, y, z = p[..., 0], p[..., 1] - AX(p[..., 2]), p[..., 2]; r = np.hypot(x, y); an = np.arctan2(y, x); d = np.maximum(r - 0.0088 - 0.0007 * np.cos(3 * an + z * 95), np.maximum(z + 0.40, -0.5985 - z))
    for z0, R, b in ((-0.2350, 0.0300, 0.0032), (-0.2420, 0.0275, 0.0020), (-0.4700, 0.0128, 0.0026), (-0.4765, 0.0112, 0.0018), (-0.5300, 0.0104, 0.0020), (-0.5560, 0.0118, 0.0022)): e = np.where(z0 > -0.3, np.hypot(x * 1.22, y), r); d = smin(d, np.hypot(e - R, z - z0) - b, 0.0010) if z0 < -0.3 else np.minimum(d, np.maximum(np.hypot(e - R, z - z0) - b, 0.0195 - e))
    R = np.interp(z, [-0.602, -0.590, -0.562, -0.548], [0.0112, 0.0136, 0.0128, 0.0090]); d = smin(d, np.maximum(r - R, np.maximum(z + 0.548, -0.6020 - z)), 0.0015); t = ((an / (2 * np.pi) * 4 + 0.5) % 1 - 0.5) * 2 * np.pi / 4; g = lancet(r * np.sin(t), -z - 0.5640, 0.0042, 0.0180)
    d = smax(d, -np.maximum(g, 0.0062 - r), 0.0006); d = smin(d, np.maximum(np.hypot(g - 0.0010, r - R) - 0.0010, 0.006 - r), 0.0005)
    t8 = ((an / (2 * np.pi) * 4) % 1 - 0.5) * 2 * np.pi / 4; w = np.clip((-0.594 - z) / 0.020, 0, 1); d = smin(d, np.maximum(np.hypot(r * np.sin(t8), r * np.cos(t8) - 0.0122 - 0.004 * w * w) - 0.0024 * (1 - w) ** 0.7, np.maximum(z + 0.585, -0.6140 - z)), 0.0010); d = smax(d, -np.maximum(r - 0.0050, z + 0.560), 0.0006); q = np.stack([x, y, z], -1)
    for i in range(3): a0 = i * 2.0944; T = np.linspace(0, 1, 56); C = np.stack([np.cos(a0 + T * 7) * 0.0104, np.sin(a0 + T * 7) * 0.0104, -0.462 - 0.088 * T], 1); d = smin(d, wire(q, C, np.interp(T, [0, 0.1, 0.9, 1], [0.0016, 0.0015, 0.0011, 0.0004]), 0.0004, 0.006), 0.0006)
    for i in range(6): a = i * np.pi / 3 + np.pi / 6; d = smin(d, rod(q, [(np.cos(a) * 0.0200, np.sin(a) * 0.0255, -0.236), (np.cos(a) * 0.0184, np.sin(a) * 0.0235, -0.32), (np.cos(a) * 0.0157, np.sin(a) * 0.0180, -0.41), (np.cos(a) * 0.0110, np.sin(a) * 0.0110, -0.470)], 0.0021, 0.0016), 0.0008)
    return d
part('barrel', barrel, (-0.034, 0.030, -0.616), (0.034, 0.108, -0.226), 0.00075, 3300, 'metal')

# ---- the magazine: a reliquary. Hangs on the node `mag`
MP = np.array((0, -0.008, -0.0976)); MAG = [(-0.1330, 0.0115), (-0.0570, 0.0115), (-0.0585, -0.030), (-0.0680, -0.062), (-0.0860, -0.100), (-0.1130, -0.1430), (-0.1270, -0.1500), (-0.1770, -0.1200), (-0.1780, -0.1080), (-0.1560, -0.0650), (-0.1420, -0.030)]
MC = curve([(0, 0.0, -0.0955), (0, -0.030, -0.1000), (0, -0.065, -0.1120), (0, -0.100, -0.1290), (0, -0.140, -0.1530)], 12); MS = np.r_[0, np.cumsum(np.linalg.norm(np.diff(MC, axis=0), axis=1))]
def mc(y, z):   # along the bent middle and across it
    best = np.full(y.shape, 9.0); U = np.zeros(y.shape); V = np.zeros(y.shape)
    for i in range(len(MC) - 1):
        a, b = MC[i, 1:], MC[i + 1, 1:]; e = b - a; L = np.hypot(*e); e = e / L; dy, dz = y - a[0], z - a[1]; s = np.clip(dy * e[0] + dz * e[1], -9 if i == 0 else 0, 9 if i == len(MC) - 2 else L); n = dy * e[1] - dz * e[0]; D = np.hypot(dy - s * e[0], dz - s * e[1]); m = D < best; best = np.where(m, D, best); U = np.where(m, MS[i] + s, U); V = np.where(m, n, V)
    return U, V
MW = [(0.0150, 0.0080, 0.030, -0.0145), (0.0150, 0.0080, 0.030, 0.0145), (0.0730, 0.0085, 0.040, -0.0125), (0.0730, 0.0085, 0.040, 0.0125)]      # sill, half width, height, across
def mag(p):
    x, y, z = p[..., 0], p[..., 1] + MP[1], p[..., 2] + MP[2]; ax = np.abs(x); o = poly(y, z, MAG); d = slab(o, x, np.interp(y, [-0.15, -0.02, 0.01], [0.0148, 0.0156, 0.0150]), 0.0030); U, V = mc(y, z)
    for s0, hw, h, c in MW: g = lancet(V - c, s0 + h + tip(hw) - U, hw, h); d = smin(d, np.hypot(np.maximum(np.abs(g - 0.0007) - 0.0003, 0), np.maximum(ax - 0.0160, 0)) - 0.0009 + 9 * (ax < 0.012), 0.0005); d = smax(d, -np.maximum(g + 0.0004, 0.0108 - ax), 0.0004)
    for s0 in (0.0095, 0.0660, 0.1285): d = smin(d, np.maximum(d - 0.0012, np.abs(U - s0) - 0.0018), 0.0008)
    d = smin(d, np.maximum(d - 0.0014, np.abs(U - 0.146) - 0.0050), 0.0012); a, b = MC[-1], MC[-1] - MC[-3]; b = b / np.linalg.norm(b); q = np.stack([x, y, z], -1); d = smin(d, wire(q, np.array([a + b * 0.004, a + b * 0.012, a + b * 0.022]), [0.0060, 0.0032, 0.0004]), 0.003); d = smin(d, np.linalg.norm(q - f32(a + b * 0.0125), axis=-1) - 0.0042, 0.0008)
    return smax(d, -np.maximum(np.maximum(ax - 0.0118, np.abs(z + 0.095) - 0.030), -0.001 - y), 0.0005)
part('mag', mag, np.array((-0.020, -0.178, -0.186)) - MP, np.array((0.020, 0.014, -0.050)) - MP, 0.00075, 3000, 'metal')
part('trigger', lambda p: smin(rod(p, [(0, 0.004, 0.003), (0, -0.006, 0.0005), (0, -0.015, -0.0030), (0, -0.0225, -0.0085)], 0.0027, 0.0006), rod(p, [(-0.003, 0.003, 0.003), (0.003, 0.003, 0.003)], 0.003), 0.002), (-0.008, -0.027, -0.014), (0.008, 0.010, 0.010), 0.0005, 380, 'metal')

# ---- the panes: a skin of glass in every opening. uv = place in the pane (across -1..1, up 0..1), colour: R = which light it answers to (1-8 a petal, 0 the flank, 9 the magazine, 10 the core) / 16, G = seed, B = depth of the edge
GV, GI, GU, GC = ({'glass': [], 'magglass': []} for _ in range(4))
def pane(key, at, w, h, light, seed, n=11, m=4, flip=False):      # at(u, v) → place; w(v) half width
    b = len(GV[key])
    for i in range(n + 1):
        for j in range(m + 1): v = i / n; s = j / m * 2 - 1; GV[key].append(at(s * w(v * h), v * h)); GU[key].append((s, v)); GC[key].append((light / 16, seed, min(1 - abs(s), v * 2, 1 - v), 1))
    for i in range(n):
        for j in range(m): a = b + i * (m + 1) + j; GI[key] += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)] if not flip else [(a, a + m + 2, a + 1), (a, a + m + 1, a + m + 2)]
def aw(w, h): return lambda v: w * 1.04 if v < h else max(0.0, float(np.sqrt(max(0, (w * 1.55) ** 2 - (v - h) ** 2)) - w * 0.55)) * 1.04
for s in (-1, 1):
    for i, (zc, y0, hw, h) in enumerate(WIN): pane('glass', lambda u, v, s=s, zc=zc, y0=y0, hw=hw: (s * (0.0158 + 0.0014 * (1 - (u / hw) ** 2)), y0 + v, zc + u), aw(hw, h), h + tip(hw), 0, 0.13 * i + 0.31 * (s > 0) + 0.05, flip=s > 0)
    for i, (s0, hw, h, c) in enumerate(MW):
        def at(u, v, s=s, s0=s0, c=c, hw=hw, h=h): U = s0 + h + tip(hw) - v; q = np.array([np.interp(U, MS, MC[:, k]) for k in (1, 2)]); g = np.array([np.interp(U + 0.002, MS, MC[:, k]) - np.interp(U - 0.002, MS, MC[:, k]) for k in (1, 2)]); g /= np.hypot(*g); V_ = c + u; return (s * (0.0112 + 0.0012 * (1 - (u / hw) ** 2)), q[0] + g[1] * V_ - MP[1], q[1] - g[0] * V_ - MP[2])
        pane('magglass', at, aw(hw, h), h + tip(hw), 9, 0.17 * i + 0.4 * (s > 0) + 0.02, flip=s > 0)
for i in range(8):      # clockwise from the top, as they are lit
    a = np.pi / 2 - (i + 0.5) * np.pi / 4; W = lambda v: float(np.interp(R1 + v, PU, np.array(PW) + 0.0003))
    pane('glass', lambda u, v, a=a: tuple(unrose((np.cos(a) * (R1 + v) - np.sin(a) * u, np.sin(a) * (R1 + v) + np.cos(a) * u, -0.0006 + 0.0018 * (1 - (u / 0.0126) ** 2) * np.sin(np.pi * min(1, v / (R2 - R1)))))), W, R2 - R1, i + 1, 0.11 * i + 0.07, n=9, m=4)
b = len(GV['glass']); n, m = 14, 14      # the light under the feathers
for i in range(n + 1):
    z = -0.238 - 0.232 * i / n; R = np.interp(z, [-0.47, -0.41, -0.32, -0.238], [0.0095, 0.0155, 0.0205, 0.0225])
    for j in range(m + 1): t = j / m * 2 * np.pi; GV['glass'].append((np.cos(t) * R * 0.80, AX(z) + np.sin(t) * R, z)); GU['glass'].append((j / m * 6, i / n * 5)); GC['glass'].append((10 / 16, 0.5, 1, 1))
for i in range(n):
    for j in range(m): a = b + i * (m + 1) + j; GI['glass'] += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)]

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; made = []
def matl(o, kind): o.data.materials.append(bpy.data.materials.get(kind) or bpy.data.materials.new(kind))
for name_, (f, lo, hi, H_, tris, kind, piv) in PARTS.items():
    if only and name_ not in only: continue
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
    matl(o, kind); made.append(o); print('N', name_, len(o.data.polygons), len(isl), [round(v, 4) for v in o.dimensions], flush=True)
for key in GV:
    if only and key not in only: continue
    me = bpy.data.meshes.new(key); me.from_pydata([tuple(map(float, v)) for v in GV[key]], [], GI[key]); o = bpy.data.objects.new(key, me); sc.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array(GC[key], np.float32).ravel()); me.color_attributes.active_color = a; uv = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); uv.data.foreach_set('uv', np.array(GU[key], np.float32)[vi].ravel())
    for q in me.polygons: q.use_smooth = True
    matl(o, 'glass'); made.append(o); print('N', key, len(me.polygons), flush=True)
if not only: bpy.ops.export_scene.gltf(filepath=out + '/seraph.glb', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=False, export_materials='EXPORT')
if preview:
    from mathutils import Vector, Matrix
    for o in made:
        if o.name in ('mag', 'magglass'): o.location = MP.tolist()
        if o.name == 'trigger': o.location = (0, 0.016, -0.0016)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=RB, location=E.tolist(), segments=40, ring_count=24); made.append(bpy.context.object); matl(made[-1], 'ball')
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.20, 0.20, 0.24, 1); sc.view_settings.view_transform = 'Standard'
    for n, col, mt, r in (('metal', (0.16, 0.15, 0.19), 0.6, 0.36), ('name', (0.16, 0.15, 0.19), 0.6, 0.36), ('horn', (0.05, 0.035, 0.05), 0, 0.4), ('glass', (0.20, 0.04, 0.40), 0, 0.1), ('ball', (0.5, 0.45, 0.5), 0, 0.2)):
        M = bpy.data.materials.get(n)
        if M: M.use_nodes = True; B = M.node_tree.nodes['Principled BSDF']; B.inputs['Metallic'].default_value = mt; B.inputs['Roughness'].default_value = r; B.inputs['Base Color'].default_value = (*col, 1)
    for l, e, col, sz in (((0.5, 0.7, 0.5), 12, (1, 0.95, 0.88), 0.3), ((-0.6, 0.4, -0.3), 14, (0.8, 0.84, 1), 0.4), ((-0.4, 0.1, 0.6), 7, (1, 0.9, 0.85), 0.4)):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.color = col; L.size = sz; q = bpy.data.objects.new('l', L); q.location = l; q.rotation_euler = (Vector((0, 0.03, -0.1)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    def shot(n, eye, to, fov, res):
        c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); c.clip_start = 0.01; q = bpy.data.objects.new('c', c); z = (Vector(eye) - Vector(to)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); q.matrix_world = Matrix(((x.x, y.x, z.x, eye[0]), (x.y, y.y, z.y, eye[1]), (x.z, y.z, z.z, eye[2]), (0, 0, 0, 1))); sc.collection.objects.link(q); sc.camera = q; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{out}/pv_{n}.png'; bpy.ops.render.render(write_still=True)
    shot('side', (-1.35, 0.10, -0.22), (0, 0.0, -0.22), 34, (1300, 520)); shot('fp', (-0.20, 0.17, 0.42), (0, 0.06, 0.02), 34, (900, 700)); shot('front', (-0.35, 0.16, -0.75), (0, 0.06, -0.35), 34, (900, 620))
