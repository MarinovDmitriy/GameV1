# VICTORIA "She Never Looks Away" (src/combat/vmSeraph.js): a long gun of pale silver strands that flow from the muzzle to the shoulder over a dark core, and near the middle of it a hollow that goes right through, where the eye hangs in the air.
# The strands never cross without a reason: they start at the collar, part to let the light of the core out, bend round the eye without touching it, and run on into the grip, the magazine well and the crescent of the stock.
#   python -I seraph.py outdir [only=a,b] [preview] [rough]
# Space of victoria.glb: muzzle -Z, up +Y. Vertex colour: R = light in the hollows, G = dirt, B = bare ridge. Material: metal = dark plate, horn = silver.
import sys, os, multiprocessing, numpy as np, bpy, bmesh
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
args = sys.argv[1:]; out = args[0]; only = next((a[5:].split(',') for a in args if a.startswith('only=')), None); preview = 'preview' in args; rough = 2.0 if 'rough' in args else 1.0
f32 = lambda v: np.array(v, np.float32)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def curve(P, n=8):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def wire(p, C, R, k=0.001, pad=0.02):   # a rod through points with its own thickness at each
    C = np.asarray(C, float); R = np.broadcast_to(np.asarray(R, float), (len(C),)); d = np.full(p.shape[:-1], 9.0, np.float32)
    if len(C) > 9:      # far points are left out by the handful
        for i in range(0, len(C) - 1, 8):
            c = C[i:i + 9]; m = ((p > f32(c.min(0) - pad)) & (p < f32(c.max(0) + pad))).all(-1)
            if m.any(): d[m] = smin(d[m], wire(p[m], c, R[i:i + 9], k, pad), k)
        return d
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



# ---- the hollow: a round gap that goes right through the gun, open above. The eye hangs in the middle of it and touches nothing
E = np.array((0.0, 0.0960, -0.0780)); RB = 0.0350; RH = 0.0500
def hollow(y, z): return np.hypot(y - E[1], (z - E[2]) * 0.97) - RH
AY = lambda z: np.interp(z, [-0.62, -0.47, -0.30, -0.12], [0.0890, 0.0880, 0.0900, 0.0920])

def ribbon(p, P, w, t, n=9, up=(0.0, 1.0, 0.0), k=0.0012):
    """A strand: an oval bar, w half high, t half thick, both lists along it. Its broad side looks away from the middle of the gun."""
    C = curve(P, n); m = len(C); W = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(w)), w); T = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(t)), t); d = np.full(p.shape[:-1], 9.0, np.float32); pad = float(W.max()) + 0.012
    lo, hi = f32(C.min(0) - pad), f32(C.max(0) + pad); i0 = np.nonzero(((p > lo) & (p < hi)).all(-1).ravel())[0]      # only what is near
    if not len(i0): return d
    pf = p.reshape(-1, 3)[i0]; df = d.ravel()[i0]; g = np.gradient(C, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]
    for i in range(m - 1):
        a, b = C[i], C[i + 1]; lo, hi = f32(np.minimum(a, b) - pad), f32(np.maximum(a, b) + pad)
        if pf[:, 2].max() < lo[2] or pf[:, 2].min() > hi[2]: continue
        M = np.nonzero(((pf > lo) & (pf < hi)).all(-1))[0]
        if not len(M): continue
        q = pf[M]; e = b - a; h = np.clip(((q - f32(a)) @ f32(e)) / (e @ e + 1e-12), 0, 1); v = q - f32(a) - h[..., None] * f32(e); f = g[i] + g[i + 1]; f /= np.linalg.norm(f); s = np.cross(f, (1.0, 0, 0)); s /= np.linalg.norm(s); o = np.cross(s, f); y, x = v @ f32(s), v @ f32(o); l = v @ f32(f); hw = W[i] + (W[i + 1] - W[i]) * h; ht = T[i] + (T[i + 1] - T[i]) * h
        u = np.abs(y) / hw; D = (np.abs(x) - ht * np.maximum(1 - u ** 1.35, 0) - 0.00055) * 0.86; D = np.maximum(D, np.abs(y) - hw); D = np.hypot(np.maximum(D, 0), l) + np.minimum(D, 0); df[M] = np.minimum(df[M], D)
    d = d.ravel(); d[i0] = df; return d.reshape(p.shape[:-1])
def both(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q

# ---- the dark core: a slim receiver with a clear upper line, open in the flank; behind the opening burns the light
WIN = lambda i: (-0.4250 + 0.0345 * i, float(np.interp(-0.4250 + 0.0345 * i, [-0.425, -0.30, -0.18], [0.0950, 0.0945, 0.0935])), 0.42)
def core(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x)
    top = poly(y, z, [(-0.470, 0.1010), (-0.462, 0.0880), (-0.300, 0.0800), (-0.120, 0.0500), (-0.076, 0.0360), (-0.030, 0.0440), (0.050, 0.0500), (0.150, 0.0480), (0.196, 0.0400), (0.206, 0.0520), (0.196, 0.0640), (0.120, 0.0760), (0.020, 0.0800), (-0.040, 0.0900), (-0.116, 0.1180), (-0.180, 0.1120), (-0.280, 0.1080), (-0.440, 0.1070)])
    w = np.interp(z, [-0.47, -0.40, -0.15, 0.05, 0.20], [0.0085, 0.0118, 0.0145, 0.0130, 0.0080]); w = w * (1 - 0.72 * np.clip((y - 0.052) / 0.034, 0, 1) ** 1.3 * np.clip((z + 0.060) / 0.03, 0, 1)); d = smax(slab(top, x, w, 0.0034), -hollow(y, z), 0.0016)
    d = smax(d, -np.maximum(np.abs(np.abs(y - 0.0045 - np.interp(z, [-0.45, -0.25, 0.0, 0.15], [0.0935, 0.0920, 0.0830, 0.0660])) - 0.0) - 0.0008, np.maximum(w - 0.0012 - ax, np.maximum(-0.44 - z, z + 0.15))), 0.0005)      # one long engraved line
    low = poly(y, z, [(-0.420, 0.0580), (-0.300, 0.0480), (-0.165, 0.0400), (-0.050, 0.0300), (0.020, 0.0260), (0.032, 0.0360), (-0.040, 0.0470), (-0.170, 0.0560), (-0.300, 0.0640), (-0.420, 0.0680)]); d = smin(d, slab(low, x, 0.0095, 0.0032), 0.001)
    # the well: a clean mouth for the magazine
    well = poly(y, z, [(-0.214, 0.0560), (-0.222, 0.0160), (-0.146, 0.0060), (-0.128, 0.0480)]); d = smin(d, slab(well, x, 0.0165, 0.0040), 0.004)
    # the grip: slim, raked, with a heel
    grip = poly(y, z, [(-0.020, 0.0420), (0.000, 0.0080), (0.022, -0.0330), (0.034, -0.0620), (0.046, -0.0740), (0.082, -0.0700), (0.074, -0.0540), (0.058, -0.0260), (0.044, 0.0080), (0.040, 0.0400)]); d = smin(d, slab(grip, x, 0.0118 - 0.002 * np.clip((y + 0.03) / -0.05, 0, 1), 0.0060), 0.005)
    gd = rod(p, [(0, 0.0180, -0.1300), (0, -0.0080, -0.1080), (0, -0.0190, -0.0700), (0, -0.0190, -0.0300), (0, -0.0120, 0.0060)], 0.0026, 0.0030); d = smin(d, gd, 0.003)
    # eight lancet windows along the receiver: the light in them is lit round by round (the panes stand a little deeper)
    for i in range(8): zc, yc, tl = WIN(i); a, b = z - zc, y - yc; u, v = a * np.cos(tl) - b * np.sin(tl), a * np.sin(tl) + b * np.cos(tl); g = np.maximum(np.hypot(np.abs(u) + 0.0052, np.maximum(np.abs(v) - 0.0010, 0)) - 0.0088, 0) ; o = np.hypot(np.abs(u) + 0.0060, v) - 0.0094; d = smin(d, np.maximum(np.abs(o) - 0.0006, np.maximum(ax - w - 0.0008, w - 0.0030 - ax)), 0.0007); d = smax(d, -np.maximum(o + 0.0004, w - 0.0034 - ax), 0.0005)
    # three eyes on the belly, carved shut
    for i in range(3): a, b = z + 0.3450 - 0.0500 * i, y - 0.0570 + 0.0065 * i; b = b - 0.10 * a; l = np.sqrt((a / 0.0165) ** 2 + (b / 0.0072) ** 2); h = np.clip(1 - l, 0, 1); d = np.where(l < 1.5, d - 0.0026 * np.sqrt(h) * (ax > 0.004), d); sm = np.hypot(b + 0.0022 - 14.0 * a * a * 0.6, np.maximum(ax - 0.0150, 0)) - 0.0007; d = smax(d, -np.maximum(sm, np.maximum(np.abs(a) - 0.0140, 0.0080 - ax)), 0.0004); d = smin(d, np.maximum(np.hypot((l - 1.12) * 0.0072, np.maximum(ax - 0.0104, 0)) - 0.0008, 0.0080 - ax), 0.0006)
    # the shoulder is covered with scales, each lying on the next
    u = (z - 0.0) / 0.0150; v = (y - 0.0620 + 0.09 * z) / 0.0095; k = np.floor(u); fu = u - k; fv = v + 0.5 * (k % 2); fv = fv - np.floor(fv) - 0.5; e = fu - 0.55 * (1 - (2 * fv) ** 2) ; d = d + np.where((z > 0.012) & (z < 0.190) & (y > 0.045), 0.0011 * np.clip(1 - np.abs(e) * 7, 0, 1) - 0.0007 * np.clip(fu, 0, 1), 0)
    # the grip is bound with cord
    gy = (y + 0.015) + 0.35 * (z - 0.03); cb = np.abs(((gy / 0.0064) % 1) - 0.5) * 0.0064; d = d + np.where((y < 0.006) & (y > -0.052) & (z > -0.01), 0.0011 * np.clip(1 - (0.0032 - cb) / 0.0012, 0, 1) - 0.0004, 0)
    return d
part('frame', core, (-0.022, -0.082, -0.475), (0.022, 0.128, 0.212), 0.00070, 15000, 'metal')

# ---- the silver: long strands, all of them going the same way. One list for the flank, mirrored
R3 = lambda *a: [tuple(v) for v in a]
SV_ = [   # points (x, y, z), half height, half thickness
  # over the back: from the collar along the upper edge; at the hollow it rears up and bends over the eye, a horn on each side
  (R3((0.0100, 0.0980, -0.500), (0.0145, 0.1070, -0.420), (0.0175, 0.1090, -0.310), (0.0190, 0.1100, -0.210), (0.0210, 0.1190, -0.150), (0.0230, 0.1380, -0.122), (0.0210, 0.1530, -0.096), (0.0150, 0.1580, -0.066), (0.0090, 0.1550, -0.040)), [0.0014, 0.0052, 0.0062, 0.0064, 0.0068, 0.0064, 0.0050, 0.0034, 0.0005], [0.0010, 0.0030, 0.0034, 0.0036, 0.0040, 0.0040, 0.0034, 0.0026, 0.0005]),
  # through the middle: comes to the hollow, runs round under the eye along its edge and up again behind it: the second horn
  (R3((0.0100, 0.0880, -0.512), (0.0150, 0.0880, -0.440), (0.0185, 0.0840, -0.340), (0.0200, 0.0800, -0.230), (0.0210, 0.0790, -0.150), (0.0220, 0.0600, -0.120), (0.0230, 0.0450, -0.080), (0.0235, 0.0560, -0.036), (0.0275, 0.0700, -0.016), (0.0310, 0.0840, -0.006), (0.0325, 0.0960, 0.010)), [0.0014, 0.0046, 0.0056, 0.0056, 0.0054, 0.0052, 0.0056, 0.0062, 0.0060, 0.0044, 0.0005], [0.0010, 0.0028, 0.0034, 0.0034, 0.0034, 0.0034, 0.0036, 0.0040, 0.0038, 0.0032, 0.0005]),
  # out of the hollow into the shoulder
  (R3((0.0215, 0.0500, -0.066), (0.0225, 0.0600, -0.010), (0.0205, 0.0660, 0.050), (0.0160, 0.0630, 0.115), (0.0100, 0.0560, 0.180)), [0.0008, 0.0056, 0.0062, 0.0052, 0.0008], [0.0008, 0.0034, 0.0036, 0.0030, 0.0008]),
  (R3((0.0200, 0.0440, -0.050), (0.0205, 0.0480, 0.010), (0.0180, 0.0480, 0.080), (0.0130, 0.0380, 0.145), (0.0070, 0.0160, 0.200)), [0.0008, 0.0046, 0.0050, 0.0044, 0.0006], [0.0008, 0.0030, 0.0032, 0.0030, 0.0006]),
  # below: the belly of the gun, runs on into the well and the grip
  (R3((0.0088, 0.0780, -0.516), (0.0130, 0.0680, -0.450), (0.0165, 0.0540, -0.370), (0.0180, 0.0450, -0.290), (0.0195, 0.0370, -0.215), (0.0195, 0.0340, -0.130), (0.0165, 0.0330, -0.050), (0.0150, 0.0200, 0.012), (0.0130, -0.0120, 0.040), (0.0105, -0.0470, 0.062), (0.0040, -0.0680, 0.090)), [0.0014, 0.0042, 0.0052, 0.0054, 0.0052, 0.0048, 0.0050, 0.0056, 0.0052, 0.0044, 0.0008], [0.0010, 0.0026, 0.0032, 0.0032, 0.0034, 0.0032, 0.0030, 0.0030, 0.0028, 0.0026, 0.0008]),
  # from under the fore end down along the front of the magazine: the talon the hand would have held
  (R3((0.0125, 0.0600, -0.430), (0.0145, 0.0440, -0.370), (0.0150, 0.0280, -0.310), (0.0150, 0.0120, -0.262), (0.0135, -0.0120, -0.236), (0.0085, -0.0360, -0.236), (0.0020, -0.0540, -0.252)), [0.0012, 0.0042, 0.0052, 0.0056, 0.0052, 0.0040, 0.0006], [0.0010, 0.0026, 0.0032, 0.0034, 0.0034, 0.0030, 0.0006]),
  (R3((0.0165, 0.0420, -0.330), (0.0180, 0.0250, -0.280), (0.0175, 0.0080, -0.240), (0.0160, -0.0080, -0.218), (0.0100, -0.0260, -0.212)), [0.0010, 0.0038, 0.0046, 0.0040, 0.0006], [0.0010, 0.0026, 0.0030, 0.0028, 0.0006]),
  # the thin ones that cross the window
  (R3((0.0170, 0.1000, -0.400), (0.0188, 0.0960, -0.330), (0.0196, 0.0840, -0.270), (0.0196, 0.0700, -0.215), (0.0190, 0.0560, -0.160), (0.0190, 0.0440, -0.100)), [0.0006, 0.0028, 0.0034, 0.0034, 0.0030, 0.0006], [0.0006, 0.0020, 0.0024, 0.0024, 0.0022, 0.0006]),
  (R3((0.0168, 0.1050, -0.300), (0.0188, 0.1000, -0.235), (0.0200, 0.0900, -0.180), (0.0205, 0.0740, -0.140)), [0.0006, 0.0028, 0.0032, 0.0006], [0.0006, 0.0020, 0.0024, 0.0006]),
  # the crescent of the stock and its inner echo
  (R3((0.0120, 0.0740, 0.110), (0.0110, 0.0700, 0.160), (0.0085, 0.0560, 0.200), (0.0070, 0.0300, 0.222), (0.0060, -0.0020, 0.222), (0.0045, -0.0330, 0.206), (0.0010, -0.0560, 0.182)), [0.0008, 0.0062, 0.0090, 0.0096, 0.0080, 0.0050, 0.0005], [0.0008, 0.0040, 0.0060, 0.0066, 0.0056, 0.0038, 0.0005]),
  (R3((0.0150, 0.0400, 0.060), (0.0125, 0.0360, 0.110), (0.0085, 0.0240, 0.152), (0.0060, 0.0040, 0.174), (0.0010, -0.0180, 0.180)), [0.0008, 0.0036, 0.0042, 0.0032, 0.0005], [0.0008, 0.0026, 0.0030, 0.0026, 0.0005]),
]
def fan(P, dz, dy, dx, k): return [(x + dx * t, y + dy * t, z + dz * t) for (x, y, z), t in zip(P, np.linspace(0, 1, len(P)) ** 1.3)]
SV = [(P, [v * 1.22 for v in w], [v * 1.15 for v in t]) for P, w, t in SV_]
SV += [
  # down the grip, three laid side by side
  (R3((0.0150, 0.0440, -0.060), (0.0158, 0.0350, -0.010), (0.0148, 0.0100, 0.016), (0.0135, -0.0200, 0.032), (0.0115, -0.0480, 0.044), (0.0030, -0.0730, 0.052)), [0.0008, 0.0044, 0.0052, 0.0050, 0.0044, 0.0006], [0.0008, 0.0028, 0.0030, 0.0028, 0.0026, 0.0006]),
  (R3((0.0170, 0.0480, 0.000), (0.0160, 0.0330, 0.034), (0.0140, 0.0060, 0.050), (0.0120, -0.0260, 0.066), (0.0090, -0.0520, 0.086), (0.0020, -0.0640, 0.112)), [0.0008, 0.0044, 0.0048, 0.0044, 0.0034, 0.0005], [0.0008, 0.0028, 0.0030, 0.0028, 0.0024, 0.0005]),
  # down the well
  (R3((0.0180, 0.0500, -0.262), (0.0196, 0.0400, -0.226), (0.0198, 0.0240, -0.204), (0.0186, 0.0060, -0.196), (0.0120, -0.0100, -0.200)), [0.0008, 0.0046, 0.0052, 0.0044, 0.0006], [0.0008, 0.0028, 0.0030, 0.0026, 0.0006]),
  (R3((0.0184, 0.0420, -0.190), (0.0198, 0.0320, -0.172), (0.0198, 0.0180, -0.160), (0.0180, 0.0020, -0.160), (0.0120, -0.0080, -0.168)), [0.0008, 0.0040, 0.0044, 0.0038, 0.0006], [0.0008, 0.0026, 0.0028, 0.0026, 0.0006])]
def silver(p):
    q = both(p); d = np.full(p.shape[:-1], 9.0, np.float32)
    for P, w, t in SV: d = smin(d, ribbon(q, P, w, t), 0.0009)
    # vertebrae along the back
    for i in range(13): zz = -0.4550 + 0.0232 * i; h = 0.0080 + 0.0030 * np.sin(i / 12 * np.pi) + 0.0016 * (i % 2); yy = float(np.interp(zz, [-0.44, -0.25, -0.18], [0.1055, 0.1065, 0.1110])); d = smin(d, wire(q, curve([(0.0095, yy - 0.0060, zz - 0.0030), (0.0050, yy, zz - 0.0010), (0.0, yy + 0.0022, zz)], 5), np.linspace(0.0014, 0.0030, 11)), 0.0014); d = smin(d, rod(p, [(0, yy, zz - 0.001), (0, yy + h * 0.55, zz + 0.0030), (0, yy + h, zz + 0.0125)], 0.0032, 0.0003), 0.0018)
    for i in range(10): zz = -0.0180 + 0.0190 * i; h = 0.0085 - 0.0045 * i / 9; yy = float(np.interp(zz, [-0.040, 0.020, 0.120, 0.196], [0.0890, 0.0790, 0.0750, 0.0630])); d = smin(d, wire(q, curve([(0.0100, yy - 0.0170, zz - 0.0050), (0.0066, yy - 0.0050, zz - 0.0020), (0.0, yy + 0.0010, zz)], 5), np.linspace(0.0011, 0.0028, 11)), 0.0014); d = smin(d, rod(p, [(0, yy - 0.002, zz - 0.001), (0, yy + h * 0.55, zz + 0.0030), (0, yy + h, zz + 0.0120)], 0.0030, 0.0003), 0.0018)
    # a thin ring inside the hollow, open above, and small claws on it that point at the eye and do not reach it
    y, z = p[..., 1], p[..., 2]; r = np.hypot(y - E[1], z - E[2]); a = np.arctan2(z - E[2], -(y - E[1])); ring = np.hypot(np.maximum(np.abs(q[..., 0] - 0.0165) - 0.0012, 0), r - RH + 0.0004) - 0.0016; d = smin(d, np.maximum(ring, np.maximum(a - 0.95, -2.0 - a) * 0.04), 0.0010)
    for a in np.linspace(-1.80, 0.85, 9): n = np.array((0, -np.cos(a), np.sin(a))); t = np.array((0, np.sin(a), np.cos(a))) * np.sign(a + 1e-6); d = smin(d, wire(q, curve([E + n * (RH + 0.001) + np.array((0.0165, 0, 0)), E + n * (RH - 0.0045) + np.array((0.0150, 0, 0)) + t * 0.0012, E + n * (RH - 0.0085) + np.array((0.0120, 0, 0)) + t * 0.0042], 5), np.linspace(0.0024, 0.0003, 11)), 0.0012)
    return d
part('grip', silver, (-0.034, -0.078, -0.522), (0.034, 0.168, 0.234), 0.00070, 23000, 'horn')

# ---- the muzzle: a collar out of which the strands come, and a beak of two blades
def barrel(p):
    x, y, z = p[..., 0], p[..., 1] - 0.0890, p[..., 2]; r = np.hypot(x, y); d = np.maximum(r - 0.0068, np.maximum(z + 0.44, -0.6060 - z)); q = both(p)
    d = smin(d, np.maximum(r - np.interp(z, [-0.530, -0.510, -0.470], [0.0085, 0.0112, 0.0105]), np.maximum(z + 0.468, -0.530 - z)), 0.0015); d = smin(d, np.hypot(r - 0.0112, z + 0.5080) - 0.0022, 0.0008)
    d = np.minimum(d, ribbon(q, [(0.0020, 0.1030, -0.470), (0.0040, 0.1065, -0.530), (0.0036, 0.1060, -0.590), (0.0020, 0.0985, -0.640), (0.0, 0.0880, -0.668)], [0.0010, 0.0058, 0.0062, 0.0048, 0.0004], [0.0010, 0.0044, 0.0044, 0.0034, 0.0004]))
    d = np.minimum(d, ribbon(q, [(0.0060, 0.0790, -0.490), (0.0056, 0.0735, -0.545), (0.0030, 0.0740, -0.592), (0.0, 0.0810, -0.622)], [0.0010, 0.0044, 0.0038, 0.0004], [0.0010, 0.0034, 0.0032, 0.0004]))
    return smax(d, -np.maximum(r - 0.0048, z + 0.555), 0.0005)
part('barrel', barrel, (-0.022, 0.060, -0.674), (0.022, 0.122, -0.436), 0.00065, 5000, 'horn')

# ---- the magazine: straight, so that it slides along one line and can be fought over: black, a slit of light down each flank, and at the foot a yoke with two ears for the wings to hold on to. Hangs on the node `mag`
MP = np.array((0, -0.008, -0.0976)); MA = np.array((0, 0.0360, -0.1720)); MD = np.array((0, -1.0, -0.20)); MD /= np.linalg.norm(MD); MN = np.array((0, MD[2], -MD[1])); ML = 0.150
def mc_at(U): return (MA + MD * (U + 0.036))[1:], MD[1:]
def mag(p):
    q = p + f32(MP) - f32(MA); u = q @ f32(MD); v = q @ f32(MN); ax = np.abs(q[..., 0]); hv = np.interp(u, [0, 0.05, 0.10, ML], [0.0270, 0.0262, 0.0225, 0.0130]); hw = np.interp(u, [0, 0.08, ML], [0.0112, 0.0108, 0.0062])
    d = np.maximum((((np.abs(v) / hv) ** 4 + (ax / hw) ** 4) ** 0.25 - 1) * np.minimum(hv, hw), np.maximum(-u, u - ML)); d = smax(d, (np.abs(v) * 0.6 + ax - 0.0185 + 0.0 * u), 0.001)
    slot = np.maximum(np.abs(v + 0.002) - np.interp(u, [0.046, 0.060, 0.100, 0.116], [0.0006, 0.0072, 0.0052, 0.0004]), np.maximum(0.044 - u, u - 0.118)); d = smax(d, -np.maximum(slot, 0.0062 - ax), 0.0008)
    for k in range(4): w = 0.056 + 0.0160 * k; d = smin(d, np.maximum(np.abs(u - w - 0.10 * np.abs(v) - 0.004) - 0.0013, np.maximum(np.abs(v) - 0.011, ax - 0.0098)), 0.0006)      # bars over the light
    d = smin(d, np.maximum(np.hypot(ax - hw, np.abs(v) - hv * 0.80) - 0.0022, np.maximum(0.040 - u, u - ML + 0.004)), 0.0010)
    e = np.stack([ax, v, u], -1)      # the ears
    for a, b, h in ((0.118, 0.0, 1), ): d = smin(d, wire(e, curve([(0.004, -0.016, a - 0.010), (0.0150, -0.012, a - 0.002), (0.0205, 0.0, a + 0.002), (0.0150, 0.012, a - 0.002), (0.004, 0.016, a - 0.010)], 8), np.interp(np.linspace(0, 1, 33), [0, 0.5, 1], [0.0030, 0.0026, 0.0030])), 0.0016)
    return d
part('mag', mag, np.array((-0.026, -0.124, -0.236)) - MP, np.array((0.026, 0.038, -0.140)) - MP, 0.00065, 5200, 'horn')
part('trigger', lambda p: smin(rod(p, [(0, 0.030, 0.010), (0, 0.010, 0.004), (0, -0.010, -0.002), (0, -0.0250, -0.0120)], 0.0034, 0.0004), rod(p, [(0, 0.030, 0.010), (0, 0.012, 0.010)], 0.004), 0.002), (-0.009, -0.030, -0.018), (0.009, 0.036, 0.018), 0.0005, 380, 'metal')

# ---- the panes: a skin of glass in every opening. uv = place in the pane (across -1..1, up 0..1), colour: R = which light it answers to (1-8 a petal, 0 the flank, 9 the magazine, 10 the core) / 16, G = seed, B = depth of the edge
GV, GI, GU, GC = ({'glass': [], 'magglass': []} for _ in range(4))
def pane(key, at, w, h, light, seed, n=11, m=4, flip=False):      # at(u, v) → place; w(v) half width
    b = len(GV[key])
    for i in range(n + 1):
        for j in range(m + 1): v = i / n; s = j / m * 2 - 1; GV[key].append(at(s * w(v * h), v * h)); GU[key].append((s, v)); GC[key].append((light / 16, seed, min(1 - abs(s), v * 2, 1 - v), 1))
    for i in range(n):
        for j in range(m): a = b + i * (m + 1) + j; GI[key] += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)] if not flip else [(a, a + m + 2, a + 1), (a, a + m + 1, a + m + 2)]
def aw(w, h): return lambda v: w * 1.04 if v < h else max(0.0, float(np.sqrt(max(0, (w * 1.55) ** 2 - (v - h) ** 2)) - w * 0.55)) * 1.04
for s in (-1, 1):      # the light in the magazine: one long slit on each flank
    def at(u, v, s=s): q = MA + MD * (0.120 - v) + MN * u; return (s * 0.0066, q[1] - MP[1], q[2] - MP[2])
    pane('magglass', at, lambda v: 0.0085, 0.080, 9, 0.4 * (s > 0) + 0.02, n=16, flip=s > 0)
for s in (-1, 1):      # the eight windows
    for i in range(8):
        def at(u, v, s=s, i=i): zc, yc, tl = WIN(i); b = v - 0.0072; return (s * (float(np.interp(zc, [-0.47, -0.40, -0.15], [0.0085, 0.0118, 0.0145])) - 0.0026), yc + b * np.cos(tl) - u * np.sin(tl), zc + u * np.cos(tl) + b * np.sin(tl))
        pane('glass', at, lambda v: 0.0036 * max(0.0, 1 - abs(v / 0.0072 - 1) ** 2.0), 0.0144, i + 1, (0.37 * i + 0.11 * (s > 0)) % 1, n=8, flip=s > 0)
b = len(GV['glass']); n, m = 14, 14      # the light under the feathers
for i in range(n + 1):
    z = -0.130 - 0.340 * i / n; R = np.interp(z, [-0.47, -0.40, -0.20, -0.130], [0.0060, 0.0095, 0.0125, 0.0105])
    for j in range(m + 1): t = j / m * 2 * np.pi; GV['glass'].append((np.cos(t) * R * 0.80, AY(z) + np.sin(t) * R, z)); GU['glass'].append((j / m * 6, i / n * 5)); GC['glass'].append((10 / 16, 0.5, 1, 1))
for i in range(n):
    for j in range(m): a = b + i * (m + 1) + j; GI['glass'] += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)]

def one(i): return np.asarray(JOB[0](np.stack(np.meshgrid(*JOB[1][:2], np.array_split(JOB[1][2], 40)[i], indexing='ij'), -1))).astype(np.float32)
def pool(f, ax):      # the space is cut into slices, one for each hand
    global JOB; JOB = (f, ax)
    with multiprocessing.get_context('fork').Pool(4) as P: return P.map(one, range(40), 1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; made = []
def matl(o, kind): o.data.materials.append(bpy.data.materials.get(kind) or bpy.data.materials.new(kind))
for name_, (f, lo, hi, H_, tris, kind, piv) in PARTS.items():
    if only and name_ not in only: continue
    H_ = H_ * rough
    ax = [np.arange(lo[k], hi[k] + H_, H_, dtype=np.float32) for k in range(3)]; D = np.concatenate(pool(f, ax), 2); D = np.pad(np.clip(D, -0.05, 0.05), 1, constant_values=0.01); V, T, _, _ = marching_cubes(D, 0, spacing=(H_,) * 3)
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
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.20, 0.20, 0.24, 1); sc.view_settings.view_transform = 'Standard'
    for n, col, mt, r in (('metal', (0.014, 0.012, 0.014), 0.5, 0.42), ('name', (0.16, 0.15, 0.19), 0.6, 0.36), ('horn', (0.050, 0.044, 0.050), 0.85, 0.24), ('glass', (0.85, 0.10, 0.34), 0, 0.1), ('ball', (0.5, 0.45, 0.5), 0, 0.2)):
        M = bpy.data.materials.get(n)
        if M: M.use_nodes = True; B = M.node_tree.nodes['Principled BSDF']; B.inputs['Metallic'].default_value = mt; B.inputs['Roughness'].default_value = r; B.inputs['Base Color'].default_value = (*col, 1)
    for l, e, col, sz in (((0.5, 0.7, 0.5), 12, (1, 0.95, 0.88), 0.3), ((-0.6, 0.4, -0.3), 14, (0.8, 0.84, 1), 0.4), ((-0.4, 0.1, 0.6), 7, (1, 0.9, 0.85), 0.4)):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.color = col; L.size = sz; q = bpy.data.objects.new('l', L); q.location = l; q.rotation_euler = (Vector((0, 0.03, -0.1)) - Vector(l)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    def shot(n, eye, to, fov, res):
        c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); c.clip_start = 0.01; q = bpy.data.objects.new('c', c); z = (Vector(eye) - Vector(to)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x); q.matrix_world = Matrix(((x.x, y.x, z.x, eye[0]), (x.y, y.y, z.y, eye[1]), (x.z, y.z, z.z, eye[2]), (0, 0, 0, 1))); sc.collection.objects.link(q); sc.camera = q; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{out}/pv_{n}.png'; bpy.ops.render.render(write_still=True)
    shot('side', (-1.36, 0.20, 0.42), (0, 0.050, -0.18), 40, (1500, 640)); shot('view', (-0.25, 0.25, 0.44), (0.02, 0.070, -0.10), 46, (900, 760))
