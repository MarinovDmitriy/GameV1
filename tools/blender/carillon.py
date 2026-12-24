# CARILLON (slot 1, tier 3): duelling revolver of black iron and bone, gilded like a reliquary (v0.31: was brass). The drum is a ring of eight little bells, the long octagonal
# barrel is engraved and flares into a bell mouth, the hammer is a clapper. Nodes: body, cylinder (rotation.z), hammer, trigger, muzzle.
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('iron:hammer*0.4', 'gunmetal:scroll', 'gold', 'gold:scroll', 'goldText', 'ivory', 'silver', 'steel', 'gunmetal', 'lacquer', 'crimson', 'ember', 'edge', 'iron')
AX, LEN = 0.052, 0.40
cyl, hammer = [], []
# ---------------------------------------------------------------- frame: slender, open round the drum
fr = prism('frame', [[-0.066, 0.006], [0.058, 0.002], ['q', 0.074, 0.002, 0.076, 0.018], [0.076, AX + 0.016], ['q', 0.076, AX + 0.034, 0.06, AX + 0.0345], [-0.028, AX + 0.0345],
                     ['q', -0.046, AX + 0.035, -0.054, AX + 0.022], ['q', -0.062, AX + 0.004, -0.074, AX - 0.004], ['q', -0.082, 0.03, -0.074, 0.016], ['q', -0.072, 0.006, -0.066, 0.006]], 0.025, 'iron:hammer*0.4', bevel=0.0032, seg=3)
boolean(fr, join_cutters([cut_box(-0.03, 0.03, -0.0225, 0.0565, AX - 0.0335, AX + 0.0275), cut_box(-0.0038, 0.0038, -0.075, -0.036, AX - 0.006, AX + 0.05)]))
for s in (-1, 1):
    side_prism(f'plate{s}', [[-0.066, 0.012], [-0.029, 0.010], [-0.029, AX + 0.02], ['q', -0.04, AX + 0.024, -0.05, AX + 0.01], ['q', -0.06, AX - 0.004, -0.07, 0.03]], s * 0.0122, s * 0.0142, 'ivory', bevel=0.0009)
    wire(f'pe{s}', [(s * 0.0142, u, y) for u, y in bez([[-0.066, 0.012], [-0.029, 0.010], [-0.029, AX + 0.02], ['q', -0.04, AX + 0.024, -0.05, AX + 0.01], ['q', -0.06, AX - 0.004, -0.07, 0.03], [-0.066, 0.012]])], 0.0011, 'gold', res=1)
    for i, (u, y) in enumerate([(-0.036, 0.018), (-0.06, 0.022), (0.066, 0.012), (0.0665, AX + 0.022)]):
        screw(f'sc{s}{i}', (s * (0.0142 if u < 0 else 0.0125), u, y), 0.0025, 'steel', side=s)
    flank_wire(f'cv{s}', [scroll_curl(-0.047, 0.034, 0.0085, 1.25, d=s, n=18, a0=0.4)], s * 0.0146, 0.0008, 'gold')
    wire(f'win{s}', [(s * 0.0126, -0.0238, AX - 0.034), (s * 0.0126, 0.0575, AX - 0.034), (s * 0.0126, 0.0575, AX + 0.028), (s * 0.0126, -0.0238, AX + 0.028), (s * 0.0126, -0.0238, AX - 0.034)], 0.0011, 'gold', res=1)
# ---------------------------------------------------------------- barrel: engraved octagon, stepped rings, bell mouth
def octo(r):
    return [(math.cos(TAU * (i + 0.5) / 8) * r, math.sin(TAU * (i + 0.5) / 8) * r) for i in range(8)]
tube_prism('barA', octo(0.0205), 0.072, 0.20, 'iron:hammer*0.4', ax=AX, bevel=0.0009, seg=1, angle=30)
tube_prism('barB', octo(0.0172), 0.20, LEN - 0.02, 'gunmetal:scroll', ax=AX, bevel=0.0009, seg=1, angle=30)
for u, r in ((0.079, 0.0228), (0.2, 0.0222), (0.292, 0.0196)):
    lathe(f'ring{u}', [(r - 0.005, u - 0.0075), (r - 0.0012, u - 0.007), (r - 0.0016, u - 0.0042), (r + 0.0012, u - 0.003), (r + 0.0016, u), (r + 0.0012, u + 0.003), (r - 0.0016, u + 0.0042), (r - 0.0012, u + 0.007), (r - 0.005, u + 0.0075)], 'gold', ax=AX, seg=40)
lathe('mouth', [(0.0125, LEN - 0.05), (0.0185, LEN - 0.045), (0.0168, LEN - 0.039), (0.0172, LEN - 0.03), (0.0195, LEN - 0.017), (0.0245, LEN - 0.005), (0.0305, LEN + 0.0015), (0.0312, LEN + 0.004), (0.029, LEN + 0.0052),
                (0.0225, LEN - 0.001), (0.0165, LEN - 0.013), (0.0105, LEN - 0.026), (0.0092, LEN - 0.05)], 'gold', ax=AX, seg=48, angle=55)
for k in range(14):        # the bell mouth has milk teeth: they lean in over the bore
    a = TAU * (k + 0.5) / 14; ln = 0.0085 if k % 2 else 0.0115; w = 0.0021
    q = [(math.cos(a) * r, u, AX + math.sin(a) * r) for r, u in ((0.0282, LEN + 0.0015), (0.0262, LEN + 0.0062), (0.0245 - ln * 0.35, LEN + 0.0092), (0.0268 - ln, LEN + 0.0085))]
    sweep(f'tooth{k}', q, [w * 1.15, w, w * 0.62, 0.0002], 'ivory', seg=7)
for u, r in ((LEN - 0.0085, 0.0232), (LEN - 0.013, 0.0213)):
    torus(f'mr{u}', (0, u, AX), r, 0.0009, 'iron:hammer*0.4', seg=44, rseg=6)
lathe('bore', [(0.0105, LEN - 0.03), (0.0088, LEN - 0.034), (0, LEN - 0.036)], 'ember', ax=AX, seg=24)
for s in (-1, 1):
    nameplate('CARILLON', 0.139, AX, 0.082, 0.0122, 0.0189, side=s, field='lacquer', th=0.0022, ends=0.009, fit=0.88)
    for k in range(4):      # quatrefoils along the slim part, black enamel in gold rims
        cu = 0.222 + 0.0165 * k
        side_prism(f'qf{s}{k}', quatrefoil(cu, AX, 0.0062, seg=24), s * 0.0157, s * 0.0168, 'gold', bevel=0.0004)
        side_prism(f'qe{s}{k}', quatrefoil(cu, AX, 0.0042, seg=20), s * 0.0165, s * 0.0171, 'crimson', bevel=0.0)
# top rib, sights, ejector rod dressed as a bell rope pull
prism('rib', [[0.07, AX + 0.0175], [0.345, AX + 0.0145], [0.345, AX + 0.0185], ['q', 0.2, AX + 0.0245, 0.07, AX + 0.0275]], 0.0075, 'gunmetal:scroll', bevel=0.0009)
prism('fs', [[0.318, AX + 0.018], [0.342, AX + 0.018], [0.340, AX + 0.030], ['q', 0.330, AX + 0.029, 0.318, AX + 0.020]], 0.0036, 'gold', bevel=0.0007); sphere('fsd', (0, 0.3405, AX + 0.0275), 0.0024, 'ivory', seg=12, rings=8)
lathe('rod', [(0, 0.07), (0.005, 0.07), (0.005, 0.19), (0.0068, 0.193), (0.0068, 0.197), (0.0046, 0.2), (0.0046, 0.206), (0.0074, 0.212), (0.006, 0.221), (0.0026, 0.226), (0, 0.227)], 'steel', ax=AX - 0.028, seg=20)
for u in (0.092, 0.17):
    box(f'rl{u}', -0.0042, 0.0042, u - 0.004, u + 0.004, AX - 0.028, AX - 0.016, 'gold', bevel=0.001)
# ---------------------------------------------------------------- drum: eight bells between two rosettes on a fluted core
cyl.append(lathe('core', [(0, -0.021), (0.0135, -0.021), (0.0135, -0.016), (0.0085, -0.014), (0.0085, 0.048), (0.013, 0.05), (0.013, 0.054), (0, 0.055)], 'gunmetal', ax=AX, seg=28))
back = lathe('back', [(0, -0.0215), (0.0292, -0.0215), (0.0305, -0.0205), (0.0305, -0.0165), (0.0292, -0.0155), (0, -0.0155)], 'gunmetal:scroll', ax=AX, seg=48); cyl.append(back)
cyl.append(torus('backR', (0, -0.0185, AX), 0.0306, 0.0011, 'gold', seg=48, rseg=6))
for k in range(8):
    a = TAU * (k + 0.5) / 8; c, s = math.cos(a) * 0.0222, math.sin(a) * 0.0222
    M = Matrix.Translation((c, 0, AX + s))
    bell = lathe(f'bell{k}', [(0, -0.015), (0.0018, -0.015), (0.0018, -0.0085), (0.0034, -0.0068), (0.0046, -0.0035), (0.005, 0.002), (0.0051, 0.012), (0.0057, 0.022), (0.007, 0.0315), (0.0087, 0.0385), (0.0089, 0.041), (0.0082, 0.0425), (0.0066, 0.0395), (0.0046, 0.028), (0.0036, 0.004), (0, 0.002)], 'gold' if k % 2 else 'silver', seg=26, angle=50)
    xf(bell, M); cyl.append(bell)
    for u, r in ((-0.0035, 0.0048), (0.0205, 0.0057), (0.0235, 0.006), (0.0355, 0.0082)):
        o = torus(f'br{k}{u}', (0, u, 0), r, 0.0006, 'iron:hammer*0.4', seg=24, rseg=5); xf(o, M); cyl.append(o)
    cl = lathe(f'clap{k}', [(0, 0.02), (0.0011, 0.02), (0.0011, 0.036), (0.003, 0.039), (0.0034, 0.0425), (0.0024, 0.0455), (0, 0.0465)], 'gunmetal', seg=12, angle=60); xf(cl, M); cyl.append(cl)
    # spider arm carrying the bell's lip
    b = TAU * k / 8
    o = sweep(f'arm{k}', [(math.cos(b) * 0.010, 0.049, AX + math.sin(b) * 0.010), (math.cos(b) * 0.021, 0.0485, AX + math.sin(b) * 0.021), (math.cos(b) * 0.0285, 0.047, AX + math.sin(b) * 0.0285)], [(0.0013, 0.0022), (0.0012, 0.002), (0.0012, 0.0016)], 'iron:hammer*0.4', seg=8, up=(0, 1, 0)); cyl.append(o)
cyl.append(torus('frontR', (0, 0.0475, AX), 0.0296, 0.0015, 'gold', seg=48, rseg=8))
# ---------------------------------------------------------------- hammer: a bell clapper on a swan neck
P = catmull([(0, -0.046, AX + 0.008), (0, -0.05, AX + 0.022), (0, -0.062, AX + 0.034), (0, -0.074, AX + 0.036)], 6); n = len(P)
hammer.append(sweep('hneck', P, [(0.0034, 0.0062 * (1 - 0.45 * i / (n - 1))) for i in range(n)], 'steel', seg=12))
hb = lathe('hball', [(0, -0.009), (0.0035, -0.008), (0.007, -0.0025), (0.0074, 0.001), (0.0055, 0.006), (0.0028, 0.0085), (0.0024, 0.012), (0, 0.0125)], 'gold', axis='u', seg=22); xf(hb, Matrix.Translation(P[-1]) @ Matrix.Rotation(math.pi - 0.35, 4, 'X')); hammer.append(hb)
hammer.append(prism('hface', [[-0.05, AX + 0.014], [-0.038, AX + 0.017], [-0.038, AX + 0.026], ['q', -0.046, AX + 0.030, -0.054, AX + 0.024]], 0.0066, 'steel', bevel=0.0012))
# ---------------------------------------------------------------- ivory grip, trigger
Pg, Rg = old_grip('ivory', cap='gold:scroll', cap2='crimson', top=(-0.05, 0.036), mid=(-0.058, -0.022), bot=(-0.088, -0.076), w=0.0158, d=0.0205, medal=('gold', 'crimson'))
prism('neck', [[-0.074, 0.036], [-0.026, 0.036], ['q', -0.031, 0.026, -0.032, 0.014], [-0.077, 0.012]], 0.0335, 'gunmetal:scroll', bevel=0.003, seg=3)
trig, tp = trigger_group(0.004, 0.012, 'gold', 'gold')
# a tiny bell hangs from the pommel ring
bx = Vector(Pg[-1]) + Vector((0, -0.012, -0.036)); torus('lan', tuple(bx), 0.0048, 0.0012, 'gold', axis='x', seg=18, rseg=6)
o = lathe('charm', [(0, 0), (0.0024, 0), (0.0052, -0.004), (0.0056, -0.011), (0.0082, -0.0165), (0.0076, -0.0178), (0, -0.014)], 'gold', axis='y', seg=22); xf(o, Matrix.Translation(bx + Vector((0, 0, -0.0045))))
finish('carillon', {'cylinder': cyl, 'hammer': hammer, 'trigger': trig}, {'cylinder': (0, 0, AX), 'hammer': (0, -0.045, AX + 0.006), 'trigger': tp}, {'muzzle': (0, LEN + 0.006, AX)}, OUT, ao_dist=0.018)
