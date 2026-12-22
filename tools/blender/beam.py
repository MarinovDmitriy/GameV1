# MONSTRANCE (slot 3, tier 3 "beam"): a sun reliquary on a processional staff. A living glass eye sits in the lunette;
# twelve gilt sun-blades are folded round it like a closed flower and open flat when it burns.
# Nodes: body, wheel (counter-rotating wavy flames), ray0..11 (hinged sun-blades, pivot on the rim), eye, trigger, muzzle.
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('lacquer', 'gold', 'gold:scroll', 'goldText', 'crimson', 'ivory', 'ember', 'holy', 'amber', 'gunmetal', 'cloth:twist', 'leather:hide', 'iron', 'silver')
AX, EU = 0.056, 0.37           # bore axis, eye position along u
LR = 0.034                      # lunette radius

# ---------------------------------------------------------------- tabernacle (receiver): a small gothic shrine, hexagonal
hexo = [(math.cos(TAU * (i + 0.5) / 6) * 0.026, math.sin(TAU * (i + 0.5) / 6) * 0.031) for i in range(6)]
tab = tube_prism('tab', hexo, -0.09, 0.115, 'lacquer', ax=AX, bevel=0.0022, seg=2, angle=30)
for u in (-0.092, 0.113):
    tube_prism(f'tabBand{u}', [(a * 1.12, b * 1.12) for a, b in hexo], u - 0.005, u + 0.006, 'gold:scroll', ax=AX, bevel=0.0016, seg=2, angle=30)
for s in (-1, 1):
    nameplate('MONSTRANCE', 0.012, AX, 0.166, 0.0215, 0.0225, side=s, fit=0.88, ends=0.011)
    # little shrine gables along the upper slope of each flank, ember windows
    for k in range(5):
        cu = -0.062 + k * 0.037
        g = side_prism(f'gab{s}{k}', lancet(cu, 0, 0.022, 0.0185), 0.0, s * 0.0028, 'gold', bevel=0.0006, seg=1)
        ct = cut_prism(lancet(cu, 0.0022, 0.0125, 0.0125), -0.01, 0.01); boolean(g, ct)
        e = box(f'gabE{s}{k}', min(0, s * 0.001), max(0, s * 0.001), cu - 0.0065, cu + 0.0065, 0.0022, 0.0135, 'ember', bevel=0)
        for o in (g, ct, e):
            o.matrix_world = Matrix.Translation((s * 0.0232, 0, AX + 0.0162)) @ Matrix.Rotation(-s * 0.98, 4, 'Y')
# roof ridge with a row of fleur finials
prism('roof', [[-0.085, AX + 0.029], [0.108, AX + 0.029], [0.1, AX + 0.035], [-0.078, AX + 0.035]], 0.009, 'gold:scroll', bevel=0.0012)
for i in range(7):
    lathe(f'fin{i}', [(0, 0), (0.0026, 0), (0.0018, 0.0025), (0.0034, 0.005), (0.0014, 0.0078), (0.0006, 0.0115), (0, 0.0125)], 'gold', axis='y', at=(0, -0.066 + i * 0.0295, AX + 0.0345), seg=8, angle=50)

# ---------------------------------------------------------------- staff: turned knops, crimson cord hand-hold, collar to the sun
pro = [(0, 0.11), (0.021, 0.11), (0.0165, 0.121), (0.0125, 0.127), (0.0125, 0.131), (0.0175, 0.135), (0.0205, 0.142), (0.0175, 0.149), (0.0135, 0.152)]
lathe('knopA', pro + [(0, 0.152)], 'gold:scroll', ax=AX, seg=36)
lathe('hold', [(0.0125, 0.15), (0.0185, 0.153), (0.0192, 0.17), (0.0192, 0.25), (0.0185, 0.266), (0.0125, 0.269)], 'cloth:twist', ax=AX, seg=28)
for u in (0.1535, 0.2655):
    torus(f'holdG{u}', (0, u, AX), 0.0188, 0.0022, 'gold', seg=32, rseg=8)
for i in range(6):   # six cabochons round the big knop
    a = TAU * i / 6
    sphere(f'cab{i}', (math.cos(a) * 0.0195, 0.142, AX + math.sin(a) * 0.0195), 0.0038, 'crimson', scale=(1, 1, 1), seg=12, rings=8)
    torus(f'cabR{i}', (0, 0, 0), 0.0042, 0.0009, 'gold', axis='y', seg=14, rseg=6)
    PARTS[-1]['ob'].data.transform(Matrix.Translation((math.cos(a) * 0.0203, 0.142, AX + math.sin(a) * 0.0203)) @ Matrix.Rotation(math.pi / 2 - a, 4, 'Y'))
lathe('neck', [(0, 0.262), (0.0135, 0.266), (0.0175, 0.274), (0.0205, 0.281), (0.0175, 0.288), (0.0125, 0.293), (0.0115, 0.302), (0.0165, 0.31), (0.015, 0.318), (0, 0.32)], 'gold:scroll', ax=AX, seg=36)
# four arms (seraph wings) sweep out from the neck and carry the lunette, open at the back so the eye is seen from behind
for i in range(4):
    a = TAU * (i + 0.5) / 4
    c, s = math.cos(a), math.sin(a)
    P = catmull([(c * 0.009, 0.306, s * 0.009), (c * 0.026, 0.32, s * 0.026), (c * 0.039, 0.343, s * 0.039), (c * (LR + 0.004), EU, s * (LR + 0.004))], 6)
    n = len(P)
    sweep(f'arm{i}', [(p[0], p[1], AX + p[2]) for p in P], [(0.0024, 0.0046 * (1 - 0.4 * k / (n - 1))) for k in range(n)], 'gold', seg=10, up=(-s, 0, c))
    for q in range(3):     # feathers
        t = P[3 + q * 4]
        o = leaf(f'fe{i}{q}', [(0, 0.003, 0.0014), (0.008, 0.0046, 0.0014), (0.02, 0.0028, 0.001), (0.03 - q * 0.004, 0, 0)], 'gold')
        d = Vector((c, 0, s)); tn = Vector((-s, 0, c))
        dirv = (d * 0.75 + Vector((0, 0.55 - 0.5 * q * 0.3, 0))).normalized(); nrm = dirv.cross(tn)
        M = Matrix(((nrm.x, dirv.x, tn.x), (nrm.y, dirv.y, tn.y), (nrm.z, dirv.z, tn.z))).to_4x4()
        xf(o, Matrix.Translation((t[0], t[1], AX + t[2])) @ M)

# ---------------------------------------------------------------- lunette: jewelled rim
lathe('rim', [(LR - 0.001, EU - 0.008), (LR + 0.006, EU - 0.0085), (LR + 0.0095, EU - 0.004), (LR + 0.0095, EU + 0.004), (LR + 0.006, EU + 0.0085), (LR - 0.001, EU + 0.008), (LR - 0.003, EU), (LR - 0.001, EU - 0.008)], 'gold:scroll', ax=AX, seg=56)
for sg in (-1, 1):
    torus(f'rimB{sg}', (0, EU + sg * 0.0082, AX), LR + 0.0035, 0.0014, 'gold', seg=56, rseg=6)
for i in range(24):
    a = TAU * i / 24
    m = 'crimson' if i % 2 else 'ivory'
    sphere(f'rj{i}', (math.cos(a) * (LR + 0.0033), EU - 0.0088, AX + math.sin(a) * (LR + 0.0033)), 0.0021, m, seg=8, rings=6)
for i in range(4):          # claws that hold the eye
    a = TAU * i / 4
    c, s = math.cos(a), math.sin(a)
    for sg in (-1, 1):
        P = catmull([(c * (LR - 0.001), EU + sg * 0.004, s * (LR - 0.001)), (c * 0.029, EU + sg * 0.013, s * 0.029), (c * 0.022, EU + sg * 0.019, s * 0.022)], 5)
        sweep(f'claw{i}{sg}', [(p[0], p[1], AX + p[2]) for p in P], [0.0021 * (1 - 0.6 * k / (len(P) - 1)) for k in range(len(P))], 'gold', seg=8)

# ---------------------------------------------------------------- eye (node): amber glass, sculpted iris, slit pupil (faces +u)
eye = []
R = 0.0245
eye.append(sphere('ball', (0, EU, AX), R, 'amber', seg=36, rings=24))
eye.append(lathe('iris', [(0.0, 0.0250), (0.004, 0.0249), (0.009, 0.0236), (0.0138, 0.0208), (0.0146, 0.0198), (0.0138, 0.0188), (0, 0.0188)], 'holy', seg=40)); xf(eye[-1], T(0, EU, AX))
for i in range(20):      # iris fibres
    a = TAU * i / 20
    eye.append(sweep(f'if{i}', [(math.cos(a) * r, EU + z + 0.0003, AX + math.sin(a) * r) for r, z in ((0.0045, 0.0247), (0.009, 0.0236), (0.0135, 0.0208))], [0.0004, 0.0007, 0.0004], 'gold', seg=5))
P = lathe('pupil', [(0, 0.0268), (0.005, 0.0262), (0.0105, 0.0238), (0, 0.0225)], 'gunmetal', seg=24)
xf(P, T(0, EU, AX) @ Matrix.Scale(0.3, 4, (1, 0, 0))); eye.append(P)
tr = torus('irisR', (0, EU + 0.0198, AX), 0.0148, 0.0012, 'gold', seg=36, rseg=6); eye.append(tr)

# ---------------------------------------------------------------- wheel (node): twenty-four short wavy flames behind the blades
wheel = [torus('whR', (0, EU - 0.002, AX), LR + 0.0105, 0.0016, 'gold', seg=48, rseg=6)]
for i in range(24):
    a = TAU * i / 24
    L = 0.026 if i % 2 else 0.018
    pts = [(math.sin(t * 5.2) * 0.0022 * (1 - t * 0.5), EU - 0.002, t * L) for t in [k / 9 for k in range(10)]]
    o = sweep(f'fl{i}', pts, [(0.0014, 0.0028 * (1 - (k / 9) ** 1.5) + 0.0002) for k in range(10)], 'gold', seg=6, up=(0, 1, 0))
    xf(o, Matrix.Translation((0, 0, AX)) @ Matrix.Rotation(a, 4, 'Y') @ T(0, 0, LR + 0.0105)); wheel.append(o)

# ---------------------------------------------------------------- sun-blades (nodes): long facetted rays, ivory core, tiny star tips
rays, piv = {}, {}
HR = LR + 0.009
for i in range(12):
    a = TAU * i / 12
    L = 0.088 if i % 2 == 0 else 0.064
    ps = [leaf(f'ry{i}', [(0, 0.0036, 0.0022), (0.006, 0.0062, 0.0026), (L * 0.55, 0.0044, 0.0022), (L * 0.86, 0.0026, 0.0015), (L, 0, 0)], 'gold')]
    ps.append(leaf(f'rc{i}', [(0.007, 0.0, 0.0), (0.013, 0.0022, 0.0034), (L * 0.5, 0.0013, 0.0029), (L * 0.62, 0, 0)], 'holy'))
    ps.append(lathe(f'rh{i}', [(0, -0.0048), (0.0028, -0.0048), (0.0028, 0.0048), (0, 0.0048)], 'gold', axis='y', at=(0, 0, 0), seg=10))
    if i % 2 == 0:
        ps.append(sphere(f'rs{i}', (0, L * 0.88, 0), 0.0027, 'gold', seg=8, rings=6))
    # leaf runs along +u; stand it up along the radius, flat face toward the front (its x -> u)
    d = Vector((math.sin(a), 0, math.cos(a))); tn = Vector((math.cos(a), 0, -math.sin(a)))
    c = Vector((0, EU + 0.003, AX)) + d * HR
    M = Matrix(((0, d.x, tn.x), (1, d.y, tn.y), (0, d.z, tn.z))).to_4x4()
    xf(ps, Matrix.Translation(c) @ M)
    rays[f'ray{i}'] = ps; piv[f'ray{i}'] = tuple(c)

# ---------------------------------------------------------------- grip, trigger, crozier butt
old_grip('leather:hide', wind='gold', top=(-0.047, 0.03), bot=(-0.076, -0.094))
prism('gripNeck', [[-0.074, 0.034], [-0.022, 0.034], [-0.025, 0.018], [-0.074, 0.016]], 0.0355, 'gold:scroll', bevel=0.002, seg=2)
trig, tp = trigger_group(0.008, 0.026)
# the staff runs on behind the shrine and curls into a small crozier volute (the shoulder rest)
P = catmull([(0, -0.088, AX), (0, -0.125, AX), (0, -0.165, AX - 0.004), (0, -0.196, AX - 0.02), (0, -0.202, AX - 0.044), (0, -0.184, AX - 0.058), (0, -0.166, AX - 0.048), (0, -0.168, AX - 0.034), (0, -0.178, AX - 0.034)], 7)
n = len(P)
sweep('crook', P, [0.0125 * (1 - 0.55 * (k / (n - 1)) ** 1.5) for k in range(n)], 'lacquer', seg=16, angle=60)
lathe('crookBand', [(0.0125, -0.118), (0.0165, -0.116), (0.0175, -0.11), (0.0165, -0.104), (0.0125, -0.102)], 'gold:scroll', ax=AX, seg=28)
for i in range(6, n - 5, 5):       # crockets on the outer curve
    p, q = Vector(P[i]), Vector(P[i + 1]); d = (q - p).normalized(); nr = Vector((0, -d.z, d.y)) * -1
    r = 0.0125 * (1 - 0.55 * (i / (n - 1)) ** 1.5)
    o = leaf(f'cro{i}', [(0, 0.0045, 0.0024), (0.005, 0.0042, 0.002), (0.013, 0, 0)], 'gold')
    nr = -nr if nr.dot(p - Vector((0, -0.178, AX - 0.03))) < 0 else nr
    M = Matrix(((1, 0, 0), (0, nr.y, -nr.z), (0, nr.z, nr.y))).to_4x4(); xf(o, Matrix.Translation(p + nr * (r - 0.001)) @ M)
sphere('crookEnd', P[-1], 0.0062, 'crimson', seg=16, rings=10)

nodes = {'wheel': wheel, 'eye': eye, 'trigger': trig, **rays}
finish('beam', nodes, {'wheel': (0, EU, AX), 'eye': (0, EU, AX), 'trigger': tp, **piv}, {'muzzle': (0, EU + 0.03, AX)}, OUT)
