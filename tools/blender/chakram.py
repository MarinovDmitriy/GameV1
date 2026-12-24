# CORVID RINGS (slot 2, tier 3 "chakram"): black hammered ring with eight broad overlapping blades, a crow's wing made of knives (v0.31) (one model, mirrored
# for the left hand). Melee space: the straight handle chord sits on the origin along +y, the ring stands forward (u) of the fist.
# Nodes: body, tip, base, centre (empties; the thrown ring spins about `centre`, axis x).
from arms_lib import *  # noqa
import arms_lib
arms_lib.PALETTE.setdefault('oldgold', arms_lib.PALETTE['gold']); arms_lib.PALETTE.setdefault('ivory', (0.4, 0.32, 0.2)); arms_lib.PALETTE.setdefault('blood', (0.05, 0.002, 0.004))
OUT = outdir(); reset()
mats('gunmetal', 'gold', 'oldgold:scroll', 'goldText', 'iron:hammer*0.4', 'steel', 'edge', 'crimson', 'leather:hide', 'plume', 'cloth:twist', 'ember', 'ivory', 'iron')
R, C = 0.112, 0.094                       # ring radius, distance handle -> centre
H = math.sqrt(R * R - C * C)              # half chord
A0 = math.pi - math.atan2(H, C)           # where the ring meets the handle (angle from +u)
def P(a, r):
    return (0, C + math.cos(a) * r, math.sin(a) * r)
def strip(name, r0, r1, t0, t1, mat, a0=-A0, a1=A0, n=90, x=0.0, edge=None):
    """flat annular bar between radii r0..r1 (outer edge thickness t1, inner t0), optionally ground to a razor on one side"""
    V, F, m = [], [], []
    prof = [(r0, t0), (r0 + (r1 - r0) * 0.22, max(t0, t1)), (r0 + (r1 - r0) * 0.78, max(t0, t1)), (r1, t1), (r1, -t1), (r0 + (r1 - r0) * 0.78, -max(t0, t1)), (r0 + (r1 - r0) * 0.22, -max(t0, t1)), (r0, -t0)]
    k = len(prof)
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        for r, t in prof:
            q = P(a, r); V.append((x + t, q[1], q[2]))
    for i in range(n):
        for j in range(k):
            F.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j)); m.append(1 if edge and j in ((0, 6, 7) if edge == 'in' else (2, 3, 4)) else 0)
    F += [tuple(range(k)), tuple(n * k + j for j in reversed(range(k)))]; m += [0, 0]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(MATS[mat]); me.materials.append(MATS['edge'])
    for p, mi in zip(me.polygons, m):
        p.material_index = mi
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    return part(ob, 0, angle=16)
# ring: black lacquer bar, gold rails, inlaid vine on both faces, razor inside edge
strip('ring', R - 0.0125, R + 0.0085, 0.0006, 0.0034, 'iron:hammer*0.4', edge='in')
for s in (-1, 1):
    for r in (R - 0.0052, R + 0.0066):
        P2 = [(s * 0.0036, *P(-A0 + 2 * A0 * i / 90, r)[1:]) for i in range(91)]; sweep(f'rail{s}{r:.3f}', P2, 0.0011, 'iron', seg=6)
    for k in range(18):         # rivets hammered in by hand, a litany scratched between them
        a = -A0 * 0.94 + 2 * A0 * 0.94 * k / 17; q = P(a, R + 0.0008); o = lathe(f'rv{s}{k}', [(0, 0), (0.0022, 0), (0.0019, 0.0009), (0.0008, 0.0014), (0, 0.0014)], 'steel', axis='u', seg=8); xf(o, Matrix.Translation((s * 0.0033, q[1], q[2])) @ Matrix.Rotation(math.pi / 2 * s, 4, 'Z'))
        for j in range(4):
            b = a + 0.045 + j * 0.034; lean = 0.02 * math.sin(k * 7.1 + j * 3.3); r0, r1 = R - 0.0026 + 0.0012 * ((k + j) % 3), R + 0.0042 - 0.0014 * ((k * 2 + j) % 3)
            if b < A0 * 0.95: sweep(f'sc{s}{k}{j}', [(s * 0.00355, *P(b, r0)[1:]), (s * 0.0036, *P(b + lean, r1)[1:])], 0.0005, 'crimson', seg=4)
# ---- the wing: broad knife blades laid over one another like primaries. The spine runs almost straight, the belly swells OUTWARD and
# carries the edge; near the root each one is pierced by the hole it was riveted through
def blade(name, a, L, W, lean, x0):
    """root on the ring at angle a, pointing `lean` rad off the radius"""
    n = 30; V, F, m = [], [], []; rows = []
    p = Vector((C + math.cos(a) * (R - 0.004), math.sin(a) * (R - 0.004))); d = a + lean
    for i in range(n + 1):
        t = i / n; rows.append((p.copy(), d, t)); p = p + Vector((math.cos(d), math.sin(d))) * (L / n); d += 0.16 / n
    for i, (p, d, t) in enumerate(rows):
        nv = Vector((-math.sin(d), math.cos(d)))          # toward the trailing side
        belly = W * (0.50 + 0.62 * math.sin(math.pi * min(1, t * 1.05 + 0.06)) ** 0.9) * max(0.0, 1 - max(0, (t - 0.62) / 0.38) ** 1.9)
        back = W * 0.42 * max(0.0, 1 - max(0, (t - 0.70) / 0.30) ** 1.4)
        if 0.20 < t < 0.52: back -= W * 0.13 * abs(math.sin((t - 0.20) / 0.32 * math.pi * 3))   # saw teeth on the back
        th = 0.0030 * (1 - 0.55 * t)
        if i == n: belly = back = 0.0002; th = 0.0003
        for x, off in ((th, back * 0.7), (th * 1.0, -belly * 0.30), (th * 0.72, -belly * 0.56), (0.0001, -belly), (-th * 0.72, -belly * 0.56), (-th, -belly * 0.30), (-th, back * 0.7), (-th * 0.35, back), (th * 0.35, back)):
            q = p + nv * off; V.append((x + x0, q.x, q.y))
    k = 9
    for i in range(n):
        for j in range(k): F.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j)); m.append(1 if j in (2, 3) else 0)
    F += [tuple(range(k)), tuple(n * k + j for j in reversed(range(k)))]; m += [0, 0]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(MATS['gunmetal']); me.materials.append(MATS['edge'])
    for pl, mi in zip(me.polygons, m): pl.material_index = mi
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); part(ob, 0, angle=16)
    for s in (-1, 1):
        q, d, _ = rows[4]; nv = Vector((-math.sin(d), math.cos(d))); q = q - nv * W * 0.06   # rivet, and dried blood that ran along the fuller
        o = lathe(f'{name}v{s}', [(0, 0), (0.0042, 0), (0.0036, 0.0016), (0.0014, 0.0024), (0, 0.0024)], 'steel', axis='u', seg=12); xf(o, Matrix.Translation((x0 + s * 0.0024, q.x, q.y)) @ Matrix.Rotation(math.pi / 2 * s, 4, 'Z'))
        B = [(x0 + s * (0.0030 * (1 - 0.55 * t) + 0.0001), *(p + Vector((-math.sin(dd), math.cos(dd))) * W * 0.12)) for p, dd, t in rows[7:22]]
        sweep(f'{name}g{s}', B, [0.0009 * math.sin(math.pi * (i + 0.6) / 15.2) + 0.0002 for i in range(15)], 'crimson', seg=5)
N = 9
for k in range(N):
    a = -1.98 + 3.96 * k / (N - 1); big = k % 2 == 0
    blade(f'f{k}', a, 0.110 if big else 0.084, 0.0215 if big else 0.0175, 0.62, 0.0012 if big else -0.0012)
# ---- the handle chord: leather over wood, gold wire, raven-skull bolsters biting the ring
h1 = H + 0.004
sweep('handle', [(0, 0, -h1), (0, 0, -h1 * 0.6), (0, 0, 0), (0, 0, h1 * 0.6), (0, 0, h1)], [(0.0112, 0.0125), (0.0128, 0.0148), (0.0134, 0.0158), (0.0128, 0.0148), (0.0112, 0.0125)], 'leather:hide', seg=26, angle=60)
HL = []
for i in range(9 * 16 + 1):
    t = i / (9 * 16); y = -h1 * 0.84 + 2 * h1 * 0.84 * t; q = abs(y) / h1; k = 1 - 0.17 * q ** 1.6; a = TAU * i / 16
    HL.append((math.cos(a) * 0.0137 * k, math.sin(a) * 0.0161 * k, y))
sweep('hwire', HL, 0.0009, 'iron', seg=5)
for s in (-1, 1):
    lathe(f'bol{s}', [(0, s * (h1 - 0.007)), (0.0135, s * (h1 - 0.007)), (0.0158, s * (h1 - 0.004)), (0.0148, s * h1), (0.0162, s * (h1 + 0.004)), (0.0125, s * (h1 + 0.010)), (0, s * (h1 + 0.012))], 'oldgold:scroll', axis='y', seg=28)
    # beak: a raven's head at each joint, looking outward along the ring
    M = Matrix.Translation((0, 0.004, s * (h1 + 0.012))) @ (Matrix.Rotation(0.25, 4, 'X') if s > 0 else Matrix.Rotation(-0.25, 4, 'X'))
    sk = sphere(f'rv{s}', (0, 0, 0), 0.0135, 'ivory', scale=(0.78, 1.0, 0.86), seg=20, rings=14); xf(sk, M)
    B = catmull([(0, -0.004, 0.002 * s), (0, -0.018, 0.004 * s), (0, -0.031, 0.002 * s), (0, -0.040, -0.006 * s)], 5); n = len(B)
    b = sweep(f'bk{s}', B, [(0.0062 * (1 - i / (n - 1)) ** 0.8 + 0.0002, 0.0074 * (1 - i / (n - 1)) ** 0.75 + 0.0002) for i in range(n)], 'iron', seg=12, angle=60); xf(b, M)
    for q in (-1, 1):
        e = sphere(f'ey{s}{q}', (q * 0.0094, -0.0035, 0.0032 * s), 0.0027, 'crimson', seg=10, rings=8); xf(e, M)
        e = torus(f'eyr{s}{q}', (q * 0.0097, -0.0035, 0.0032 * s), 0.0034, 0.0011, 'iron', axis='x', seg=14, rseg=5); xf(e, M)
finish('chakram', {}, {}, {'tip': (0, C + 0.11, 0.13), 'base': (0, C, 0.03), 'centre': (0, C, 0)}, OUT)
