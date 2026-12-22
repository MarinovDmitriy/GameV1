# Extra helpers for the v0.16 arsenal generators (on top of lib.py): tapered sweeps, tori, spear/leaf blades,
# engraved name plates, wood/leather/rope/iron relief kinds, transforms on finished parts.
# Same space as lib.py: (x, u, y) = (width, forward, up).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from lib import *  # noqa
from mathutils import Matrix, Vector, Quaternion

TAU = 2 * math.pi

PALETTE = dict(
    lacquer=(0.012, 0.010, 0.014), gold=(1.0, 0.70, 0.30), crimson=(0.32, 0.01, 0.03), steel=(0.55, 0.56, 0.6),
    silver=(0.9, 0.91, 0.94), gunmetal=(0.08, 0.085, 0.1), grip=(0.08, 0.012, 0.018), goldText=(1, 0.75, 0.38),
    ember=(0.04, 0.005, 0.006), glass=(0.25, 0.01, 0.03), blood=(0.2, 0.004, 0.012), iron=(0.03, 0.03, 0.035),
    brass=(0.75, 0.5, 0.22), ivory=(0.8, 0.72, 0.56), walnut=(0.09, 0.035, 0.018), leather=(0.03, 0.02, 0.02),
    rope=(0.5, 0.38, 0.22), holy=(1, 0.8, 0.4), coal=(0.9, 0.25, 0.04), wax=(0.4, 0.01, 0.02), amber=(1, 0.6, 0.15),
    plume=(0.02, 0.02, 0.035), edge=(0.85, 0.87, 0.92), cloth=(0.25, 0.01, 0.02))
METAL = {'gold', 'steel', 'silver', 'gunmetal', 'goldText', 'iron', 'brass', 'edge'}


def mats(*names):
    """'gold' | 'gold:scroll' | 'iron:hammer*0.6' : export material : relief kind * strength."""
    for n in names:
        base, _, b = n.partition(':')
        kind, _, k = b.partition('*')
        material(n, PALETTE[base], 1.0 if base in METAL else 0.1, 0.2, bump=kind or 'none', k=float(k or 1), export=base)


# ---- more relief kinds for the normal bake
_bump0 = lib._bump_nodes


def _bump(nt, kind, k):
    N, L = nt.nodes, nt.links

    def tc():
        return N.new('ShaderNodeTexCoord').outputs['Object']

    def wave(scale, direction, rot=None):
        w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = direction; w.wave_profile = 'SIN'
        w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = 0
        src = tc()
        if rot:
            m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = rot; L.new(src, m.inputs['Vector']); src = m.outputs[0]
        L.new(src, w.inputs['Vector']); return w.outputs['Fac']
    if kind == 'wood':      # long grain along u
        m = N.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = (1, 0.06, 1); L.new(tc(), m.inputs['Vector'])
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 420; nz.inputs['Detail'].default_value = 5; L.new(m.outputs[0], nz.inputs['Vector'])
        return nz.outputs['Fac'], 0.00045 * k
    if kind == 'hide':      # pebbled leather
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 420; L.new(tc(), v.inputs['Vector']); return v.outputs['Distance'], 0.0004 * k
    if kind == 'twist':     # spiral wrap / rope lay
        return wave(60, 'Y', rot=(0.5, 0, 0)), 0.0012 * k
    if kind == 'hammer':    # forged iron: broad soft hammer facets
        v = N.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = 95; L.new(tc(), v.inputs['Vector']); return v.outputs['Distance'], 0.0010 * k
    if kind == 'ridge':     # fine turning lines along u
        return wave(130, 'Y'), 0.0003 * k
    if kind == 'scroll':    # hand-cut diaper engraving: crisp crossing lines with a dot in every lozenge
        L1, L2 = wave(66, 'DIAGONAL', rot=(0, 0, 0)), wave(66, 'DIAGONAL', rot=(math.pi / 2, 0, 0))
        mn = N.new('ShaderNodeMath'); mn.operation = 'MINIMUM'; L.new(L1, mn.inputs[0]); L.new(L2, mn.inputs[1])
        rp = N.new('ShaderNodeMath'); rp.operation = 'MULTIPLY'; rp.use_clamp = True; L.new(mn.outputs[0], rp.inputs[0]); rp.inputs[1].default_value = 3.2
        return rp.outputs[0], 0.00055 * k
    return _bump0(nt, kind, k)


lib._bump_nodes = _bump


# ---- geometry
def catmull(pts, n=6):
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (Vector(P[j]) for j in (i - 1, i, i + 1, i + 2))
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)))
    out.append(tuple(pts[-1]))
    return out


def sweep(name, pts, radii, mat, seg=12, section=None, up=(1, 0, 0), bevel=0, angle=45, closed=False, twist=0.0):
    """Tube along a 3D polyline with a radius per point (number | (rx, ry)); section: unit outline [(a, b)], default circle.
    The section's `a` axis stays as close to `up` as the path allows."""
    P = [Vector(p) for p in pts]; n = len(P)
    sec = section or [(math.cos(TAU * i / seg), math.sin(TAU * i / seg)) for i in range(seg)]
    m = len(sec); up = Vector(up); V = []
    for i, p in enumerate(P):
        a = P[(i - 1) % n] if closed else P[max(0, i - 1)]
        b = P[(i + 1) % n] if closed else P[min(n - 1, i + 1)]
        d = (b - a).normalized()
        A = (up - d * up.dot(d)).normalized(); B = d.cross(A)
        r = radii[i] if isinstance(radii, list) else radii
        rx, ry = r if hasattr(r, '__len__') else (r, r)
        if twist:
            q = Quaternion(d, twist * i / (n - 1)); A = q @ A; B = q @ B
        V += [tuple(p + A * (s[0] * rx) + B * (s[1] * ry)) for s in sec]
    F = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        F += [(i * m + k, i * m + (k + 1) % m, j * m + (k + 1) % m, j * m + k) for k in range(m)]
    if not closed:
        F += [tuple(range(m - 1, -1, -1)), tuple((n - 1) * m + k for k in range(m))]
    return part(lib._obj(name, V, F, mat), bevel, 1, angle=angle)


def torus(name, c, R, r, mat, axis='u', seg=32, rseg=10, ry=None, a0=0, a1=TAU, squash=1.0):
    """Ring round `axis` (u | x | y); r radial thickness, ry axial thickness."""
    pts = []
    full = abs(a1 - a0 - TAU) < 1e-6
    n = seg if full else seg + 1
    for i in range(n):
        a = a0 + (a1 - a0) * i / seg
        ca, sa = math.cos(a) * R, math.sin(a) * R * squash
        pts.append({'u': (c[0] + ca, c[1], c[2] + sa), 'x': (c[0], c[1] + ca, c[2] + sa), 'y': (c[0] + ca, c[1] + sa, c[2])}[axis])
    up = {'u': (0, 1, 0), 'x': (1, 0, 0), 'y': (0, 0, 1)}[axis]
    return sweep(name, pts, (ry if ry is not None else r, r), mat, seg=rseg, up=up, closed=full, angle=60)


def leaf(name, rows, mat, x0=0.0, y0=0.0, edge_mat=None, plane='v', ridge=1.0):
    """Double-edged blade along u: rows [(u, half_width, half_thickness)]; diamond section with a ground bevel.
    plane 'v': width along y (flat faces the flank), 'h': width along x. edge_mat: material of the ground bevels."""
    V, F, M = [], [], []
    rings = []
    for u, w, t in rows:
        if w < 1e-6:
            rings.append([len(V)]); V.append((0, u, 0)); continue
        b = w * 0.62
        prof = [(0, w), (t * 0.72, b), (t * ridge, 0), (t * 0.72, -b), (0, -w), (-t * 0.72, -b), (-t * ridge, 0), (-t * 0.72, b)]
        idx = []
        for a, c in prof:
            idx.append(len(V)); V.append((a, u, c))
        rings.append(idx)
    ed = {0, 3, 4, 7}
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1:
            continue
        for k in range(8):
            k2 = (k + 1) % 8
            if len(A) == 1:
                F.append((A[0], B[k2], B[k]))
            elif len(B) == 1:
                F.append((A[k], A[k2], B[0]))
            else:
                F.append((A[k], A[k2], B[k2], B[k]))
            M.append(1 if k in ed else 0)
    for R0, rev in ((rings[0], True), (rings[-1], False)):
        if len(R0) > 1:
            F.append(tuple(reversed(R0)) if rev else tuple(R0)); M.append(0)
    if plane == 'h':
        V = [(c, u, a) for a, u, c in V]
    V = [(a + x0, u, c + y0) for a, u, c in V]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update()
    me.materials.append(MATS[mat]); me.materials.append(MATS[edge_mat or mat])
    for p, mi in zip(me.polygons, M):
        p.material_index = mi
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    return part(ob, 0, angle=12)


def xf(obs, M):
    """Transform finished part meshes (only parts without booleans)."""
    for o in (obs if isinstance(obs, (list, tuple)) else [obs]):
        o.data.transform(M)
        if M.determinant() < 0:
            o.data.flip_normals()
    return obs


def T(x, u, y):
    return Matrix.Translation((x, u, y))


def nameplate(body, pu, py, L, H, xs, side=-1, frame='gold', field='ember', txt='goldText', fit=0.86, th=0.0034, ends=0.013):
    """Engraved plate on a flank: pointed cartouche frame, recessed field, raised lettering, bead rivets.
    xs = |x| of the flank surface."""
    s = side; X0, X1 = s * (xs - 0.0006), s * (xs + th)
    a, b = L / 2, H / 2
    outer = [[pu - a - 0.003, py - b - 0.004], [pu + a + 0.003, py - b - 0.004], ['q', pu + a + ends * .75, py - b, pu + a + ends, py],
             ['q', pu + a + ends * .75, py + b, pu + a + 0.003, py + b + 0.004], [pu - a - 0.003, py + b + 0.004],
             ['q', pu - a - ends * .75, py + b, pu - a - ends, py], ['q', pu - a - ends * .75, py - b, pu - a - 0.003, py - b - 0.004]]
    fr = side_prism('plate' + body + str(s), outer, X0, X1, frame, bevel=0.0008, seg=2)
    c = 0.0035
    pocket = [[pu - a + c, py - b], [pu + a - c, py - b], [pu + a, py - b + c], [pu + a, py + b - c], [pu + a - c, py + b], [pu - a + c, py + b], [pu - a, py + b - c], [pu - a, py - b + c]]
    boolean(fr, cut_prism(pocket, s * (xs - 0.003), s * (xs + 0.02)))
    fl = s * (xs + 0.0006)
    side_prism('field' + body + str(s), pocket, s * (xs - 0.0012), fl, field, bevel=0.0)
    text(body + str(s), body, txt, (fl, pu, py - 0.0003), H * 0.64, L * fit, side=s, depth=th * 0.72, bevel=0.00035)
    nb = max(4, int(L / 0.013))
    for i in range(nb):
        for y in (py - b - 0.0021, py + b + 0.0021):
            rivet(f'nb{body}{s}{i}{y:.3f}', (X1, pu - a + 0.004 + i * (L - 0.008) / (nb - 1), y), 0.001, frame, side=s, seg=6)


def trigger_group(U0, Y0, mat_t='gold', mat_g='gold', r=0.0034, k=1.0):
    """Trigger blade (returned: node parts, pivot) + bow guard with room for a gloved finger."""
    t = [prism('trigger', [[U0 - 0.006, Y0 + 0.004], [U0 + 0.001, Y0 + 0.004], ['q', U0 + 0.002, Y0 - 0.014, U0 - 0.014, Y0 - 0.028],
                           ['q', U0 - 0.006, Y0 - 0.012, U0 - 0.006, Y0 + 0.004]], 0.0065, mat_t, bevel=0.0012, seg=2)]
    g = catmull([(0, U0 + 0.036 * k, Y0), (0, U0 + 0.032 * k, Y0 - 0.022), (0, U0 + 0.008, Y0 - 0.038), (0, U0 - 0.018, Y0 - 0.038),
                 (0, U0 - 0.036, Y0 - 0.022), (0, U0 - 0.044, Y0 - 0.004)], 5)
    sweep('guard', g, (r * 1.35, r * 0.8), mat_g, seg=10)
    return t, (0, U0 - 0.006, Y0 + 0.004)


def grip_shape(uF=-0.026, uB=-0.068, top=0.01, bot=-0.096, rake=0.024):
    return [[uB, top], [uF, top], ['q', uF - 0.002, top - 0.03, uF - rake * 0.6, (top + bot) / 2], ['q', uF - rake, bot + 0.012, uF - rake - 0.004, bot],
            [uB - rake - 0.002, bot - 0.002], ['q', uB - rake - 0.008, bot + 0.01, uB - rake * 0.8, (top + bot) / 2], ['q', uB - 0.006, top - 0.01, uB, top]]


def finish(name, nodes, pivots, empties, out, ao=768, size=1536, samples=32, ao_dist=0.025):
    """assemble + unwrap + bake + export. nodes: {node: parts}; every other part goes to 'body'."""
    N = assemble(nodes, pivots)
    ms = [o for o in N.values() if o]
    log('tris', tris(ms), {k: tris([v]) for k, v in N.items() if v})
    es = [empty(k, p) for k, p in empties.items()]
    if os.environ.get('DRAFT'):      # quick geometry pass
        size, ao, samples = 256, 256, 2
    unwrap(ms, margin=0.002)
    bake(ms, out, name, size=size, ao_size=ao, samples=samples, ao_dist=ao_dist)
    export(ms + es, os.path.join(out, name + '.glb'))
    log('done')


def outdir():
    return sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')


def old_grip(mat, cap='gold:scroll', cap2='gold', top=(-0.044, 0.034), mid=(-0.054, -0.028), bot=(-0.083, -0.088), w=0.0165, d=0.0215, wind=None, medal=None, palm=1.08):
    """Duelling-pistol handle: a hand-filling oval that swells at the palm, necks above the cap and ends in a turned pommel.
    wind: material of a wire wound round it; medal: (rim, disc) materials of a flank medallion."""
    P = catmull([(0, *top), (0, (top[0] + mid[0]) / 2 - 0.0005, (top[1] + mid[1]) / 2), (0, *mid), (0, (mid[0] + bot[0]) / 2 - 0.0015, (mid[1] + bot[1]) / 2), (0, *bot)], 7)
    n = len(P); R = []
    for i in range(n):
        t = i / (n - 1)
        k = 0.95 + (palm - 0.95) * math.sin(math.pi * min(1, t * 1.25) ** 1.1) if t < 0.8 else 0.95 - 0.10 * math.sin(math.pi * (t - 0.8) / 0.4)
        R.append((w * k, d * k))
    sec = [(math.copysign(abs(math.cos(TAU * i / 26)) ** 0.88, math.cos(TAU * i / 26)), math.copysign(abs(math.sin(TAU * i / 26)) ** 0.88, math.sin(TAU * i / 26))) for i in range(26)]
    sweep('grip', P, R, mat, section=sec, angle=60)
    ax = (Vector(P[-1]) - Vector(P[-4])).normalized()
    ang = math.atan2(-ax.y, -ax.z)      # tilt of the pommel axis from straight down
    k = R[-1]
    prof = [(0, 0.004), (0.98, 0.004), (1.16, 0.0), (1.2, -0.004), (1.08, -0.008), (1.2, -0.0125), (1.22, -0.0175), (1.0, -0.0245), (0.55, -0.029), (0, -0.0305)]
    c = lathe('pommel', prof, cap, axis='y', seg=36, angle=50)
    M = Matrix.Translation(P[-1]) @ Matrix.Rotation(-ang, 4, 'X')
    xf(c, M @ Matrix.Diagonal((k[0], k[1], 1, 1)))
    f = lathe('pomFin', [(0, -0.029), (0.0052, -0.0295), (0.0058, -0.032), (0.0032, -0.035), (0, -0.037)], cap2, axis='y', seg=16); xf(f, M)
    if wind:
        turns, H = 11, []
        for i in range(turns * 14 + 1):
            t = 0.12 + 0.76 * i / (turns * 14); q = t * (n - 1); j = min(n - 2, int(q)); fr = q - j
            p = Vector(P[j]).lerp(Vector(P[j + 1]), fr); r = [R[j][m] * (1 - fr) + R[j + 1][m] * fr for m in (0, 1)]
            dd = (Vector(P[j + 1]) - Vector(P[j])).normalized(); A = Vector((1, 0, 0)); B = dd.cross(A); a = TAU * i / 14
            sg = lambda v: math.copysign(abs(v) ** 0.88, v)
            H.append(tuple(p + A * sg(math.cos(a)) * r[0] * 1.015 + B * sg(math.sin(a)) * r[1] * 1.015))
        sweep('gripWire', H, 0.0008, wind, seg=5, angle=70)
    if medal:
        j = int((n - 1) * 0.42)
        for s in (-1, 1):
            at = (s * R[j][0] * 0.97, P[j][1], P[j][2])
            lathe(f'gm{s}', [(0, 0), (0.0088, 0), (0.0095, s * 0.0008), (0.0084, s * 0.0017), (0, s * 0.0017)], medal[0], axis='x', at=at, seg=26)
            lathe(f'gi{s}', [(0, s * 0.0012), (0.0068, s * 0.0012), (0.0060, s * 0.0024), (0, s * 0.0029)], medal[1], axis='x', at=at, seg=22)
    return P, R


def flare(ax, u0, u1, k, names=None):
    """Swell everything ahead of u0 about the bore axis (ramps to k at u1): makes a weapon's business end read in first person."""
    for ob in [p['ob'] for p in PARTS] + list(CUTTERS):
        if names and not ob.name.startswith(names):
            continue
        mw = ob.matrix_world; mi = mw.inverted()
        for v in ob.data.vertices:
            w = mw @ v.co; t = max(0, min(1, (w.y - u0) / (u1 - u0))); s = 1 + (k - 1) * t * t * (3 - 2 * t)
            if s != 1:
                v.co = mi @ Vector((w.x * s, w.y, ax + (w.z - ax) * s))
