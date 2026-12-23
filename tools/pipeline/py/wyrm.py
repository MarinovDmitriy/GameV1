# Ossuary Wyrm: sculpted as signed distance fields, so bone gets soft unions, carved sockets, cavity shading and exact normals.
#   python -I wyrm.py out.glb        needs numpy, scikit-image, fast-simplification, trimesh
# Meshes (forward +Z, up +Y): head, jaw (origin at the hinge), vert (origin at the centrum), rib (right side, origin at the joint; a leg)
import sys, numpy as np, trimesh, fast_simplification
from skimage.measure import marching_cubes
V = lambda *a: np.array(a, np.float32)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = (p - V(*c)) / V(*r); n = np.linalg.norm(q, axis=-1); return (n - 1) * min(r)
def cap(p, a, b, ra, rb, sc=(1, 1, 1)):
    s = V(*sc); q, a, b = p / s, V(*a) / s, V(*b) / s; ab = b - a
    t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); return (np.linalg.norm(q - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)) * min(sc)
def chain(p, pts, rs, k=.03, sc=(1, 1, 1)):
    d = None
    for i in range(len(pts) - 1): e = cap(p, pts[i], pts[i + 1], rs[i], rs[i + 1], sc); d = e if d is None else smin(d, e, k)
    return d
def curve(pts, n):   # Catmull-Rom
    P = np.array([2 * np.array(pts[0]) - pts[1], *pts, 2 * np.array(pts[-1]) - pts[-2]], float); o = []
    for u in np.linspace(0, len(pts) - 1 - 1e-6, n):
        i = int(u); t = u - i; a, b, c, d = P[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o
def noise(p, f, seed=0):
    q = p * f + seed * 17.3; i = np.floor(q).astype(np.int64); f_ = q - i; f_ = f_ * f_ * (3 - 2 * f_); o = 0
    for c in range(8):
        d = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); j = i + d
        h = np.sin((j @ np.array([127.1, 311.7, 74.7])) % 6283.185) * 43758.5453; h -= np.floor(h)
        o = o + h * np.prod(np.where(d, f_, 1 - f_), axis=-1)
    return o - .5
def bone(p, amp=1): return amp * (.030 * noise(p, 3.1) + .016 * noise(p, 8.3, 1) + .008 * noise(p, 19., 2))
def mir(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q

def head(p0):
    p = mir(p0)
    d = ell(p, (0, 1.72, -.35), (.82, .62, .95))
    d = smin(d, cap(p, (0, 1.62, .3), (0, 1.32, 2.15), .66, .3, (1, .78, 1)), .22)
    d = smin(d, chain(p, [(.2, 2.12, 1.0), (.62, 2.16, .62), (.92, 1.98, .05)], [.13, .2, .12], .08), .12)      # brow
    d = smin(d, chain(p, [(.5, 1.3, 1.2), (.92, 1.36, .62), (1.05, 1.4, .0), (.86, 1.5, -.75)], [.15, .15, .13, .16], .06), .09)   # cheek arch
    d = smin(d, chain(p, [(0, 1.95, 1.5), (0, 2.22, .5), (0, 2.42, -.5), (0, 2.3, -1.2)], [.08, .12, .13, .1], .05), .13)   # crest
    d = smin(d, cap(p, (.13, 1.32, 2.1), (.1, .98, 2.42), .22, .09), .1)                                       # beak
    d = smin(d, chain(p, [(.42, 1.2, .5), (.4, 1.1, 1.3), (.2, 1.08, 2.1)], [.12, .13, .12], .05), .1)          # tooth row
    for c, r in [((.6, 1.75, .52), (.27, .25, .34)), ((.86, 1.78, -.35), (.24, .3, .4)), ((.17, 1.6, 1.86), (.1, .11, .26)), ((.52, 1.46, 1.32), (.2, .13, .3)), ((.62, 1.68, .5), (.42, .13, .2))]: d = smax(d, -ell(p, c, r), .07)
    d = smax(d, -ell(p, (0, .92, .9), (.33, .4, 1.25)), .08); d = smax(d, -ell(p, (0, 1.3, -1.35), (.24, .24, .4)), .08)
    seam = np.abs(p[..., 0] - .24 - .03 * np.sin(p[..., 2] * 26)); d = d + .022 * np.clip(1 - seam / .02, 0, 1) * (p[..., 1] > 1.7)   # sutures
    for pts, r in [([(.5, 2.1, -.55), (.86, 2.6, -1.25), (1.0, 2.86, -2.1), (.86, 3.02, -2.9)], .2), ([(.85, 1.72, -.75), (1.32, 1.85, -1.3), (1.62, 1.86, -2.0), (1.66, 2.1, -2.6)], .15), ([(.86, 1.35, -.7), (1.22, 1.2, -1.15), (1.42, 1.08, -1.65)], .1)]:
        c = curve(pts, 9); n = len(c); d = smin(d, chain(p, c, [r * (1 - i / n) ** .8 * (1 + .12 * (i % 2)) + .012 for i in range(n)], .02), .06)
    for i, (z, L) in enumerate([(2.02, .5), (1.72, .3), (1.42, .44), (1.14, .26), (.88, .36), (.64, .2)]):
        x = .22 + .11 * (2.1 - z) ** .7; c = curve([(x, 1.1, z), (x + .05, 1.0 - L * .5, z + .02), (x, 1.05 - L * 1.15, z - .1)], 6); d = smin(d, chain(p, c, [.085 * (1 - j / 6.2) for j in range(6)], .01), .02)
    for z, h in [(.35, .22), (-.1, .3), (-.55, .34), (-1.0, .28)]: y = np.interp(z, [-1.2, -.5, .5], [2.3, 2.42, 2.22]); d = smin(d, cap(p, (0, y, z), (0, y + h, z - .2), .08, .012), .05)
    return d + bone(p0)
def jaw(p0):   # hinge at the origin; the skull's joint sits at (0, 1.28, -.55)
    p = mir(p0)
    d = chain(p, [(.86, .08, 0), (.84, -.2, .3), (.62, -.3, 1.2), (.32, -.3, 2.1), (.06, -.2, 2.72)], [.13, .17, .15, .13, .13], .08, (1, 1, 1))
    d = smin(d, cap(p, (.84, -.15, .35), (.84, .3, .42), .11, .05), .08); d = smin(d, cap(p, (0, -.24, 2.7), (0, -.5, 2.66), .12, .05), .08)
    for z, L in [(2.62, .5), (2.3, .3), (1.98, .4), (1.66, .24), (1.36, .32), (1.06, .18)]:
        x = np.interp(z, [.3, 1.2, 2.1, 2.72], [.84, .62, .32, .1]); c = curve([(x, -.2, z), (x + .05, -.12 + L * .5, z + .02), (x, -.15 + L * 1.15, z - .08)], 6); d = smin(d, chain(p, c, [.08 * (1 - j / 6.2) for j in range(6)], .01), .02)
    return d + bone(p0, .8)
def vert(p0):
    p = mir(p0); r = .27 + .09 * (np.abs(p[..., 2]) / .36) ** 2
    d = smax(np.linalg.norm(p[..., :2], axis=-1) - r, np.abs(p[..., 2]) - .36, .05)
    d = smin(d, chain(p, [(.2, .2, 0), (.24, .42, -.03), (0, .6, -.06)], [.1, .1, .12], .05), .07); d = smax(d, -cap(p, (0, .38, -.6), (0, .38, .6), .1, .1), .03)
    d = smin(d, chain(p, curve([(0, .55, 0), (0, .95, -.16), (0, 1.42, -.42)], 6), [.13, .11, .09, .07, .05, .015], .03, (.6, 1, 1.25)), .07)
    d = smin(d, chain(p, [(.2, .22, 0), (.55, .3, -.1), (.82, .24, -.24)], [.11, .09, .03], .04), .06)
    d = smin(d, chain(p, [(.2, .42, .1), (.24, .5, .42)], [.08, .05], .03), .05); d = smin(d, cap(p, (0, -.25, 0), (0, -.5, -.12), .1, .02), .07)
    return d + bone(p0, .7)
def rib(p):   # hinge → out → down → a claw that walks on the floor
    c = curve([(0, 0, 0), (.42, .12, -.04), (.86, -.12, -.03), (1.08, -.62, .03), (1.0, -1.12, .12), (.8, -1.56, .26)], 15); n = len(c)
    d = chain(p, c, [np.interp(i / (n - 1), [0, .12, .3, .62, .9, 1], [.12, .085, .1, .085, .05, .012]) for i in range(n)], .03)
    return smin(d, cap(p, tuple(c[9]), tuple(c[9] + V(.2, -.02, -.1)), .06, .01), .05) + bone(p, .6)

def grad(f, v, e=.012): return np.stack([f(v + V(*(e * np.eye(3)[i]))) - f(v - V(*(e * np.eye(3)[i]))) for i in range(3)], -1)
def build(f, lo, hi, h, faces):
    ax = [np.arange(a, b, h, np.float32) for a, b in zip(lo, hi)]; vol = np.stack([f(np.stack(np.meshgrid([x], ax[1], ax[2], indexing='ij'), -1).astype(np.float32))[0] for x in ax[0]])
    v, t, _, _ = marching_cubes(vol, 0, spacing=(h, h, h)); v = v.astype(np.float32) + V(*lo); m = trimesh.Trimesh(v, t[:, ::-1], process=True)
    parts = m.split(only_watertight=False); m = max(parts, key=lambda q: len(q.faces)) if len(parts) > 1 else m
    v, t = m.vertices.astype(np.float32), m.faces.astype(np.int32)
    for a in (3, 7, 9): v, t = fast_simplification.simplify(v, t, target_reduction=max(0, 1 - faces / len(t)), agg=a) if len(t) > faces * 1.05 else (v, t)
    n = grad(f, v); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if (fn * n[t[:, 0]]).sum() > 0 else t[:, ::-1]
    ao = np.ones(len(v))   # how much closer the surface is than it would be in the open
    for s in (.05, .12, .26, .5): ao -= .34 * np.clip(1 - f(v + n * s) / s, 0, 1.2)
    ao = np.clip(ao, .06, 1); col = np.stack([ao] * 3 + [np.ones_like(ao)], 1)
    print(len(t), 'tris', v.min(0).round(2), v.max(0).round(2)); return trimesh.Trimesh(v, t, vertex_normals=n, vertex_colors=(col * 255).astype(np.uint8), process=False)
if __name__ == '__main__':
    from multiprocessing import get_context
    JOBS = [(head, (-1.9, -.1, -3.2), (1.9, 3.3, 2.7), .026, 8000), (jaw, (-1.15, -.75, -.3), (1.15, .65, 3), .02, 3000), (vert, (-1, -.7, -.7), (1, 1.6, .7), .018, 1000), (rib, (-.2, -1.75, -.4), (1.4, .4, .5), .014, 360)]
    with get_context('fork').Pool(4) as pool: M = pool.starmap(build, JOBS)
    S = trimesh.Scene()
    for name, m in zip(('head', 'jaw', 'vert', 'rib'), M): S.add_geometry(m, node_name=name, geom_name=name)
    open(sys.argv[1], 'wb').write(S.export(file_type='glb', include_normals=True))
