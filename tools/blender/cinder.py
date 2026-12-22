# CINDERHAIL (slot 3, tier 2): ember scattergun. A short brass-bound blunderbuss with a wide bell, its breech an iron furnace with
# gothic grates, live coals behind them; walnut stock and pump. Nodes: body, pump (slides back), hammer, grate (empty at the fire), trigger, muzzle.
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('iron', 'iron:hammer*0.5', 'gunmetal', 'steel', 'edge', 'gold', 'gold:scroll', 'goldText', 'brass', 'brass:scroll', 'walnut:wood', 'coal', 'ember', 'crimson', 'lacquer', 'ivory', 'leather:hide')
AX = 0.060
pump, hammer = [], []
# ---------------------------------------------------------------- furnace breech: iron shrine-stove, hollow, coals inside
F0, F1, HW, Y0, Y1 = -0.052, 0.098, 0.029, 0.026, AX + 0.036
gab = [(-HW, Y0 + 0.006), (-HW + 0.006, Y0), (HW - 0.006, Y0), (HW, Y0 + 0.006), (HW, Y1 - 0.016), (0.012, Y1 + 0.006), (-0.012, Y1 + 0.006), (-HW, Y1 - 0.016)]
fb = tube_prism('furn', gab, F0, F1, 'iron:hammer*0.5', bevel=0.0026, seg=2, angle=30)
cuts = [cut_box(-HW + 0.004, HW - 0.004, F0 + 0.004, F1 - 0.004, Y0 + 0.005, Y1 - 0.012)]
boolean(fb, cuts[0])
W = [(-0.0325 + 0.0276 * k) for k in range(5)]
WY, WH, WW = Y0 + 0.0215, 0.0400, 0.0185
boolean(fb, join_cutters([cut_prism(lancet(u, WY, WW, WH), -0.06, 0.06) for u in W]))
for s in (-1, 1):
    for k, u in enumerate(W):
        ln = lancet(u, WY, WW, WH); ln.append(ln[0]); wire(f'wf{s}{k}', [(s * (HW + 0.0004), a, b) for a, b in ln], 0.0016, 'gold', res=1)
        for d in (-0.0042, 0.0042):      # grate bars
            box(f'gb{s}{k}{d}', min(s * (HW - 0.0045), s * (HW - 0.0015)), max(s * (HW - 0.0045), s * (HW - 0.0015)), u + d - 0.0011, u + d + 0.0011, WY - 0.001, WY + WH - 0.006, 'iron', bevel=0.0006, seg=1)
        box(f'gh{s}{k}', min(s * (HW - 0.005), s * (HW - 0.002)), max(s * (HW - 0.005), s * (HW - 0.002)), u - WW / 2, u + WW / 2, WY + 0.0145, WY + 0.0167, 'iron', bevel=0.0005, seg=1)
    # roof slope: small ember slits between crockets
    for k in range(6):
        u = F0 + 0.0135 + k * 0.0246
        o = leaf(f'ck{s}{k}', [(0, 0.0034, 0.0022), (0.005, 0.0042, 0.0022), (0.015, 0, 0)], 'gold'); xf(o, Matrix.Translation((s * 0.0265, u, Y1 - 0.0135)) @ Matrix.Rotation(-s * 0.7, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'X'))
nameplate('CINDERHAIL', 0.0227, Y0 + 0.0098, 0.124, 0.0125, HW - 0.0004, side=-1, frame='gold', th=0.0028, ends=0.008)
nameplate('CINDERHAIL', 0.0227, Y0 + 0.0098, 0.124, 0.0125, HW - 0.0004, side=1, frame='gold', th=0.0028, ends=0.008)
# coal bed
rng = np.random.default_rng(7)
box('bed', -HW + 0.006, HW - 0.006, F0 + 0.006, F1 - 0.006, Y0 + 0.007, WY + 0.013, 'coal', bevel=0.004)
for k in range(56):
    u = F0 + 0.010 + (F1 - F0 - 0.02) * rng.random(); x = (HW - 0.011) * (2 * rng.random() - 1); r = 0.0058 + 0.0036 * rng.random()
    sphere(f'c{k}', (x, u, WY + 0.014 + 0.008 * rng.random() - abs(x) * 0.12), r, ('coal', 'ember', 'ember')[k % 3], scale=(1, 0.85 + 0.4 * rng.random(), 0.75 + 0.3 * rng.random()), seg=7, rings=5)
for s in (-1, 1):       # coals heaped against the grates, so the fire shows at a glancing angle
    for k in range(46):
        u = F0 + 0.010 + (F1 - F0 - 0.02) * rng.random(); y = WY + (WH - 0.012) * rng.random() ** 1.15; r = 0.0044 + 0.0026 * rng.random()
        sphere(f'cw{s}{k}', (s * (HW - 0.0085), u, y), r, 'ember' if k % 5 < 2 else 'coal', scale=(0.8, 1, 0.85 + 0.3 * rng.random()), seg=7, rings=5)
box('backglow', -0.004, 0.004, F0 + 0.007, F1 - 0.007, WY, WY + WH - 0.006, 'ember', bevel=0.001)
# end plates, ridge, three little chimneys breathing sparks
for u, w in ((F0, 1.09), (F1, 1.09)):
    tube_prism(f'end{u}', [(a * w, (b - AX) * w + AX) for a, b in gab], u - 0.005, u + 0.005, 'gold:scroll', bevel=0.0018, seg=2, angle=30)
prism('ridge', [[F0 + 0.006, Y1 + 0.004], [F1 - 0.006, Y1 + 0.004], [F1 - 0.01, Y1 + 0.0105], [F0 + 0.01, Y1 + 0.0105]], 0.011, 'gold:scroll', bevel=0.0014)
for k in range(3):
    u = F0 + 0.040 + k * 0.034
    lathe(f'ch{k}', [(0.0042, Y1 + 0.009), (0.0076, Y1 + 0.009), (0.0082, Y1 + 0.0125), (0.0058, Y1 + 0.0145), (0.0056, Y1 + 0.021), (0.0078, Y1 + 0.0235), (0.0078, Y1 + 0.0265), (0.0044, Y1 + 0.0262), (0.0042, Y1 + 0.009)], 'iron', axis='y', at=(0, u, 0), seg=20)
    lathe(f'chg{k}', [(0, Y1 + 0.021), (0.0046, Y1 + 0.021)], 'coal', axis='y', at=(0, u, 0), seg=14)
    torus(f'chr{k}', (0, u, Y1 + 0.025), 0.0078, 0.0011, 'gold', axis='y', seg=22, rseg=6)
# ---------------------------------------------------------------- blunderbuss barrel
B0, B1 = 0.1, 0.375
prof = [(0.0205, B0), (0.0295, B0), (0.0295, 0.125), (0.0262, 0.133), (0.0246, 0.19), (0.0246, 0.25), (0.0268, 0.29), (0.0325, 0.325), (0.042, 0.354), (0.0535, B1 - 0.004), (0.0562, B1), (0.0562, B1 + 0.005), (0.0532, B1 + 0.0065),
        (0.0475, B1 + 0.001), (0.0385, 0.352), (0.0285, 0.323), (0.0215, 0.286), (0.0188, 0.25), (0.0188, B0)]
lathe('barrel', prof, 'iron:hammer*0.5', ax=AX, seg=56, angle=40)
lathe('fire', [(0, 0.262), (0.0189, 0.262)], 'coal', ax=AX, seg=24)
torus('lip', (0, B1 + 0.003, AX), 0.0560, 0.0030, 'gold', seg=60, rseg=10)
for u, r in ((0.128, 0.0302), (0.262, 0.0258), (0.318, 0.0318)):
    lathe(f'hp{u}', [(r - 0.004, u - 0.007), (r, u - 0.0065), (r + 0.0016, u - 0.003), (r + 0.0016 + (0.002 if u > 0.3 else 0), u + 0.003), (r + (0.003 if u > 0.3 else 0), u + 0.0065), (r - 0.004, u + 0.007)], 'gold:scroll', ax=AX, seg=48)
for k in range(12):      # flame-tongue petals licking up the bell
    a = TAU * k / 12; big = k % 2 == 0
    PP = [(0.334, 0.0352), (0.346, 0.0394), (0.358, 0.0448), (0.3685 if big else 0.360, 0.0508 if big else 0.0458)]
    P = catmull([(math.cos(a + 0.05 * j) * (r + 0.0006), u, AX + math.sin(a + 0.05 * j) * (r + 0.0006)) for j, (u, r) in enumerate(PP)], 5); n = len(P)
    sweep(f'fl{k}', P, [(0.0012, 0.0062 * math.sin(math.pi * min(1, 0.25 + 0.75 * i / (n - 1))) + 0.0003) for i in range(n)], 'gold', seg=8, up=(math.cos(a), 0, math.sin(a)))
# magazine tube the pump slides on
lathe('tube', [(0, 0.09), (0.0118, 0.09), (0.0118, 0.292), (0.0145, 0.294), (0.0145, 0.303), (0.009, 0.31), (0, 0.312)], 'gunmetal', ax=AX - 0.0405, seg=24)
prism('lug', [[0.288, AX - 0.030], [0.300, AX - 0.030], [0.300, AX - 0.018], [0.288, AX - 0.018]], 0.012, 'gold', bevel=0.0015)
# ---------------------------------------------------------------- pump (node): ribbed walnut with brass caps
PA = AX - 0.0405; sec = []
for i in range(28):
    a = TAU * i / 28; c, s = math.cos(a), math.sin(a); sec.append((math.copysign(abs(c) ** 0.85, c), math.copysign(abs(s) ** 0.85, s)))
U = [0.146, 0.152, 0.160, 0.21, 0.255, 0.263, 0.269]
pw = sweep('pumpW', [(0, u, PA) for u in U], [(0.0195, 0.0180), (0.0225, 0.0205), (0.0238, 0.0215), (0.0245, 0.0222), (0.0238, 0.0215), (0.0225, 0.0205), (0.0195, 0.0180)], 'walnut:wood', section=sec, angle=50); pump.append(pw)
for k in range(9):
    u = 0.166 + k * 0.0103
    pump.append(sweep(f'pr{k}', [(c * 0.0240, u, PA + s * 0.0217) for c, s in sec], 0.0016, 'walnut:wood', seg=6, closed=True, up=(0, 1, 0)))
for u in (0.1475, 0.2675):
    pump.append(sweep(f'pc{u}', [(0, u - 0.005, PA), (0, u - 0.003, PA), (0, u + 0.003, PA), (0, u + 0.005, PA)], [(0.0215, 0.0195), (0.0236, 0.0216), (0.0236, 0.0216), (0.0215, 0.0195)], 'brass:scroll', section=sec, angle=50))
# ---------------------------------------------------------------- grip, trigger, stock, hammer
old_grip('walnut:wood', cap='gold:scroll', cap2='crimson', top=(-0.054, 0.034), mid=(-0.062, -0.026), bot=(-0.09, -0.084), w=0.0175, d=0.022, medal=('gold', 'crimson'))
prism('neck', [[-0.082, 0.036], [-0.026, 0.036], ['q', -0.034, 0.026, -0.036, 0.013], [-0.083, 0.011]], 0.038, 'gold:scroll', bevel=0.003, seg=3)
trig, tp = trigger_group(0.002, 0.026)
prism('stock', [[-0.056, AX + 0.024], ['q', -0.10, AX + 0.022, -0.13, AX + 0.004], ['q', -0.17, AX - 0.012, -0.212, AX + 0.004], [-0.222, -0.034], ['q', -0.206, -0.046, -0.186, -0.038], ['q', -0.14, 0.006, -0.10, 0.018], [-0.056, 0.026]], 0.037, 'walnut:wood', bevel=0.0105, seg=4, angle=60)
prism('butt', [[-0.208, AX + 0.010], [-0.222, AX + 0.006], ['q', -0.216, 0.01, -0.234, -0.038], [-0.219, -0.043], ['q', -0.202, 0.01, -0.208, AX + 0.010]], 0.041, 'gold:scroll', bevel=0.003, seg=2)
for s in (-1, 1):       # flame inlay on the stock
    flank_wire(f'inl{s}', [scroll_curl(-0.150, 0.026, 0.015, 1.3, d=1, n=22, a0=0.2), scroll_curl(-0.178, 0.004, 0.011, 1.2, d=-1, n=18, a0=2.2), bez([(-0.112, 0.045), ('q', -0.13, 0.040, -0.140, 0.034)])], s * 0.0184, 0.0011, 'gold')
HP = (0, -0.062, AX + 0.030)
hammer.append(prism('hm', [[-0.072, AX + 0.022], [-0.056, AX + 0.022], ['q', -0.053, AX + 0.040, -0.064, AX + 0.050], ['q', -0.070, AX + 0.060, -0.088, AX + 0.063], ['q', -0.080, AX + 0.052, -0.076, AX + 0.044], ['q', -0.071, AX + 0.036, -0.072, AX + 0.022]], 0.010, 'gold', bevel=0.002, seg=2))
finish('cinder', {'pump': pump, 'hammer': hammer, 'trigger': trig}, {'pump': (0, 0.2, PA), 'hammer': HP, 'trigger': tp}, {'muzzle': (0, B1 + 0.01, AX), 'grate': (0, 0.022, WY + 0.024)}, OUT, ao_dist=0.022)
