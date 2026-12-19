# SAYONARA (slot 1, tier 4): oversized revolver, one model used for both hands (lettered on both faces).
# Silver frame + mirror-chrome slab barrel (heat tint), gunmetal cylinder, polished gold, blood-red grips.
# Run: <blender-python> tools/blender/sayonara.py [outdir]
# Nodes: body, hammer (pivot on its axle, rotation.x), cylinder (on the bore axis, rotation.z),
# trigger, muzzle (empty). Dimensions follow revolver()/buildSayonaraGun() in src/combat/viewmodels.js.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
reset()

material('silver', (0.9, 0.91, 0.94), 1.0, 0.1)
material('silverEng', (0.9, 0.91, 0.94), 1.0, 0.12, bump='scroll', export='silver')
material('steel', (0.6, 0.62, 0.66), 1.0, 0.1)
material('gunmetal', (0.08, 0.085, 0.1), 1.0, 0.2)
material('gold', (1.0, 0.70, 0.30), 1.0, 0.15)
material('goldEng', (1.0, 0.70, 0.30), 1.0, 0.2, bump='scroll', export='gold')
material('goldKnurl', (1.0, 0.70, 0.30), 1.0, 0.2, bump='knurl', k=0.7, export='gold')
material('blood', (0.2, 0.004, 0.012), 0.1, 0.2)
material('goldText', (1.0, 0.75, 0.38), 1.0, 0.3)
material('ember', (0.04, 0.005, 0.006), 0.0, 0.6)

AX, LEN = 0.05, 0.41
hammer_parts, drum_parts, trig_parts = [], [], []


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


# ---------------------------------------------------------------- frame
fr = prism('frame', [[-0.082, 0.004], [0.064, 0.004], ['q', 0.075, 0.004, 0.075, 0.016], [0.075, AX + 0.022], ['q', 0.075, AX + 0.033, 0.063, AX + 0.033],
                     [-0.026, AX + 0.034], ['q', -0.044, AX + 0.036, -0.052, AX + 0.026], [-0.064, AX + 0.004], ['q', -0.086, AX - 0.004, -0.09, 0.024],
                     ['q', -0.092, 0.004, -0.082, 0.004]], 0.028, 'silver', bevel=0.0022, seg=2)
boolean(fr, join_cutters([cut_box(-0.03, 0.03, -0.023, 0.057, AX - 0.033, AX + 0.027),                      # cylinder window
                          cut_box(-0.0035, 0.0035, -0.07, -0.04, AX - 0.012, AX + 0.05)]))                   # hammer slot
prism('sideplate', [[-0.078, 0.008], [-0.026, 0.008], [-0.026, AX + 0.018], ['q', -0.04, AX + 0.022, -0.058, AX + 0.008], ['q', -0.08, AX - 0.006, -0.078, 0.008]],
      0.031, 'silverEng', bevel=0.0012, seg=2)
# backstrap / butt (silver) and gold butt cap
prism('backstrap', [[-0.09, 0.026], ['q', -0.1, 0.016, -0.1, -0.01], ['q', -0.101, -0.05, -0.116, -0.104], ['q', -0.12, -0.128, -0.1, -0.131], [-0.064, -0.129],
                    [-0.064, -0.121], [-0.1, -0.123], ['q', -0.111, -0.122, -0.109, -0.104], ['q', -0.096, -0.05, -0.095, -0.01], ['q', -0.094, 0.012, -0.086, 0.02]],
      0.03, 'silver', bevel=0.0018, seg=2)
prism('buttcap', [[-0.062, -0.122], [-0.104, -0.124], ['q', -0.122, -0.126, -0.114, -0.138], [-0.064, -0.136]], 0.034, 'goldEng', bevel=0.002, seg=2)
lathe('lanyard', [(0.0052, -0.0016), (0.0068, -0.0016), (0.0068, 0.0016), (0.0052, 0.0016), (0.0052, -0.0016)], 'gold', axis='x', at=(0, -0.09, -0.142), seg=16)
for s in (-1, 1):
    for i, (u, y) in enumerate([(-0.04, 0.02), (0.066, 0.012), (-0.07, 0.014)]):
        screw(f'fs{s}{i}', (s * 0.0155, u, y), 0.0026, 'gold', side=s)
    for i, l in enumerate([scroll_curl(-0.05, 0.03, 0.011, 1.2, d=s, n=16, a0=0.3), scroll_curl(-0.067, 0.04, 0.006, 1.0, d=-s, n=10, a0=2.0),
                           [(-0.03, 0.012), (-0.045, 0.016), (-0.058, 0.022)]]):
        wire(f'fcurl{s}{i}', [(s * 0.0158, u, y) for u, y in l], 0.0008, 'gold', res=0)
    # recoil shield bead line along the window edge
    wire(f'wbead{s}', [(s * 0.0142, -0.025, AX - 0.03), (s * 0.0142, -0.025, AX + 0.025)], 0.0011, 'gold', res=1)

# ---------------------------------------------------------------- slab barrel, rib, underlug, muzzle
slab = tube_prism('slab', [(-0.014, -0.025), (-0.0125, -0.0295), (-0.008, -0.031), (0.008, -0.031), (0.0125, -0.0295), (0.014, -0.025),
                           (0.014, 0.013), (0.0125, 0.0175), (0.008, 0.019), (-0.008, 0.019), (-0.0125, 0.0175), (-0.014, 0.013)],
                  0.074, LEN - 0.012, 'steel', ax=AX, bevel=0.0012, angle=40)
grooves = []
for s in (-1, 1):
    for y in (AX - 0.029, AX + 0.0155):
        grooves.append(cut_box(s * 0.0132 - 0.0012, s * 0.0132 + 0.0012 + s * 0.002, 0.08, LEN - 0.018, y - 0.0007, y + 0.0007))
grooves.append(cut_cyl((0, LEN, AX), 0.0085, 0.03, 'u', 20))
boolean(slab, join_cutters(grooves))
lathe('bore', [(0.0086, LEN - 0.03), (0.0086, LEN - 0.0105), (0.0062, LEN - 0.0105), (0, LEN - 0.0105)], 'gunmetal', ax=AX, seg=20)
crown = lathe('crown', [(0.0088, LEN - 0.012), (0.0118, LEN - 0.012), (0.0128, LEN - 0.006), (0.0118, LEN + 0.002), (0.0088, LEN + 0.002)],
              'gold', ax=AX, seg=28)
# top rib with side vents
rib = prism('rib', [[0.074, AX + 0.017], [LEN - 0.026, AX + 0.017], [LEN - 0.026, AX + 0.029], [0.074, AX + 0.029]], 0.012, 'gold', bevel=0.001, seg=1)
boolean(rib, join_cutters([cut_box(sx * 0.0035, sx * 0.03, u, u + 0.02, AX + 0.021, AX + 0.026) for u in [0.1 + i * 0.034 for i in range(8)] for sx in (-1, 1)]))   # side vents (blind)
prism('fsight', [[LEN - 0.058, AX + 0.028], [LEN - 0.028, AX + 0.028], [LEN - 0.03, AX + 0.043], ['q', LEN - 0.044, AX + 0.045, LEN - 0.058, AX + 0.031]],
      0.0045, 'gold', bevel=0.0008)
sphere('fsDot', (0, LEN - 0.0315, AX + 0.039), 0.0021, 'ember', seg=10, rings=6)
rs = prism('rsight', [[-0.036, AX + 0.032], [-0.02, AX + 0.032], [-0.02, AX + 0.043], [-0.036, AX + 0.043]], 0.014, 'gunmetal', bevel=0.001)
boolean(rs, cut_box(-0.0022, 0.0022, -0.05, 0.0, AX + 0.037, AX + 0.05))
# ejector-rod underlug
lathe('ejector', [(0, 0.06), (0.0056, 0.06), (0.0056, 0.2), (0.0048, 0.205), (0, 0.205)], 'gunmetal', ax=AX - 0.036, seg=16, bevel=0.0006)
lathe('ejTip', [(0, 0.2), (0.0064, 0.2), (0.0068, 0.206), (0.0052, 0.213), (0, 0.214)], 'goldKnurl', ax=AX - 0.036, seg=16)
for u in (0.09, 0.15):
    box(f'lug{u}', -0.004, 0.004, u - 0.005, u + 0.005, AX - 0.034, AX - 0.029, 'gunmetal', bevel=0.0008)
lathe('blood ring', [(0.0128, LEN - 0.017), (0.0134, LEN - 0.0165), (0.0134, LEN - 0.0135), (0.0128, LEN - 0.013)], 'blood', ax=AX, seg=28)

# ---------------------------------------------------------------- SAYONARA plates (both faces)
PU, PY, L, H = 0.235, AX - 0.006, 0.26, 0.032
for s in (-1, 1):
    XF0, XF1 = s * 0.0135, s * 0.0163
    outer = [[PU - L / 2 - 0.003, PY - H / 2 - 0.004], [PU + L / 2 + 0.003, PY - H / 2 - 0.004], ['q', PU + L / 2 + 0.011, PY - H / 2, PU + L / 2 + 0.014, PY],
             ['q', PU + L / 2 + 0.011, PY + H / 2, PU + L / 2 + 0.003, PY + H / 2 + 0.004], [PU - L / 2 - 0.003, PY + H / 2 + 0.004],
             ['q', PU - L / 2 - 0.011, PY + H / 2, PU - L / 2 - 0.014, PY], ['q', PU - L / 2 - 0.011, PY - H / 2, PU - L / 2 - 0.003, PY - H / 2 - 0.004]]
    fp = side_prism(f'plate{s}', outer, XF0, XF1, 'gold', bevel=0.0008, seg=1)
    c = 0.0035
    pocket = [[PU - L / 2 + c, PY - H / 2], [PU + L / 2 - c, PY - H / 2], [PU + L / 2, PY - H / 2 + c], [PU + L / 2, PY + H / 2 - c],
              [PU + L / 2 - c, PY + H / 2], [PU - L / 2 + c, PY + H / 2], [PU - L / 2, PY + H / 2 - c], [PU - L / 2, PY - H / 2 + c]]
    boolean(fp, cut_prism(pocket, s * 0.0125, s * 0.03))
    FL = s * 0.0143
    side_prism(f'field{s}', pocket, s * 0.0132, FL, 'ember', bevel=0.0)
    text(f'SAYONARA{s}', 'SAYONARA', 'goldText', (FL, PU, PY - 0.0003), 0.0195, L * 0.87, side=s, depth=0.0016, bevel=0.00035)
    for y in (PY - H / 2 - 0.0021, PY + H / 2 + 0.0021):     # twisted-wire bead border
        wire(f'bead{s}{y:.3f}', [(XF1 + s * 0.0002, PU - L / 2 + 0.002, y), (XF1 + s * 0.0002, PU + L / 2 - 0.002, y)], 0.0009, 'gold', res=1)
    for su in (-1, 1):
        rivet(f'tip{s}{su}', (XF1, PU + su * (L / 2 + 0.0065), PY), 0.0026, 'blood', side=s, seg=12)

# ---------------------------------------------------------------- cylinder (node)
DY = AX - 0.002
drum = lathe('drum', [(0.006, -0.022), (0.025, -0.022), (0.0305, -0.017), (0.031, -0.011), (0.031, 0.047), (0.0285, 0.053), (0.013, 0.055), (0.006, 0.055), (0.006, -0.022)],
             'gunmetal', ax=DY, seg=36)
cuts = []
for i in range(6):
    a = (i + 0.5) / 6 * 2 * math.pi
    cuts.append(cut_cyl((math.cos(a) * 0.0352, 0.018, DY + math.sin(a) * 0.0352), 0.0068, 0.05, 'u', 10))      # flutes
    b = i / 6 * 2 * math.pi
    cuts.append(cut_cyl((math.cos(b) * 0.0185, 0.06, DY + math.sin(b) * 0.0185), 0.0058, 0.02, 'u', 8))        # chamber mouths
boolean(drum, join_cutters(cuts))
drum_parts.append(drum)
drum_parts.append(lathe('drumBand', [(0.0305, -0.0175), (0.0318, -0.016), (0.0318, -0.012), (0.0305, -0.0105)], 'blood', ax=DY, seg=36))
drum_parts.append(lathe('drumGold', [(0.0296, 0.0475), (0.0312, 0.049), (0.0312, 0.051), (0.0296, 0.0525)], 'gold', ax=DY, seg=36))
for i in range(6):
    a = i / 6 * 2 * math.pi
    drum_parts.append(lathe(f'case{i}', [(0, -0.0225), (0.0062, -0.0225), (0.0062, -0.0205), (0.0055, -0.019)], 'gold',
                            x0=math.cos(a) * 0.0185, ax=DY + math.sin(a) * 0.0185, seg=10))
drum_parts.append(lathe('pin', [(0, 0.05), (0.0042, 0.05), (0.0042, 0.075), (0.0036, 0.078), (0, 0.078)], 'gunmetal', ax=DY, seg=14))

# ---------------------------------------------------------------- hammer (node), trigger (node), guard, grip
hammer_parts.append(prism('hammer', [[-0.05, AX - 0.002], [-0.046, AX + 0.022], ['q', -0.048, AX + 0.044, -0.068, AX + 0.054], [-0.084, AX + 0.06],
                                     ['q', -0.094, AX + 0.06, -0.09, AX + 0.05], ['q', -0.074, AX + 0.042, -0.068, AX + 0.024], [-0.066, AX - 0.004]],
                          0.011, 'goldKnurl', bevel=0.0016, seg=2))
hammer_parts.append(lathe('hammerAxle', [(0, -0.0075), (0.0042, -0.0075), (0.0042, 0.0075), (0, 0.0075)], 'gold', axis='x', at=(0, -0.058, AX - 0.004), seg=14))
Y0, U0 = 0.004, 0.006
trig_parts.append(prism('trigger', [[U0 - 0.006, Y0 + 0.004], [U0 + 0.001, Y0 + 0.004], ['q', U0 + 0.002, Y0 - 0.014, U0 - 0.014, Y0 - 0.028],
                                    ['q', U0 - 0.006, Y0 - 0.012, U0 - 0.006, Y0 + 0.004]], 0.0065, 'gold', bevel=0.0013, seg=2))
wire('guard', catmull([(0, U0 + 0.034, Y0), (0, U0 + 0.03, Y0 - 0.02), (0, U0 + 0.006, Y0 - 0.036), (0, U0 - 0.018, Y0 - 0.036),
                       (0, U0 - 0.036, Y0 - 0.022), (0, U0 - 0.044, Y0 - 0.004)], 5), 0.0034, 'goldEng', res=2)
gs = [[-0.034, 0.01], ['q', -0.04, -0.03, -0.054, -0.066], ['q', -0.064, -0.094, -0.06, -0.116], [-0.066, -0.124], [-0.1, -0.126], ['q', -0.116, -0.124, -0.113, -0.104],
      ['q', -0.099, -0.05, -0.098, -0.01], ['q', -0.096, 0.016, -0.088, 0.024], [-0.06, 0.012]]
prism('grip', gs, 0.035, 'blood', bevel=0.0075, seg=4, angle=60)
for s in (-1, 1):
    lathe(f'medal{s}', [(0, 0), (0.0105, 0), (0.0112, s * 0.0008), (0.0102, s * 0.0016), (0, s * 0.0016)], 'goldEng', axis='x', at=(s * 0.0172, -0.075, -0.052), seg=28)
    skull(f'skull{s}', (s * 0.0186, -0.075, -0.051), 0.0068, 'silver', side=s)

# ---------------------------------------------------------------- assemble + bake + export
nodes = assemble({'hammer': hammer_parts, 'cylinder': drum_parts, 'trigger': trig_parts},
                 {'hammer': (0, -0.058, AX - 0.004), 'cylinder': (0, 0.0, DY), 'trigger': (0, U0 - 0.006, Y0 + 0.004)})
mz = empty('muzzle', (0, LEN + 0.01, AX))
meshes = [nodes['body'], nodes['hammer'], nodes['cylinder'], nodes['trigger']]
log('tris', tris(meshes), {k: tris([v]) for k, v in nodes.items()})
unwrap(meshes)
bake(meshes, OUT, 'sayonara')
export(meshes + [mz], os.path.join(OUT, 'sayonara.glb'))
log('done')
