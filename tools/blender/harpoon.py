# LEVIATHAN (slot 3, tier 2 "harpoon"): whaling harpoon gun. Black-iron barrel ending in the open jaws of a sea beast
# (ivory teeth), walnut furniture, a rope drum on the left flank, a long barbed lance standing out of the muzzle.
# Nodes: body, lance (hidden on the shot, winds back in from the front), drum (rope reel, rotation.x), hammer, trigger, muzzle.
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('iron:hammer*0.5', 'iron', 'gunmetal', 'brass', 'brass:scroll', 'gold', 'goldText', 'steel', 'silver', 'edge', 'walnut:wood', 'ivory', 'rope:twist', 'ember', 'crimson', 'leather:hide')
AX = 0.062
lance, drum, hammer = [], [], []

# ---------------------------------------------------------------- lock / receiver
rec = prism('receiver', [[-0.115, 0.024], [0.09, 0.02], ['q', 0.115, 0.022, 0.12, 0.036], [0.12, AX + 0.028], [-0.07, AX + 0.034], ['q', -0.11, AX + 0.032, -0.12, AX + 0.004]], 0.042, 'iron:hammer*0.5', bevel=0.004, seg=3)
prism('strap', [[-0.116, AX + 0.026], ['q', -0.09, AX + 0.036, -0.06, AX + 0.0365], [0.125, AX + 0.03], [0.125, AX + 0.026], [-0.06, AX + 0.031]], 0.016, 'brass:scroll', bevel=0.0012)
# right flank: name plate; left flank: plate sits under the drum, so the drum's face carries the name ring
nameplate('LEVIATHAN', 0.0, AX - 0.012, 0.165, 0.026, 0.021, side=1, frame='brass')
nameplate('LEVIATHAN', -0.022, AX + 0.0115, 0.125, 0.019, 0.021, side=-1, frame='brass', th=0.003)
for i, (u, y) in enumerate([(-0.105, 0.034), (-0.06, 0.03), (0.105, 0.03), (0.105, AX + 0.018)]):
    screw(f'ls{i}', (-0.021, u, y), 0.0034, 'brass')

# ---------------------------------------------------------------- barrel: stout, stepped, brass hoops
lathe('barrel', [(0.0135, 0.11), (0.031, 0.11), (0.031, 0.17), (0.0275, 0.18), (0.0262, 0.30), (0.0245, 0.395), (0.0135, 0.395), (0.0135, 0.11)], 'iron:hammer*0.5', ax=AX, seg=40)
for u, r in ((0.118, 0.0335), (0.176, 0.0325), (0.262, 0.0292), (0.372, 0.0275)):
    lathe(f'hoop{u}', [(r - 0.006, u - 0.008), (r, u - 0.0075), (r + 0.0014, u - 0.004), (r + 0.0014, u + 0.004), (r, u + 0.0075), (r - 0.006, u + 0.008)], 'brass:scroll', ax=AX, seg=40)
lathe('bore', [(0.0134, 0.15), (0.0134, 0.398), (0.0128, 0.398)], 'gunmetal', ax=AX, seg=24)

# ---------------------------------------------------------------- jaws: upper and lower beast jaw framing the lance
def jaw(sg):
    top = sg > 0
    L = 0.115 if top else 0.098
    spine = catmull([(0, 0.372, AX + sg * 0.021), (0, 0.41, AX + sg * 0.031), (0, 0.45, AX + sg * (0.0375 if top else 0.036)), (0, 0.372 + L, AX + sg * (0.034 if top else 0.040))], 6)
    n = len(spine)
    rad = []
    for i in range(n):
        t = i / (n - 1)
        w = 0.0235 * (1 - 0.62 * t ** 1.6)
        rad.append((w, 0.0095 * (1 - 0.42 * t)))
    # section: rounded skull-plate outside, flatter palate inside
    sec = []
    for i in range(18):
        a = TAU * i / 18
        c, s = math.cos(a), math.sin(a)
        sec.append((math.copysign(abs(c) ** 0.8, c), s * (1.0 if s * sg * -1 < 0 else 0.55)))
    # sweep's second axis is d x up; flip handled by symmetric use of sg above
    sweep(f'jaw{sg}', spine, rad, 'iron:hammer*0.5', section=sec, angle=50)
    gum = [(0, p[1], p[2] - sg * 0.0052) for p in spine[3:]]
    sweep(f'gum{sg}', gum, [(r[0] * 0.8, r[1] * 0.42) for r in rad[3:]], 'crimson', seg=14)
    for s in (-1, 1):       # teeth: two rows, growing to the front fangs
        for k in range(6):
            t = 0.30 + 0.125 * k
            i = int(t * (n - 1)); p = spine[i]; w = rad[i][0]
            h = 0.0125 + 0.0095 * (k / 5) ** 2 if top else 0.0105 + 0.006 * (k / 5)
            x = s * w * 0.82
            q = [(x, p[1], p[2] - sg * 0.004), (x * 1.0, p[1] - 0.0008, p[2] - sg * (0.004 + h * 0.5)), (x * 0.86, p[1] - 0.0052, p[2] - sg * (0.004 + h))]
            q = catmull(q, 4); m = len(q)
            sweep(f'tooth{sg}{s}{k}', q, [0.0034 * (1 - (j / (m - 1)) ** 1.4) + 0.00025 for j in range(m)], 'ivory', seg=8)
        # brass gum line and a curl of whisker at the hinge
        edge = [(s * rad[i][0] * 0.98, spine[i][1], spine[i][2] - sg * 0.002) for i in range(3, n)]
        sweep(f'lip{sg}{s}', edge, 0.0014, 'brass', seg=6)
    return spine, rad


upS, upR = jaw(1); loS, loR = jaw(-1)
# nose horn, brow ridges and ember-dark eyes on the upper jaw
P = catmull([(0, 0.468, AX + 0.040), (0, 0.486, AX + 0.050), (0, 0.494, AX + 0.064)], 5); m = len(P)
sweep('horn', P, [0.0055 * (1 - j / (m - 1)) + 0.0003 for j in range(m)], 'ivory', seg=10)
for s in (-1, 1):
    P = catmull([(s * 0.0145, 0.442, AX + 0.041), (s * 0.0205, 0.42, AX + 0.0405), (s * 0.0225, 0.395, AX + 0.041), (s * 0.0205, 0.362, AX + 0.049), (s * 0.017, 0.335, AX + 0.060)], 6); m = len(P)
    sweep(f'brow{s}', P, [0.0022 + 0.0032 * math.sin(math.pi * min(1, j / (m - 1) * 1.15) ** 0.8) * (1 - 0.6 * j / (m - 1)) for j in range(m)], 'brass', seg=10)
    sphere(f'eye{s}', (s * 0.0188, 0.408, AX + 0.0335), 0.0048, 'ember', seg=14, rings=10)
    torus(f'eyeR{s}', (0, 0, 0), 0.0052, 0.0013, 'brass', axis='x', seg=18, rseg=6)
    PARTS[-1]['ob'].data.transform(Matrix.Translation((s * 0.0208, 0.408, AX + 0.034)) @ Matrix.Rotation(-s * 0.5, 4, 'Y'))
    for k in range(3):     # fin frills behind the jaw hinge
        o = leaf(f'fr{s}{k}', [(0, 0.005, 0.0022), (0.01, 0.0078, 0.0022), (0.024, 0.005, 0.0014), (0.04 - k * 0.006, 0, 0)], 'brass')
        a = [2.55, 3.05, 3.6][k]
        d = Vector((s * 0.55, math.cos(a), math.sin(a))).normalized(); nn = Vector((s, 0.4, 0)).normalized(); tn = nn.cross(d).normalized(); nn = d.cross(tn)
        M = Matrix(((nn.x, d.x, tn.x), (nn.y, d.y, tn.y), (nn.z, d.z, tn.z))).to_4x4()
        xf(o, Matrix.Translation((s * 0.024, 0.386, AX + 0.006 - 0.004 * k)) @ M)

# ---------------------------------------------------------------- lance (node): shaft, cable ring, big toggling barbs, needle point
L0 = 0.30
lance.append(lathe('lshaft', [(0, L0), (0.0092, L0), (0.0092, 0.66), (0.0078, 0.72), (0, 0.72)], 'steel', ax=AX, seg=20))
lance.append(lathe('lsock', [(0.0078, 0.63), (0.0128, 0.634), (0.0138, 0.642), (0.0125, 0.65), (0.0102, 0.656), (0.0092, 0.70), (0.0078, 0.71)], 'brass:scroll', ax=AX, seg=28))
for k in range(4):
    lance.append(torus(f'lb{k}', (0, 0.555 + k * 0.0052, AX), 0.0102, 0.0027, 'rope:twist', seg=24, rseg=8))
lance.append(leaf('lhead', [(0.69, 0.0072, 0.0072), (0.72, 0.0115, 0.0072), (0.745, 0.0152, 0.0062), (0.775, 0.0112, 0.005), (0.81, 0.0052, 0.0032), (0.832, 0, 0)], 'steel', y0=AX, edge_mat='edge'))
for sg in (-1, 1):    # swept barbs in both planes (4 flukes)
    for plane in ('v', 'h'):
        B = catmull([(0, 0.752 if plane == 'v' else 0.722, 0.006), (0, 0.728 if plane == 'v' else 0.698, 0.021), (0, 0.692 if plane == 'v' else 0.67, 0.0345 if plane == 'v' else 0.026)], 6); m = len(B)
        dia = [(0, 1), (0.8, 0), (0, -1), (-0.8, 0)]
        o = sweep(f'barb{sg}{plane}', B, [(0.0036 * (1 - j / (m - 1)) + 0.0003, 0.0075 * (1 - (j / (m - 1)) ** 1.3) + 0.0003) for j in range(m)], 'steel', section=dia, angle=20)
        rot = (0 if sg > 0 else math.pi) + (0 if plane == 'v' else math.pi / 2)
        xf(o, Matrix.Translation((0, 0, AX)) @ Matrix.Rotation(rot, 4, 'Y')); lance.append(o)
# shackle that takes the rope
lance.append(torus('shackle', (-0.0135, 0.60, AX), 0.0062, 0.0019, 'brass', axis='y', seg=18, rseg=8))
lance.append(sweep('lrope', catmull([(-0.0195, 0.60, AX), (-0.031, 0.56, AX - 0.012), (-0.042, 0.48, AX - 0.026), (-0.045, 0.38, AX - 0.028), (-0.043, 0.28, AX - 0.02), (-0.042, 0.20, AX - 0.006), (-0.043, 0.13, AX + 0.004)], 8), 0.0031, 'rope:twist', seg=8))

# ---------------------------------------------------------------- rope drum (node) on the left flank, forged bracket, crank
DC = (-0.0455, 0.088, AX - 0.022)     # hub
for x, r in ((-0.0305, 0.036), (-0.0610, 0.036)):
    fl = lathe(f'fl{x}', [(0, -0.0016), (r, -0.0016), (r + 0.0015, 0), (r, 0.0016), (0, 0.0016)], 'brass:scroll' if x < -0.05 else 'iron', axis='x', at=(x, DC[1], DC[2]), seg=48)
    if x < -0.05:
        boolean(fl, join_cutters([cut_prism([(DC[1] + math.cos(a + da) * rr, DC[2] + math.sin(a + da) * rr) for rr, da in ((0.0135, -0.28), (0.029, -0.26), (0.029, 0.26), (0.0135, 0.28))], x - 0.01, x + 0.01) for a in [TAU * k / 6 for k in range(6)]]))
    drum.append(fl)
drum.append(torus('flRim', (-0.0626, DC[1], DC[2]), 0.0352, 0.0018, 'gold', axis='x', seg=48, rseg=6))
for row, (r, xs) in enumerate(((0.0225, 5), (0.0275, 5))):
    for k in range(xs):
        drum.append(torus(f'coil{row}{k}', (-0.0345 - k * 0.0054 - (0.0012 if row else 0), DC[1], DC[2]), r, 0.0031, 'rope:twist', axis='x', seg=36, rseg=8))
drum.append(lathe('core', [(0, 0.012), (0.021, 0.012), (0.021, -0.016), (0, -0.016)], 'walnut:wood', axis='x', at=DC, seg=24))
drum.append(lathe('hub', [(0, 0), (0.0095, 0), (0.0095, -0.004), (0.0065, -0.0065), (0.0045, -0.0085), (0, -0.009)], 'gold', axis='x', at=(-0.0615, DC[1], DC[2]), seg=24))
cr = catmull([(-0.066, DC[1], DC[2]), (-0.0665, DC[1] + 0.012, DC[2] + 0.004), (-0.067, DC[1] + 0.026, DC[2] + 0.002)], 5)
drum.append(sweep('crank', cr, (0.0024, 0.0042), 'iron', seg=10))
drum.append(lathe('knob', [(0, 0), (0.003, 0), (0.0046, -0.004), (0.0052, -0.010), (0.0044, -0.016), (0.002, -0.0185), (0, -0.019)], 'ivory', axis='x', at=(-0.068, DC[1] + 0.026, DC[2] + 0.002), seg=18))
br = prism('bracket', [[DC[1] - 0.012, DC[2] - 0.010], [DC[1] + 0.012, DC[2] - 0.010], [DC[1] + 0.010, DC[2] + 0.012], [DC[1] - 0.010, DC[2] + 0.012]], 0.012, 'brass', x=-0.025, bevel=0.002)
# fairlead: eyelet guiding the rope along the barrel
lathe('fairArm', [(0, 0.002), (0.0036, 0.002), (0.0028, -0.016), (0, -0.016)], 'brass', axis='x', at=(-0.026, 0.29, AX - 0.020), seg=12)
torus('fair', (-0.0432, 0.29, AX - 0.020), 0.0062, 0.0019, 'brass', axis='u', seg=20, rseg=8)

# ---------------------------------------------------------------- furniture: walnut fore-end, wrist, stock
fe = prism('fore', [[0.125, AX - 0.018], [0.345, AX - 0.018], ['q', 0.352, AX - 0.034, 0.33, AX - 0.044], [0.20, AX - 0.056], ['q', 0.13, AX - 0.058, 0.125, AX - 0.04]], 0.043, 'walnut:wood', bevel=0.011, seg=4, angle=60)
boolean(fe, cut_cyl((0, 0.24, AX), 0.0262, 0.3, 'u', 32))
prism('foreCap', [[0.332, AX - 0.02], [0.35, AX - 0.02], ['q', 0.356, AX - 0.034, 0.336, AX - 0.0435], [0.328, AX - 0.0445]], 0.0455, 'brass:scroll', bevel=0.004, seg=3, angle=60)
old_grip('walnut:wood', cap='brass:scroll', cap2='ivory', top=(-0.05, 0.036), bot=(-0.088, -0.084), w=0.0175, d=0.0225, medal=('brass', 'ivory'))
prism('stock', [[-0.10, AX + 0.026], ['q', -0.15, AX + 0.026, -0.205, 0.075], [-0.215, -0.024], ['q', -0.2, -0.034, -0.185, -0.024], ['q', -0.15, 0.022, -0.10, 0.026]], 0.034, 'walnut:wood', bevel=0.0085, seg=4, angle=60)
prism('butt', [[-0.204, 0.08], [-0.217, 0.079], ['q', -0.21, 0.03, -0.227, -0.028], [-0.212, -0.03], ['q', -0.198, 0.03, -0.204, 0.08]], 0.039, 'brass:scroll', bevel=0.0028, seg=2)
trig, tp = trigger_group(0.004, 0.022, 'brass', 'brass')
# big side hammer (node): beaked, brass spur
HP = (0.0, -0.085, AX + 0.028)
hammer.append(prism('hammer', [[-0.092, AX + 0.02], [-0.076, AX + 0.02], ['q', -0.074, AX + 0.044, -0.088, AX + 0.056], ['q', -0.098, AX + 0.064, -0.118, AX + 0.062], ['q', -0.108, AX + 0.056, -0.1, AX + 0.046], ['q', -0.094, AX + 0.038, -0.092, AX + 0.02]], 0.011, 'iron', bevel=0.002, seg=2))
hammer.append(lathe('hax', [(0, -0.0085), (0.005, -0.0085), (0.005, 0.0085), (0, 0.0085)], 'brass', axis='x', at=(0, -0.084, AX + 0.03), seg=16))

flare(AX, 0.62, 0.68, 1.65, ('lhead', 'barb', 'lsock'))
finish('harpoon', {'lance': lance, 'drum': drum, 'hammer': hammer, 'trigger': trig}, {'lance': (0, 0.4, AX), 'drum': DC, 'hammer': HP, 'trigger': tp}, {'muzzle': (0, 0.49, AX)}, OUT)
