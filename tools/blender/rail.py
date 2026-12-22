# LONGINUS (slot 3, tier 3 "rail"): a relic rifle built round a holy lance. Slender black-lacquer casket, the silver
# lance lying open in a cage of golden haloes, its head framed by two lancet prongs (the muzzle).
# Nodes: body, spear (draws back with the charge, thrusts on the shot), ring0..5 (haloes, light up in order),
# trigger, muzzle (empty).
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('lacquer', 'gold', 'gold:scroll', 'goldText', 'silver', 'steel', 'crimson', 'cloth:twist', 'ivory', 'ember', 'holy', 'gunmetal', 'edge', 'grip')
AX = 0.058
spear, rings = [], []

# ---------------------------------------------------------------- receiver: a slim reliquary casket
rec = prism('receiver', [[-0.13, 0.03], [-0.02, 0.024], [0.12, 0.024], ['q', 0.15, 0.026, 0.165, 0.044], [0.165, AX + 0.012], ['q', 0.15, AX + 0.03, 0.11, AX + 0.032],
                         [-0.09, AX + 0.032], ['q', -0.13, AX + 0.03, -0.14, 0.066], [-0.14, 0.044]], 0.034, 'lacquer', bevel=0.004, seg=3)
boolean(rec, cut_cyl((0, 0.14, AX), 0.0125, 0.08, 'u', 24))
for s in (-1, 1):
    nameplate('LONGINUS', 0.012, AX - 0.002, 0.168, 0.027, 0.017, side=s)
    for y0, y1 in ((0.0275, 0.0265), (AX + 0.0275, AX + 0.0275)):
        wire(f'fil{s}{y0:.3f}', [(s * 0.0172, -0.12, y0), (s * 0.0172, -0.02, y1), (s * 0.0172, 0.135, y1)], 0.0011, 'gold', res=1)
# roof ridge: crocketed gothic cresting with an ivory inlay
prism('ridge', [[-0.1, AX + 0.03], [0.14, AX + 0.03], [0.12, AX + 0.038], [-0.085, AX + 0.038]], 0.016, 'gold:scroll', bevel=0.0012)
prism('ridgeIv', [[-0.082, AX + 0.036], [0.116, AX + 0.036], [0.112, AX + 0.0405], [-0.078, AX + 0.0405]], 0.0075, 'ivory', bevel=0.0012)
for i in range(9):
    lathe(f'crock{i}', [(0, 0), (0.0032, 0), (0.0022, 0.0025), (0.0034, 0.0048), (0.0012, 0.0075), (0, 0.0105)], 'gold', axis='y', at=(0, -0.066 + i * 0.022, AX + 0.0395), seg=8, angle=50)
# breech collar where the lance enters
lathe('collar', [(0.0128, 0.15), (0.0205, 0.15), (0.0235, 0.156), (0.0235, 0.164), (0.0205, 0.17), (0.0225, 0.176), (0.019, 0.184), (0.0128, 0.184), (0.0128, 0.15)], 'gold:scroll', ax=AX, seg=36)
torus('collarRed', (0, 0.17, AX), 0.0207, 0.0022, 'crimson', seg=36, rseg=8)

# ---------------------------------------------------------------- open cage: two long rails
for sgn, y in ((1, AX + 0.0265), (-1, AX - 0.0265)):
    prism(f'rail{sgn}', [[0.12, y - 0.0045], [0.56, y - 0.003], [0.59, y], [0.56, y + 0.003], [0.12, y + 0.0045]], 0.0105, 'lacquer', bevel=0.0018, seg=2)
    for s in (-1, 1):
        wire(f'railG{sgn}{s}', [(s * 0.0056, 0.17, y), (s * 0.0056, 0.555, y)], 0.001, 'gold', res=1)
# fore-end for the support hand: lacquer keel, hand-filling
prism('fore', [[0.12, AX - 0.024], [0.33, AX - 0.026], ['q', 0.335, AX - 0.034, 0.31, AX - 0.043], [0.16, AX - 0.052], ['q', 0.12, AX - 0.053, 0.115, AX - 0.036]], 0.032, 'lacquer', bevel=0.0075, seg=4, angle=60)
for u in (0.135, 0.318):
    prism(f'foreBand{u}', [[u - 0.005, AX - 0.021], [u + 0.005, AX - 0.021], [u + 0.005, AX - 0.052 + (u - 0.135) * 0.04], [u - 0.005, AX - 0.053 + (u - 0.135) * 0.04]], 0.0345, 'gold:scroll', bevel=0.0016, seg=2)
for s in (-1, 1):
    for i, l in enumerate(vine(0.155, 0.3, AX - 0.037, 0.003, 2.0, 0.0045, n=36)):
        wire(f'fv{s}{i}', [(s * 0.0161, u, y) for u, y in l], 0.0007, 'gold', res=0)

# ---------------------------------------------------------------- haloes: six rings, each a node
NR, U0R, DU = 6, 0.212, 0.068
for i in range(NR):
    u = U0R + i * DU
    R = 0.0315 - 0.0010 * i
    ps = [torus(f'r{i}a', (0, u - 0.0042, AX), R, 0.0024, 'gold', seg=40, rseg=8), torus(f'r{i}b', (0, u + 0.0042, AX), R, 0.0024, 'gold', seg=40, rseg=8),
          torus(f'r{i}l', (0, u, AX), R + 0.0006, 0.0021, 'holy', seg=40, rseg=8, ry=0.0034)]
    for k in range(8):       # flame cusps, a star halo
        a = TAU * (k + 0.5) / 8
        big = k % 2 == 0
        o = leaf(f'r{i}s{k}', [(0, 0.0036, 0.0022), (0.004, 0.0048, 0.0022), (0.009 if big else 0.006, 0.0022, 0.0014), (0.0165 if big else 0.0095, 0, 0)], 'gold')
        d = Vector((math.cos(a), 0, math.sin(a))); t = Vector((-math.sin(a), 0, math.cos(a)))
        M = Matrix(((0, d.x, t.x), (1, 0, 0), (0, d.z, t.z))).to_4x4()   # x->u, u->radial, y->tangent
        xf(o, Matrix.Translation(Vector((0, u, AX)) + d * (R + 0.0012)) @ M)
        ps.append(o)
    ps.append(torus(f'r{i}g', (0, u, AX), 0.0112, 0.0014, 'gold', seg=20, rseg=6, ry=0.003))
    for k in range(4):
        a = TAU * k / 4 + math.pi / 4
        ps.append(wire(f'r{i}w{k}', [(math.cos(a) * 0.0115, u, AX + math.sin(a) * 0.0115), (math.cos(a) * (R - 0.001), u, AX + math.sin(a) * (R - 0.001))], 0.0013, 'gold', res=1))
    rings.append(ps)

# ---------------------------------------------------------------- the lance (node)
sp = spear.append
sp(lathe('shaft', [(0, 0.1), (0.0072, 0.1), (0.0072, 0.60), (0, 0.60)], 'silver', ax=AX, seg=20))
for k in range(5):   # cord bindings between the haloes
    u0 = 0.229 + k * 0.068
    sp(lathe(f'cord{k}', [(0.0072, u0), (0.0089, u0 + 0.002), (0.0089, u0 + 0.032), (0.0072, u0 + 0.034)], 'cloth:twist', ax=AX, seg=18))
    for uu in (u0 - 0.001, u0 + 0.035):
        sp(torus(f'cordG{k}{uu:.3f}', (0, uu, AX), 0.0076, 0.0016, 'gold', seg=18, rseg=6))
sp(lathe('socket', [(0.0072, 0.585), (0.0125, 0.588), (0.014, 0.594), (0.0125, 0.6), (0.0095, 0.606), (0.0085, 0.63), (0.0062, 0.65), (0, 0.65)], 'gold:scroll', ax=AX, seg=28))
for s in (-1, 1):
    sp(prism(f'lug{s}', [[0.606, AX + s * 0.006], [0.622, AX + s * 0.008], ['q', 0.632, AX + s * 0.022, 0.652, AX + s * 0.026], ['q', 0.63, AX + s * 0.028, 0.614, AX + s * 0.016]], 0.0045, 'gold', bevel=0.0009, seg=2))
# the head: long leaf, split blade bound by a gold sleeve, the holy nail glowing in the slit
head = leaf('head', [(0.63, 0.008, 0.0045), (0.65, 0.0105, 0.0046), (0.675, 0.0172, 0.0044), (0.70, 0.0195, 0.0042), (0.73, 0.018, 0.004), (0.77, 0.0145, 0.0036), (0.81, 0.0098, 0.003), (0.84, 0.0052, 0.0022), (0.862, 0, 0)],
            'silver', y0=AX, edge_mat='edge')
boolean(head, cut_prism([[0.668, AX - 0.0024], [0.79, AX - 0.0016], [0.80, AX], [0.79, AX + 0.0016], [0.668, AX + 0.0024]], -0.02, 0.02))
sp(head)
sp(sweep('nail', [(0, 0.664, AX), (0, 0.70, AX), (0, 0.76, AX), (0, 0.794, AX)], [0.0016, 0.0017, 0.0015, 0.0006], 'holy', seg=8))
sp(prism('sleeve', [[0.706, AX - 0.0212], [0.742, AX - 0.0192], [0.742, AX + 0.0192], [0.706, AX + 0.0212]], 0.0118, 'gold:scroll', bevel=0.0028, seg=3))
for u, h in ((0.708, 0.0222), (0.740, 0.0202)):
    sp(prism(f'slb{u}', [[u - 0.0018, AX - h], [u + 0.0018, AX - h], [u + 0.0018, AX + h], [u - 0.0018, AX + h]], 0.0135, 'gold', bevel=0.0012))
for s in (-1, 1):
    sp(box(f'crossV{s}', min(s * 0.0056, s * 0.0068), max(s * 0.0056, s * 0.0068), 0.7225, 0.7255, AX - 0.011, AX + 0.011, 'crimson', bevel=0.0004))
    sp(box(f'crossH{s}', min(s * 0.0056, s * 0.0068), max(s * 0.0056, s * 0.0068), 0.715, 0.734, AX + 0.0015, AX + 0.0045, 'crimson', bevel=0.0004))

# ---------------------------------------------------------------- muzzle: two lancet prongs that frame the lance head
lathe('mzCollar', [(0.0245, 0.574), (0.029, 0.576), (0.031, 0.584), (0.029, 0.592), (0.0245, 0.594), (0.0245, 0.574)], 'gold:scroll', ax=AX, seg=36)
for sgn in (-1, 1):
    pts = catmull([(0, 0.575, AX + sgn * 0.027), (0, 0.61, AX + sgn * 0.034), (0, 0.66, AX + sgn * 0.044), (0, 0.72, AX + sgn * 0.043), (0, 0.775, AX + sgn * 0.031), (0, 0.815, AX + sgn * 0.0185)], 6)
    n = len(pts)
    sweep(f'prong{sgn}', pts, [(0.0058 * (1 - 0.55 * i / (n - 1)), 0.0062 * (1 - 0.7 * i / (n - 1))) for i in range(n)], 'lacquer', seg=10, angle=50)
    inner = [(0, p[1], AX + (p[2] - AX) * 0.985 - sgn * 0.0048 * (1 - 0.6 * i / (n - 1))) for i, p in enumerate(pts)]
    sweep(f'prongG{sgn}', inner, [0.0019 * (1 - 0.4 * i / (n - 1)) for i in range(n)], 'gold', seg=8)
    tip = leaf(f'prongT{sgn}', [(0, 0.0036, 0.0036), (0.006, 0.0046, 0.0036), (0.022, 0, 0)], 'gold')
    d = Vector(pts[-1]) - Vector(pts[-3]); xf(tip, Matrix.Translation(pts[-1]) @ Matrix.Rotation(math.atan2(d.z, d.y), 4, 'X'))
    for i in (4, 10, 16):    # thorn cusps on the outside
        p = Vector(pts[i]); q = Vector(pts[i + 1]) - p; a = math.atan2(q.z, q.y)
        o = leaf(f'cusp{sgn}{i}', [(0, 0.004, 0.0026), (0.005, 0.0038, 0.002), (0.014, 0, 0)], 'gold')
        xf(o, Matrix.Translation(p + Vector((0, 0, sgn * 0.0035))) @ Matrix.Rotation(a + sgn * 1.25, 4, 'X'))
    for s in (-1, 1):        # tracery bracing the prong to the collar
        wire(f'trac{sgn}{s}', catmull([(s * 0.004, 0.585, AX + sgn * 0.031), (s * 0.0095, 0.61, AX + sgn * 0.026), (s * 0.006, 0.64, AX + sgn * 0.0365)], 5), 0.0012, 'gold', res=1)

# ---------------------------------------------------------------- grip, trigger, skeleton stock
old_grip('grip', wind='gold', medal=('gold', 'ivory'))
prism('gripNeck', [[-0.07, 0.036], [-0.02, 0.036], ['q', -0.026, 0.026, -0.027, 0.012], [-0.071, 0.01]], 0.0365, 'gold:scroll', bevel=0.003, seg=3)
trig, tp = trigger_group(0.006, 0.026)
# stock: a pair of lacquered scrolls, like the arms of a church lectern
for sg, pts, w in ((1, [(0, -0.128, AX + 0.012), (0, -0.165, AX + 0.016), (0, -0.205, AX + 0.006), (0, -0.226, AX - 0.018)], 0.0105),
                   (-1, [(0, -0.128, 0.040), (0, -0.152, 0.026), (0, -0.178, -0.004), (0, -0.206, -0.026), (0, -0.232, -0.022)], 0.0095)):
    P = catmull(pts, 7); n = len(P)
    sweep(f'stk{sg}', P, [(0.0125 - 0.002 * i / (n - 1), w) for i in range(n)], 'lacquer', seg=18, angle=60)
P = catmull([(0, -0.1605, AX + 0.004), (0, -0.172, AX - 0.012), (0, -0.188, AX - 0.016), (0, -0.194, AX - 0.003), (0, -0.184, AX + 0.002), (0, -0.180, AX - 0.006)], 6); n = len(P)
sweep('stkCurl', P, [(0.0042 * (1 - 0.6 * i / (n - 1)), 0.0032 * (1 - 0.6 * i / (n - 1))) for i in range(n)], 'gold', seg=10)
P = catmull([(0, -0.168, 0.008), (0, -0.182, 0.018), (0, -0.194, 0.010), (0, -0.188, 0.0), (0, -0.182, 0.005)], 6); n = len(P)
sweep('stkCurl2', P, [(0.004 * (1 - 0.6 * i / (n - 1)), 0.003 * (1 - 0.6 * i / (n - 1))) for i in range(n)], 'gold', seg=10)
prism('butt', [[-0.221, AX + 0.02], [-0.234, AX + 0.016], ['q', -0.227, 0.018, -0.243, -0.034], [-0.231, -0.038], ['q', -0.214, 0.018, -0.221, AX + 0.02]], 0.031, 'gold:scroll', bevel=0.0032, seg=3)
lathe('stkBand', [(0.0, -0.142), (0.0178, -0.142), (0.0205, -0.137), (0.0205, -0.129), (0.0178, -0.124), (0, -0.124)], 'gold:scroll', ax=0, seg=36)
PARTS[-1]['ob'].data.transform(Matrix.Translation((0, 0, 0.0535)) @ Matrix.Diagonal((0.98, 1, 1.42, 1)))

flare(AX, 0.60, 0.665, 1.6)
nodes = {'spear': spear, 'trigger': trig}; piv = {'spear': (0, 0.4, AX), 'trigger': tp}
for i, r in enumerate(rings):
    nodes[f'ring{i}'] = r; piv[f'ring{i}'] = (0, U0R + i * DU, AX)
finish('rail', nodes, piv, {'muzzle': (0, 0.865, AX)}, OUT)
