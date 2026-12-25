# DOOMSDAY "The Furnace Was a Womb" (src/combat/vmFurnace.js): a cast iron stove lying on its side. Between its ribs, instead of doors, a scorched skin; behind the skin somebody.
#   python -I furnace.py outdir [fresh=a,b]      Space of doomsday.glb: muzzle -Z, up +Y. Tools: bodykit.py
import os, sys
args = sys.argv[1:]; out = args[0]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bodykit.py')).read())
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import PchipInterpolator
K = Kit(out, args)
# ---- the belly: its axis and its radius along z
_Z = [-0.420, -0.300, -0.262, -0.225, -0.175, -0.115, -0.055, 0.005, 0.050, 0.082, 0.112, 0.130]
Rf = PchipInterpolator(_Z, [0.024, 0.0245, 0.0275, 0.0335, 0.0425, 0.0510, 0.0570, 0.0595, 0.0570, 0.0505, 0.0400, 0.0340]); Af = PchipInterpolator(_Z, [0.057, 0.057, 0.0585, 0.061, 0.064, 0.067, 0.0695, 0.0710, 0.0710, 0.0700, 0.0685, 0.0680])
R = lambda z: Rf(np.clip(z, -0.42, 0.13)).astype(np.float32); A = lambda z: Af(np.clip(z, -0.42, 0.13)).astype(np.float32)
def polar(p): x, y, z = p[..., 0], p[..., 1] - A(p[..., 2]), p[..., 2]; return np.hypot(x, y), np.arctan2(y, x), y
HOOPS = [0.0480, -0.0060, -0.0600, -0.1140, -0.1650, -0.2110]; HW = [0.0056, 0.0062, 0.0060, 0.0056, 0.0052, 0.0050]; SL = 0.30      # they lean back like the ribs of a chest
STAY = np.radians(212), np.radians(-32); D2 = np.pi / 180
def smooth_ang(a, b): return np.abs((a - b + np.pi) % (2 * np.pi) - np.pi)
SEAM = lambda p, d: d + 0.00016 * noise(p, 260, 1) + 0.00022 * noise(p, 95, 2) + 0.00010 * noise(p, 610, 3)      # sand of the mould
def cage(p):
    x, z = p[..., 0], p[..., 2]; r, a, y = polar(p); s = r - R(z); d = np.full(r.shape, 9.0, np.float32); u = z - SL * y
    for i, (c, w) in enumerate(zip(HOOPS, HW)):
        wob = 0.0012 * np.sin(a * 3 + i * 2.1) + 0.0007 * np.sin(a * 7 + i); q = u - c - wob; h = 0.0050 + 0.0016 * step(w, 0.0, np.abs(q)) + 0.0006 * np.sin(a * 5 + i * 1.7)
        d = np.minimum(d, smax(smax(np.abs(q) - w, s - h, 0.0022), -0.0055 - s, 0.001))
        lip = np.hypot(np.abs(q) - w + 0.0006, s - 0.0022) - 0.0015; d = smin(d, lip, 0.0010)      # a bead along both edges, as a pattern maker would run it
    top = np.where(y > 0, np.abs(x), 9.0); w0 = 0.0078; keel = smax(smax(top - w0, s - 0.0074, 0.0020), -0.0060 - s, 0.001); keel = np.maximum(keel, z - 0.100); keel = smin(keel, np.where(y > 0, np.hypot(np.abs(x) - 0.0050, s - 0.0076) - 0.0014, 9.0) + np.maximum(0, z - 0.100), 0.001); d = smin(d, keel, 0.0020)
    for i, ang in enumerate(STAY):
        off = smooth_ang(a, ang) * r; d = smin(d, smax(smax(off - 0.0052, s - 0.0052, 0.0018), -0.0050 - s, 0.001) + np.maximum(0, z - 0.104), 0.0024)
    for i, c in enumerate(HOOPS + [0.0800]):      # square-headed bolts where the ribs meet the ridge, one of them gone
        yy = R(c) + A(c); zc = c + SL * R(c) * 0.98 if i < 6 else c; yy = R(zc) + A(zc)
        if i == 2: d = smax(d, -(np.hypot(x, z - zc) - 0.0024), 0.0006); continue
        b = box(rot(p, (0, yy + 0.0088, zc), 1, 0.4 + i), (0, 0, 0), (0.0027, 0.0018, 0.0027), 0.0005); d = smin(d, b, 0.0004)
    for ang in STAY:
        for i, c in enumerate(HOOPS): rr = R(c) + 0.0060; q = (np.cos(ang) * rr, A(c) + np.sin(ang) * rr, c + SL * np.sin(ang) * rr); d = smin(d, dot(p, q, 0.0030), 0.0006)
    for c, a0, a1, w in ((1, 2.35, 2.75, 0.0009), (3, 1.9, 2.15, 0.0007), (0, 2.9, 3.05, 0.0008)):      # it has cracked from being heated and heated again
        cr = np.abs(u - HOOPS[c] - 0.0016 * np.sin(a * 23) - (a - (a0 + a1) / 2) * 0.030) - w; d = smax(d, -np.maximum(cr, np.maximum(smooth_ang(a, (a0 + a1) / 2) - (a1 - a0) / 2, 0.0004 - s)), 0.0005)
    d = smax(d, z - 0.106, 0.001); d = np.maximum(d, -0.235 - z); return SEAM(p, d)
K.part('cage', cage, (-0.070, 0.004, -0.232), (0.070, 0.144, 0.106), 0.00092, 9200)

# ---- the mouth of it: a ring that the door shuts against. Everything here is counted in the space of the ring (tilted back a little)
RC, TILT = (0, 0.0685, 0.1120), 0.16
def inring(p): return rot(p, RC, 0, -TILT)      # → x, y up along the ring, z out of it
def ring(p):
    q = inring(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]; r = np.hypot(x, y); d = smax(np.abs(r - 0.0410) - 0.0062, np.abs(z + 0.0030) - 0.0070, 0.0016); d = smin(d, np.hypot(r - 0.0462, z - 0.0026) - 0.0020, 0.0014); d = smin(d, np.hypot(r - 0.0470, z + 0.0070) - 0.0026, 0.0020)
    for i in range(9):
        t = 0.35 + i * 2 * np.pi / 9
        if min(abs(t - np.pi), abs(t - 2 * np.pi), t) < 0.30: continue
        c = (np.cos(t) * 0.0425, np.sin(t) * 0.0425, 0.0046); d = smin(d, smax(np.hypot(x - c[0], y - c[1]) - 0.0027, np.abs(z - 0.0046) - 0.0020, 0.0008), 0.0005); s, k = np.sin(t * 5), np.cos(t * 5); sl = np.maximum(np.abs((x - c[0]) * s + (y - c[1]) * k) - 0.0005, 0.0056 - z); d = smax(d, -np.maximum(sl, np.hypot(x - c[0], y - c[1]) - 0.0022), 0.0003)
    for e in (-1, 1): d = smin(d, smax(np.hypot(x - 0.0480, z - 0.0055) - 0.0042, np.abs(y - e * 0.0125) - 0.0042, 0.0010), 0.002); d = smin(d, box(q, (0.0450, e * 0.0125, 0.0010), (0.0035, 0.0040, 0.0050), 0.001), 0.002)      # two knuckles of the hinge
    d = smin(d, box(q, (-0.0480, 0.002, 0.0010), (0.0040, 0.0065, 0.0042), 0.0012), 0.002); d = smin(d, chain(q, [(-0.0500, 0.0066, 0.004), (-0.0508, 0.0072, 0.0085), (-0.0492, 0.0040, 0.0112)], [0.0020, 0.0018, 0.0015], 0.001), 0.001)      # the hook that keeps it shut
    return SEAM(p, d)
K.part('ring', ring, (-0.056, 0.014, 0.090), (0.056, 0.122, 0.130), 0.00066, 3200)

# ---- the door. Its own space: 0 = the pin of the hinge, the disc at x = -0.048. The maker's name stands round it, cast with it
DX = -0.0480
def letters(word, size, font='/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'):
    F = ImageFont.truetype(font, 200); o = []
    for ch in word: b = F.getbbox(ch); im = Image.new('L', (b[2] - b[0] + 80, 260), 0); ImageDraw.Draw(im).text((40 - b[0], 30), ch, 255, font=F); m = np.asarray(im) > 128; f = distance_transform_edt(~m) - distance_transform_edt(m); o.append((f * size / 137.0, im.width, F.getbbox('H')[3] + 30))
    return o, size / 137.0
def arc(x, y, word, size, R0, mid, gap, out=1):   # signed distance to letters that stand on a circle; out: feet to the middle
    L, k = letters(word, size); w = [(l[1] - 80) * k for l in L]; tot = sum(w) + gap * (len(w) - 1); d = np.full(x.shape, 9.0, np.float32); at = -tot / 2
    for (f, W, base), ww in zip(L, w):
        t = mid - out * (at + ww / 2) / (R0 + size * 0.45 * out); at += ww + gap; c, s = np.cos(t), np.sin(t); u = (x * s - y * c) * out; v = (x * c + y * s - R0) * out; i = np.round(u / k + W / 2).astype(int); j = np.round(base - v / k).astype(int); ok = (i >= 0) & (i < W) & (j >= 0) & (j < f.shape[0]); d[ok] = np.minimum(d[ok], f[np.clip(j, 0, f.shape[0] - 1), np.clip(i, 0, W - 1)][ok])
    return d
def door(p):
    x, y, z = p[..., 0] - DX, p[..., 1], p[..., 2]; r = np.hypot(x, y); t = np.arctan2(y, x); dome = 0.0040 * (1 - (r / 0.040) ** 2); d = smax(r - 0.0392, np.abs(z - dome) - 0.0026, 0.0012); d = smin(d, np.hypot(r - 0.0374, z - 0.0030) - 0.0021, 0.0012)
    d = smin(d, np.hypot(r - 0.0196, z - dome - 0.0022) - 0.0015, 0.0010); d = smax(d, -np.maximum(r - 0.0182, 0.0012 + dome - z), 0.0008)
    # its inner side: a shield of burnt iron held off by three bolts, warped, cracked from its rim
    zb = z + 0.0052 + 0.0009 * np.sin(2 * t + 0.7) * (r / 0.03) ** 2; b = smax(r - 0.0300 - 0.0006 * np.sin(5 * t), np.abs(zb) - 0.0013, 0.0008); b = smin(b, np.hypot(r - 0.0282, zb + 0.0012) - 0.0013, 0.0012)
    for k in range(4): a = (0.9, 2.3, 4.0, 5.3)[k]; w = np.abs((t - a + np.pi) % (2 * np.pi) - np.pi + 0.10 * np.sin(r * 700 + k)) * r - 0.00045; b = smax(b, -np.maximum(w, (0.0215, 0.0190, 0.0235, 0.0200)[k] - r), 0.0004)
    for k in range(3): a = 0.35 + k * 2.094; q = np.hypot(x - 0.0243 * np.cos(a), y - 0.0243 * np.sin(a)); b = smin(b, smax(q - 0.0026, np.abs(z + 0.0050) - 0.0032, 0.0008), 0.0006); b = np.minimum(b, smax(q - 0.0018, np.abs(z + 0.0010) - 0.0040, 0.0005))
    d = np.minimum(d, b)
    th = 2 * np.pi / 6; seg = np.abs(((t + 0.3 + th / 2) % th) - th / 2) * r; d = smax(d, -smax(seg - 0.27 * r, np.abs(r - 0.0118) - 0.0050, 0.0010), 0.0008)      # six slots for the draught
    n = arc(x, y, 'DOOMSDAY', 0.0084, 0.0240, np.pi / 2 - 0.10, 0.0010); d = smin(d, smax(n, np.abs(z - dome - 0.0026) - 0.0018, 0.0004), 0.0003)
    b = arc(x, y, 'No 1', 0.0062, 0.0325, -np.pi / 2, 0.0010, -1); d = smin(d, smax(b, np.abs(z - dome - 0.0026) - 0.0018, 0.0004), 0.0003)
    for e in (-1, 1): d = smin(d, smax(np.abs(np.abs(t - np.pi / 2) - 1.95) * r - 0.0006, np.maximum(np.abs(r - 0.0285) - 0.004, np.abs(z - dome - 0.0024) - 0.0010), 0.0004), 0.0005)
    d = smin(d, smax(np.hypot(p[..., 0], z - 0.001) - 0.0036, np.abs(y) - 0.0078, 0.0010), 0.0015); d = smin(d, box(p, (-0.0055, 0, 0.0020), (0.0060, 0.0068, 0.0022), 0.0010), 0.0015)
    d = smin(d, box(p, (DX - 0.0400, 0.001, 0.0040), (0.0050, 0.0058, 0.0020), 0.0010), 0.0015); cr = np.abs(x * 0.75 - y * 0.66 + 0.0010 * np.sin(y * 900) - 0.0275) - 0.00035; d = smax(d, -np.maximum(cr, np.maximum(np.abs(x * 0.66 + y * 0.75 + 0.004) - 0.011, 0.0015 - z + dome)), 0.0004)
    return SEAM(p, d)
K.part('door', door, (-0.094, -0.042, -0.0095), (0.006, 0.042, 0.0115), 0.00040, 11500, shade=0.0018)
def wheel(p):   # the draught: a rosette on a pin that opens and shuts the slots
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, y); t = np.arctan2(y, x); th = 2 * np.pi / 6; seg = np.abs(((t + th / 2) % th) - th / 2) * r; d = smax(smax(r - 0.0168, np.abs(z) - 0.0011, 0.0006), -smax(seg - 0.25 * r, np.abs(r - 0.0118) - 0.0040, 0.0010), 0.0006); d = smin(d, smax(r - 0.0046, np.abs(z - 0.0020) - 0.0026, 0.0010), 0.0012); return smin(d, chain(p, [(0, 0, 0.004), (0.0004, 0, 0.0080), (0.0002, 0.0002, 0.0098)], [0.0018, 0.0022, 0.0028], 0.0012), 0.0010) + 0.0001 * noise(p, 500)
K.part('wheel', wheel, (-0.0175, -0.0175, -0.002), (0.0175, 0.0175, 0.0135), 0.00044, 1200, shade=0.0015)
def latch(p):   # the handle: a bar in a coil of wire, so that a hand can bear it. 0 = its pivot
    d = chain(p, [(0.010, 0, 0.000), (0, 0, 0.0012), (-0.0065, -0.0015, 0.0042)], [0.0024, 0.0030, 0.0024], 0.002); B = curve([(-0.0065, -0.0015, 0.0042), (-0.0095, -0.0070, 0.0082), (-0.0102, -0.0180, 0.0098), (-0.0098, -0.0330, 0.0092), (-0.0090, -0.0410, 0.0082)], 8); d = smin(d, wire(p, B, np.interp(np.linspace(0, 1, len(B)), [0, 0.2, 1], [0.0022, 0.0017, 0.0017])), 0.001)
    t = np.linspace(0, 1, 170); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; L /= L[-1]; at = lambda s: np.stack([np.interp(s, L, B[:, k]) for k in range(3)], -1); s = 0.24 + 0.68 * t; c = at(s); w = t * 13 * 2 * np.pi; rr = 0.0042 + 0.0007 * np.sin(t * np.pi); C = c + np.stack([np.cos(w) * rr, 0 * w, np.sin(w) * rr], 1); d = np.minimum(d, wire(p, C, np.full(len(C), 0.00072), 0.0003)); return smin(d, dot(p, B[-1], 0.0032), 0.001)
K.part('latch', latch, (-0.018, -0.047, -0.004), (0.014, 0.005, 0.017), 0.00046, 1900, shade=0.0015)

# ---- the neck and the lip it pours from
def neck(p):
    x, z = p[..., 0], p[..., 2]; r, a, y = polar(p); s = r - R(z); body = np.maximum(np.abs(s + 0.0010) - 0.0040, np.maximum(-0.404 - z, z + 0.222)); d = body
    for c, h, w in ((-0.236, 0.0062, 0.0050), (-0.262, 0.0058, 0.0036), (-0.271, 0.0058, 0.0032), (-0.327, 0.0046, 0.0026), (-0.372, 0.0050, 0.0030)): d = smin(d, smax(np.abs(z - c) - w, np.abs(s - h / 2 + 0.002) - h / 2 - 0.002, 0.0016), 0.0018)
    for i in range(8): t = i * np.pi / 4 + 0.2; rr = R(-0.266) + 0.0044; c = (np.cos(t) * rr, A(-0.266) + np.sin(t) * rr); b = smax(np.maximum(np.abs(x - c[0]), np.abs(p[..., 1] - c[1])) - 0.0023, np.abs(z + 0.2665) - 0.0088, 0.0006); d = smin(d, b, 0.0005)
    f = np.clip((-0.372 - z) / 0.030, 0, 1); lip = np.maximum(np.abs(r - R(z) - 0.0010 - 0.0125 * f ** 1.6) - 0.0044 - 0.0008 * np.sin(a * 3 + 1), np.maximum(-0.4075 - 0.0030 * np.sin(a * 2 + 0.6) - 0.0016 * np.sin(a * 5) - z, z + 0.368)); d = smin(d, lip, 0.003)
    crust = np.maximum(np.abs(r - R(z) - 0.0040 - 0.0125 * f ** 1.6) - 0.0042 * np.clip(0.4 + noise(p, 150, 3) + 0.6 * noise(p, 330, 1), 0, 1.3), np.abs(z + 0.396) - 0.0125); d = smin(d, crust, 0.0022)      # slag of every pour before this one
    g = np.random.default_rng(4)
    for i in range(15):
        t = -np.pi / 2 + g.normal(0, 0.75); z0 = g.uniform(-0.405, -0.388); rr = 0.0385 * (0.93 + 0.07 * g.random()); L = g.uniform(0.004, 0.020) * (0.5 + 0.7 * np.cos(t + np.pi / 2) ** 2); q = np.array((np.cos(t) * rr, 0.057 + np.sin(t) * rr, z0)); d = smin(d, chain(p, [q + (0, 0.003, 0.0), q + (0, -L * 0.6, -0.001), q + (0, -L, -0.0005)], [0.0030, 0.0014, 0.0021], 0.0015), 0.0018)
    return SEAM(p, d)
K.part('neck', neck, (-0.049, -0.008, -0.414), (0.049, 0.108, -0.214), 0.00088, 4600)

# ---- under it: the ash box that the left hand carries, the block over the grip, the guard
GR = [(0.022, 0.006), (0.024, -0.012), (0.034, -0.024), (0.052, -0.038), (0.062, -0.058), (0.076, -0.080), (0.088, -0.0965), (0.128, -0.0990), (0.139, -0.0900), (0.126, -0.0660), (0.112, -0.0420), (0.118, -0.018), (0.120, 0.006)]
def under(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); r, a, yy = polar(p); s = r - R(z)
    o = poly(y, z, [(-0.196, 0.034), (-0.196, 0.006), (-0.186, -0.034), (-0.176, -0.0400), (-0.066, -0.0400), (-0.052, -0.030), (-0.044, 0.010), (-0.040, 0.034)]); w = np.interp(y, [-0.041, -0.030, 0.0, 0.034], [0.0165, 0.0180, 0.0195, 0.0225]); d = smax(o, ax - w, 0.0030)
    for zc in (-0.170, -0.122, -0.074): d = smin(d, smax(smax(o - 0.0016, ax - w - 0.0016, 0.002), np.abs(z - zc) - 0.0030, 0.001), 0.001)
    fr = np.maximum(np.maximum(np.abs(z + 0.121) - 0.040, np.abs(y + 0.002) - 0.0100), w - 0.0040 - ax); bars = np.abs(((z + 0.121) / 0.0100 + 0.5) % 1 - 0.5) * 0.0100 - 0.0017; d = smax(d, -np.maximum(fr, -bars), 0.0009)      # the grate; coals behind it
    rec = poly(y, z, [(-0.062, 0.030), (-0.060, 0.004), (-0.040, -0.008), (0.020, -0.010), (0.118, -0.008), (0.128, 0.006), (0.120, 0.030)]); d = smin(d, smax(rec, ax - 0.0165, 0.0035), 0.004)
    d = np.where(s < -0.001, np.maximum(d, -0.0045 - s), d)
    G = curve([(0, -0.006, -0.046), (0, -0.018, -0.040), (0, -0.0270, -0.020), (0, -0.0280, 0.004), (0, -0.0220, 0.026), (0, -0.0180, 0.036)], 6); d = smin(d, wire(p, G, np.linspace(0.0036, 0.0028, len(G))), 0.003)
    k = box(p, (0, -0.0425, -0.121), (0.0060, 0.0035, 0.0160), 0.002); d = smin(d, k, 0.003); d = smin(d, chain(p, [(0, 0.010, -0.194), (0, 0.004, -0.204), (0, 0.006, -0.212)], [0.0040, 0.0030, 0.0038], 0.002), 0.002); return SEAM(p, d)
K.part('under', under, (-0.028, -0.048, -0.217), (0.028, 0.036, 0.130), 0.00092, 3600)
def grip(p):   # charred wood, and round it the same coil as on the handle of the door
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; o = poly(y, z, GR); d = smax(o + 0.0016, np.abs(x) - 0.0138 + 0.0010 * np.cos((z - 0.08) * 40), 0.0080); u = -(y * 0.86) + (z - 0.08) * 0.42; on = step(0.012, 0.018, u) * step(0.107, 0.101, u); cr = noise(p * f32((1, 1, 1)), 130, 2); d = d + 0.0006 * np.clip(np.abs(np.sin(x * 260 + 4 * np.sin(z * 60))) - 0.5, 0, 1) + 0.0005 * np.clip(cr, 0, 1)
    t = ((u + 0.0009 * np.sign(x)) / 0.0058) % 1 - 0.5; coil = np.hypot(np.abs(t) * 0.0058, d - 0.0008) - 0.0016; d = np.where(on > 0.5, smin(d, coil, 0.0003), d); return smin(d, smax(o - 0.0008, np.maximum(np.abs(x) - 0.0152, 0.106 - u), 0.004), 0.001)
K.part('grip', grip, (-0.020, -0.103, 0.018), (0.020, 0.010, 0.143), 0.00072, 3400, shade=0.002)
K.part('trigger', lambda p: chain(p, [(0, 0.004, 0.006), (0, -0.006, 0.003), (0, -0.014, -0.001), (0, -0.0215, -0.0065)], [0.0030, 0.0027, 0.0023, 0.0010], 0.002), (-0.008, -0.026, -0.014), (0.008, 0.012, 0.014), 0.0006, 500)

# ---- the cord. It goes from the neck to the door; nobody ever cut it
def cord(p):
    B = curve([(0.004, 0.083, -0.268), (0.018, 0.098, -0.250), (0.027, 0.112, -0.214), (0.030, 0.1215, -0.165), (0.0265, 0.1330, -0.105), (0.0300, 0.1370, -0.045), (0.0265, 0.1385, 0.010), (0.0300, 0.1300, 0.058), (0.0290, 0.1140, 0.090), (0.0240, 0.1050, 0.104)], 10); n = len(B); T = np.gradient(B, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; U = np.cross(T, (1, 0, 0)); U /= np.linalg.norm(U, axis=1)[:, None]; W = np.cross(T, U); s = np.linspace(0, 1, n); d = np.full(p.shape[:-1], 9.0, np.float32)
    for j in range(3): w = s * 34 + j * 2 * np.pi / 3; rr = 0.0030 if j else 0.0026; C = B + U * np.cos(w)[:, None] * rr + W * np.sin(w)[:, None] * rr; d = smin(d, wire(p, C, (0.0031 if j else 0.0038) * (1 + 0.12 * np.sin(s * 60 + j * 2))), 0.0009)
    for i in (12, 45, 72): e = p - f32(B[i]); h = e @ f32(T[i]); q = np.linalg.norm(e - h[..., None] * f32(T[i]), axis=-1); d = smin(d, smax(q - 0.0076, np.abs(h) - 0.0030, 0.001), 0.0008); d = smin(d, box(p, B[i] + W[i] * 0.0 + U[i] * 0.0082, (0.0024, 0.0024, 0.0024), 0.0006), 0.001)
    return d + 0.00025 * noise(p, 330)
K.part('cord', cord, (-0.008, 0.074, -0.280), (0.042, 0.150, 0.112), 0.00080, 3400, shade=0.002)

# ---- somebody. Own space: the axis of the belly, z along it, his back to +y, x across him. Thin, folded, the hands over his head
SPINE = curve([(0, -0.0100, -0.0880), (0, 0.0120, -0.0930), (0, 0.0290, -0.0780), (0, 0.0375, -0.0500), (0, 0.0385, -0.0200), (0, 0.0335, 0.0050), (0, 0.0235, 0.0230), (0, 0.0120, 0.0330)], 8)
HEAD = f32((0, -0.0060, 0.0350))
def finger(p, P, r): d = chain(p, P, [r * 1.05, r, r * 0.88, r * 0.70], r * 0.4); return smin(smin(d, dot(p, P[1], r * 1.14), r * 0.4), dot(p, P[2], r * 1.0), r * 0.4)
def him(p):
    s = p.copy(); s[..., 0] = np.abs(s[..., 0]); x, y, z = s[..., 0], s[..., 1], s[..., 2]
    d = ell(p, (0, 0.0185, -0.0210), (0.0175, 0.0185, 0.0330)); d = smin(d, ell(p, (0, 0.0215, -0.0610), (0.0122, 0.0160, 0.0260)), 0.010); d = smin(d, ell(s, (0.0070, 0.0040, -0.0830), (0.0105, 0.0140, 0.0125)), 0.007)
    d = d + 0.0010 * np.clip(np.cos((z + 0.55 * y) * 1250), 0, 1) * step(0.005, 0.011, x) * step(-0.054, -0.046, z) * step(0.004, -0.006, z)      # ribs
    d = smin(d, wire(p, SPINE, np.full(len(SPINE), 0.0036)), 0.007); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(SPINE, axis=0), axis=1))]
    for q in np.arange(0.020, L[-1] - 0.006, 0.0068): c = [np.interp(q, L, SPINE[:, k]) for k in range(3)]; t = np.array([np.interp(q + 0.002, L, SPINE[:, k]) - c[k] for k in range(3)]); o = np.array((0, t[2], -t[1])); o /= np.linalg.norm(o); d = smin(d, ell(p, np.array(c) + o * 0.0026, (0.0020, 0.0022, 0.0023)), 0.0024)
    d = smin(d, chain(s, [(0.0050, 0.0330, 0.0000), (0.0115, 0.0320, -0.0150), (0.0065, 0.0345, -0.0270)], [0.0024, 0.0032, 0.0020], 0.002), 0.0035)      # the blades
    d = smin(d, chain(s, [(0.004, 0.0270, 0.0090), (0.0172, 0.0195, 0.0030)], [0.0042, 0.0052], 0.003), 0.004)
    d = smin(d, chain(p, [(0, 0.0250, 0.0150), (0, 0.0120, 0.0260), HEAD], [0.0062, 0.0056, 0.0060], 0.003), 0.004)
    h = rot(p, HEAD, 0, 0.95); hs = h.copy(); hs[..., 0] = np.abs(hs[..., 0]); hd = ell(h, (0, 0.0030, 0.0020), (0.0134, 0.0168, 0.0146)); hd = smin(hd, ell(h, (0, -0.0088, -0.0074), (0.0084, 0.0088, 0.0124)), 0.004); hd = smin(hd, chain(hs, [(0.001, -0.0128, 0.0020), (0.0084, -0.0098, 0.0022)], [0.0019, 0.0017], 0.001), 0.002)
    hd = smax(hd, -ell(hs, (0.0050, -0.0156, -0.0010), (0.0034, 0.0042, 0.0026)), 0.0018); hd = smin(hd, chain(h, [(0, -0.0136, 0.0006), (0, -0.0182, -0.0052)], [0.0012, 0.0019], 0.001), 0.0014); hd = smax(hd, -ell(h, (0, -0.0174, -0.0102), (0.0040, 0.0026, 0.0008)), 0.0008); hd = smin(hd, ell(hs, (0.0134, 0.0010, -0.0030), (0.0015, 0.0030, 0.0042)), 0.001); d = smin(d, hd, 0.003)
    leg = chain(s, [(0.0080, -0.0020, -0.0840), (0.0130, -0.0290, -0.0210), (0.0122, -0.0315, -0.0160)], [0.0088, 0.0062, 0.0056], 0.003); leg = smin(leg, chain(s, [(0.0122, -0.0315, -0.0170), (0.0105, -0.0260, -0.0420), (0.0070, -0.0200, -0.0800)], [0.0050, 0.0050, 0.0030], 0.002), 0.002); leg = smin(leg, chain(s, [(0.0070, -0.0195, -0.0810), (0.0076, -0.0270, -0.0870), (0.0086, -0.0350, -0.0850)], [0.0036, 0.0030, 0.0018], 0.002), 0.002); d = smin(d, leg, 0.002)
    a1 = chain(p, [(0.0180, 0.0190, 0.0010), (0.0215, -0.0090, -0.0060), (0.0165, -0.0060, 0.0260), (0.0118, 0.0040, 0.0430)], [0.0050, 0.0038, 0.0035, 0.0025], 0.0015); a2 = chain(p, [(-0.0180, 0.0190, 0.0010), (-0.0215, -0.0120, -0.0050), (-0.0150, -0.0250, 0.0160), (-0.0080, -0.0245, 0.0290)], [0.0050, 0.0038, 0.0035, 0.0025], 0.0015); d = smin(smin(d, a1, 0.0015), a2, 0.0015)
    for i in range(4): o = i - 1.5; d = np.minimum(d, finger(p, [(0.0112, 0.0050, 0.0440 + 0.0022 * o), (0.0098, 0.0110, 0.0465 + 0.0036 * o), (0.0052, 0.0150, 0.0470 + 0.0044 * o), (-0.0010, 0.0160, 0.0470 + 0.0050 * o)], 0.0015))
    for i in range(4): o = i - 1.5; d = np.minimum(d, finger(p, [(-0.0078 + 0.0016 * o, -0.0250, 0.0300), (-0.0062 + 0.0026 * o, -0.0254, 0.0370), (-0.0046 + 0.0032 * o, -0.0235, 0.0430), (-0.0030 + 0.0036 * o, -0.0195, 0.0480)], 0.0014))
    return d + 0.00014 * noise(p, 420)
K.part('him', him, (-0.029, -0.040, -0.106), (0.029, 0.046, 0.062), 0.00058, 5000, shade=0.002)
# his hand, laid against the skin. Own space: the palm looks along +y, the fingers along +z, 0 is the middle of the palm where it touches
def hand(p):
    d = smax(ell(p, (0, -0.0036, -0.0010), (0.0100, 0.0046, 0.0110)), p[..., 1] + 0.0002, 0.0015); d = smin(d, chain(p, [(0.0010, -0.0045, -0.0110), (0.0020, -0.0130, -0.0230), (0.0030, -0.0300, -0.0400)], [0.0048, 0.0034, 0.0044], 0.002), 0.003)
    for i, L in enumerate((0.86, 1.0, 0.95, 0.76)): o = i - 1.5; P = [(o * 0.0044, -0.0030, 0.0070), (o * 0.0060, -0.0022, 0.0150 * L + 0.001), (o * 0.0072, -0.0012, 0.0210 * L + 0.001), (o * 0.0080, 0.0002, 0.0270 * L + 0.001)]; d = smin(d, finger(p, P, 0.0022), 0.0009)
    return smin(d, finger(p, [(-0.0080, -0.0030, -0.0060), (-0.0135, -0.0022, -0.0010), (-0.0168, -0.0012, 0.0044), (-0.0186, 0.0000, 0.0090)], 0.0024), 0.0010) + 0.0001 * noise(p, 500)
K.part('hand', hand, (-0.022, -0.036, -0.046), (0.018, 0.004, 0.032), 0.00055, 1300, shade=0.002)
K.fields(int(os.environ.get('JOBS', 2)))
for n in K.P: K.mesh(n)

# ---- the skin between the ribs, as a net round the belly. d..: how far it goes out along the normal and how the normal turns with it: when he breathes, when his back is in it, when the hand is
BACK, BZ, BOUT = np.radians(143), 0.016, 0.0285; HAT, HTILT, HOUT = (np.radians(150), 0.0760), 0.35, 0.0062      # where he braces himself (the angle of his back, how far along, how far out) and where the hand comes: also in vmFurnace.js
def to_him(P): q = P - f32((0, 0.0700, BZ)); w = BACK; o = f32((np.cos(w), np.sin(w))); u = q[..., 0] * o[0] + q[..., 1] * o[1] - BOUT; v = q[..., 0] * o[1] - q[..., 1] * o[0]; return np.stack([v, u, q[..., 2]], -1)
def to_hand(P):
    t, z = HAT; c = f32((np.cos(t) * R(z), A(z) + np.sin(t) * R(z), z)); sl = float(Rf.derivative()(z)); n = f32((np.cos(t), np.sin(t), -sl)); n /= np.linalg.norm(n); f = f32((0, 0, 1)) - n * n[2]; f /= np.linalg.norm(f); s = np.cross(n, f); f, s = f * np.cos(HTILT) + s * np.sin(HTILT), s * np.cos(HTILT) - f * np.sin(HTILT); q = P - c - n * HOUT; return np.stack([q @ s, q @ n, q @ f], -1)
nz, nt = 76, 76; zs = np.linspace(-0.228, 0.1035, nz); w = np.linspace(0, 1, nt + 1); th = np.pi / 2 + 2 * np.pi * (w + 0.075 * np.sin(2 * np.pi * w * 1.0 - 0.55) + 0.075 * np.sin(0.55)); Zg, Tg = np.meshgrid(zs, th, indexing='ij'); rm = R(Zg) - 0.0010; rm[0] *= 0.03; rm[1] *= 0.55; rm[2] *= 0.93; P = np.stack([np.cos(Tg) * rm, A(Zg) + np.sin(Tg) * rm, Zg], -1).astype(np.float32)
def normals(P): a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); b[:, 0] = b[:, -1] = (P[:, 1] - P[:, -2]) / 2; n = np.cross(b, a); return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
N = normals(P); N *= np.sign((N[..., :2] * np.stack([np.cos(Tg), np.sin(Tg)], -1)).sum(-1).mean()); u = Zg - SL * (P[..., 1] - A(Zg)); E = np.full(Zg.shape, 9.0)
for c, hw in zip(HOOPS, HW): E = np.minimum(E, np.abs(u - c) - hw)
E = np.minimum(E, 0.0990 - Zg); E = np.minimum(E, smooth_ang(Tg, np.pi / 2) * rm - 0.0078)
for g in STAY: E = np.minimum(E, smooth_ang(Tg, g) * rm - 0.0052)
bottom = (smooth_ang(Tg, 1.5 * np.pi) < np.radians(58)); free = np.clip(E, 0, 1); m = np.tanh(free / 0.0085); m = np.where(bottom, m * 0.4, m)
def tent(f, k): H = np.linspace(0, 0.022, 45); v = np.stack([smin(np.full(Zg.shape, h, np.float32), f((P + N * h)[:, :, None])[..., 0], k) for h in H]); ins = v <= 0; top = np.where(ins.any(0), len(H) - 1 - ins[::-1].argmax(0), 0); a = np.take_along_axis(v, top[None], 0)[0]; b = np.take_along_axis(v, np.minimum(top + 1, len(H) - 1)[None], 0)[0]; return np.where(ins.any(0), H[top] + (H[1] - H[0]) * np.clip(-a / (b - a + 1e-9), 0, 1), 0)
wall = np.tanh(free / 0.0050) * np.where(bottom, 0, 1); hb = np.minimum(tent(lambda q: him(to_him(q)), 0.0075), 0.0125) * wall; hh = np.minimum(tent(lambda q: hand(to_hand(q)), 0.0060), 0.0120) * wall; br = 0.0024 * m * (~bottom)
hb, hh = [gaussian_filter(v, (0.6, 0.6), mode=('nearest', 'wrap')) for v in (hb, hh)]
def turn(h): return normals(P + N * h[..., None]) * np.sign((normals(P) * N).sum(-1).mean()) - N
S = 0.0250; idx = np.arange(nz * (nt + 1)).reshape(nz, nt + 1); a, b, c, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, :-1], idx[1:, 1:]; I = np.stack([np.stack([a, c, b], -1), np.stack([b, c, d], -1)], 2).reshape(-1, 3)
flat = lambda v: v.reshape(-1, *v.shape[2:]); pack = lambda h: (np.concatenate([turn(h) / 2, (h / S)[..., None]], -1).reshape(-1, 4), 'i16')
q0 = flat(P)[I[0]]; 
if np.dot(np.cross(q0[1] - q0[0], q0[2] - q0[0]), flat(N)[I[0, 0]]) < 0: I = I[:, ::-1]
K.made['skin'] = dict(P=flat(P), N=flat(N), C=np.stack([np.clip(flat(E) / 0.020, 0, 1), flat(np.clip(m, 0, 1)), flat(bottom * 1.0)], 1), I=I, X=dict(b=pack(hb), hd=pack(hh), a=pack(br))); print('skin', len(I), 'back', hb.max(), 'hand', hh.max())
K.write(out + '/furnace.glb')
