# The man of "After You" (src/combat/vmHeadsman.js): the head and the hands of the one whose turn it is.
#   python -I condemned.py <LeePerrySmith.glb> <dir with Map-COL.jpg, Map-SPEC.jpg, Infinite-Level_02_Tangent_SmoothUV.jpg> <arms.glb> <out dir> [head] [hand] [preview]
# Infinite, 3D Head Scan by Lee Perry-Smith (www.triplegangers.com), CC BY 3.0: three.js/examples/models/gltf/LeePerrySmith. Here: starved, sheared, his eyes torn open, his mouth sewn shut.
# Head space: x right, y toward the hunter, z up; HS (headsman.py) metres to a unit, the joint between the ears. Out: head.npz, hand.npz, man.webp (colour), man_n.webp (R G slope, B how wet).
import sys, os, numpy as np; from PIL import Image; from scipy import ndimage as N; from scipy.spatial import cKDTree
A_ = [a for a in sys.argv[1:] if a not in ('head', 'hand', 'paint', 'nails')]; scan, tex, arms, out = A_[-4:]; os.makedirs(out, exist_ok=True); S = 1024; TOP = 0.80      # the head has the upper part of the sheet, the hand the rest
import bpy, bmesh; from mathutils.bvhtree import BVHTree; from mathutils import Vector
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); G = lambda p, c, r, q=1.: np.exp(-((((p - np.array(c)) / np.array(r)) ** 2).sum(-1)) ** q)
def _h(i): i = i.astype(np.int64); n = (i[..., 0] * 73856093 ^ i[..., 1] * 19349663 ^ i[..., 2] * 83492791) & 0x7fffffff; n = (n * 1103515245 + 12345) & 0x7fffffff; return ((n >> 7) % 65536) / 65535.
RT = [np.linalg.qr(np.random.default_rng(k).normal(size=(3, 3)))[0] for k in (1, 2)]
def noise(p, f, s=0.): p = np.asarray(p, float); return .72 * (_noise(p @ RT[0], f, s) + _noise(p @ RT[1], f * 1.13, s + 40))      # two lattices, turned: no squares in the skin
def cells(p, f, s=0.):   # distance to the nearest of scattered points (in cells), and that point's own number
    q = np.asarray(p, float) @ RT[0] * f + s * 7.7 + 100; i = np.floor(q); D = np.full(q.shape[:-1], 9.); I = np.zeros(q.shape[:-1])
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1): j = i + np.array((a, b, c)); e = np.stack([_h(j), _h(j + 31.), _h(j + 77.)], -1); d = np.linalg.norm(j + e - q, axis=-1); k = d < D; D = np.where(k, d, D); I = np.where(k, _h(j + 131.), I)
    return D, I
def _noise(p, f, s=0.):   # value noise -1..1
    q = np.asarray(p, float) * f + s * 17.3 + 100; i = np.floor(q); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(i + np.array((a, b, c))) * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    return r * 2 - 1
fbm = lambda p, f, s=0.: 0.55 * noise(p, f, s) + 0.28 * noise(p, f * 2.1, s + 1) + 0.17 * noise(p, f * 4.3, s + 2)
EX, EZ, ER = 0.140, 0.014, 0.0860; MZ = -0.272      # eyes, mouth
def warp(uv):   # the face is what one sees: it gets three times the room of the back of the head
    u, v = uv[..., 0] - 0.5, uv[..., 1]; a = np.abs(u); w = np.interp(a, [0, .16, .24, .50], [0, .335, .405, .497]); return np.stack([0.5 + np.sign(u) * w, np.interp(v, [0, .10, .24, .58, .75, 1.0], [0.004, .065, .20, .70, TOP - .012, TOP - .004])], -1)
# where the needle went in: x at the top, x below, how far from the line up and down
HOLES = [(-.094, -.083, .026, .024), (-.069, -.062, .036, .031), (-.046, -.034, .031, .040), (-.017, -.010, .040, .034), (.013, .017, .033, .041), (.036, .047, .041, .033), (.064, .068, .033, .037), (.090, .086, .024, .027)]
lipz = lambda x: MZ - 0.30 * x * x * 4 - 0.010 * np.sin(x * 19 + .5)

def rho(p):
    x = np.abs(p[..., 0]); X = (x - EX) / 0.0760; Z = p[..., 2] - EZ + 0.010 * X; h = np.where(Z > 0, 0.0570, 0.0455); return (np.abs(X) ** 2.25 + np.abs(Z / h) ** 2.0) ** (1 / 2.1)

def load():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=scan); o = next(o for o in bpy.context.scene.objects if o.type == 'MESH'); bpy.context.view_layer.objects.active = o
    M = np.array(o.matrix_world); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    for v in bm.verts: q = M @ np.array((*v.co, 1)); v.co = (-q[0] / 4.857, (-q[1] - 2.515) / 4.857 + .44, (q[2] - 1.70) / 4.857 + .012)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.66 or (v.co.z < -.52 and abs(v.co.x) > .30)], context='VERTS'); bm.to_mesh(o.data); bm.free(); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; bpy.ops.object.modifier_apply(modifier='s'); return o
def arr(m):
    n = len(m.vertices); p = np.zeros(n * 3); m.vertices.foreach_get('co', p); m.calc_loop_triangles(); t = np.zeros(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t); l = np.zeros(len(t), int); m.loop_triangles.foreach_get('loops', l); uv = np.zeros(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); return p.reshape(-1, 3), t.reshape(-1, 3), l.reshape(-1, 3), uv.reshape(-1, 2)
def vnorm(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

def starve(p, n):
    """What was done to him, as a displacement of the scan."""
    s = p.copy(); s[:, 0] = np.abs(s[:, 0]); sg = np.sign(p[:, 0]); front = ss(-.02, .10, p[:, 1]); d = np.zeros_like(p); push = lambda k: d.__iadd__(n * k[:, None])
    as_ = 1 + .10 * sg * 1.0      # no face is the same on both sides
    push(-.052 * as_ * G(s, (.205, .20, -.205), (.075, .13, .095))); push(-.030 * G(s, (.150, .27, -.185), (.045, .09, .060))); push(-.024 * G(s, (.30, .10, .115), (.07, .13, .085))); push(.012 * G(s, (.225, .20, -.080), (.060, .10, .026)))      # cheeks, temples, the bone that stands between them
    push(-.017 * G(s, (.075, .30, -.018), (.030, .09, .050))); push(-.014 * G(s, (.150, .28, -.095), (.080, .10, .022))); push(.007 * G(s, (.145, .30, -.066), (.055, .09, .014)))      # the sockets, the bags
    push(-.016 * G(s, (.13, .24, -.40), (.05, .10, .04))); push(.012 * G(s, (.265, .02, -.300), (.05, .09, .06)))      # under the jaw; the muscle he bites with
    push(.007 * G(s, (.16, .31, .108), (.09, .10, .018)))      # the ridge of the brow
    d[:, 2] += front * (.044 * G(s[:, [0, 2]], (.055, .110), (.055, .050)) - .010 * G(s[:, [0, 2]], (.230, .085), (.055, .045)))      # brows: up in the middle
    d[:, 0] -= sg * .010 * front * G(s[:, [0, 2]], (.045, .115), (.045, .035))
    for z0, a, w in ((.185, .016, .0075), (.222, .020, .0085), (.262, .014, .0080)): push(-.0085 * front * np.exp(-((s[:, 2] - z0 - a * np.cos(s[:, 0] * 14)) / w) ** 2) * ss(.23, .10, s[:, 0]))      # forehead
    fold = np.interp(s[:, 2], [-.36, -.28, -.20, -.13], [.165, .148, .110, .068]); push(-.011 * front * np.exp(-((s[:, 0] - fold) / .012) ** 2) * ss(-.38, -.30, s[:, 2]) * ss(-.12, -.16, s[:, 2]))
    k = front * G(s[:, [0, 2]], (.100, MZ), (.040, .040)); d[:, 0] += sg * .016 * k; d[:, 2] -= .008 * k; d[:, 1] -= .012 * k      # the corners, dragged back
    c = front * np.exp(-((p[:, 2] - MZ) / .042) ** 2) * ss(.135, .085, s[:, 0]); push(-.016 * c)      # lips drawn in between the teeth
    nk = ss(-.40, -.50, p[:, 2]); a = s[:, 0]; push(nk * (.020 * np.exp(-((a - (.060 - .25 * (p[:, 2] + .5))) / .020) ** 2) * front - .018 * np.exp(-(a / .032) ** 2) * front * ss(-.52, -.60, p[:, 2]) + .016 * np.exp(-((a - (.150 + .20 * (p[:, 2] + .5))) / .022) ** 2) * front - .014 * np.exp(-((a - .100) / .022) ** 2) * front))      # the cords of the neck
    q = p + d
    # stitches: the skin is gathered to every hole
    for xa, xb, u, l in HOLES:
        for x0, dz in ((xa, u), (xb, -l)):
            z0 = lipz(x0) + dz; r = np.hypot(q[:, 0] - x0, (q[:, 2] - z0)); g = np.exp(-(r / .016) ** 2) * front; q[:, 1] -= .0110 * g; q[:, 2] -= np.sign(dz) * .0080 * np.exp(-(r / .022) ** 2) * front
    xs = np.array([(a + b) / 2 for a, b, *_ in HOLES]); gap = np.abs(q[:, 0:1] - xs).min(1); z = q[:, 2] - lipz(q[:, 0]); q[:, 1] += .0085 * front * ss(.004, .013, gap) * np.exp(-((np.abs(z) - .015) / .012) ** 2) * ss(.105, .085, np.abs(q[:, 0])); q[:, 1] -= .016 * front * np.exp(-(z / .0045) ** 2) * ss(.112, .095, np.abs(q[:, 0]))      # between two of them it swells; the line itself is a cut
    return close(q)
def close(q):   # the scan has a hollow mouth. His is not to be opened again
    z = q[:, 2] - lipz(q[:, 0]); I = np.where((np.abs(q[:, 0]) < .14) & (np.abs(z) < .055) & (q[:, 1] > .1))[0]; g = 56; gx = np.clip(((q[I, 0] + .14) / .28 * g).astype(int), 0, g - 1); gz = np.clip(((z[I] + .055) / .11 * 24).astype(int), 0, 23); M = np.full((g, 24), 0.); np.maximum.at(M, (gx, gz), q[I, 1]); K = np.array([np.interp(np.arange(24), [0, 5, 18, 23], m[[0, 5, 18, 23]]) for m in M]); K = np.maximum(M, K - .012); K = N.gaussian_filter(K, (1.2, 1.2)); y = N.map_coordinates(K, [(q[I, 0] + .14) / .28 * g - .5, (z[I] + .055) / .11 * 24 - .5], order=1, mode='nearest'); d = y - q[I, 1]; q[I, 1] = np.where(d > .004, y - .004 - .003 * np.exp(-(z[I] / .006) ** 2), q[I, 1]); return q

def head():
    o = load(); m = o.data; p, t, l, uv = arr(m); n = vnorm(p, t); P0 = p.copy(); p = starve(p, n)
    # the eyes. Whatever of the lids lies inside goes, the edge is laid on the ball and rolled in
    m0 = (np.abs(np.abs(P0[:, 0]) - EX) < .02) & (np.abs(P0[:, 2] - EZ) < .02) & (P0[:, 1] > .1); EY = P0[m0][:, 1].mean() - ER * .955; print('eye y', EY); R = rho(p); fr = p[:, 1] > .12; sg = np.sign(p[:, 0]); dx = np.abs(p[:, 0]) - EX; dz = p[:, 2] - EZ; ball = EY + np.sqrt(np.clip((ER * 1.10) ** 2 - dx ** 2 - dz ** 2, 0, 1)); k = ss(1.75, 1.02, R) * fr * ss(1.45, 1.0, np.hypot(dx, dz) / ER); p[:, 1] = p[:, 1] * (1 - k) + np.maximum(ball + .004, p[:, 1] - .03 * k) * k
    p[:, 1] -= .012 * fr * np.exp(-((R - 1.33) / .10) ** 2) * ss(.010, .03, dz) - .006 * fr * np.exp(-((R - 1.14) / .08) ** 2)
    m.vertices.foreach_set('co', p.ravel()); bm = bmesh.new(); bm.from_mesh(m); bm.verts.ensure_lookup_table(); ins = (R < 1) & fr; bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(ins[v.index] for v in f.verts)], context='FACES'); U = bm.loops.layers.uv[0]; bm.normal_update()
    E = [e for e in bm.edges if e.is_boundary and all(abs(abs(v.co.x) - EX) < .11 and abs(v.co.z - EZ) < .09 and v.co.y > .12 for v in e.verts)]
    for v in {v for e in E for v in e.verts}:
        for _ in range(6): c = np.array(v.co); r = float(rho(c)); s = np.sign(c[0]); cx = s * EX; v.co.x = cx + (c[0] - cx) / r; v.co.z = EZ + (c[2] - EZ) / r
        a, b = abs(v.co.x) - EX, v.co.z - EZ; v.co.y = max(EY + np.sqrt(max(0, (ER * 1.075) ** 2 - a * a - b * b)), EY + .012)
    for step, (kk, rr) in enumerate(((.955, 1.035), (.90, .985))):
        r = bmesh.ops.extrude_edge_only(bm, edges=E); vs = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]; E = [g for g in r['geom'] if isinstance(g, bmesh.types.BMEdge) and g.is_boundary and all(v in vs for v in g.verts)]
        for v in vs: s = np.sign(v.co.x); a, b = (abs(v.co.x) - EX) * kk, (v.co.z - EZ) * kk; v.co.x = s * (EX + a); v.co.z = EZ + b; v.co.y = max(EY + np.sqrt(max(0, (ER * rr) ** 2 - a * a - b * b)), EY - .004)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(m); bm.free(); p, t, l, uv = arr(m); n = vnorm(p, t); print('hires', len(t)); np.savez(out + '/hi.npz', p=p, t=t, uv=uv[l], ey=EY)
    bvh = BVHTree.FromPolygons([Vector(v) for v in p], t.tolist()); rng = np.random.default_rng(3); D = rng.normal(size=(48, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; sub = np.arange(0, len(p), 3); ao = np.zeros(len(sub))
    for i, v in enumerate(sub):
        q = p[v] + n[v] * .004
        for d in D: d = d if d @ n[v] > 0 else -d; h = bvh.ray_cast(Vector(q), Vector(d), .35); ao[i] += (1 if h[0] is None else min(1, h[3] / .35) ** .7) * (d @ n[v])
    ao /= np.abs(D @ np.array((0, 0, 1.))).sum(); ao = np.clip(ao, 0, 1); T = cKDTree(p[sub]); dd, ii = T.query(p, 4); AO = (ao[ii] / (dd + 1e-4)).sum(1) / (1 / (dd + 1e-4)).sum(1)
    # threads
    surf = lambda x, z: (lambda h: h[0].y if h[0] else .3)(bvh.ray_cast(Vector((x, 1, z)), Vector((0, -1, 0)))); TH = []
    for i, (xa, xb, u, lo) in enumerate(HOLES):
        za, zb = lipz(xa) + u, lipz(xb) - lo; C = []
        for k in np.linspace(0, 1, 9): x, z = xa + (xb - xa) * k + .003 * np.sin(k * 3.1 + i), za + (zb - za) * k; C.append((x, max(surf(x, z) + .0045, min(surf(xa, za), surf(xb, zb)) + .010 * np.sin(np.pi * k)) - .022 * (k in (0, 1)), z))
        TH.append((np.array(C), .0066))
    x, z = HOLES[-1][1], lipz(HOLES[-1][1]) - HOLES[-1][3]
    for q in ([(0, .000), (.010, -.012), (.013, -.034), (.022, -.058)], [(0, .002), (.004, -.016), (-.002, -.030), (.003, -.041)]): C = np.array([(x + a, surf(x + a, z + b) + .008, z + b) for a, b in q]); TH.append((np.array([[np.interp(k, np.linspace(0, 1, len(C)), C[:, j]) for j in range(3)] for k in np.linspace(0, 1, 7)]), .0058))
    TP, TI, TC = [], [], []
    for C, r in TH:
        d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; b0 = sum(map(len, TP))
        for i, c in enumerate(C): a = np.cross(d[i], (1, .2, 0)); a /= np.linalg.norm(a); b = np.cross(d[i], a); g = np.arange(5) * 2 * np.pi / 5; TP.append(c + r * (.85 + .15 * np.sin(i * 2.1)) * (np.cos(g)[:, None] * a + np.sin(g)[:, None] * b))
        for i in range(len(C) - 1):
            for j in range(5): a, b = b0 + i * 5 + j, b0 + i * 5 + (j + 1) % 5; TI += [(a, b, a + 5), (b, b + 5, a + 5)]
    TP = np.vstack(TP); TI = np.array(TI); print('thread tris', len(TI))
    # fewer triangles where nobody looks
    P1 = p; vg = o.vertex_groups.new(name='w'); s = np.abs(p); w = ss(1.9, 1.15, rho(p)) * (p[:, 1] > .1) + ss(.16, .10, s[:, 0]) * np.exp(-((p[:, 2] - MZ) / .07) ** 2) * (p[:, 1] > .1) + .35 * ss(.10, .22, p[:, 1]); w = np.clip(1 - w, .02, 1)
    for q in range(20): I = np.where((w * 19.999).astype(int) == q)[0]; vg.add(I.tolist(), (q + .5) / 20, 'REPLACE') if len(I) else None
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = 5400 / len(t); md.vertex_group = 'w'; md.vertex_group_factor = 1.0; md.use_symmetry = False; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); lp, lt, ll, luv = arr(o.data); key = {}; V, I = [], []
    for a, b in zip(lt.ravel(), ll.ravel()): k = (a, round(luv[b, 0], 4), round(luv[b, 1], 4)); I.append(key.setdefault(k, len(key))); V.append((a, *luv[b])) if key[k] == len(V) else None
    V = np.array(V); vi = V[:, 0].astype(int); q = lp[vi]; e, j = cKDTree(P1).query(q); ln = vnorm(lp, lt)[vi] * .35 + n[j] * .65; ln /= np.linalg.norm(ln, axis=1)[:, None]; s = np.abs(q)
    mus = np.clip(G(np.c_[s[:, 0], q[:, 1:]], (.245, .06, -.27), (.07, .13, .10)) + .9 * G(np.c_[s[:, 0], q[:, 1:]], (.175, .22, -.235), (.06, .10, .06)) + .5 * G(np.c_[s[:, 0], q[:, 1:]], (.30, .05, .09), (.05, .10, .06)), 0, 1); lip = ss(.17, .11, s[:, 0]) * np.exp(-((q[:, 2] - MZ) / .055) ** 2) * (q[:, 1] > .1)
    np.savez(out + '/head.npz', p=q, n=ln, uv=warp(V[:, 1:]), i=np.array(I).reshape(-1, 3), mus=mus, lip=lip, tp=TP, ti=TI, ey=EY); print('head tris', len(I) // 3, 'verts', len(V)); np.savez(out + '/bake.npz', p=p, t=t, uv=uv[l], n=n, ao=AO)

def raster(uv, t3, F, size=S):   # F per corner → a picture of it
    A = np.full((size, size, F.shape[-1]), np.nan, np.float32); T = uv * size
    for i in range(len(T)):
        a, b, c = T[i]; x0, y0 = np.floor(T[i].min(0)).astype(int); x1, y1 = np.ceil(T[i].max(0)).astype(int) + 1; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(size, x1), min(size, y1); D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(D) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / D; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / D; w = 1 - u - v; m = (u >= -.03) & (v >= -.03) & (w >= -.03)
        if m.any(): A[y0:y1, x0:x1][m] = (u[..., None] * F[i, 0] + v[..., None] * F[i, 1] + w[..., None] * F[i, 2])[m]
    return A
def pic(f, u, v): m = np.asarray(Image.open(f).convert('RGB')) / 255.; n = m.shape[0]; return np.stack([N.map_coordinates(m[..., k], [v * n - .5, u * n - .5], order=1, mode='nearest') for k in range(3)], -1)
def slope(H, P):   # a height (units) on the sheet → its slope along u and v
    gu, gv = np.gradient(P, axis=1), np.gradient(P, axis=0); lu, lv = np.linalg.norm(gu, axis=-1), np.linalg.norm(gv, axis=-1); lo = 2e-4; return np.gradient(H, axis=1) / np.maximum(lu, lo), np.gradient(H, axis=0) / np.maximum(lv, lo)
mix = lambda a, b, k: a * (1 - k[..., None]) + np.asarray(b) * k[..., None]
def lay():
    B = np.load(out + '/bake.npz'); t = B['t']; F = np.concatenate([B['p'][t], B['n'][t], B['ao'][t][..., None], B['uv']], -1); W = warp(B['uv']); A = raster(W, t, F)[:int(TOP * S)]; hole = np.isnan(A[..., 0]); near = N.distance_transform_edt(hole, return_distances=False, return_indices=True); A = A[near[0], near[1]].astype(np.float32); np.save(out + '/lay.npy', A)
def paint():
    A = np.load(out + '/lay.npy')
    P, Nn, ao, U, V = A[..., :3], A[..., 3:6], np.clip(A[..., 6], 0, 1), A[..., 7], A[..., 8]; x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); front = ss(.02, .12, y); col = pic(tex + '/Map-COL.jpg', U, V); nm = pic(tex + '/Infinite-Level_02_Tangent_SmoothUV.jpg', U, V) * 2 - 1; spec = pic(tex + '/Map-SPEC.jpg', U, V).mean(-1); rg = np.random.default_rng(11)
    lum = col @ np.array((.3, .59, .11)); soft = N.gaussian_filter(lum, 9); red = np.clip(col[..., 0] - col[..., 1], 0, 1); det = lum - soft; R = rho(P) + 9 * (y < .12); lz = z - lipz(x); lips = front * ss(.112, .098, ax) * np.exp(-(lz / .030) ** 4)
    c = np.stack([.600 + .30 * (red - .15), .565 + 0 * red, .535 - .05 * (red - .15)], -1) + 1.75 * det[..., None] * np.array((1, 1.02, 1.03)) + .16 * (soft - soft.mean())[..., None]      # his colour is gone, his pores and his beard are still his
    c = mix(c, (.56, .53, .49), .55 * ss(.05, .5, fbm(P, 6))); c = mix(c, (.60, .46, .43), .45 * ss(.1, .6, fbm(P, 9, 3)) * front)
    H = np.zeros_like(x); wet = .16 + .28 * front * ss(-.1, .5, fbm(P, 11, 5)) + .10 * spec
    # sheared, badly: rows of the clippers, stubble between them, bare at the nape where the blade will come
    hl = np.interp(ax, [0, .07, .15, .20, .235, .27, .31], [.300, .318, .325, .285, .205, .05, -.10]) + .020 * noise(P, 22) + .010 * noise(P, 70); ear = ss(.285, .310, ax + .012 * noise(P, 25)) * ss(.085, .060, z) * ss(-.19, -.16, z) * ss(-.10, -.07, y) * ss(.13, .09, y); fr_ = ss(-.03, .03, y); scalp = (fr_ * ss(-.020, .045, z - hl) + (1 - fr_) * ss(-.24, -.17, z + .02 * noise(P, 20))) * (1 - ear)
    nape = ss(-.03, -.09, z + .03 * noise(P, 16)) * ss(-.04, -.08, y); row = np.sin((x + .10 * np.sin(y * 5)) * 62 + 2.5 * noise(P, 5, 2)); short = .50 + .36 * ss(-.5, .7, row + .5 * noise(P, 13, 4)); grow = scalp * (1 - .95 * nape) * short
    D1, I1 = cells(P * np.array((1, 1, .62)), 105); D2, I2 = cells(P * np.array((1, .7, 1)), 150, 3); st = np.maximum(ss(.52, .22, D1) * (I1 < .15 + grow), .8 * ss(.55, .25, D2) * (I2 < .05 + grow)); c = mix(c, (.40, .385, .375), .55 * scalp * (1 - .8 * nape)); c = mix(c, (.10, .083, .073), np.clip(scalp * (1 - .8 * nape) * st * .92 + .30 * grow, 0, .95)); H += .0020 * st * grow; wet = wet * (1 - .5 * grow)
    # nicks: the hand that held the shears was in a hurry
    for a, b, l, ang in ((.125, .345, .032, .35), (-.20, .285, .022, -.5), (.235, .20, .018, .9)):
        d = (x - a) * np.cos(ang) + (z - b) * np.sin(ang); e = -(x - a) * np.sin(ang) + (z - b) * np.cos(ang); e = e + .004 * np.sin(d * 160); k = np.exp(-(e / (.0040 * np.clip(1 - (d / l) ** 2, .05, 1))) ** 2) * (np.abs(d) < l) * (y > -.1); h = np.exp(-(e / .013) ** 2 - (d / l / 1.2) ** 2) * (y > -.1); c = mix(c, (.42, .20, .18), .55 * h); c = mix(c, (.13, .025, .022), .95 * k); H -= .0035 * k - .0016 * h
        r = np.exp(-((x - a - .6 * l * np.sign(a) - .004 * np.sin(z * 60)) / .0030) ** 2) * ss(b + .004, b - .004, z) * ss(b - .10 * (l / .03), b - .02, z) * (y > 0); c = mix(c, (.12, .035, .030), .80 * r); H += .0009 * r
    # veins at the temple, blue under the grey, and raised
    s = np.stack([ax, y, z], -1); vn = np.zeros_like(x)
    for Q, w in (([(.285, .10, .20), (.292, .11, .13), (.272, .15, .09), (.283, .14, .03)], .0068), ([(.292, .11, .13), (.300, .04, .10), (.312, .00, .16)], .0052), ([(.105, .29, .30), (.085, .305, .22), (.098, .315, .16)], .0055), ([(.272, .15, .09), (.245, .20, .115)], .0045)):
        Q = np.array(Q)
        for i in range(len(Q) - 1): e = Q[i + 1] - Q[i]; h = np.clip(((s - Q[i]) @ e) / (e @ e), 0, 1); d = np.linalg.norm(s - Q[i] - h[..., None] * e + .010 * np.stack([noise(P, 26, 7), noise(P, 26, 8), noise(P, 26, 9)], -1), axis=-1); vn = np.maximum(vn, np.exp(-(d / w) ** 2))
    fine = np.exp(-(noise(P, 15, 12) / .055) ** 2) * ss(.0, .5, noise(P, 7, 13)); c = mix(c, (.40, .43, .47), .62 * vn); c = mix(c, (.44, .45, .49), .22 * fine * front); H += .0052 * vn
    # the eyes: rims rubbed raw, the bags under them, and what runs out
    rim = np.exp(-((R - .97) / .085) ** 2) * (R < 3); c = mix(c, (.47, .13, .11), .92 * rim); c = mix(c, (.50, .25, .23), .60 * np.exp(-(np.clip(R - 1.0, 0, 9) / .30) ** 2)); bag = front * G(s[..., [0, 2]], (.135, -.066), (.075, .024)); c = mix(c, (.40, .30, .34), .62 * bag); soc = front * G(s[..., [0, 2]], (.135, .012), (.12, .088)); c = mix(c, (.36, .285, .30), .42 * soc); wet = np.maximum(wet, .95 * np.exp(-((R - .98) / .12) ** 2))
    tear = np.zeros_like(x)
    for sx, x0, x1, x2, ze, w in ((1, .118, .134, .150, -.36, .0092), (1, .168, .186, .196, -.25, .0060), (-1, .124, .142, .163, -.42, .0100), (-1, .080, .086, .108, -.19, .0055)):
        q = x * sx; cx = np.interp(-z, [.02, .10, .20, .40], [x0, x0 + .3 * (x1 - x0), x1, x2]) + .004 * np.sin(z * 55 + x0 * 90); tear = np.maximum(tear, np.exp(-((q - cx) / w) ** 2) * ss(ze, ze + .02, z) * ss(-.030, -.046, z) * front)
    wet = np.maximum(wet, tear); H += .0024 * tear; c = mix(c, c * np.array((.80, .78, .77)), .75 * tear); dirt = front * ss(-.05, .55, fbm(P, 5, 21)) * (1 - tear); c = mix(c, c * np.array((.70, .66, .60)), .55 * dirt); c = c + (.050 * np.exp(-((tear - .35) / .2) ** 2) * dirt)[..., None]
    # the mouth: blue lips, holes, old blood
    c = mix(c, np.stack([.42 + .9 * det, .285 + .7 * det, .29 + .7 * det], -1), .85 * lips); c = mix(c, (.10, .035, .032), front * .95 * np.exp(-(lz / .0052) ** 2) * ss(.112, .100, ax)); crust = np.zeros_like(x); pull = np.zeros_like(x)
    for i, (xa, xb, u, l) in enumerate(HOLES):
        for x0, dz in ((xa, u), (xb, -l)):
            z0 = lipz(x0) + dz; d = np.hypot(x - x0, z - z0); an = np.arctan2(z - z0, x - x0); k = np.exp(-(d / .0066) ** 2) * front; c = mix(c, (.46, .215, .19), .60 * np.exp(-(d / .021) ** 2) * front); crust = np.maximum(crust, front * ss(.0155 + .006 * noise(P, 90, i), .0085, d)); H -= .009 * k; pull += np.exp(-((d - .018) / .013) ** 2) * front * np.cos(an * 9 + i * 2.1 + 2 * noise(P, 40)); c = mix(c, (.045, .012, .012), .95 * k)
            if (i * 2 + (dz < 0)) in (1, 5, 8, 11, 15): L = (.085, .05, .035, .12, .06)[(i + (dz < 0)) % 5]; r = np.exp(-((x - x0 - .003 * np.sin(z * 90)) / .0040) ** 2) * ss(z0 + .002, z0 - .004, z) * ss(z0 - L, z0 - L * .8, z) * front; crust = np.maximum(crust, .9 * r)
        e = np.clip(((z - lipz(xb) + l) / (u + l)), 0, 1); d = np.abs(x - (xb + (xa - xb) * e)); c = mix(c, c * .42, .8 * front * np.exp(-(d / .011) ** 2) * (np.abs(lz) < .042))      # the shadow of the thread
    c = mix(c, np.stack([.165 + .05 * noise(P, 70), .040 + 0 * x, .032 + 0 * x], -1), .90 * crust); H += .0022 * pull + .0018 * crust * (1 + noise(P, 120)); wet = np.where(crust > .3, .30, wet)
    # rope burn, sweat, the shade of everything
    c = mix(c, (.40, .20, .17), .55 * np.exp(-((z + .505 + .03 * x) / .022) ** 2) * ss(-.2, .5, fbm(P, 24))); DS, IS = cells(P, 46, 9); sw = np.sqrt(np.clip(1 - (DS / (.10 + .30 * IS)) ** 2, 0, 1)) * (IS > .45) * front * ss(.02, .16, z) * (1 - grow); H += .0022 * sw; wet = np.maximum(wet, .85 * sw)
    c = np.clip(c, 0, 1) * (.34 + .66 * np.clip(ao * 1.10, 0, 1) ** .85)[..., None]; H = H + .0007 * noise(P, 150, 41) * (1 - lips)
    su, sv = slope(N.gaussian_filter(H, .6), P); su = np.clip(su, -1.6, 1.6) - 1.0 * nm[..., 0] / np.maximum(.35, nm[..., 2]) * 1.15; sv = np.clip(sv, -1.6, 1.6) + 1.0 * nm[..., 1] / np.maximum(.35, nm[..., 2]) * 1.15
    return c, su, sv, wet
def save(c, su, sv, wet, a):
    k = int(TOP * S); f = lambda n, v: (np.save(f'{out}/{n}_{a}.npy', (v if a == 'head' else v[k:]).astype(np.float32))); f('c', c); f('n', np.stack([su, sv, wet], -1))
def sheet():
    L = lambda n: np.concatenate([np.load(f'{out}/{n}_head.npy'), np.load(f'{out}/{n}_hand.npy') if os.path.exists(f'{out}/{n}_hand.npy') else np.full((S - int(TOP * S), S, 3), .5 if n == 'c' else 0., np.float32)]); c, n = L('c'), L('n')
    Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(out + '/man.webp', quality=86, method=6); q = np.stack([.5 - n[..., 0] * .25, .5 - n[..., 1] * .25, n[..., 2]], -1); Image.fromarray((np.clip(q, 0, 1) * 255).astype('uint8')).save(out + '/man_n.webp', quality=88, method=6); print({f: os.path.getsize(f'{out}/{f}') for f in ('man.webp', 'man_n.webp')})
if 'head' in sys.argv: head(); lay()
if 'paint' in sys.argv: save(*paint(), 'head'); sheet()
