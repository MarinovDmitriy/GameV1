# "Vampire Eye" (iris textures; the model itself is a bare sphere) -> two flying mobs, one glb each: gazer (torn, toothed,
# long nerves) and weeper (iron-crowned, hanging tears). Usage: python -I eye.py <texture dir> <gazer|weeper> <out.glb>
# Gaze = -Y here (+Z in game), eyeball radius 1. The game's shader reads two extra uv sets:
#   uv1 = (sway weight 0 root..1 tip, phase)   uv2 = (part, jaw weight)
# parts: 0 sclera, 1 iris, 2 flesh, 3 bone / teeth, 4 iron, 5 inside of the maw, 6 drop of blood
import bpy, sys, math
import numpy as np
src, kind, out = sys.argv[-3:]
GZ = kind == 'gazer'; rs = np.random.RandomState(7 if GZ else 11); N = 512
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------- textures (arrays: row 0 = v 0, as blender stores them)
def load(name):
    i = bpy.data.images.load(f'{src}/{name}'); i.colorspace_settings.name = 'Non-Color'; w, h = i.size
    return np.array(i.pixels[:], dtype=np.float32).reshape(h, w, 4)
def pnoise(u, v, pu, pv, seed):   # periodic value noise
    g = np.random.RandomState(seed).rand(pv, pu); x, y = u * pu, v * pv; i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, h = x - i, y - j
    f, h = f * f * (3 - 2 * f), h * h * (3 - 2 * h); G = lambda a, b: g[b % pv, a % pu]
    return (G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - h) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * h
def fbm(u, v, p, q, seed, o=4): return sum(pnoise(u, v, p << k, q << k, seed + k) * .5 ** k for k in range(o)) / (2 - .5 ** (o - 1))
def mix(a, b, k): return a + (b - a) * k[..., None]
C = lambda *c: np.array(c, dtype=np.float32)
col = np.zeros((N, N, 3), np.float32); hgt = np.full((N, N), .5, np.float32); nrm = None
def region(x0, x1, y0, y1): v, u = np.mgrid[y0:y1, x0:x1]; return (u - x0 + .5) / (x1 - x0), (v - y0 + .5) / (y1 - y0), np.s_[y0:y1, x0:x1]
# iris, 256 x 256, top left: the supplied painting; its disc fills 90% of the tile
D = load('Vampire_Iris.Diffuse.png'); M = D[..., 0] > .25; ys, xs = np.where(M); X0, X1, Y0, Y1 = np.percentile(xs, .2), np.percentile(xs, 99.8), np.percentile(ys, .2), np.percentile(ys, 99.8)
u, v, R = region(0, 256, 256, 512); rx, ry = (u - .5) / .45, (v - .5) / .45; rr = np.hypot(rx, ry)
sx = np.clip((X0 + X1) / 2 + rx * (X1 - X0) / 2, 0, D.shape[1] - 1).astype(int); sy = np.clip((Y0 + Y1) / 2 + ry * (Y1 - Y0) / 2, 0, D.shape[0] - 1).astype(int)
L = D[sy, sx, 0]; fib = fbm(np.arctan2(ry, rx) / 6.2832 % 1, rr * .5, 48, 2, 50, 3); L = L * (.55 + .8 * fib)
pw = .19 if GZ else .13; slit = 1 - np.clip((np.abs(rx) - pw * np.sqrt(np.clip(1 - (ry / .86) ** 2, 0, 1))) / .05, 0, 1); slit *= np.abs(ry) < .88
if GZ: ic = mix(C(.25, .0, .01), C(.95, .16, .05), np.clip(L * 1.1, 0, 1)); ic = mix(ic, C(1, .55, .12), np.clip(1 - np.abs(np.abs(rx) - pw - .1) / .12, 0, 1) * L * .7)
else: ic = mix(C(.5, .05, .0), C(1, .5, .1), np.clip(L * 1.15, 0, 1)); ic = mix(ic, C(1, .86, .5), np.clip(1 - rr / .62, 0, 1) * L)
ic = mix(ic, C(.03, 0, 0), slit); ic = mix(ic, C(.04, 0, .005), np.clip((rr - .84) / .12, 0, 1)); col[R] = ic; hgt[R] = .5 + .25 * L - .3 * slit
# flesh, 256 x 256, top right
u, v, R = region(256, 512, 256, 512); a, b = fbm(u, v, 4, 4, 1), fbm(u, v, 3, 14, 9); rid = 1 - np.abs(fbm(u, v, 6, 6, 20) * 2 - 1)
f = a * .5 + b * .5; fl = mix(C(.13, .012, .015), C(.5, .07, .06), np.clip((f - .25) * 1.9, 0, 1)) if GZ else mix(C(.045, .02, .03), C(.23, .075, .085), np.clip((f - .25) * 1.9, 0, 1))
fl = mix(fl, C(.62, .3, .22) if GZ else C(.3, .17, .16), np.clip((rid - .86) * 7, 0, 1) * .55); fl = mix(fl, C(.06, .0, .005), np.clip((.38 - a) * 5, 0, 1)); col[R] = fl; hgt[R] = .3 + .5 * f + .25 * np.clip((rid - .8) * 5, 0, 1)
# sclera, 512 x 180: u round the gaze axis, v from the iris to the back
u, v, R = region(0, 512, 76, 256); n = fbm(u, v, 8, 4, 30)
sc = mix(C(.74, .62, .5), C(.55, .16, .12), np.clip(v * 1.3 + (n - .5) * .9, 0, 1)) if GZ else mix(C(.2, .16, .18), C(.06, .025, .04), np.clip(v * 1.2 + (n - .5) * .9, 0, 1))
ves = np.zeros(u.shape, np.float32); H, W = u.shape; yy, xx = np.mgrid[0:H, 0:W]
def vein(x, y, ang, w, d=0):
    while y > 1 and w > .35:
        x += math.cos(ang) * 1.4; y -= math.sin(ang) * 1.4; ang += rs.normal(0, .3); ang += (1.57 - ang) * .06; w *= .987
        xi, yi, r = int(round(x)), int(round(y)), int(w + 2)
        for q in range(yi - r, yi + r + 1):
            if 0 <= q < H:
                for p in range(xi - r, xi + r + 1): ves[q, p % W] = max(ves[q, p % W], min(1, max(0, w + .6 - math.hypot(p - x, q - y))) * min(1, .45 + w * .4))
        if d < 3 and rs.rand() < .05: vein(x, y, ang + rs.choice([-1, 1]) * rs.uniform(.5, .9), w * .68, d + 1)
for k in range(30 if GZ else 20): vein(rs.rand() * W, H * rs.uniform(.75, 1), rs.uniform(1.1, 2), rs.uniform(1.3, 2.7))
sc = mix(sc, C(.42, .005, .015) if GZ else C(.5, .05, .02), np.clip(ves, 0, 1) * .92); sc = mix(sc, C(.4, .02, .02) if GZ else C(.02, 0, .01), np.clip(1 - v / .1, 0, 1) * .7)
if not GZ:   # tears of blood below the iris (u .75 = down)
    t = np.clip(1 - np.abs(np.abs(u - .75) - .035 - .012 * np.sin(v * 14)) / .016, 0, 1) + np.clip(1 - np.abs(u - .75 - .01 * np.sin(v * 9)) / .02, 0, 1); sc = mix(sc, C(.55, .01, .015), np.clip(t, 0, 1) * .95)
col[R] = sc; hgt[R] = .5 + .28 * ves + .08 * n
# bone, 256 x 76, and iron
u, v, R = region(0, 256, 0, 76); n = fbm(u, v, 6, 3, 40); b = fbm(u, v, 24, 1, 44, 3); col[R] = mix(mix(C(.62, .5, .34), C(.3, .17, .1), np.clip((n - .3) * 1.6, 0, 1)), C(.24, .02, .02), np.clip(1 - v * 2.6 + (b - .5), 0, 1)); hgt[R] = .3 + .5 * b
u, v, R = region(256, 512, 0, 76); n = fbm(u, v, 8, 3, 60); b = fbm(u, v, 20, 6, 66, 3); col[R] = mix(C(.13, .125, .14), C(.3, .11, .05), np.clip((n - .5) * 3.5, 0, 1)) * (.7 + .6 * b[..., None]); hgt[R] = .3 + .6 * b
gy, gx = np.gradient(hgt); s = 5.5; nn = np.dstack([-gx * s, -gy * s, np.ones_like(gx)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True); nn = nn * .5 + .5
IN = load('Vampire_Iris.Normal.png')[sy, sx, :3]; k = (rr < .8)[..., None]; nn[256:512, 0:256] = np.where(k, nn[256:512, 0:256] * .5 + IN * .5, nn[256:512, 0:256])
def image(name, a, srgb):
    i = bpy.data.images.new(name, N, N); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    i.pixels = np.dstack([np.clip(a, 0, 1), np.ones((N, N))]).astype(np.float32).ravel(); i.pack(); return i
Ic, In = image('col', col, True), image('nrm', nn, False)

# ---------------------------------------------------------------- mesh
V, F, UV, U1, U2 = [], [], [], [], []   # uvs per vertex (seams get their own vertices)
def vert(p, uv, w=0, ph=0, part=2, jaw=0): V.append(tuple(p)); UV.append(uv); U1.append((w, ph)); U2.append((part, jaw)); return len(V) - 1
def pol(th, ph, r=1): return np.array([math.sin(th) * math.cos(ph) * r, -math.cos(th) * r, math.sin(th) * math.sin(ph) * r])   # th from the gaze, ph: pi/2 = up
def grid(rows, flip=False):
    for a, b in zip(rows, rows[1:]):
        for i in range(len(a) - 1): q = (a[i], a[i + 1], b[i + 1], b[i]); F.append(q[::-1] if flip else q)
def tri(t): t = t % 2; return t if t <= 1 else 2 - t   # mirrored tiling inside the atlas
def flesh(a, b): return (.504 + tri(a) * .492, .504 + tri(b) * .492)
def bone(a, b): return (.01 + tri(a) * .48, .005 + b * .135)
def iron(a, b): return (.51 + tri(a) * .48, .005 + tri(b) * .135)
RAD = math.radians; S = 36; TI = RAD(27 if GZ else 34)
MA, MH, MW = RAD(55), RAD(18), RAD(43)   # maw: polar angle, half height, half width
def maw(th, ph):   # <1 inside the maw's ellipse
    if not GZ: return 9
    d = math.atan2(math.sin(ph + math.pi / 2), math.cos(ph + math.pi / 2)) * math.sin(th); return math.hypot(d / MW, (th - MA) / MH)
rows = []
for th in (0, .3, .62, .86, 1):   # iris: a shallow bowl under a cornea bulge
    t = th * TI; rows.append([vert(pol(t, i / S * 2 * math.pi, 1.015 + .05 * math.cos(min(1, th) * 1.57)), (.25 + math.cos(i / S * 2 * math.pi) * th * .225, .75 + math.sin(i / S * 2 * math.pi) * th * .225), part=1) for i in range(S + 1)])
grid(rows); rows = []
for j in range(13):
    t = TI + (RAD(128) - TI) * j / 12; row = []
    for i in range(S + 1):
        ph = i / S * 2 * math.pi; m = maw(t, ph); inside = m < 1
        row.append(vert(pol(t, ph, 1 - (.5 * (1 - m * m) if inside else 0)), (i / S, .152 + .345 * j / 12), part=5 if inside else 0))
    rows.append(row)
grid(rows)
# lids: a torn hood of flesh over the back, folded over at the edge, running out into the stalk
def edge(ph):
    up = math.sin(ph)
    if GZ: return RAD(74 - 20 * up) + RAD(9) * math.sin(ph * 5 + 1) + RAD(7) * math.sin(ph * 11) + (RAD(34) * max(0, -up) ** 1.5)
    return RAD(70 - 47 * max(0, up) ** 1.7 + 16 * max(0, -up)) + RAD(3) * math.sin(ph * 9)
rows = []; K = 44
for j in range(11):
    row = []
    for i in range(K + 1):
        ph = i / K * 2 * math.pi; e = edge(ph); lum = .035 * math.sin(ph * 4 + j) + .025 * math.sin(ph * 9 - j * 1.7)
        if j == 0: p = pol(e + .03, ph, .99)
        elif j == 1: p = pol(e - .02, ph, 1.07)
        else:
            k = (j - 1) / 9; th = e + (RAD(172) - e) * k; p = pol(th, ph, 1.09 + .07 * math.sin(k * 3.1) + lum)
            if k > .62: p[1] += (k - .62) ** 1.5 * 2.6
        row.append(vert(p, flesh(i / K * 4, j * .33), part=2, w=0))
    rows.append(row)
grid(rows)
def tube(path, rad, sides, part, uvf, ph, w=lambda k: k, jaw=0):
    rows = []; n = len(path) - 1
    for j, p in enumerate(path):
        t = np.array(path[min(n, j + 1)]) - np.array(path[max(0, j - 1)]); t = t / (np.linalg.norm(t) + 1e-9)
        a = np.cross(t, [0, 0, 1] if abs(t[2]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(t, a); k = j / n
        rows.append([vert(np.array(p) + (a * math.cos(q) + b * math.sin(q)) * rad(k), uvf(i / sides, k), w(k), ph, part, jaw) for i in range(sides + 1) for q in [i / sides * 6.28318]])
    grid(rows, True)
def drop(p, r, ph, part=6):   # the shader lets it swell, fall and start again
    p = np.array(p); ring = [vert(p + np.array([math.cos(a) * r, math.sin(a) * r, 0]), flesh(.3, .3), .0, ph, part) for a in (0, 1.57, 3.14, 4.71)]; t, b = vert(p + np.array([0, 0, r * 3.2]), flesh(.3, .3), 0, ph, part), vert(p - np.array([0, 0, r * 1.2]), flesh(.3, .3), 0, ph, part)
    for i in range(4): F.append((ring[i], ring[(i + 1) % 4], t)); F.append((ring[(i + 1) % 4], ring[i], b))
def cone(base, d, ln, r, part, uvf, ph=0, jaw=0, sides=5, bend=(0, 0, 0)):
    d = np.array(d, float); d /= np.linalg.norm(d); base = np.array(base, float); B = np.array(bend, float); tube([base + d * ln * k + B * k * k for k in (0, .45, 1)], lambda k: r * (1 - k * .97) ** .8, sides, part, uvf, ph, lambda k: 0, jaw)
if GZ:
    # lips and two rows of teeth
    lip = []; n = 26
    for i in range(n + 1):
        a = i / n * 6.28318; s = math.sin(a); th = MA + MH * 1.05 * s; d = MW * 1.05 * math.cos(a) / math.sin(MA); lip.append((th, -math.pi / 2 + d, max(0, s)))
    rows = []
    for j in range(7):
        q = j / 6 * 6.28318; row = []
        for i, (th, ph, jw) in enumerate(lip): row.append(vert(pol(th + math.cos(q) * .085 * math.sin(i / n * 6.28318), ph + math.cos(q) * .07 * math.cos(i / n * 6.28318), 1.03 + .085 * math.sin(q) + .02 * math.sin(i * 2.3)), flesh(i / n * 5, j / 6), part=2, jaw=jw))
        rows.append(row)
    grid(rows, True)
    for sgn in (-1, 1):
        for i in range(9):
            x = (i - 4) / 4.4; th = MA + sgn * MH * math.sqrt(1 - x * x) * 1.02; ph = -math.pi / 2 + x * MW / math.sin(MA); b = pol(th, ph, .99); t = pol(MA - sgn * MH * .25, ph * .985 - .0236, 1.1)
            L = (.24 + .15 * rs.rand()) * (1.35 if i in (2, 6) else 1); cone(b, t - b, L, .06, 3, lambda a, k: bone(a, k), jaw=1 if sgn > 0 else 0)
    # nerves: one thick optic nerve and nine long ragged ones
    for i in range(10):
        a = i * 2.39996; r0 = 0 if i == 0 else .17 + .1 * (i % 2); L = 3.3 if i == 0 else rs.uniform(1.9, 3.1); o = np.array([math.cos(a) * r0, 1.45, math.sin(a) * r0]); sp = np.array([math.cos(a), 0, math.sin(a)]) * (0 if i == 0 else rs.uniform(.35, .8)); w1, w2 = rs.uniform(0, 6, 2)
        path = [o + np.array([0, 1, 0]) * L * k + sp * k ** .7 + np.array([math.sin(k * 7 + w1), 0, math.cos(k * 6 + w2)]) * .09 * k for k in np.linspace(0, 1, 11)]
        rb = .17 if i == 0 else rs.uniform(.055, .1); tube(path, lambda k: rb * (1 - k) ** .7 + .012 + (.03 * math.sin(k * 25) * (1 - k) if i == 0 else 0), 6 if i == 0 else 5, 2, lambda q, k: flesh(q, k * 3), i * .37)
    for i in range(5): drop(pol(RAD(80 + 9 * i), -math.pi / 2 + (i - 2) * .3, 1.06), .045, i / 5)
else:
    # iron crown: a band sunk into the flesh, nailed, with uneven spikes
    zc, rc = .60, .93; tilt = lambda p: np.array([p[0], p[1] * math.cos(.16) - p[2] * math.sin(.16), p[2] * math.cos(.16) - p[1] * math.sin(.16)])
    ring = lambda a, r, z: tilt(np.array([math.cos(a) * r, math.sin(a) * r, z])); rows = []; n = 30
    for (r, z, uvk) in ((rc - .08, zc - .1, 0), (rc + .05, zc - .12, .2), (rc + .09, zc, .5), (rc + .05, zc + .13, .8), (rc - .08, zc + .11, 1)): rows.append([vert(ring(i / n * 6.28318, r, z), iron(i / n * 6, uvk), part=4) for i in range(n + 1)])
    grid(rows)
    for i in range(11):
        a = -math.pi / 2 + (i - 5) / 11 * 6.28318; big = i % 2 == 1; b = ring(a, rc + .0, zc + .08); L = (.86 if i == 5 else .62 if big else .4) * rs.uniform(.88, 1.12)
        cone(b, [math.cos(a) * .42, math.sin(a) * .42, 1], L, .095 if big or i == 5 else .07, 4, lambda q, k: iron(q, k), sides=4)
        if i % 2 == 0: cone(ring(a, rc + .06, zc), [math.cos(a), math.sin(a), -.15], .14, .05, 4, lambda q, k: iron(q, k), sides=4)
    # bone hooks through the lids
    for s in (-1, 1):
        for q, (th, el) in enumerate(((88, 5), (84, -28))): b = pol(RAD(th), (0 if s > 0 else math.pi) + s * RAD(el), 1.0); cone(b, [s, -.25, .1], .5 - .12 * q, .09, 3, lambda a, k: bone(a, k), sides=5, bend=(-s * .12, -.22, .25))
    # hanging tear ducts: a fringe under the eye, longest in the middle
    for i in range(13):
        a = i * 2.39996; r0 = .16 + .62 * math.sqrt(i / 13); o = np.array([math.cos(a) * r0, math.sin(a) * r0 * .9 + .12, -math.sqrt(max(.05, 1.02 - r0 * r0))]); L = (2.5 - 1.5 * r0) * rs.uniform(.8, 1.15); w1, w2 = rs.uniform(0, 6, 2)
        path = [o + np.array([0, .12 * k, -1]) * L * k + np.array([math.sin(k * 6 + w1), math.cos(k * 7 + w2), 0]) * .08 * k + np.array([o[0], o[1], 0]) * .25 * k for k in np.linspace(0, 1, 9)]
        rb = rs.uniform(.045, .085); tube(path, lambda k: rb * (1 - k) ** .6 + .012 + (.035 if k > .95 else 0), 5, 2, lambda q, k: flesh(q, k * 2), i * .37)
    for i in range(7): drop(pol(RAD(52 + 8 * i), -math.pi / 2 + (i % 3 - 1) * .2, 1.05), .05, i / 7)

me = bpy.data.meshes.new(kind); me.from_pydata(V, [], F); me.validate()
for name, src_ in (('UVMap', UV), ('A1', U1), ('A2', U2)):
    L = me.uv_layers.new(name=name)
    for l in me.loops: a = src_[l.vertex_index]; L.data[l.index].uv = a if name == 'UVMap' else (a[0], 1 - a[1])   # the exporter flips v
for p in me.polygons: p.use_smooth = True
o = bpy.data.objects.new(kind, me); bpy.context.scene.collection.objects.link(o); me.update()
mat = bpy.data.materials.new(kind); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
t = nt.nodes.new('ShaderNodeTexImage'); t.image = Ic; nt.links.new(t.outputs[0], bs.inputs['Base Color']); t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = In; nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t2.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
bs.inputs['Roughness'].default_value = .45; mat.use_backface_culling = False; me.materials.append(mat)
print('N', kind, sum(len(p.vertices) - 2 for p in me.polygons), 'tris', len(V), 'verts')
o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=88, export_animations=False, use_selection=True)
