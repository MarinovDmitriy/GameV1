# PENANCE (slot 2, tier 3 "flail"): a censer swung as a morning star. Melee space: grip at the origin, handle along +y, u = edge side.
# Nodes: body (handle), link (ONE chain link, long axis y, centred: the game instances it), head (origin = its ring, hangs along -y),
# tip (empty: where the chain is made fast), base (empty).
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('lacquer', 'gold', 'gold:scroll', 'goldText', 'iron', 'iron:hammer*0.5', 'gunmetal', 'steel', 'edge', 'crimson', 'leather:hide', 'cloth:twist', 'coal', 'ember', 'ivory', 'brass')
link, head = [], []

# ---------------------------------------------------------------- handle: leather grip, wire, knops, black shaft, forked cap
lathe('gripCore', [(0, -0.115), (0.0135, -0.115), (0.0152, -0.09), (0.0166, -0.03), (0.0162, 0.03), (0.0148, 0.072), (0, 0.072)], 'leather:hide', axis='y', seg=32)
H = [(math.cos(TAU * i / 16) * (0.0157 + 0.0009 * math.sin(math.pi * (0.1 + 0.8 * i / 160))), math.sin(TAU * i / 16) * (0.0157 + 0.0009 * math.sin(math.pi * (0.1 + 0.8 * i / 160))), -0.105 + 0.17 * i / 160) for i in range(161)]
sweep('gripWire', H, 0.0009, 'gold', seg=6, angle=70)
def knop(name, y, r, h, mat='gold:scroll'):
    lathe(name, [(0, y - h), (r * 0.72, y - h), (r * 0.86, y - h * 0.8), (r * 0.8, y - h * 0.62), (r, y - h * 0.3), (r * 1.05, y), (r, y + h * 0.3), (r * 0.8, y + h * 0.62), (r * 0.86, y + h * 0.8), (r * 0.72, y + h), (0, y + h)], mat, axis='y', seg=36, angle=40)
knop('knopA', 0.082, 0.0215, 0.011)
lathe('shaft', [(0, 0.09), (0.0122, 0.09), (0.0138, 0.10), (0.0132, 0.21), (0.0125, 0.215), (0, 0.215)], 'lacquer', axis='y', seg=32)
# the name, set round the shaft on a gold band
for s in (-1, 1):
    text(f'nm{s}', 'PENANCE', 'goldText', (0, 0, 0), 0.0105, 0.082, side=s, depth=0.0014, bevel=0.0003)
    ob = PARTS[-1]['ob']
    # wrap onto the cylinder and stand it along the shaft (reads bottom to top)
    for v in ob.data.vertices:
        x, u, y = v.co; a = y / 0.0138; r = 0.0131 + abs(x)
        v.co = Vector((s * math.cos(a) * r, -s * math.sin(a) * r if s < 0 else s * math.sin(a) * r * -1, 0.155 + (-u if s < 0 else u) * 1.0))
    if s < 0:
        pass
for s in (-1, 1):
    for y in (0.103, 0.207):
        torus(f'bnd{s}{y}', (0, 0, y), 0.0134, 0.0014, 'gold', axis='y', seg=32, rseg=8)
knop('knopB', 0.219, 0.0205, 0.009)
# fork + swivel eye that takes the chain
lathe('cap', [(0, 0.225), (0.0135, 0.225), (0.0142, 0.232), (0.0105, 0.242), (0.0068, 0.247), (0, 0.248)], 'iron', axis='y', seg=28)
for k in range(6):     # crown of thorns round the cap
    a = TAU * k / 6
    o = leaf(f'cth{k}', [(0, 0.0038, 0.0024), (0.006, 0.0042, 0.0022), (0.021, 0, 0)], 'gold')
    M = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, 0.0128, 0.228)) @ Matrix.Rotation(math.radians(62), 4, 'X')
    xf(o, M)
torus('eye', (0, 0, 0.2555), 0.0082, 0.0027, 'gold', axis='x', seg=28, rseg=10)
# pommel: faceted iron heart in a gold cup, small cross of ivory each side, wrist cord ring
knop('knopC', -0.121, 0.0195, 0.0085)
lathe('pom', [(0, -0.128), (0.0125, -0.128), (0.0205, -0.139), (0.0215, -0.149), (0.0165, -0.162), (0.008, -0.170), (0, -0.172)], 'iron:hammer*0.5', axis='y', seg=8, angle=20, bevel=0.0008)
for k in range(8):
    a = TAU * k / 8
    P = catmull([(math.cos(a) * 0.0135, math.sin(a) * 0.0135, -0.1285), (math.cos(a) * 0.0218, math.sin(a) * 0.0218, -0.1395), (math.cos(a) * 0.0226, math.sin(a) * 0.0226, -0.1495), (math.cos(a) * 0.0172, math.sin(a) * 0.0172, -0.1628), (0, 0, -0.1725)], 4)
    sweep(f'cage{k}', P, 0.0013, 'gold', seg=6)
lathe('pomFin', [(0, -0.169), (0.0055, -0.171), (0.0062, -0.175), (0.003, -0.18), (0.0036, -0.184), (0, -0.190)], 'gold', axis='y', seg=14)

# ---------------------------------------------------------------- one chain link (flattened oval, long axis y)
L, W, r = 0.0150, 0.0076, 0.0027
P = []
for i in range(28):
    a = TAU * i / 28; P.append((math.copysign(abs(math.cos(a)) ** 0.85, math.cos(a)) * W, 0, math.copysign(abs(math.sin(a)) ** 0.7, math.sin(a)) * L))
link.append(sweep('link', P, (r * 1.0, r * 1.0), 'gold', seg=9, up=(0, 1, 0), closed=True, angle=70))
link.append(torus('lkB1', (W * 0.985, 0, 0), 0.0029, 0.0009, 'iron', axis='y', seg=12, rseg=6)); link.append(torus('lkB2', (-W * 0.985, 0, 0), 0.0029, 0.0009, 'iron', axis='y', seg=12, rseg=6))

# ---------------------------------------------------------------- the head: pierced iron censer with coals inside, gold ribs, forged spikes
CY, R = -0.092, 0.054
def h(o):
    head.append(o); return o
shell = []
for i in range(25):
    a = math.pi * (i / 24) * 0.94 + math.pi * 0.03; shell.append((math.sin(a) * R, CY - math.cos(a) * R))
inner = [(q[0] * 0.90, CY + (q[1] - CY) * 0.90) for q in reversed(shell)]
sh = h(lathe('shell', shell + inner + [shell[0]], 'iron:hammer*0.5', axis='y', seg=48, angle=50))
cuts = []
NW = 6
for k in range(NW):
    a = TAU * (k + 0.5) / NW
    for s in (-1, 1):      # tall lancets above and below the belt, in plan they follow the ribs' bays
        o = cut_prism(lancet(0, 0.0085, 0.0205, 0.030), 0.0, 0.09) if s > 0 else cut_prism([(u, -y) for u, y in lancet(0, 0.0085, 0.0205, 0.030)], 0.0, 0.09)
        o.data.transform(Matrix.Translation((0, 0, CY)) @ Matrix.Rotation(a, 4, 'Z')); cuts.append(o)
boolean(sh, join_cutters(cuts))
for k in range(NW):       # gold tracery round every window
    a = TAU * (k + 0.5) / NW
    for s in (-1, 1):
        ln = lancet(0, 0.0085, 0.0205, 0.030); ln.append(ln[0]); P = []
        for (u0, y0), (u1, y1) in zip(ln, ln[1:]):
            for q in range(3):
                t = q / 3; u, y = u0 + (u1 - u0) * t, s * (y0 + (y1 - y0) * t); P.append((math.sqrt(max(1e-9, R * R - u * u - y * y)) + 0.0004, u, CY + y))
        P.append(P[0])
        o = h(wire(f'trc{k}{s}', P, 0.0015, 'gold', res=1)); xf(o, Matrix.Rotation(a, 4, 'Z'))
    P = [(math.cos(math.radians(q)) * (R + 0.0008), 0, CY + math.sin(math.radians(q)) * (R + 0.0008)) for q in range(-80, 81, 8)]
    o = h(sweep(f'rib{k}', P, (0.0036, 0.0022), 'gold', seg=8, up=(0, 1, 0))); xf(o, Matrix.Rotation(TAU * k / NW, 4, 'Z'))
h(lathe('belt', [(R - 0.003, CY - 0.0085), (R + 0.002, CY - 0.0085), (R + 0.0036, CY - 0.006), (R + 0.0026, CY - 0.0035), (R + 0.0026, CY + 0.0035), (R + 0.0036, CY + 0.006), (R + 0.002, CY + 0.0085), (R - 0.003, CY + 0.0085)], 'gold:scroll', axis='y', seg=60))
# coals: a lumpy glowing heart
rng = np.random.default_rng(4)
h(sphere('core', (0, 0, CY), R * 0.62, 'coal', seg=20, rings=12))
for k in range(34):
    d = Vector(rng.normal(size=3)).normalized() * R * (0.52 + 0.12 * rng.random()); s = 0.010 + 0.006 * rng.random()
    h(sphere(f'coal{k}', (d.x, d.y, CY + d.z), s, 'coal' if k % 3 == 0 else 'ember', scale=(1, 0.8 + 0.4 * rng.random(), 0.7 + 0.3 * rng.random()), seg=7, rings=5))
def spike(name, d, L, rb):
    """four-sided forged spike in a gold collar, pointing along d"""
    d = Vector(d).normalized(); q = Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4(); M = Matrix.Translation((0, 0, CY)) @ q @ Matrix.Translation((0, 0, R - 0.002))
    a = lathe(name + 'c', [(0, 0), (rb * 1.75, 0), (rb * 1.9, 0.003), (rb * 1.5, 0.0055), (rb * 1.6, 0.0075), (rb * 1.2, 0.0095), (0, 0.0095)], 'gold', axis='y', seg=18); xf(a, M); h(a)
    b = lathe(name, [(0, 0.004), (rb * 1.2, 0.004), (rb * 1.12, 0.012), (rb * 0.62, L * 0.55), (rb * 0.2, L * 0.92), (0, L)], 'steel', axis='y', seg=4, angle=15); xf(b, M); h(b)
for k in range(NW):
    a = TAU * k / NW; spike(f'sb{k}', (math.cos(a), math.sin(a), 0), 0.046, 0.0068)
    for s in (-1, 1):
        spike(f'st{k}{s}', (math.cos(a) * 0.72, math.sin(a) * 0.72, s * 0.70), 0.036, 0.0056)
spike('sbot', (0, 0, -1), 0.058, 0.0078)
# steeple on top: gothic cap, chimney slits, swivel ring at the node's origin
h(lathe('steeple', [(0, CY + R - 0.006), (0.024, CY + R - 0.006), (0.0255, CY + R - 0.001), (0.019, CY + R + 0.004), (0.0195, CY + R + 0.007), (0.013, CY + R + 0.012), (0.0095, CY + R + 0.022), (0.0068, CY + R + 0.0265), (0, CY + R + 0.0275)], 'gold:scroll', axis='y', seg=36))
for k in range(8):
    a = TAU * k / 8
    o = leaf(f'cr{k}', [(0, 0.003, 0.0018), (0.005, 0.0036, 0.0018), (0.013, 0, 0)], 'gold'); xf(o, Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, 0.0222, CY + R + 0.001)) @ Matrix.Rotation(math.radians(48), 4, 'X')); h(o)
h(torus('hring', (0, 0, -0.0045), 0.0078, 0.0027, 'gold', axis='u', seg=26, rseg=10))

finish('flail', {'link': link, 'head': head}, {'link': (0, 0, 0), 'head': (0, 0, 0)}, {'tip': (0, 0, 0.262), 'base': (0, 0, 0.1)}, OUT, ao_dist=0.02)
