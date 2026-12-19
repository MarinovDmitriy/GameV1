# VICTORIA (slot 3, tier 4 rifle): black lacquer, engraved gold, crimson accents.
# Run: <blender-python> tools/blender/victoria.py [outdir]
# Nodes: body (static), bolt (charging handle, slides +z), trigger, mag, muzzle (empty), eject (empty).
# Dimensions match buildVictoria() in src/combat/viewmodels.js so the hold pose and muzzle stay put.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa
import lib

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
reset()

# palette (linear-ish base colours; three.js upgrades these by name)
material('lacquer', (0.012, 0.010, 0.014), 0.2, 0.2)
material('lacquerS', (0.012, 0.010, 0.014), 0.2, 0.2, export='lacquer')          # stock
material('gold', (1.0, 0.70, 0.30), 1.0, 0.15)
material('goldEng', (1.0, 0.70, 0.30), 1.0, 0.2, bump='scroll', export='gold')
material('crimson', (0.32, 0.01, 0.03), 0.3, 0.2)
material('steel', (0.55, 0.56, 0.6), 1.0, 0.14)
material('grip', (0.08, 0.012, 0.018), 0.1, 0.45, bump='knurl')
material('goldText', (1.0, 0.75, 0.38), 1.0, 0.3)
material('ember', (0.04, 0.005, 0.006), 0.0, 0.6)
material('glass', (0.25, 0.01, 0.03), 0.0, 0.05)


def S(u, y):   # stock compression behind u = -0.1 (keeps the near-camera part compact)
    return (u if u >= -0.1 else -0.1 + (u + 0.1) * 0.45, y)


def Sx(x, u, y):
    u2, _ = S(u, y)
    return (x, u2, y)


def catmull(pts, n=6):
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (Vector(P[j]) for j in (i - 1, i, i + 1, i + 2))
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)))
    out.append(tuple(pts[-1]))
    return out


AX, RW = 0.062, 0.044
XL = -RW / 2                       # left (camera-facing) flank of the receiver
bolt_parts, trig_parts, mag_parts = [], [], []

# ---------------------------------------------------------------- receiver
rec = prism('receiver', [[-0.122, 0.026], [0.11, 0.026], ['q', 0.13, 0.026, 0.152, 0.04], [0.152, 0.088], ['q', 0.152, 0.098, 0.138, 0.098],
                         [-0.1, 0.098], ['q', -0.122, 0.098, -0.124, 0.08]], RW, 'lacquer', bevel=0.0035, seg=3)
cuts = [
    cut_box(XL - 0.01, XL + 0.006, -0.118, -0.076, 0.0765, 0.0835),          # charging-handle slot
    cut_box(XL - 0.01, XL + 0.0016, -0.108, 0.146, 0.0315, 0.0365),          # ember rune channel
    cut_box(-XL - 0.004, -XL + 0.01, 0.02, 0.085, 0.058, 0.08),              # ejection port (right)
]
for u in (-0.115, 0.145):                                                      # vertical panel grooves
    cuts.append(cut_box(XL - 0.01, XL + 0.0008, u - 0.0008, u + 0.0008, 0.04, 0.09))
boolean(rec, join_cutters(cuts))
box('runeEmber', XL + 0.0006, XL + 0.0014, -0.107, 0.145, 0.032, 0.036, 'ember', bevel=0.0003)
# receiver top spine: raised gold-edged lacquer strip under the rail
prism('spine', [[-0.11, 0.096], [0.14, 0.096], [0.14, 0.101], [-0.11, 0.101]], 0.03, 'lacquer', bevel=0.0012)
# lower receiver / magwell (engraved gold)
lower = prism('lower', [[-0.09, 0.032], [0.09, 0.032], ['q', 0.084, 0.012, 0.07, 0.006], [-0.06, 0.0], ['q', -0.084, 0.004, -0.09, 0.02]], RW - 0.006, 'goldEng', bevel=0.0025, seg=3)
prism('magwell', [[0.024, 0.012], [0.084, 0.012], [0.084, -0.004], ['q', 0.084, -0.008, 0.08, -0.008], [0.028, -0.006], ['q', 0.024, -0.006, 0.024, 0.0]], 0.036, 'gold', bevel=0.0018)
for i, (u, y) in enumerate([(-0.075, 0.017), (-0.035, 0.012), (0.01, 0.012), (0.05, 0.02)]):
    screw(f'lscrew{i}', (-(RW - 0.006) / 2, u, y), 0.0028, 'gold')

# ---------------------------------------------------------------- VICTORIA name plate
PU, PY, L, H = 0.035, 0.0615, 0.18, 0.033
XF0, XF1 = XL + 0.0006, XL - 0.0034      # plate back (embedded) / plate face
outer = [[PU - L / 2 - 0.004, PY - H / 2 - 0.005], [PU + L / 2 + 0.004, PY - H / 2 - 0.005], ['q', PU + L / 2 + 0.013, PY - H / 2 - 0.002, PU + L / 2 + 0.017, PY],
         ['q', PU + L / 2 + 0.013, PY + H / 2 + 0.002, PU + L / 2 + 0.004, PY + H / 2 + 0.005], [PU - L / 2 - 0.004, PY + H / 2 + 0.005],
         ['q', PU - L / 2 - 0.013, PY + H / 2 + 0.002, PU - L / 2 - 0.017, PY], ['q', PU - L / 2 - 0.013, PY - H / 2 - 0.002, PU - L / 2 - 0.004, PY - H / 2 - 0.005]]
frame = side_prism('plate', outer, XF0, XF1, 'gold', bevel=0.0009, seg=3)
c = 0.004
pocket = [[PU - L / 2 + c, PY - H / 2], [PU + L / 2 - c, PY - H / 2], [PU + L / 2, PY - H / 2 + c], [PU + L / 2, PY + H / 2 - c],
          [PU + L / 2 - c, PY + H / 2], [PU - L / 2 + c, PY + H / 2], [PU - L / 2, PY + H / 2 - c], [PU - L / 2, PY - H / 2 + c]]
boolean(frame, cut_prism(pocket, XL + 0.003, XL - 0.01))
# recess floor: blackened with a faint ember (three.js pulses it), letters stand in polished gold
FLOOR = XL - 0.0004
side_prism('field', pocket, XL + 0.001, FLOOR, 'ember', bevel=0.0)
text('VICTORIA', 'VICTORIA', 'goldText', (FLOOR, PU, PY - 0.0004), 0.021, L * 0.86, side=-1, depth=0.0025, bevel=0.0004)
# bead rivets along the frame, rosettes on the pointed ends
for i in range(13):
    u = PU - L / 2 + 0.006 + i * (L - 0.012) / 12
    for y in (PY - H / 2 - 0.0026, PY + H / 2 + 0.0026):
        rivet(f'bead{i}_{y:.3f}', (XF1, u, y), 0.0011, 'gold', seg=6)
for su in (-1, 1):
    rose(f'rose{su}', (XF1, PU + su * (L / 2 + 0.0075), PY), 0.0065, 'gold')

# ---------------------------------------------------------------- charging handle (bolt node)
BH = (XL, -0.082, 0.08)
bolt_parts.append(lathe('boltStem', [(0, 0.004), (0.0026, 0.004), (0.0026, -0.012), (0, -0.012)], 'gold', axis='x', at=BH, seg=12, bevel=0.0004))
bolt_parts.append(lathe('boltKnob', [(0, -0.011), (0.0035, -0.011), (0.0062, -0.014), (0.0068, -0.018), (0.0062, -0.022), (0.0045, -0.0245), (0, -0.0255)],
                        'gold', axis='x', at=BH, seg=20))
bolt_parts.append(lathe('boltRing', [(0.0069, -0.0165), (0.0074, -0.0172), (0.0074, -0.0188), (0.0069, -0.0195)], 'crimson', axis='x', at=BH, seg=20))

# ---------------------------------------------------------------- fluted shroud with gothic lancet plates
NF = 10
outline = []
for i in range(160):
    a = 2 * math.pi * i / 160
    g = max(0.0, math.cos(NF * (a - math.pi / NF))) ** 4
    r = 0.027 - 0.0032 * g
    outline.append((math.cos(a) * r, math.sin(a) * r))
tube_prism('shroud', outline, 0.15, 0.43, 'lacquer', ax=AX, bevel=0.0012, angle=50)
for i in range(NF):
    if i % 2:
        continue
    a = 2 * math.pi * (i + 0.5) / NF + math.pi / NF - math.pi / NF
    a = 2 * math.pi * i / NF + math.pi / NF
    r = 0.0243
    wire(f'inlay{i}', [(math.cos(a) * r, 0.165, AX + math.sin(a) * r), (math.cos(a) * r, 0.415, AX + math.sin(a) * r)], 0.0013, 'crimson')
for u in (0.152, 0.29, 0.428):
    lathe(f'band{u}', [(0.025, u - 0.012), (0.0292, u - 0.0105), (0.0292, u - 0.0065), (0.0308, u - 0.0045), (0.0308, u + 0.0045),
                       (0.0292, u + 0.0065), (0.0292, u + 0.0105), (0.025, u + 0.012)], 'goldEng', ax=AX, seg=40)
    for k in range(8):   # bead ring on the band crest
        a = 2 * math.pi * (k + 0.5) / 8
        sphere(f'bb{u}_{k}', (math.cos(a) * 0.031, u, AX + math.sin(a) * 0.031), 0.0011, 'gold', seg=6, rings=4)
XP0, XP1 = -0.0258, -0.0292
for j, (u0, u1) in enumerate([(0.168, 0.274), (0.306, 0.412)]):
    pl = side_prism(f'lancetPlate{j}', [[u0, AX - 0.013], [u1, AX - 0.013], [u1, AX + 0.009], ['q', (u0 + u1) / 2 + 0.03, AX + 0.016, (u0 + u1) / 2, AX + 0.0165],
                                         ['q', (u0 + u1) / 2 - 0.03, AX + 0.016, u0, AX + 0.009]], XP0, XP1, 'goldEng', bevel=0.0007, seg=1)
    wins = []
    for k in range(4):
        cu = u0 + (u1 - u0) * (k + 0.5) / 4
        wins.append(cut_prism(lancet(cu, AX - 0.009, 0.011, 0.0175), XP0 + 0.003, XP1 - 0.003))
    boolean(pl, join_cutters(wins))
    box(f'lancetEmber{j}', XP0 + 0.0012, XP0 + 0.0002, u0 + 0.003, u1 - 0.003, AX - 0.011, AX + 0.01, 'ember', bevel=0)
    for (uu, yy) in ((u0 + 0.004, AX - 0.0095), (u1 - 0.004, AX - 0.0095), (u0 + 0.004, AX + 0.0065), (u1 - 0.004, AX + 0.0065)):
        rivet(f'lr{j}{uu:.3f}{yy:.3f}', (XP1, uu, yy), 0.0013, 'gold')

# ---------------------------------------------------------------- barrel, brake, front spire
lathe('barrel', [(0, 0.43), (0.0102, 0.43), (0.0102, 0.47), (0.0098, 0.475), (0, 0.475)], 'steel', ax=AX, seg=28)
lathe('gasblock', [(0.0105, 0.436), (0.0135, 0.438), (0.0135, 0.452), (0.0105, 0.454)], 'steel', ax=AX, seg=28, bevel=0.0004)
brake = lathe('brake', [(0.006, 0.468), (0.0165, 0.468), (0.0192, 0.472), (0.0192, 0.509), (0.0175, 0.514), (0.0125, 0.517), (0.0062, 0.515), (0.006, 0.468)],
              'gold', ax=AX, seg=32, bevel=0.0)
boolean(brake, join_cutters([cut_box(-0.03, 0.03, u, u + 0.0055, AX - 0.0075, AX + 0.0075) for u in (0.476, 0.486, 0.496)]
                            + [cut_box(-0.004, 0.004, u, u + 0.004, AX + 0.005, AX + 0.03) for u in (0.479, 0.497)]))
lathe('brakeBore', [(0.0062, 0.47), (0.0058, 0.516)], 'steel', ax=AX, seg=20)
lathe('brakeRing', [(0.0193, 0.4995), (0.0199, 0.5005), (0.0199, 0.5045), (0.0193, 0.5055)], 'crimson', ax=AX, seg=40)
# gothic spire front sight on the front band
SP = (0.0, 0.428, AX + 0.03)
lathe('spireBase', [(0, 0), (0.0045, 0), (0.0045, 0.004), (0.003, 0.006), (0.0032, 0.009), (0.0018, 0.012), (0.0009, 0.021), (0, 0.024)], 'gold', axis='y', at=SP, seg=8, angle=50)
sphere('spireBall', (0, 0.428, AX + 0.03 + 0.0105), 0.0021, 'gold', seg=10, rings=6)
sphere('spireDot', (0, 0.4258, AX + 0.03 + 0.0105), 0.0009, 'ember', seg=8, rings=5)

# ---------------------------------------------------------------- top rail + reflex sight
rail = tube_prism('rail', [(-0.011, 0), (0.011, 0), (0.011, 0.006), (0.0085, 0.009), (-0.0085, 0.009), (-0.011, 0.006)], -0.09, 0.14, 'gold', ax=0.1, bevel=0.0)
boolean(rail, join_cutters([cut_box(-0.02, 0.02, u, u + 0.0045, 0.1055, 0.12) for u in [(-0.086 + i * 0.0105) for i in range(22)]]))
house = [(-0.016, 0), (0.016, 0), (0.016, 0.024), (0.011, 0.033), (-0.011, 0.033), (-0.016, 0.024)]
hole = [(-0.0115, 0.006), (0.0115, 0.006), (0.0115, 0.022), (0.008, 0.028), (-0.008, 0.028), (-0.0115, 0.022)]
hs = tube_prism('sight', house, -0.036, 0.026, 'lacquer', ax=0.107, bevel=0.0014)
boolean(hs, cut_tube(hole, -0.05, 0.05, ax=0.107))
for u0, u1 in ((0.024, 0.03), (-0.04, -0.034)):
    rim = tube_prism(f'sightRim{u0}', [(a * 1.12, b * 1.08 - 0.001) for a, b in house], u0, u1, 'gold', ax=0.107, bevel=0.0008)
    boolean(rim, cut_tube(hole, -0.06, 0.06, ax=0.107))
box('lens', -0.0118, 0.0118, -0.0004, 0.0004, 0.112, 0.135, 'glass', bevel=0)
sphere('reticle', (0, -0.0008, 0.1215), 0.0011, 'ember', seg=8, rings=6)
lathe('turretTop', [(0, 0.033), (0.0055, 0.033), (0.0055, 0.04), (0.0048, 0.0415), (0, 0.0415)], 'goldEng', axis='y', at=(0, -0.006, 0.107), seg=20, bevel=0.0003)
lathe('turretL', [(0, 0), (0.005, 0), (0.005, -0.007), (0.0042, -0.0085), (0, -0.0085)], 'goldEng', axis='x', at=(-0.016, -0.006, 0.12), seg=20, bevel=0.0003)
for k in range(2):
    lathe(f'mount{k}', [(0, 0.0), (0.0036, 0.0), (0.0036, -0.006), (0, -0.006)], 'steel', axis='x', at=(-0.011, -0.024 + k * 0.036, 0.1035), seg=10)

# ---------------------------------------------------------------- magazine (node), grip, trigger, guard
mag = prism('mag', [[0.03, 0.006], [0.076, 0.006], ['q', 0.084, -0.03, 0.098, -0.074], [0.058, -0.084], ['q', 0.046, -0.04, 0.03, 0.006]], 0.028, 'lacquer', bevel=0.003, seg=3)
boolean(mag, join_cutters([cut_prism([(0.044 + t * 0.03, -0.01 - t * 0.064), (0.05 + t * 0.03, -0.01 - t * 0.064), (0.05 + t * 0.03, -0.004 - t * 0.064), (0.044 + t * 0.03, -0.004 - t * 0.064)], -0.02, -0.0125) for t in (0.0, 0.3, 0.6)]))
mag_parts.append(mag)
mag_parts.append(prism('magRib', [[0.036, -0.004], [0.04, -0.004], ['q', 0.054, -0.044, 0.07, -0.078], [0.066, -0.079], ['q', 0.05, -0.044, 0.036, -0.004]], 0.031, 'crimson', bevel=0.0009))
mag_parts.append(prism('magBase', [[0.054, -0.079], [0.102, -0.072], [0.104, -0.082], [0.058, -0.091]], 0.034, 'goldEng', bevel=0.0016, seg=2))
mag_parts.append(rivet('magRivet', (-0.017, 0.079, -0.081), 0.0022, 'gold'))


def grip_shape(uF=-0.026, uB=-0.068, top=0.01, bot=-0.096, rake=0.024):
    return [[uB, top], [uF, top], ['q', uF - 0.002, top - 0.03, uF - rake * 0.6, (top + bot) / 2], ['q', uF - rake, bot + 0.012, uF - rake - 0.004, bot],
            [uB - rake - 0.002, bot - 0.002], ['q', uB - rake - 0.008, bot + 0.01, uB - rake * 0.8, (top + bot) / 2], ['q', uB - 0.006, top - 0.01, uB, top]]


prism('grip', grip_shape(), 0.033, 'grip', bevel=0.0075, seg=4, angle=60)
prism('gripCap', [[-0.052, -0.093], [-0.092, -0.093], [-0.094, -0.104], [-0.05, -0.104]], 0.036, 'goldEng', bevel=0.002, seg=2)
skull('gripSkull', (-0.0168, -0.066, -0.05), 0.0072, 'gold')
lathe('gripMedal', [(0, 0), (0.0105, 0), (0.0112, -0.0008), (0.0105, -0.0016), (0, -0.0016)], 'gold', axis='x', at=(-0.0165, -0.066, -0.05), seg=28)
Y0, U0 = 0.006, 0.008
trig_parts.append(prism('trigger', [[U0 - 0.006, Y0 + 0.004], [U0 + 0.001, Y0 + 0.004], ['q', U0 + 0.002, Y0 - 0.014, U0 - 0.014, Y0 - 0.028],
                                    ['q', U0 - 0.006, Y0 - 0.012, U0 - 0.006, Y0 + 0.004]], 0.006, 'gold', bevel=0.0012, seg=2))
guard = catmull([(0, U0 + 0.034, Y0), (0, U0 + 0.03, Y0 - 0.02), (0, U0 + 0.006, Y0 - 0.036), (0, U0 - 0.018, Y0 - 0.036), (0, U0 - 0.036, Y0 - 0.022), (0, U0 - 0.044, Y0 - 0.004)], 5)
wire('guard', guard, 0.0036, 'goldEng', res=2)

# ---------------------------------------------------------------- stock (compressed), filigree, butt
prism('stock', [[-0.122, 0.09], ['q', -0.24, 0.084, -0.34, 0.075], [-0.345, -0.035], [-0.32, -0.04], ['q', -0.2, 0.012, -0.122, 0.03]], 0.032, 'lacquerS', bevel=0.006, seg=3, warp=S)
prism('cheek', [[-0.13, 0.091], ['q', -0.22, 0.096, -0.31, 0.088], [-0.31, 0.078], ['q', -0.22, 0.084, -0.13, 0.083]], 0.026, 'crimson', bevel=0.003, seg=3, warp=S)
prism('butt', [[-0.336, 0.082], [-0.356, 0.082], [-0.356, -0.044], [-0.336, -0.044]], 0.036, 'goldEng', bevel=0.002, seg=2, warp=S)
prism('stockBand', [[-0.124, 0.096], [-0.13, 0.096], [-0.13, 0.026], [-0.124, 0.026]], 0.046, 'goldEng', bevel=0.0012, warp=S)
for s in (-1,):
    side_prism(f'stripe{s}', [[-0.14, 0.064], [-0.3, 0.054], [-0.3, 0.05], [-0.14, 0.059]], s * 0.0158, s * 0.0168, 'crimson', bevel=0.0003)
    lines = vine(-0.14, -0.32, 0.03, 0.007, 2.0, 0.006, n=40)
    for i, l in enumerate(lines):
        wire(f'fil{s}{i}', [Sx(s * 0.0165, u, y) for u, y in l][::2] + [Sx(s * 0.0165, *l[-1])], 0.0008, 'gold', res=0)
# skull-and-rose medallion on the left stock flank
SM = Sx(-0.016, -0.23, 0.005)
lathe('stockMedal', [(0, 0), (0.012, 0), (0.0128, -0.001), (0.0118, -0.002), (0, -0.002)], 'goldEng', axis='x', at=SM, seg=32)
skull('stockSkull', (SM[0] - 0.002, SM[1], SM[2] + 0.001), 0.0062, 'gold')
# rear receiver curls (behind the charging handle)
for i, l in enumerate([scroll_curl(-0.104, 0.052, 0.008, 1.1, d=1, n=24, a0=0.5), scroll_curl(-0.096, 0.04, 0.005, 1.0, d=-1, n=18, a0=2.5)]):
    wire(f'rcurl{i}', [(XL - 0.0004, u, y) for u, y in l], 0.0008, 'gold', res=0)

# ---------------------------------------------------------------- assemble + bake + export
nodes = assemble({'bolt': bolt_parts, 'trigger': trig_parts, 'mag': mag_parts},
                 {'bolt': BH, 'trigger': (0, U0 - 0.006, Y0 + 0.004), 'mag': (0, 0.053, 0.006)})
mz = empty('muzzle', (0, 0.52, AX))
ej = empty('eject', (0.024, 0.02, 0.07))
meshes = [nodes['body'], nodes['bolt'], nodes['trigger'], nodes['mag']]
log('tris', tris(meshes), {k: tris([v]) for k, v in nodes.items()})
unwrap(meshes)
bake(meshes, OUT, 'victoria')
export(meshes + [mz, ej], os.path.join(OUT, 'victoria.glb'))
log('done')
