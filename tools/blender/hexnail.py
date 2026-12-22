# HEXNAIL (slot 1, tier 2): black-iron nail revolver. The barrel is one huge forged square nail driven through the frame; ten coffin
# nails ring the drum, points forward; a crimson wax seal with the hex and a strip of written parchment on the flank.
# Nodes: body, cylinder (rotation.z), hammer, trigger, muzzle.
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('iron', 'iron:hammer*0.5', 'iron:hammer*0.9', 'gunmetal', 'steel', 'edge', 'silver', 'gold', 'gold:scroll', 'goldText', 'wax', 'ivory', 'crimson', 'cloth:twist', 'ember', 'lacquer', 'leather:hide')
AX, LEN = 0.054, 0.315
cyl, hammer = [], []
# ---------------------------------------------------------------- frame: heavy forged slab with chamfers
fr = prism('frame', [[-0.066, 0.002], [0.066, 0.0], [0.079, 0.012], [0.079, AX + 0.026], [0.068, AX + 0.041], [-0.03, AX + 0.041], [-0.052, AX + 0.030], [-0.072, AX - 0.002], [-0.078, 0.02]], 0.031, 'iron:hammer*0.9', bevel=0.0038, seg=2)
boolean(fr, join_cutters([cut_box(-0.04, 0.04, -0.0235, 0.0575, AX - 0.0375, AX + 0.0325), cut_box(-0.0042, 0.0042, -0.08, -0.036, AX - 0.006, AX + 0.06)]))
def nail(name, M, L, w, mat='iron', head=1.0, node=None, tip='steel', collar=False):
    """square forged nail along +u from the origin: faceted rose head behind, tapering shank, bright point"""
    h = lathe(name + 'h', [(0, -0.0052 * head), (w * 1.0 * head, -0.0044 * head), (w * 2.15 * head, -0.0012 * head), (w * 2.25 * head, 0.0004), (w * 1.9 * head, 0.0016), (0, 0.0016)], mat, axis='u', seg=8, angle=10, phase=math.pi / 8)
    r2 = math.sqrt(2)
    a = lathe(name + 's', [(0, 0), (w * r2, 0), (w * r2 * 0.92, L * 0.5), (w * r2 * 0.66, L * 0.80), (0, L * 0.80)], mat, axis='u', seg=4, angle=15, phase=math.pi / 4)
    b = lathe(name + 't', [(0, L * 0.80), (w * r2 * 0.66, L * 0.80), (w * r2 * 0.05, L), (0, L)], tip, axis='u', seg=4, angle=15, phase=math.pi / 4)
    obs = [h, a, b]
    if collar:
        obs.append(lathe(name + 'c', [(w * 1.3, 0.0), (w * 1.95, 0.0008), (w * 1.95, 0.0042), (w * 1.3, 0.005)], 'gold', axis='u', seg=16))
    xf(obs, M)
    if node is not None:
        node += obs
    return obs
# frame nails: four rose heads per flank hold it together; one is gold
for s in (-1, 1):
    for i, (u, y, r) in enumerate([(-0.034, 0.010, 0.0046), (0.0685, 0.014, 0.0042), (0.0685, AX + 0.024, 0.0042), (-0.034, AX + 0.030, 0.0038)]):
        lathe(f'rn{s}{i}', [(0, 0), (r, 0), (r * 1.05, s * r * 0.25), (r * 0.5, s * r * 0.62), (0, s * r * 0.75)], 'gold' if i in (0,) else 'iron', axis='x', at=(s * 0.0152, u, y), seg=8, angle=12)
    wire(f'fw{s}', [(s * 0.0158, -0.0252, AX - 0.0385), (s * 0.0158, 0.0592, AX - 0.0385), (s * 0.0158, 0.0592, AX + 0.0337), (s * 0.0158, -0.0252, AX + 0.0337), (s * 0.0158, -0.0252, AX - 0.0385)], 0.0011, 'gold', res=1)
# ---------------------------------------------------------------- barrel: the great nail. Square, tapering, chamfered, hammered
def sq(w, c):
    return [(w, -w + c), (w, w - c), (w - c, w), (-w + c, w), (-w, w - c), (-w, -w + c), (-w + c, -w), (w - c, -w)]
P = [(0, u, AX) for u in (0.074, 0.12, 0.18, 0.24, LEN - 0.012)]
W0 = [0.0235, 0.0222, 0.0196, 0.0172, 0.0150]
sec = [(a, b) for a, b in sq(1.0, 0.2)]
bar = sweep('barrel', P, [(w, w) for w in W0], 'iron:hammer*0.9', section=sec, angle=25)
boolean(bar, cut_cyl((0, LEN, AX), 0.0088, 0.06, 'u', 24))
lathe('bore', [(0.0088, LEN - 0.034), (0, LEN - 0.034)], 'ember', ax=AX, seg=20)
# muzzle: an inverted rose head, square and faceted, with a gold lip
tube_prism('mzA', sq(0.0215, 0.006), LEN - 0.022, LEN - 0.010, 'iron', ax=AX, bevel=0.0022, seg=2)
for i in range(4):          # four coffin-nail prongs crown the muzzle
    a = TAU * (i + 0.5) / 4; d = Vector((math.cos(a), 0, math.sin(a)))
    M = Matrix.Translation((d.x * 0.0205, LEN - 0.021, AX + d.z * 0.0205)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Rotation(-0.12, 4, 'Z')
    nail(f'mn{i}', M, 0.044, 0.0026, collar=True)
b2 = lathe('mzL', [(0.0088, LEN - 0.012), (0.0128, LEN - 0.012), (0.0136, LEN - 0.0085), (0.0122, LEN - 0.0055), (0.0088, LEN - 0.006)], 'gold', ax=AX, seg=32)
for u, w in ((0.0865, 0.0243), (0.196, 0.0201)):    # iron bands bound with gold wire
    tube_prism(f'bd{u}', sq(w, 0.005), u - 0.006, u + 0.006, 'iron', ax=AX, bevel=0.0014, seg=2)
    for e in (-0.0072, 0.0072):
        o = [(a, u + e, AX + b) for a, b in sq(w - 0.0004, 0.005)]; sweep(f'bw{u}{e}', o, 0.0011, 'gold', seg=6, closed=True, up=(0, 1, 0))
for s in (-1, 1):
    text(f'nm{s}', 'HEXNAIL', 'goldText', (s * 0.0202, 0.142, AX), 0.0128, 0.078, side=s, depth=0.0026, bevel=0.0004)
prism('fs', [[LEN - 0.052, AX + 0.013], [LEN - 0.026, AX + 0.012], [LEN - 0.03, AX + 0.031], ['q', LEN - 0.034, AX + 0.02, LEN - 0.052, AX + 0.015]], 0.0042, 'iron', bevel=0.0009)
# under the barrel: an iron pin (ejector) through two staples
nail('ej', Matrix.Translation((0, 0.214, AX - 0.0305)) @ Matrix.Rotation(math.pi, 4, 'Z'), 0.13, 0.0036, collar=True)
for u in (0.105, 0.165):
    box(f'st{u}', -0.0062, 0.0062, u - 0.0036, u + 0.0036, AX - 0.0365, AX - 0.018, 'iron', bevel=0.0014)
# ---------------------------------------------------------------- drum: ten nails driven through a fluted iron barrel, points out in front
C0, C1, RC = -0.0215, 0.052, 0.0265
outl = []
for i in range(80):
    a = TAU * i / 80; outl.append((math.cos(a) * (RC - 0.0022 * (0.5 + 0.5 * math.cos(10 * a)) ** 2), math.sin(a) * (RC - 0.0022 * (0.5 + 0.5 * math.cos(10 * a)) ** 2)))
cyl.append(tube_prism('drum', outl, C0, C1, 'gunmetal', ax=AX, bevel=0.0016, seg=2, angle=50))
for u in (C0 + 0.007, C1 - 0.007):
    cyl.append(lathe(f'dr{u:.3f}', [(RC - 0.003, u - 0.003), (RC + 0.0006, u - 0.0026), (RC + 0.0012, u), (RC + 0.0006, u + 0.0026), (RC - 0.003, u + 0.003)], 'gold:scroll', ax=AX, seg=50))
for k in range(10):
    a = TAU * k / 10; c, s = math.cos(a), math.sin(a)
    M = Matrix.Translation((c * 0.0272, C0 + 0.0065, AX + s * 0.0272)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Rotation(-0.055, 4, 'Z')
    nail(f'cn{k}', M, 0.092, 0.0025, node=cyl, tip='edge', mat='iron')
cyl.append(lathe('pin', [(0, 0.05), (0.007, 0.05), (0.007, 0.056), (0.004, 0.0575), (0, 0.0575)], 'steel', ax=AX, seg=16))
# ---------------------------------------------------------------- wax seal, left flank under the drum's edge, with parchment
SX, SU, SY = 0.0155, -0.049, 0.029
for s in (-1, 1):
    # parchment: two swallow-tailed tongues hanging from under the wax
    for k, (rot, L, wd) in enumerate(((-0.25, 0.043, 0.0105), (0.32, 0.036, 0.0095))):
        o = side_prism(f'pa{s}{k}', [[-wd / 2, 0.002], [wd / 2, 0.002], [wd / 2 * 1.02, -L], [0, -L + 0.006], [-wd / 2 * 1.02, -L]], s * (SX + 0.0003 + 0.0005 * k), s * (SX + 0.0009 + 0.0005 * k), 'ivory', bevel=0.0002, seg=1)
        for v in o.data.vertices:      # curl away from the iron at the end
            t = max(0, -v.co.z / L); v.co.x += s * (0.0065 * t ** 2.4 + 0.0008 * math.sin(t * 9))
        xf(o, Matrix.Translation((0, SU, SY)) @ Matrix.Rotation(rot, 4, 'X'))
        for q in range(5):
            y = -0.012 - q * 0.0052; t = -y / L
            w = wire(f'ln{s}{k}{q}', [(s * (SX + 0.0012 + 0.0005 * k + 0.0065 * t ** 2.4), u, y + 0.0006 * math.sin(u * 2600 + q)) for u in np.linspace(-wd * 0.34, wd * 0.34 * (1 - 0.3 * (q % 2)), 9)], 0.00032, 'ember', res=0)
            xf(w, Matrix.Translation((0, SU, SY)) @ Matrix.Rotation(rot, 4, 'X'))
    # wax: an uneven puddle with a pressed field, raised hex sign
    n = 44; V, F = [], []
    rows = [(1.0, 0.0), (1.05, 0.0016), (0.98, 0.0034), (0.84, 0.0042), (0.74, 0.0036), (0.70, 0.0024), (0.0, 0.0024)]
    rad = lambda a, k: 0.0165 * k * (1 + (0.075 * math.sin(3 * a + 1) + 0.05 * math.sin(5 * a + 2.2) + 0.03 * math.sin(8 * a)) * (k > 0.8))
    for k, h in rows[:-1]:
        for i in range(n):
            a = TAU * i / n; V.append((s * (SX + h), SU + math.cos(a) * rad(a, k), SY + math.sin(a) * rad(a, k)))
    V.append((s * (SX + 0.0024), SU, SY))
    for r in range(len(rows) - 2):
        F += [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for i in range(n)]
    F += [((len(rows) - 2) * n + i, (len(rows) - 2) * n + (i + 1) % n, len(V) - 1) for i in range(n)]
    part(lib._obj(f'seal{s}', V, F, 'wax'), 0, angle=70)
    hx = lambda t0: [(s * (SX + 0.0027), SU + math.cos(t0 + TAU * i / 3) * 0.0098, SY + math.sin(t0 + TAU * i / 3) * 0.0098) for i in range(4)]
    wire(f'hx{s}', hx(-math.pi / 2), 0.00095, 'wax', res=1)       # the hex: a triangle standing on its point, struck through
    for q, (u0, y0, u1, y1) in enumerate(((0, -0.0118, 0, 0.0085), (-0.0042, 0.0085, 0.0042, 0.0085), (-0.003, -0.0028, 0.003, -0.0028))):
        wire(f'hl{s}{q}', [(s * (SX + 0.0027), SU + u0, SY + y0), (s * (SX + 0.0027), SU + u1, SY + y1)], 0.0008, 'wax', res=1)
    torus(f'hxr{s}', (s * (SX + 0.0027), SU, SY), 0.0105, 0.0006, 'wax', axis='x', seg=36, rseg=6)
    # the nail driven through the heart of the seal
    lathe(f'sn{s}', [(0, s * (SX + 0.002)), (0.0022, s * (SX + 0.002)), (0.0046, s * (SX + 0.0036)), (0.0046, s * (SX + 0.0046)), (0.002, s * (SX + 0.0066)), (0, s * (SX + 0.007))], 'gold', axis='x', at=(0, SU, SY), seg=8, angle=12)
# ---------------------------------------------------------------- hammer: a bent coffin nail
P = catmull([(0, -0.050, AX + 0.006), (0, -0.053, AX + 0.024), (0, -0.066, AX + 0.040), (0, -0.084, AX + 0.044)], 6); n = len(P)
hammer.append(sweep('hsh', P, [(0.0046, 0.0066 * (1 - 0.35 * i / (n - 1))) for i in range(n)], 'iron', section=sq(1, 0.25), angle=20))
o = lathe('hhead', [(0, -0.0055), (0.0045, -0.005), (0.0098, -0.0012), (0.0102, 0.0006), (0.0085, 0.0022), (0, 0.0022)], 'gold', axis='u', seg=8, angle=10, phase=math.pi / 8); xf(o, Matrix.Translation(P[-1]) @ Matrix.Rotation(-0.2, 4, 'X')); hammer.append(o)
hammer.append(prism('hbk', [[-0.054, AX + 0.014], [-0.039, AX + 0.018], [-0.039, AX + 0.028], [-0.054, AX + 0.030]], 0.0076, 'steel', bevel=0.0013))
# ---------------------------------------------------------------- grip: ebony wrapped in crimson cord, iron cap
old_grip('cloth:twist', cap='iron', cap2='gold', top=(-0.048, 0.034), mid=(-0.056, -0.026), bot=(-0.080, -0.080), w=0.0165, d=0.0212, wind='gold')
prism('neck', [[-0.074, 0.034], [-0.022, 0.034], [-0.029, 0.010], [-0.076, 0.008]], 0.0365, 'iron:hammer*0.5', bevel=0.0032, seg=2)
trig, tp = trigger_group(0.006, 0.010, 'gold', 'iron', r=0.0036)
finish('hexnail', {'cylinder': cyl, 'hammer': hammer, 'trigger': trig}, {'cylinder': (0, 0, AX), 'hammer': (0, -0.049, AX + 0.004), 'trigger': tp}, {'muzzle': (0, LEN - 0.004, AX)}, OUT, ao_dist=0.018)
