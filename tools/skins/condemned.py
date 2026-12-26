# The man of "After You" (src/combat/vmHeadsman.js): the head and the hands of the one whose turn it is, and of the one who is doing it.
#   python -I condemned.py <LeePerrySmith.glb> <dir with Map-COL.jpg, Map-SPEC.jpg, Infinite-Level_02_Tangent_SmoothUV.jpg> <arms.glb> <out dir> [head] [paint] [hand] [pack]      pack: → src/assets/skins/condemned.glb, condemned.webp, condemned_n.webp, condemned_hand.webp, condemned_hand_n.webp
# Infinite, 3D Head Scan by Lee Perry-Smith (www.triplegangers.com), CC BY 3.0: three.js/examples/models/gltf/LeePerrySmith. Here: starved, sheared, his eyes torn open, his mouth sewn shut.
# Head space: x right, y toward the hunter, z up; HS (headsman.py) metres to a unit, the joint between the ears. Out: head.npz, man.webp (colour), man_n.webp (R G the normal, across and up, beside that of the few triangles; B how wet); hand.npz, hand.webp, hand_n.webp (the same, but R G along the sheet: one sheet for two hands that hang differently).
# The hands are those of arms.glb without claws, gold and cracks: MakeHuman's (CC0), on the hunter's skeleton.
import sys, os, json, shutil, struct, numpy as np; from PIL import Image; from scipy import ndimage as N; from scipy.spatial import cKDTree
A_ = [a for a in sys.argv[1:] if a not in ('head', 'paint', 'hand', 'pack')]; scan, tex, arms, out = A_[-4:]; os.makedirs(out, exist_ok=True); S = 1024; TOP = 1.0; HS = 0.052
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
EX, EZ, ER, EW = 0.1265, 0.004, 0.0575, 0.0610; MZ = -0.2462      # eyes: where, how big the ball, half the slit; mouth
def warp(uv):   # the face is what one sees: it gets three times the room of the back of the head
    u, v = uv[..., 0] - 0.5, uv[..., 1]; a = np.abs(u); w = np.interp(a, [0, .16, .24, .50], [0, .335, .405, .497]); return np.stack([0.5 + np.sign(u) * w, np.interp(v, [0, .10, .24, .58, .75, 1.0], [.004, .08, .25, .83, TOP - .015, TOP - .004])], -1)
# where the needle went in: x at the top, x below, how far from the line up and down
HOLES = [(-.081, -.072, .024, .022), (-.057, -.052, .034, .029), (-.034, -.021, .029, .037), (-.006, -.004, .038, .030), (.019, .026, .030, .039), (.046, .044, .037, .028), (.076, .069, .023, .029)]
lipz = lambda x: MZ - .9 * x * x - 90 * np.minimum(x * x, .012) ** 2      # where his lips meet, measured

def rho(p):
    X = (np.abs(p[..., 0]) - EX) / EW; Z = p[..., 2] - EZ - .003 * X; h = np.where(Z > 0, .0325, .0235); return (np.abs(X) ** 1.8 + np.abs(Z / h) ** 1.8) ** (1 / 1.8)      # 1 on the edge of the lids: wide open, and no wider than lids go

def whole(bm):   # only what hangs together with the most of it stays
    left, most = set(bm.verts), set()
    while left:
        s = [left.pop()]; one = set(s)
        while s:
            for e in s.pop().link_edges:
                for w in e.verts:
                    if w not in one: one.add(w); left.discard(w); s.append(w)
        most = max(most, one, key=len)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in most], context='VERTS')
def load():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=scan); o = next(o for o in bpy.context.scene.objects if o.type == 'MESH'); bpy.context.view_layer.objects.active = o
    M = np.array(o.matrix_world); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    for v in bm.verts: q = M @ np.array((*v.co, 1)); v.co = (-q[0] / 4.857 - .0206, (-q[1] - 2.515) / 4.857 + .44, (q[2] - 1.70) / 4.857 + .012)
    # the inside of his mouth is in the scan too: out with it, or it comes through the cheeks
    T = BVHTree.FromBMesh(bm); face = lambda x, z: max((h[0].y for h in (T.ray_cast(Vector((x, 1, z + e)), Vector((0, -1, 0))) for e in (-.014, 0, .014)) if h[0]), default=-9); bmesh.ops.delete(bm, geom=[v for v in bm.verts if abs(v.co.x) < .20 and -.36 < v.co.z < -.16 and v.co.y > -.08 and v.co.y < face(v.co.x, v.co.z) - .055], context='VERTS')
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -.60), plane_no=(0, 0, 1), clear_inner=True); whole(bm); bm.to_mesh(o.data); bm.free(); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 2; bpy.ops.object.modifier_apply(modifier='s'); return o
def arr(m):
    n = len(m.vertices); p = np.zeros(n * 3); m.vertices.foreach_get('co', p); m.calc_loop_triangles(); t = np.zeros(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t); l = np.zeros(len(t), int); m.loop_triangles.foreach_get('loops', l); uv = np.zeros(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', uv); return p.reshape(-1, 3), t.reshape(-1, 3), l.reshape(-1, 3), uv.reshape(-1, 2)
def vnorm(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

def starve(p, n):
    """What was done to him, as a displacement of the scan."""
    s = p.copy(); s[:, 0] = np.abs(s[:, 0]); sg = np.sign(p[:, 0]); front = ss(-.02, .10, p[:, 1]); d = np.zeros_like(p); wv = noise(p, 9, 6); push = lambda k: d.__iadd__(n * k[:, None])
    as_ = 1 + .10 * sg * 1.0      # no face is the same on both sides
    push(-.052 * as_ * G(s, (.205, .20, -.205), (.075, .13, .095))); push(-.030 * G(s, (.150, .27, -.185), (.045, .09, .060))); push(-.024 * G(s, (.30, .10, .115), (.07, .13, .085))); push(.012 * G(s, (.225, .20, -.080), (.060, .10, .026)))      # cheeks, temples, the bone that stands between them
    push(-.017 * G(s, (.075, .30, -.018), (.030, .09, .050))); push(-.014 * G(s, (.150, .28, -.095), (.080, .10, .022))); push(.007 * G(s, (.145, .30, -.066), (.055, .09, .014)))      # the sockets, the bags
    push(-.016 * G(s, (.13, .24, -.40), (.05, .10, .04))); push(.012 * G(s, (.265, .02, -.300), (.05, .09, .06)))      # under the jaw; the muscle he bites with
    push(.007 * G(s, (.16, .31, .108), (.09, .10, .018)))      # the ridge of the brow
    d[:, 2] += front * (.044 * G(s[:, [0, 2]], (.055, .110), (.055, .050)) - .010 * G(s[:, [0, 2]], (.230, .085), (.055, .045)))      # brows: up in the middle
    d[:, 0] -= np.tanh(p[:, 0] / .022) * .010 * front * G(s[:, [0, 2]], (.045, .115), (.045, .035))
    for z0, a, w in ((.185, .016, .0075), (.222, .020, .0085), (.262, .014, .0080)): push(-.0052 * (1 + .8 * wv) * front * np.exp(-((s[:, 2] - z0 - a * np.cos(s[:, 0] * 14) - .008 * wv) / w) ** 2) * ss(.23, .07, s[:, 0] + .05 * wv))      # forehead
    fold = np.interp(s[:, 2], [-.36, -.28, -.20, -.13], [.165, .148, .110, .068]); push(-.011 * front * np.exp(-((s[:, 0] - fold) / .012) ** 2) * ss(-.38, -.30, s[:, 2]) * ss(-.12, -.16, s[:, 2]))
    k = front * G(s[:, [0, 2]], (.100, MZ), (.040, .040)); d[:, 0] += sg * .016 * k; d[:, 2] -= .008 * k; d[:, 1] -= .012 * k      # the corners, dragged back
    c = front * np.exp(-((p[:, 2] - MZ) / .042) ** 2) * ss(.135, .085, s[:, 0]); d[:, 1] -= .012 * c      # lips drawn in between the teeth
    nk = ss(-.40, -.50, p[:, 2]); a = s[:, 0]; push(nk * (.020 * np.exp(-((a - (.060 - .25 * (p[:, 2] + .5))) / .020) ** 2) * front - .018 * np.exp(-(a / .032) ** 2) * front * ss(-.52, -.60, p[:, 2]) + .016 * np.exp(-((a - (.150 + .20 * (p[:, 2] + .5))) / .022) ** 2) * front - .014 * np.exp(-((a - .100) / .022) ** 2) * front))      # the cords of the neck
    low = ss(-.36, -.60, p[:, 2]); d[:, 1] += .15 * low * ss(-.02, -.30, p[:, 1]); d[:, 0] -= .20 * low * p[:, 0]      # a thin nape: the hood is tied close
    q = p + d
    # stitches: the skin is gathered to every hole
    for xa, xb, u, l in HOLES:
        for x0, dz in ((xa, u), (xb, -l)):
            z0 = lipz(x0) + dz; r = np.hypot(q[:, 0] - x0, (q[:, 2] - z0)); g = np.exp(-(r / .016) ** 2) * front; q[:, 1] -= .0110 * g; q[:, 2] -= np.sign(dz) * .0080 * np.exp(-(r / .022) ** 2) * front
    xs = np.array([(a + b) / 2 for a, b, *_ in HOLES]); gap = np.abs(q[:, 0:1] - xs).min(1); z = q[:, 2] - lipz(q[:, 0]); q[:, 1] += .0085 * front * ss(.004, .013, gap) * np.exp(-((np.abs(z) - .015) / .012) ** 2) * ss(.105, .085, np.abs(q[:, 0]))      # between two of them it swells
    return q
    return close(q)
    z = q[:, 2] - lipz(q[:, 0]); I = np.where((np.abs(q[:, 0]) < .14) & (np.abs(z) < .055) & (q[:, 1] > .1))[0]; g = 56; gx = np.clip(((q[I, 0] + .14) / .28 * g).astype(int), 0, g - 1); gz = np.clip(((z[I] + .055) / .11 * 24).astype(int), 0, 23); M = np.full((g, 24), 0.); np.maximum.at(M, (gx, gz), q[I, 1]); K = np.array([np.interp(np.arange(24), [0, 5, 18, 23], m[[0, 5, 18, 23]]) for m in M]); K = np.maximum(M, K - .012); K = N.gaussian_filter(K, (1.2, 1.2)); y = N.map_coordinates(K, [(q[I, 0] + .14) / .28 * g - .5, (z[I] + .055) / .11 * 24 - .5], order=1, mode='nearest'); d = y - q[I, 1]; q[I, 1] = np.where(d > .004, y - .004 - .003 * np.exp(-(z[I] / .006) ** 2), q[I, 1]); return q

def head():
    o = load(); m = o.data; p, t, l, uv = arr(m); n = vnorm(p, t); P0 = p.copy(); p = starve(p, n)
    # the eyes. Whatever of the lids lies inside goes, the edge is laid on the ball and rolled in
    m0 = (np.abs(np.abs(P0[:, 0]) - EX) < .02) & (np.abs(P0[:, 2] - EZ) < .02) & (P0[:, 1] > .1); EY = np.percentile(P0[m0][:, 1], 80) - .006 - ER; print('eye y', EY); R = rho(p); fr = p[:, 1] > .12; sg = np.sign(p[:, 0]); dx = np.abs(p[:, 0]) - EX; dz = p[:, 2] - EZ; ball = EY + np.sqrt(np.clip((ER * 1.13) ** 2 - dx ** 2 - dz ** 2, 0, 1)); k = ss(1.75, 1.02, R) * fr * ss(1.45, 1.0, np.hypot(dx, dz) / ER); p[:, 1] = p[:, 1] * (1 - k) + np.maximum(ball + .004, p[:, 1] - .03 * k) * k
    p[:, 1] -= .012 * fr * np.exp(-((R - 1.33) / .10) ** 2) * ss(.010, .03, dz) - .006 * fr * np.exp(-((R - 1.14) / .08) ** 2)
    m.vertices.foreach_set('co', p.ravel()); bm = bmesh.new(); bm.from_mesh(m); bm.verts.ensure_lookup_table(); ins = (R < 1.03) & fr; bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(ins[v.index] for v in f.verts)], context='FACES'); bm.normal_update(); hid = [v for v in bm.verts if v.co.y > .1 and v.normal.y < .05 and float(rho(np.array(v.co))) < 1.5]; bmesh.ops.delete(bm, geom=hid, context='VERTS'); whole(bm); U = bm.loops.layers.uv[0]; bm.normal_update()
    E = [e for e in bm.edges if e.is_boundary and all(abs(abs(v.co.x) - EX) < .10 and abs(v.co.z - EZ) < .07 and v.co.y > .12 for v in e.verts)]
    for v in {v for e in E for v in e.verts}:
        for _ in range(6): c = np.array(v.co); r = float(rho(c)); s = np.sign(c[0]); cx = s * EX; v.co.x = cx + (c[0] - cx) / r; v.co.z = EZ + (c[2] - EZ) / r
        a, b = abs(v.co.x) - EX, v.co.z - EZ; v.co.y = max(EY + np.sqrt(max(0, (ER * 1.10) ** 2 - a * a - b * b)), v.co.y - .010)
    # the edge of the lids has a thickness, turns in, and goes on behind the ball; in the corners there is flesh. Laid by itself, clean, under the edge of the skin
    LP, LU, LI = [], [], []; K = 30
    for sd in (-1, 1):
        rim = [v for v in {v for e in E for v in e.verts} if v.co.x * sd > 0]; X = np.array([(v.co.x, v.co.z, 1) for v in rim]); Y = np.array([v.link_loops[0][U].uv[:] for v in rim]); ok = np.linalg.norm(Y - np.median(Y, 0), axis=1) < .12
        for _ in range(4): M = np.linalg.lstsq(X[ok], Y[ok], rcond=None)[0]; e = np.linalg.norm(X @ M - Y, axis=1); ok = e < 2.5 * np.median(e[ok]) + 1e-4
        print('lids', ok.sum(), 'of', len(ok)); an = np.arange(K) * 2 * np.pi / K; Q = np.stack([sd * (EX + EW * np.cos(an)), 0 * an, EZ + .028 * np.sin(an)], 1); r = rho(Q); a0, b0 = (np.abs(Q[:, 0]) - EX) / r, (Q[:, 2] - EZ) / r; T = cKDTree(X[:, :2]); d, h = T.query(np.stack([sd * (EX + a0), EZ + b0], 1), 4); ye = np.array([[rim[k].co.y for k in q] for q in h]).mean(1); base = len(LP) * K
        for kk, back, rr, most, far in ((1.05, .0035, 0, 9, .97), (.985, -.0010, 0, 9, .90), (.945, .0050, 0, 9, .80), (.89, 0, 1.012, .97, .68), (.80, 0, .955, .92, .55)):
            a, b = a0 * kk, b0 * kk; q = np.minimum(1, most * ER / np.hypot(a, b)); a, b = a * q, b * q; y = ye - back if not rr else EY + np.sqrt(np.maximum(0, (ER * rr) ** 2 - a * a - b * b)); LP.append(np.stack([sd * (EX + a), y, EZ + b], 1)); LU.append(np.stack([sd * (EX + a0 * far), EZ + b0 * far, 1 + 0 * a0], 1) @ M)
        for u in range(4):
            for k in range(K): c = [base + u * K + k, base + u * K + (k + 1) % K, base + (u + 1) * K + (k + 1) % K, base + (u + 1) * K + k]; c = c if sd < 0 else c[::-1]; LI += [(c[0], c[1], c[2]), (c[0], c[2], c[3])]
    LP, LU, LI = np.vstack(LP), np.vstack(LU), np.array(LI); LN = vnorm(LP, LI); print('lid normals to the hunter:', LN[K * 2:K * 3, 1].mean())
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
        TH.append((np.array(C), .0056))
    x, z = HOLES[-1][1], lipz(HOLES[-1][1]) - HOLES[-1][3]
    for q in ([(0, .000), (.010, -.012), (.013, -.034), (.022, -.058)], [(0, .002), (.004, -.016), (-.002, -.030), (.003, -.041)]): C = np.array([(x + a, surf(x + a, z + b) + .008, z + b) for a, b in q]); TH.append((np.array([[np.interp(k, np.linspace(0, 1, len(C)), C[:, j]) for j in range(3)] for k in np.linspace(0, 1, 7)]), .0050))
    TP, TI, TC = [], [], []
    for C, r in TH:
        d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; b0 = sum(map(len, TP))
        for i, c in enumerate(C): a = np.cross(d[i], (1, .2, 0)); a /= np.linalg.norm(a); b = np.cross(d[i], a); g = np.arange(5) * 2 * np.pi / 5; TP.append(c + r * (.85 + .15 * np.sin(i * 2.1)) * (np.cos(g)[:, None] * a + np.sin(g)[:, None] * b))
        for i in range(len(C) - 1):
            for j in range(5): a, b = b0 + i * 5 + j, b0 + i * 5 + (j + 1) % 5; TI += [(a, b, a + 5), (b, b + 5, a + 5)]
    b0 = sum(map(len, TP)); X = np.linspace(-.105, .105, 9); TP.append(np.array([(x, surf(x, lipz(x) + .045) - .040, lipz(x) + dz) for x in X for dz in (-.03, .03)])); TI += [t for k in range(8) for t in ((b0 + k * 2, b0 + k * 2 + 1, b0 + k * 2 + 2), (b0 + k * 2 + 1, b0 + k * 2 + 3, b0 + k * 2 + 2))]      # behind the lips it is dark
    TP = np.vstack(TP); TI = np.array(TI); print('thread tris', len(TI))
    # fewer triangles where nobody looks
    P1 = p; vg = o.vertex_groups.new(name='w'); s = np.abs(p); w = ss(1.9, 1.15, rho(p)) * (p[:, 1] > .1) + ss(.16, .10, s[:, 0]) * np.exp(-((p[:, 2] - MZ) / .07) ** 2) * (p[:, 1] > .1) + .35 * ss(.10, .22, p[:, 1]) + .5 * ss(.30, .33, s[:, 0]) * (p[:, 2] > -.3); w = np.clip(1 - w, .02, .42)
    for q in range(20): I = np.where((w * 19.999).astype(int) == q)[0]; vg.add(I.tolist(), (q + .5) / 20, 'REPLACE') if len(I) else None
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = 5400 / len(t); md.vertex_group = 'w'; md.vertex_group_factor = 1.0; md.use_symmetry = False; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); lp, lt, ll, luv = arr(o.data); key = {}; V, I = [], []
    for a, b in zip(lt.ravel(), ll.ravel()): k = (a, round(luv[b, 0], 4), round(luv[b, 1], 4)); I.append(key.setdefault(k, len(key))); V.append((a, *luv[b])) if key[k] == len(V) else None
    V = np.array(V); vi = V[:, 0].astype(int); q = lp[vi]; e, j = cKDTree(P1).query(q); ln = vnorm(lp, lt)[vi] * .35 + n[j] * .65; ln /= np.linalg.norm(ln, axis=1)[:, None]; s = np.abs(q)
    mus = np.clip(G(np.c_[s[:, 0], q[:, 1:]], (.245, .06, -.27), (.07, .13, .10)) + .9 * G(np.c_[s[:, 0], q[:, 1:]], (.175, .22, -.235), (.06, .10, .06)) + .5 * G(np.c_[s[:, 0], q[:, 1:]], (.30, .05, .09), (.05, .10, .06)), 0, 1); lip = ss(.17, .11, s[:, 0]) * np.exp(-((q[:, 2] - MZ) / .055) ** 2) * (q[:, 1] > .1)
    z = 0 * LP[:, 0]; k = len(q); np.savez(out + '/head.npz', p=np.vstack([q, LP]), n=np.vstack([ln, LN]), uv=warp(np.vstack([V[:, 1:], LU])), i=np.vstack([np.array(I).reshape(-1, 3), LI + k]), mus=np.r_[mus, z], lip=np.r_[lip, z], tp=TP, ti=TI, ey=EY, vi=j); print('head tris', len(I) // 3, 'verts', len(V)); k = len(p); np.savez(out + '/bake.npz', p=np.vstack([p, LP]), t=np.vstack([t, LI + k]), uv=np.vstack([uv[l], LU[LI]]), n=np.vstack([n, LN]), ao=np.r_[AO, .75 + 0 * LP[:, 0]])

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
    B = np.load(out + '/bake.npz'); t = B['t']; F = np.concatenate([B['p'][t], B['n'][t], B['ao'][t][..., None], B['uv']], -1); W = warp(B['uv']); L = np.load(out + '/head.npz')
    def full(A): near = N.distance_transform_edt(np.isnan(A[..., 0]), return_distances=False, return_indices=True); return A[near[0], near[1]].astype(np.float32)
    np.save(out + '/lay.npy', np.concatenate([full(raster(W, t, F)), full(raster(L['uv'][L['i']], L['i'], L['n'][L['i']]))], -1))
def paint():
    A = np.load(out + '/lay.npy')
    P, Nn, ao, U, V = A[..., :3], A[..., 3:6], np.clip(A[..., 6], 0, 1), A[..., 7], A[..., 8]; x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); front = ss(.02, .12, y); col = pic(tex + '/Map-COL.jpg', U, V); nm = pic(tex + '/Infinite-Level_02_Tangent_SmoothUV.jpg', U, V) * 2 - 1; spec = pic(tex + '/Map-SPEC.jpg', U, V).mean(-1); rg = np.random.default_rng(11)
    lum = col @ np.array((.3, .59, .11)); soft = N.gaussian_filter(lum, 9); red = np.clip(col[..., 0] - col[..., 1], 0, 1); det = lum - soft; R = rho(P) + 9 * (y < .12); lz = z - lipz(x); lips = front * ss(.108, .088, ax) * np.exp(-(lz / .027) ** 4)
    c = np.stack([.640 + .30 * (red - .15), .630 + 0 * red, .625 - .05 * (red - .15)], -1) + 1.75 * det[..., None] * np.array((1, 1.02, 1.03)) + .16 * (soft - soft.mean())[..., None]      # his colour is gone, his pores and his beard are still his
    c = mix(c, (.57, .58, .56), .50 * ss(.05, .5, fbm(P, 6))); c = mix(c, (.62, .50, .485), .38 * ss(.1, .6, fbm(P, 9, 3)) * front)
    H = np.zeros_like(x); wet = .14 + .18 * front * ss(-.1, .5, fbm(P, 11, 5)) + .10 * spec
    # sheared, badly: rows of the clippers, stubble between them, bare at the nape where the blade will come
    hl = np.interp(ax, [0, .07, .15, .20, .235, .27, .31], [.300, .318, .325, .285, .205, .05, -.10]) + .020 * noise(P, 22) + .010 * noise(P, 70); ear = ss(.285, .310, ax + .012 * noise(P, 25)) * ss(.085, .060, z) * ss(-.19, -.16, z) * ss(-.10, -.07, y) * ss(.13, .09, y); fr_ = ss(-.03, .03, y); scalp = (fr_ * ss(-.020, .045, z - hl) + (1 - fr_) * ss(-.24, -.17, z + .02 * noise(P, 20))) * (1 - ear)
    nape = ss(-.03, -.09, z + .03 * noise(P, 16)) * ss(-.04, -.08, y); row = np.sin((x + .10 * np.sin(y * 5)) * 62 + 2.5 * noise(P, 5, 2)); short = np.clip(.50 + .22 * row + .30 * noise(P, 9, 4) + .16 * noise(P, 24, 5), .08, 1); bare = ss(.40, .62, noise(P, 7, 15) + .22 * noise(P, 34, 16) + .15 * noise(P, 90, 17)); grow = scalp * (1 - .95 * nape) * short * (1 - .75 * bare)
    t = np.array((0, -.12, .46)) - P; t -= (t * Nn).sum(-1, keepdims=True) * Nn; t /= np.linalg.norm(t, axis=-1, keepdims=True) + 1e-6; hair = sum(noise(P + t * (k * .0042), 230, 6) for k in range(-3, 4)) / 7; hair = .5 + 1.15 * hair + .45 * noise(P, 330, 8)      # it lies away from the crown, finer than the sheet can show: a grain, not strokes
    c = mix(c, (.33, .315, .30), .50 * scalp * (1 - .7 * nape)); c = mix(c, (.095, .078, .068), np.clip(grow * (.45 + .75 * hair), 0, .93)); H += .0030 * grow * hair; wet = wet * (1 - .6 * grow)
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
    rim = np.where(R < 1, 1, np.exp(-((R - 1) / .10) ** 2)) * (R < 3); c = mix(c, (.56, .29, .26), .85 * rim); c = mix(c, (.13, .085, .075), .60 * np.exp(-((R - 1.09) / .055) ** 2) * ss(-.004, .010, z - EZ)); c = mix(c, (.47, .25, .235), .50 * np.exp(-(np.clip(R - 1.0, 0, 9) / .55) ** 2)); bag = front * G(s[..., [0, 2]], (.128, -.056), (.070, .022)); c = mix(c, (.38, .305, .355), .72 * bag); soc = front * G(s[..., [0, 2]], (.128, .004), (.115, .080)); c = mix(c, (.36, .285, .30), .42 * soc); wet = np.maximum(wet, .95 * np.exp(-((R - .98) / .12) ** 2))
    tear = np.zeros_like(x)
    for sx, x0, x1, x2, ze, w in ((1, .118, .134, .150, -.36, .0092), (1, .168, .186, .196, -.25, .0060), (-1, .124, .142, .163, -.42, .0100), (-1, .080, .086, .108, -.19, .0055)):
        q = x * sx; cx = np.interp(-z, [.02, .10, .20, .40], [x0, x0 + .3 * (x1 - x0), x1, x2]) + .004 * np.sin(z * 55 + x0 * 90); tear = np.maximum(tear, np.exp(-((q - cx) / w) ** 2) * ss(ze, ze + .02, z) * ss(-.014, -.026, z) * front)
    wet = np.maximum(wet, tear); H += .0024 * tear; c = mix(c, c * np.array((.80, .78, .77)), .75 * tear); dirt = front * ss(-.05, .55, fbm(P, 5, 21)) * (1 - tear); c = mix(c, c * np.array((.70, .66, .60)), .55 * dirt); c = c + (.050 * np.exp(-((tear - .35) / .2) ** 2) * dirt)[..., None]
    # the mouth: blue lips, holes, old blood
    c = mix(c, np.stack([.500 + .9 * det, .405 + .8 * det, .425 + .8 * det], -1), .80 * lips); c = mix(c, (.10, .035, .032), front * .95 * np.exp(-(lz / .0040) ** 2) * ss(.106, .092, ax)); crust = np.zeros_like(x); pull = np.zeros_like(x)
    for i, (xa, xb, u, l) in enumerate(HOLES):
        for x0, dz in ((xa, u), (xb, -l)):
            z0 = lipz(x0) + dz; d = np.hypot(x - x0, z - z0); an = np.arctan2(z - z0, x - x0); k = np.exp(-(d / .0066) ** 2) * front; c = mix(c, (.52, .27, .25), .50 * np.exp(-(d / .017) ** 2) * front); q = (.0125, .0090, .0145, .0085, .0110)[(i * 3 + (dz < 0)) % 5]; crust = np.maximum(crust, front * ss(q * (1.05 + .30 * np.clip(noise(P, 90, i), -1, 1)), q * .6, d)); H -= .009 * k; pull += np.exp(-((d - .018) / .013) ** 2) * front * np.cos(an * 9 + i * 2.1 + 2 * noise(P, 40)); c = mix(c, (.045, .012, .012), .95 * k)
            if (i * 2 + (dz < 0)) in (1, 5, 8, 11, 15): L = (.085, .05, .035, .12, .06)[(i + (dz < 0)) % 5]; r = np.exp(-((x - x0 - .003 * np.sin(z * 90)) / .0040) ** 2) * ss(z0 + .002, z0 - .004, z) * ss(z0 - L, z0 - L * .8, z) * front; crust = np.maximum(crust, .9 * r)
        e = np.clip(((z - lipz(xb) + l) / (u + l)), 0, 1); d = np.abs(x - (xb + (xa - xb) * e)); c = mix(c, c * .50, .7 * front * np.exp(-(d / .0075) ** 2) * (np.abs(lz) < .042))      # the shadow of the thread
    c = mix(c, np.stack([.165 + .05 * noise(P, 70), .040 + 0 * x, .032 + 0 * x], -1), .90 * crust); H += .0022 * pull + .0018 * crust * (1 + noise(P, 120)); wet = np.where(crust > .3, .30, wet) * (1 - .85 * front * np.exp(-(lz / .015) ** 2) * ss(.12, .10, ax))
    # rope burn, sweat, the shade of everything
    c = mix(c, (.40, .20, .17), .55 * np.exp(-((z + .505 + .03 * x) / .022) ** 2) * ss(-.2, .5, fbm(P, 24))); DS, IS = cells(P, 46, 9); sw = np.sqrt(np.clip(1 - (DS / (.10 + .30 * IS)) ** 2, 0, 1)) * (IS > .72) * front * ss(.02, .16, z) * (1 - grow); H += .0012 * sw; wet = np.maximum(wet, .85 * sw)
    wet = wet * (1 - .85 * front * np.exp(-((lz + .004) / .013) ** 2) * ss(.125, .100, ax))      # where the lips meet they are dry, or the sky draws a line there
    nose = (ax < .080) * ss(-.175, -.165, z) * ss(-.07, -.08, z) * ss(.24, .26, y) * ss(.46, .22, ao); c = mix(c, (.045, .018, .016), .95 * nose); wet = wet * (1 - nose)
    c = np.clip(c, 0, 1) * (.34 + .66 * np.clip(ao * 1.10, 0, 1) ** .85)[..., None]; H = H + .0004 * noise(P, 150, 41) * (1 - lips)
    su, sv = slope(N.gaussian_filter(H, .6), P); su = np.clip(su, -1.6, 1.6) - 0.85 * nm[..., 0] / np.maximum(.35, nm[..., 2]); sv = np.clip(sv, -1.6, 1.6) + 0.85 * nm[..., 1] / np.maximum(.35, nm[..., 2])
    un = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9); f = Nn - su[..., None] * un(np.gradient(P, axis=1)) - sv[..., None] * un(np.gradient(P, axis=0)); f = un(f)[..., [0, 2, 1]]; l = un(A[..., 9:12])[..., [0, 2, 1]]; a = un(np.cross((0, 1., 0), l)); b = np.cross(l, a)      # as the gun has it: y up. The same two lines are in the shader
    return c, np.stack([.5 + .5 * (f * a).sum(-1), .5 + .5 * (f * b).sum(-1), wet], -1)
def sheet(c, n):
    for v, f, q in ((c, 'man', 86), (n, 'man_n', 90)): Image.fromarray((np.clip(v, 0, 1) * 255).astype('uint8')).save(f'{out}/{f}.webp', quality=q, method=6); print(f, os.path.getsize(f'{out}/{f}.webp'))
# ---- his hands. In the space of arms.glb (the left one: x along the arm, y the back of it, z the thumb) until `hang`; then as the hole in the board has it: z to the hunter, y up, built for the right of the gun
HF = ['thumb', 'point', 'middle', 'ring', 'pink']; HZ = .195; HOLE = np.array((.0245, .0010, 0))
# how much the wrist and every joint is bent, degrees: he has given up holding them; of the other two fingers are still pulling
HANGS = [dict(wrist=(50, -4, 7), thumb=(8, 12, 16), point=(20, 30, 14), middle=(30, 38, 20), ring=(36, 42, 24), pink=(34, 38, 22), fan=(4, 1, -2, -6)), dict(wrist=(38, 7, -9), thumb=(18, 26, 30), point=(17, 27, 15), middle=(41, 52, 28), ring=(50, 58, 32), pink=(30, 34, 20), fan=(7, 0, -1, -8))]
def hand():
    b = open(arms, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; Q = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i): a = Q['accessors'][i]; v = Q['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(B, {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], c)
    k = Q['skins'][0]; names = [Q['nodes'][j]['name'] for j in k['joints']]; bind = np.linalg.inv(acc(k['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)); J = {m[2:]: bind[i, :3, 3] for i, m in enumerate(names) if m[0] == 'L'}; q = next(q for m in Q['meshes'] for q in m['primitives'] if Q['materials'][q['material']]['name'] == 'bare'); at = q['attributes']
    p, uv, w = acc(at['POSITION']).astype(float), acc(at['TEXCOORD_0']).astype(float), acc(at['WEIGHTS_0']).astype(float); jt = acc(at['JOINTS_0']); W = np.zeros((len(p), len(names))); np.add.at(W, (np.arange(len(p))[:, None], jt), w); W /= W.sum(1, keepdims=True); JN = list(J); W = W[:, [names.index('L_' + m) for m in JN]]
    t = acc(q['indices']).reshape(-1, 3).astype(int); t = t[(p[t][:, :, 0] > .548).all(1)]; arm = (uv[t][:, :, 1].max(1) > .70); u = uv[t] / .70; u[arm] = (uv[t[arm]] - (.0, .72)) * (.80, .86) + (.508, .47); u[arm] /= .70      # the sheet: the hand as it was, the stump of the arm beside it
    bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.meshes.new('h'); m.from_pydata(p.tolist(), [], t.tolist()); m.uv_layers.new(); m.uv_layers[0].data.foreach_set('uv', u.ravel()); o = bpy.data.objects.new('h', m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); end = [e for e in bm.edges if e.is_boundary and max(v.co.x for v in e.verts) < .60]; cap = bmesh.ops.contextual_create(bm, geom=end)['faces']; cap = bmesh.ops.triangulate(bm, faces=cap)['faces']
    for g in cap: [setattr(l[bm.loops.layers.uv[0]], 'uv', (.999, .999)) for l in g.loops]
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(m); bm.free(); d = o.modifiers.new('s', 'SUBSURF'); d.levels = 1; d.uv_smooth = 'NONE'; bpy.ops.object.modifier_apply(modifier='s'); P, T, L, U = arr(m); K0 = cKDTree(p)
    def weigh(x): e, i = K0.query(x, 4); e = 1 / (e + 1e-5); return (W[i] * (e / e.sum(1, keepdims=True))[..., None]).sum(1)
    un = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); bone = {}
    for f in HF:
        for k in (1, 2, 3): h, e = J[f'{f}{k}'], J[f'{f}{k + 1}']; d = un(e - h); up = np.array((-.498, .015, .845)) if f == 'thumb' else np.array((0, 1., 0)); up = un(up - d * (up @ d)); bone[f, k] = h, e, d, up
    whose = lambda w, f: w[:, [i for i, m in enumerate(JN) if m.startswith(f)]].sum(1)
    def gaunt(x, n, w):   # lean: cords from the wrist to every knuckle, hollows between them, fingers that are bone in the middle
        back = np.clip(n[:, 1], 0, 1); a = np.zeros(len(x)); r = x.copy(); wr = J['wrist']
        for i, f in enumerate(HF[1:]):
            e = J[f + '1']; h = np.clip((x[:, 0] - wr[0]) / (e[0] - wr[0]), -.4, 1.1); z = wr[2] + (e[2] - wr[2]) * (.30 + .70 * h) + .0015 * np.sin(h * 7 + i); k = ss(-.35, .05, h) * ss(1.12, .9, h); a += back * k * (.0026 * np.exp(-((x[:, 2] - z) / .0036) ** 2) - .0012 * np.exp(-((x[:, 2] - z - .012) / .006) ** 2)); a += .0034 * back * np.exp(-(np.linalg.norm((x - e) * (1, .5, 1), axis=1) / .0095) ** 2)
        for (f, k), (h, e, d, up) in bone.items(): q = x - h; l = np.linalg.norm(e - h); s = q @ d / l; g = whose(w, f) * (s > 0) * (s < 1) * np.sin(np.pi * np.clip(s, 0, 1)) ** 2 * (.09 if k < 3 else .04); r -= (q - (q @ d)[:, None] * d) * g[:, None]; a += (.0014 if k == 2 else .0008) * (k > 1) * whose(w, f) * np.clip(n @ up, 0, 1) * np.exp(-(s * l / .007) ** 2)
        a += .0030 * np.exp(-(np.linalg.norm(x - wr - (-.012, .012, -.026), axis=1) / .010) ** 2); return r + n * a[:, None]      # and the end of the ulna
    P0 = P; W1 = weigh(P); P = gaunt(P, vnorm(P, T), W1); n1 = vnorm(P, T)
    def hang(x, w, A, more=0.):   # the bones turn, the skin follows; more: he pulls
        G = {}; par = lambda j: 'wrist' if j.startswith('palm') or j == 'thumb1' else f'palm{HF.index(j[:-1])}' if j[-1] == '1' else j[:-1] + str(int(j[-1]) - 1)
        def turn(at, ax, a): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); k = np.cross(np.eye(3), ax); R = c * np.eye(3) + s * k + (1 - c) * np.outer(ax, ax); M = np.eye(4); M[:3, :3] = R; M[:3, 3] = at - R @ at; return M
        G['arm'] = G['elbow'] = np.eye(4); a = A['wrist']; w0 = J['wrist']; G['wrist'] = turn(w0, np.array((0, 0, -1.)), a[0] * (1 - .16 * more)) @ turn(w0, np.array((0, 1., 0)), a[1]) @ turn(w0, np.array((1., 0, 0)), a[2])
        for i in range(1, 5): G[f'palm{i}'] = G['wrist'] @ turn(J[f'palm{i}'], np.array((0, 0, -1.)), (i - 1.5) * 2.2)
        for f in HF:
            for k in (1, 2, 3):
                h, e, d, up = bone[f, k]; ax = np.cross(up, d); a = A[f][k - 1] + more * ((13, 15, 9), (26, 34, 18))[f != 'thumb'][k - 1]; F = turn(h, np.array((0, 1., 0)), A['fan'][HF.index(f) - 1] * (1 - .7 * more)) if k == 1 and f != 'thumb' else np.eye(4); q = G[par(f'{f}{k}')]; G[f'{f}{k}h'] = q @ F @ turn(h, ax, a / 2); G[f'{f}{k}'] = q @ F @ turn(h, ax, a)
            G[f + '4'] = G[f + '3']
        M = np.einsum('vj,jab->vab', w, np.array([G[m] for m in JN])); y = np.einsum('vab,vb->va', M[:, :3, :3], x) + M[:, :3, 3]; y = (y - w0) * HZ; y = np.stack([-y[:, 2], y[:, 1], y[:, 0]], 1); y[:, 0] += .42 * np.minimum(y[:, 2], 0); return y + HOLE + (0, .0022, .0080)      # behind the board the arm goes in, to him
    # few triangles, both ways of hanging, and how far each point goes when he pulls
    m.vertices.foreach_set('co', P.ravel()); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = 2150 / len(T); bpy.ops.object.modifier_apply(modifier='d'); lp, lt, ll, lu = arr(m); key = {}; V, I = [], []
    for a, b in zip(lt.ravel(), ll.ravel()): k = (a, round(lu[b, 0], 4), round(lu[b, 1], 4)); I.append(key.setdefault(k, len(key))); V.append((a, *lu[b])) if key[k] == len(V) else None
    V = np.array(V); vi = V[:, 0].astype(int); I = np.array(I).reshape(-1, 3); near = cKDTree(P).query(lp)[1]; lw = W1[near]; ln = un(.4 * vnorm(lp, lt) + .6 * n1[near]); out_ = {}
    for i, A in enumerate(HANGS): a, c = hang(lp, lw, A), hang(lp, lw, A, 1.); N0 = hang(P, W1, A); N0 = un(.4 * vnorm(a, lt) + .6 * vnorm(N0, T)[near]); out_.update({f'p{i}': a[vi], f'n{i}': N0[vi], f'c{i}': (c - a)[vi]})
    print('hand', len(I), 'triangles', out_['p0'].min(0), out_['p0'].max(0))
    for k in (0, 1):
        for c in (0, .85, 1): v = out_[f'p{k}'] + c * out_[f'c{k}']; h = np.hypot(v[:, 0] - HOLE[0], v[:, 1] - HOLE[1]); q = v[:, 2] > -.0060; print('  in the board he is', round(h[np.abs(v[:, 2]) < .0030].max(), 5), 'of .0092; over it by', round(v[q & (h > .0092) & (v[:, 1] > -.0225), 2].min() - .0022, 5), ', over the iron by', round(v[q & (v[:, 1] > -.0191) & (v[:, 1] < -.0139), 2].min() - .0044, 5))
    # shade, with the hand as it hangs
    y = hang(P, W1, HANGS[0]); yn = vnorm(y, T); bvh = BVHTree.FromPolygons([Vector(v) for v in y], T.tolist()); D = un(np.random.default_rng(3).normal(size=(40, 3))); ao = np.zeros(len(y))
    for i in range(len(y)):
        for d in D: d = d if d @ yn[i] > 0 else -d; h = bvh.ray_cast(Vector(y[i] + yn[i] * 2e-4), Vector(d), .016); ao[i] += (1 if h[0] is None else h[3] / .016) * (d @ yn[i])
    ao = np.clip(ao / (40 * .5), 0, 1); Z = 512; A = raster(U[L], T, np.concatenate([P0[T], P[T], n1[T], ao[T][..., None]], -1), Z); Lo = raster(V[I][:, :, 1:], I, ln[vi][I], Z); full = lambda A: (lambda q: A[q[0], q[1]].astype(np.float64))(N.distance_transform_edt(np.isnan(A[..., 0]), return_distances=False, return_indices=True)); A, Lo = full(A), full(Lo)
    x0, X, Nn, ao = A[..., :3], A[..., 3:6], un(A[..., 6:9]), A[..., 9]; sh = X.shape[:2]; wt = weigh(x0.reshape(-1, 3)); of = lambda f: whose(wt, f).reshape(sh); wr = J['wrist']; back = np.clip(Nn[..., 1], 0, 1); palm = np.clip(-Nn[..., 1], 0, 1); S3 = X * 4.4      # the noises were made for the head: as fine on him here
    # the colour of the face, and what a day in the board has done
    c = np.stack([.625 + .05 * noise(S3, 5), .600 + .05 * noise(S3, 5), .590 + .02 * noise(S3, 5, 1) + .03 * noise(S3, 5)], -1); c = mix(c, (.57, .575, .56), .5 * ss(0, .5, fbm(S3, 6))); c = mix(c, (.60, .47, .45), .42 * ss(.0, .6, fbm(S3, 10, 3)) + .25 * palm); H = np.zeros(sh); wet = .14 + .12 * ss(-.1, .5, fbm(S3, 11, 5))
    vq = X[..., 2] * 78 + 1.3 * noise(X * (9, 9, 9), 3, 7) + .8 * noise(X, 60, 8); vn = np.exp(-(np.sin(vq) / .16) ** 2) * back * ss(-.2, .3, noise(X, 22, 9)) * ss(.835, .80, X[..., 0]) + .7 * np.exp(-(noise(X, 38, 12) / .07) ** 2) * back * ss(.84, .80, X[..., 0]); c = mix(c, (.39, .42, .47), .55 * np.clip(vn, 0, 1)); H += .0009 * np.clip(vn, 0, 1)
    kn, cr, nail, edge, under, tip = (np.zeros(sh) for _ in range(6))
    for f in HF:
        g = ss(.45, .75, of(f))
        for k in (1, 2, 3):
            h, e, d, up = bone[f, k]; q = x0 - h; l = np.linalg.norm(e - h); s = q @ d; top = np.clip(Nn @ up, 0, 1); kn = np.maximum(kn, np.exp(-(np.linalg.norm(q - .008 * up, axis=-1) / (.012 if k == 1 else .009)) ** 2) * top * (1 if k > 1 or f != 'thumb' else 0))
            if k > 1:
                for o_, a in ((0, .8), (.0024, .6), (-.0027, .7), (.0055, .35), (-.0049, .4), (.0083, .2)): cr = np.maximum(cr, a * g * np.exp(-((s - o_ + .0016 * noise(X, 120, k + 40 * o_ * 1000) + .0016 * np.abs(q @ np.cross(d, up)) / .008) / .00055) ** 2) * ss(-.45, .35, noise(X, 130, k + 3 + 1000 * o_)) * np.maximum(top, .75 * (abs(o_) < .001)))
        h, e, d, up = bone[f, 3]; q = x0 - h; l = np.linalg.norm(e - h); sd = np.cross(d, up); v3 = P0 - h; mine = whose(W1, f) > .6; end = (v3[mine] @ d).max(); half = np.abs(v3[mine & (np.abs(v3 @ d - end + .011) < .004)] @ sd).max() * .70; s = (q @ d - end + .0165) / .0155; r = (q @ sd) / half; tp = ss(.05, .35, Nn @ up) * g; tip = np.maximum(tip, g * ss(end - .020, end, q @ d))
        root = .16 * (1 - np.clip(r, -1, 1) ** 2); k = ss(-.02, .05, s + root) * ss(1.03, .95, s + .12 * r * r) * ss(1.02, .92, np.abs(r)) * tp; nail = np.maximum(nail, k); edge = np.maximum(edge, tp * np.clip(np.exp(-((s + root + .03) / .055) ** 2) * (np.abs(r) < 1.1) + np.exp(-((np.abs(r) - 1.06) / .10) ** 2) * (s > -.05) * (s < 1), 0, 1)); under = np.maximum(under, g * (np.abs(r) < 1.05) * tp * np.exp(-((s + .12 * r * r - .97) / .065) ** 2))
    c = mix(c, (.60, .36, .33), .50 * kn + .30 * tip); c = mix(c, (.40, .31, .37), .42 * tip * back); c = mix(c, (.38, .25, .22), .48 * cr); H -= .0006 * cr; H += .00028 * noise(X, 260, 4)
    nl = mix(np.broadcast_to((.56, .47, .46), c.shape), (.44, .37, .42), ss(-.3, .4, noise(X, 120, 6))); nl = nl * (1 - .10 * np.abs(noise(X * (1, 1, 6), 120, 3)))[..., None]; c = mix(c, nl, nail); c = mix(c, (.20, .10, .085), .72 * edge * (1 - nail)); c = mix(c, (.045, .030, .024), .92 * under); H += .0010 * nail - .0012 * edge * (1 - nail); wet = np.where(nail > .5, .48, wet)
    dirt = np.clip(.8 * cr * ss(-.3, .4, noise(X, 40, 2)) + ss(.05, .6, fbm(S3, 7, 21)) * .95 + .35 * ss(-.1, .4, noise(X, 210, 22)) * ss(-.2, .3, noise(X, 30, 23)) + .5 * tip * ss(-.1, .5, noise(X, 90, 5)), 0, 1) * (1 - .6 * nail); c = mix(c, c * np.array((.50, .43, .36)), .80 * dirt)
    # the iron: rubbed raw where the board holds him, blood gone dry, and run down over the back of the hand
    s = x0[..., 0] - wr[0]; rag = .007 * noise(X, 46, 11) + .003 * noise(X, 130, 12); burn = np.exp(-((s + .004 + rag) / .017) ** 2); raw = np.exp(-((s + .003 + 1.6 * rag) / .0085) ** 2) * ss(-.45, .25, noise(X, 34, 13)); c = mix(c, (.47, .235, .205), .72 * burn); c = mix(c, (.34, .080, .060), .90 * raw); H += .0010 * burn * noise(X, 150, 14) - .0014 * raw; wet = np.maximum(wet, .72 * raw)
    crust = ss(.30, .55, raw + .35 * noise(X, 90, 15)) * ss(.0, .4, noise(X, 60, 16))
    for z0, l_, w_ in ((-.021, .052, .0019), (-.009, .085, .0024), (.004, .034, .0016), (.012, .066, .0020), (-.028, .098, .0015)): zz = X[..., 2] - wr[2] - z0 - .20 * z0 * s / .05 - .0022 * np.sin(s * 95 + z0 * 900) - .0008 * noise(X, 120, 17); end = ss(l_, l_ - .004, s) * ss(-.012, -.004, s); crust = np.maximum(crust, back ** .3 * end * np.exp(-(zz / (w_ * (1 + .5 * ss(l_ - .010, l_ - .002, s)))) ** 2) * (Nn[..., 1] > -.1))
    D1, I1 = cells(X, 95, 18); crust = np.maximum(crust, ss(.9, .6, D1 / (.42 * (I1 - .92) / .08 + .03) + .35 * noise(X, 210, 19)) * (I1 > .93) * ss(.15, .02, np.abs(s - .03))); c = mix(c, np.stack([.170 + .05 * noise(X, 150), .042 + 0 * s, .033 + 0 * s], -1), .92 * crust); H += .0006 * crust; wet = np.where(crust > .35, .34, wet)
    c = np.clip(c, 0, 1) * (.36 + .64 * np.clip(ao * 1.12, 0, 1) ** .9)[..., None] * (.25 + .75 * ss(-.085, -.032, s))[..., None]
    du, dv = np.gradient(X, axis=1), np.gradient(X, axis=0); su, sv = slope(N.gaussian_filter(H, .55), X); bad = (np.linalg.norm(du, axis=-1) > .004) | (np.linalg.norm(dv, axis=-1) > .004); su, sv = (np.where(bad, 0, np.clip(q, -1.3, 1.3)) for q in (su, sv)); l = un(Lo); f = un(Nn - su[..., None] * un(du) - sv[..., None] * un(dv)); a = un(du - (du * l).sum(-1, keepdims=True) * l); b = un(dv - (dv * l).sum(-1, keepdims=True) * l); g = np.stack([(f * a).sum(-1), (f * b).sum(-1)], -1); g[bad] = 0
    for v, m, q in ((c, 'hand', 88), (np.concatenate([.5 + .5 * g, wet[..., None]], -1), 'hand_n', 90)): Image.fromarray((np.clip(v, 0, 1) * 255).astype('uint8')).save(f'{out}/{m}.webp', quality=q, method=6); print(m, os.path.getsize(f'{out}/{m}.webp'))
def pack():   # what the game takes: meshes, already the size and the way round of the gun. Colour of the face: r what he bites with, g his lips; of the thread: 0 where it is only the dark behind them; of a hand: where each point goes when he pulls
    L = np.load(out + '/head.npz'); g = lambda v: v[:, [0, 2, 1]].astype('<f4'); B, V, A, M = b'', [], [], []
    def acc(a, ct, ty, norm=False, idx=False):
        nonlocal B; V.append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes, target=34963 if idx else 34962)); A.append(dict(bufferView=len(V) - 1, componentType=ct, count=len(a), type=ty, **(dict(normalized=True) if norm else {}), **(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if ty == 'VEC3' and ct == 5126 else {}))); B += a.tobytes(); B += b'\0' * (-len(B) % 4); return len(A) - 1
    for p, n, i, uv, col in ((L['p'], L['n'], L['i'], L['uv'], np.stack([L['mus'], L['lip'], 0 * L['lip'], 1 + 0 * L['lip']], 1)), (L['tp'], vnorm(L['tp'], L['ti']), L['ti'], None, np.outer(np.arange(len(L['tp'])) < len(L['tp']) - 18, (1, 1, 1, 1)) * 1.)):
        at = dict(POSITION=acc(g(p) * np.float32(HS), 5126, 'VEC3'), NORMAL=acc(g(n), 5126, 'VEC3'))
        at['COLOR_0'] = acc((col * 255).round().astype('u1'), 5121, 'VEC4', True)
        if uv is not None: at['TEXCOORD_0'] = acc((np.clip(uv, 0, 1) * 65535).round().astype('<u2'), 5123, 'VEC2', True)
        M.append(dict(primitives=[dict(attributes=at, indices=acc(i[:, [0, 2, 1]].ravel().astype('<u2'), 5123, 'SCALAR', idx=True), material=len(M))]))
    h = np.load(out + '/hand.npz')
    for k in (0, 1): M.append(dict(primitives=[dict(attributes=dict(POSITION=acc(h[f'p{k}'].astype('<f4'), 5126, 'VEC3'), NORMAL=acc(h[f'n{k}'].astype('<f4'), 5126, 'VEC3'), COLOR_0=acc(h[f'c{k}'].astype('<f4'), 5126, 'VEC3'), TEXCOORD_0=acc((np.clip(h['uv'], 0, 1) * 65535).round().astype('<u2'), 5123, 'VEC2', True)), indices=acc(h['i'].ravel().astype('<u2'), 5123, 'SCALAR', idx=True), material=2)]))
    J = json.dumps(dict(asset=dict(version='2.0', copyright='Infinite, 3D Head Scan by Lee Perry-Smith, www.triplegangers.com, CC BY 3.0, modified'), scene=0, scenes=[dict(nodes=[0, 1, 2, 3])], nodes=[dict(name='face', mesh=0), dict(name='sewn', mesh=1), dict(name='tired', mesh=2), dict(name='pulling', mesh=3)], materials=[dict(name='face'), dict(name='thread'), dict(name='hand')], meshes=M, accessors=A, bufferViews=V, buffers=[dict(byteLength=len(B))]), separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/assets/skins/condemned'); open(to + '.glb', 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(J) + len(B), len(J), 0x4E4F534A) + J + struct.pack('<II', len(B), 0x004E4942) + B); print('glb', os.path.getsize(to + '.glb'), 'the ball behind the lids: y', float(L['ey']))
    for a, b in (('man', ''), ('man_n', '_n'), ('hand', '_hand'), ('hand_n', '_hand_n')): shutil.copy(f'{out}/{a}.webp', f'{to}{b}.webp')
if 'head' in sys.argv: head(); lay()
if 'paint' in sys.argv: sheet(*paint())
if 'hand' in sys.argv: hand()
if 'pack' in sys.argv: pack()
