# CORVID RINGS (slot 2, tier 3 "chakram"): black razor ring with seven raven-feather blades and gold inlay (one model, mirrored
# for the left hand). Melee space: the straight handle chord sits on the origin along +y, the ring stands forward (u) of the fist.
# Nodes: body, tip, base, centre (empties; the thrown ring spins about `centre`, axis x).
from arms_lib import *  # noqa
OUT = outdir(); reset()
mats('lacquer', 'gold', 'gold:scroll', 'goldText', 'gunmetal', 'steel', 'edge', 'crimson', 'leather:hide', 'plume', 'cloth:twist', 'ember')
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
strip('ring', R - 0.0125, R + 0.0085, 0.0006, 0.0034, 'lacquer', edge='in')
for s in (-1, 1):
    for r in (R - 0.0052, R + 0.0066):
        P2 = [(s * 0.0036, *P(-A0 + 2 * A0 * i / 90, r)[1:]) for i in range(91)]; sweep(f'rail{s}{r:.3f}', P2, 0.0010, 'gold', seg=6)
    V = []
    for i in range(241):       # running vine
        a = -A0 * 0.95 + 2 * A0 * 0.95 * i / 240; V.append((s * 0.0036, *P(a, R + 0.0007 + 0.0032 * math.sin(a * 17))[1:]))
    sweep(f'vine{s}', V, 0.0007, 'gold', seg=5)
    for k in range(26):
        a = -A0 * 0.92 + 2 * A0 * 0.92 * k / 25; sg = 1 if math.sin(a * 17) < 0 else -1
        o = leaf(f'vl{s}{k}', [(0, 0.0008, 0.0006), (0.002, 0.0017, 0.0007), (0.0052, 0, 0)], 'gold')
        q = P(a, R + 0.0007 + 0.001 * sg); xf(o, Matrix.Translation((s * 0.0036, q[1], q[2])) @ Matrix.Rotation(a + math.pi / 2 + sg * 0.5, 4, 'X'))
# ---- raven feathers: curved blades sweeping round the ring, black vane, gold shaft, bright ground edge, barb notches
def feather(name, a, L, W, sweepA):
    """root on the ring at angle a; the shaft bends tangentially"""
    n = 26; V, F, m = [], [], []
    shaft = []
    p = Vector((C + math.cos(a) * (R + 0.003), math.sin(a) * (R + 0.003))); d = a + sweepA
    for i in range(n + 1):
        t = i / n; shaft.append((p.copy(), d)); p = p + Vector((math.cos(d), math.sin(d))) * (L / n); d += 0.85 / n
    for i, (p, d) in enumerate(shaft):
        t = i / n; nv = Vector((-math.sin(d), math.cos(d)))
        w = W * (min(1, t * 5) ** 0.6 * 0.55 + 0.45) * (1 - max(0, (t - 0.45) / 0.55) ** 2.0)
        notch = 0.0
        for c, dep in ((0.42, 0.34), (0.66, 0.42)):       # split barbs on the trailing edge
            if c - 0.075 < t <= c:
                notch = dep * (t - c + 0.075) / 0.075
        wo, wi = w * 0.62, w * (1.0 - notch)               # convex (razor) side, trailing side
        th = 0.0026 * (1 - 0.7 * t)
        if i == n:
            wo = wi = 0.0002; th = 0.0002
        for x, off in ((th, 0), (th * 0.8, wo * 0.55), (0.0002, wo), (-th * 0.8, wo * 0.55), (-th, 0), (-th * 0.7, -wi * 0.7), (-0.0002, -wi), (th * 0.7, -wi * 0.7)):
            q = p - nv * off; V.append((x, q.x, q.y))
    for i in range(n):
        for j in range(8):
            F.append((i * 8 + j, i * 8 + (j + 1) % 8, (i + 1) * 8 + (j + 1) % 8, (i + 1) * 8 + j)); m.append(1 if j in (1, 2) else 0)
    F += [tuple(range(8)), tuple(n * 8 + j for j in reversed(range(8)))]; m += [0, 0]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); me.materials.append(MATS['plume']); me.materials.append(MATS['edge'])
    for pl, mi in zip(me.polygons, m):
        pl.material_index = mi
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); part(ob, 0, angle=14)
    for s in (-1, 1):          # rachis + barbs in gold
        sweep(f'{name}r{s}', [(s * (0.0026 * (1 - 0.7 * i / n) + 0.0002), q.x, q.y) for i, (q, d) in enumerate(shaft[:-2])], [0.0014 * (1 - 0.8 * i / n) + 0.0002 for i in range(n - 1)], 'gold', seg=6)
        for k in range(5):
            i = 4 + k * 4; q, d = shaft[i]; t = i / n; x = s * (0.0026 * (1 - 0.7 * t))
            for sg in (-1, 1):
                e = d - sg * 0.6; ln = W * (0.62 if sg < 0 else 0.4) * (1 - t * 0.5)
                b = q + Vector((math.cos(e), math.sin(e))) * ln
                sweep(f'{name}b{s}{k}{sg}', [(x, q.x, q.y), (x * 0.86, *((q + b) / 2)), (x * 0.55, b.x, b.y)], [0.0006, 0.0005, 0.0002], 'gold', seg=4)
    # gold ferrule where the quill enters the ring
    q = shaft[1][0]; o = lathe(name + 'f', [(0, -0.008), (0.0045, -0.008), (0.0056, -0.0055), (0.0046, -0.003), (0.0052, 0.0), (0.0036, 0.004), (0, 0.004)], 'gold:scroll', axis='u', seg=16)
    xf(o, Matrix.Translation((0, q.x, q.y)) @ Matrix.Rotation(shaft[0][1], 4, 'X') @ Matrix.Diagonal((0.95, 1, 1.45, 1)))
N = 7
for k in range(N):
    a = -1.98 + 3.96 * k / (N - 1)
    feather(f'f{k}', a, 0.092 if k % 2 == 0 else 0.076, 0.0165, 0.82)
# ---- the handle chord: leather over wood, gold wire, raven-skull bolsters biting the ring
h1 = H + 0.004
sweep('handle', [(0, 0, -h1), (0, 0, -h1 * 0.6), (0, 0, 0), (0, 0, h1 * 0.6), (0, 0, h1)], [(0.0112, 0.0125), (0.0128, 0.0148), (0.0134, 0.0158), (0.0128, 0.0148), (0.0112, 0.0125)], 'leather:hide', seg=26, angle=60)
HL = []
for i in range(9 * 16 + 1):
    t = i / (9 * 16); y = -h1 * 0.84 + 2 * h1 * 0.84 * t; q = abs(y) / h1; k = 1 - 0.17 * q ** 1.6; a = TAU * i / 16
    HL.append((math.cos(a) * 0.0137 * k, math.sin(a) * 0.0161 * k, y))
sweep('hwire', HL, 0.0008, 'gold', seg=5)
for s in (-1, 1):
    lathe(f'bol{s}', [(0, s * (h1 - 0.007)), (0.0135, s * (h1 - 0.007)), (0.0158, s * (h1 - 0.004)), (0.0148, s * h1), (0.0162, s * (h1 + 0.004)), (0.0125, s * (h1 + 0.010)), (0, s * (h1 + 0.012))], 'gold:scroll', axis='y', seg=28)
    # beak: a raven's head at each joint, looking outward along the ring
    M = Matrix.Translation((0, 0.004, s * (h1 + 0.012))) @ (Matrix.Rotation(0.25, 4, 'X') if s > 0 else Matrix.Rotation(-0.25, 4, 'X'))
    sk = sphere(f'rv{s}', (0, 0, 0), 0.0135, 'plume', scale=(0.78, 1.0, 0.86), seg=20, rings=14); xf(sk, M)
    B = catmull([(0, -0.004, 0.002 * s), (0, -0.018, 0.004 * s), (0, -0.031, 0.002 * s), (0, -0.040, -0.006 * s)], 5); n = len(B)
    b = sweep(f'bk{s}', B, [(0.0062 * (1 - i / (n - 1)) ** 0.8 + 0.0002, 0.0074 * (1 - i / (n - 1)) ** 0.75 + 0.0002) for i in range(n)], 'gold', seg=12, angle=60); xf(b, M)
    for q in (-1, 1):
        e = sphere(f'ey{s}{q}', (q * 0.0094, -0.0035, 0.0032 * s), 0.0027, 'crimson', seg=10, rings=8); xf(e, M)
        e = torus(f'eyr{s}{q}', (q * 0.0097, -0.0035, 0.0032 * s), 0.0031, 0.0008, 'gold', axis='x', seg=14, rseg=5); xf(e, M)
finish('chakram', {}, {}, {'tip': (0, C + 0.11, 0.13), 'base': (0, C, 0.03), 'centre': (0, C, 0)}, OUT)
