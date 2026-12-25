# What furnace.py and saint.py are cut with: the distance fields of higan.py, counted in parallel and kept, made into thinned meshes with light and wear in the vertices,
# and written as a small quantised glb (src/combat/vmCast.js reads it).   Vertex colour: R = light in the hollows, G = dirt, B = bare ridge.
import os, sys, json, struct, multiprocessing as mp, numpy as np, bpy, bmesh
from PIL import Image, ImageDraw, ImageFont
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, distance_transform_edt
_S = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'higan.py')).read(); exec(_S[_S.index('f32 = '):_S.index('PARTS = {}')])
def rot(q, c, ax, a):   # q about c, about axis ax (0 x, 1 y, 2 z) by a
    v = q - f32(c); s, k = np.sin(a), np.cos(a); i, j = [(1, 2), (2, 0), (0, 1)][ax]; r = v.copy(); r[..., i] = v[..., i] * k + v[..., j] * s; r[..., j] = -v[..., i] * s + v[..., j] * k; return r
def cap(q, a, b, r0, r1): a, b = f32(a), f32(b); e = b - a; h = np.clip(((q - a) @ e) / (e @ e), 0, 1); return np.linalg.norm(q - a - h[..., None] * e, axis=-1) - (r0 + (r1 - r0) * h)
def chain(q, P, R, k):
    d = cap(q, P[0], P[1], R[0], R[1])
    for i in range(1, len(P) - 1): d = smin(d, cap(q, P[i], P[i + 1], R[i], R[i + 1]), k)
    return d
def box(p, c, h, r): q = np.abs(p - f32(c)) - f32(h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def dot(p, c, r): return np.linalg.norm(p - f32(c), axis=-1) - r
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Kit:
    def __init__(s, out, args): s.out, s.P, s.made = out, {}, {}; s.fresh = next((a[6:].split(',') for a in args if a.startswith('fresh=')), None); os.makedirs(out + '/cache', exist_ok=True)
    def part(s, name, f, lo, hi, h, tris, piv=(0, 0, 0), shade=0.0030, keep=None): s.P[name] = (f, np.array(lo, float), np.array(hi, float), h, tris, np.array(piv, float), shade, keep)
    def field(s, name):
        fn = f'{s.out}/cache/{name}.npy'
        if s.fresh is not None and name not in s.fresh and os.path.exists(fn): return
        f, lo, hi, H = s.P[name][:4]; ax = [np.arange(lo[k], hi[k] + H, H, dtype=np.float32) for k in range(3)]; np.save(fn, np.concatenate([f(np.stack(np.meshgrid(a, ax[1], ax[2], indexing='ij'), -1)).astype(np.float32) for a in np.array_split(ax[0], 10)]))
    def fields(s, n=2):
        global _K; _K = s
        with mp.get_context('fork').Pool(n) as po: po.map(_field, list(s.P), 1)
    def mesh(s, name):   # → vertices, normals, colours, triangles
        f, lo, hi, H, tris, piv, shade, keep = s.P[name]; D = np.load(f'{s.out}/cache/{name}.npy'); D = np.pad(D, 1, constant_values=float(H)); lo = lo - H; V, T, _, _ = marching_cubes(D, 0, spacing=(H,) * 3)
        cav = gaussian_filter(D, shade / H) - D; fine = gaussian_filter(D, 0.0009 / H) - D; ix = tuple(np.clip(np.round(V / H).astype(int), 0, np.array(D.shape) - 1).T); nz = lambda v: (v - np.median(v)) / (np.percentile(np.abs(v - np.median(v)), 92) + 1e-9); c, e = nz(cav[ix]), nz(fine[ix]); V = V + lo
        me = bpy.data.meshes.new(name); me.from_pydata((V - piv).tolist(), [], T[:, ::-1].tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.update(); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.stack([np.clip(0.80 - 0.45 * np.clip(-c, -0.4, 1.4), 0.06, 1), np.clip(-e, 0, 1), np.clip(e, 0, 1), np.ones(len(V))], 1).astype(np.float32).ravel()); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(me.polygons)); bpy.ops.object.modifier_apply(modifier='d'); me = o.data
        for q in me.polygons: q.use_smooth = True
        me.calc_loop_triangles(); n = len(me.vertices); P = np.zeros(n * 3, np.float32); N = P.copy(); C = np.zeros(n * 4, np.float32); I = np.zeros(len(me.loop_triangles) * 3, np.int32); me.vertices.foreach_get('co', P); me.vertices.foreach_get('normal', N); me.color_attributes['Color'].data.foreach_get('color', C); me.loop_triangles.foreach_get('vertices', I)
        P, N, C, I = P.reshape(-1, 3), N.reshape(-1, 3), C.reshape(-1, 4)[:, :3], I.reshape(-1, 3)
        if keep is not None: I = I[keep(P[I].mean(1) + piv)]; u, v = np.unique(I, return_inverse=True); P, N, C, I = P[u], N[u], C[u], v.reshape(-1, 3)
        s.made[name] = dict(P=P, N=N, C=C, I=I); print('N', name, len(I), len(P), np.round(P.min(0) + piv, 3), np.round(P.max(0) + piv, 3), flush=True); return s.made[name]
    def write(s, file):   # one buffer: positions u16 in their box, normals and further fields i8/i16, colours u8, indices u16
        B = bytearray(); js = dict(asset=dict(version='2.0'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[]); G = {'u16': (5123, np.uint16, 65535), 'i16': (5122, np.int16, 32767), 'i8': (5120, np.int8, 127), 'u8': (5121, np.uint8, 255)}
        def acc(A, t, idx=False, lim=None):
            ct, dt, q = G[t]; A = np.asarray(A); w = 1 if A.ndim == 1 else A.shape[1]; X = A.astype(dt) if idx else np.round(np.clip(A, -1, 1) * q).astype(dt); X = X.reshape(len(X), w); size = dt().itemsize * w; stride = (size + 3) // 4 * 4
            if not idx and stride != size: X = np.concatenate([X, np.zeros((len(X), (stride - size) // dt().itemsize), dt)], 1)
            while len(B) % 4: B.append(0)
            v = dict(buffer=0, byteOffset=len(B), byteLength=X.nbytes, target=34963 if idx else 34962)
            if not idx: v['byteStride'] = stride
            B.extend(X.tobytes()); js['bufferViews'].append(v); a = dict(bufferView=len(js['bufferViews']) - 1, componentType=ct, count=len(X), type=['SCALAR', 'VEC2', 'VEC3', 'VEC4'][w - 1])
            if not idx: a['normalized'] = True
            if lim: a['min'], a['max'] = lim
            js['accessors'].append(a); return len(js['accessors']) - 1
        for n, m in s.made.items():
            lo = m['P'].min(0); k = float((m['P'].max(0) - lo).max()) * 1.0001; Q = (m['P'] - lo) / k; at = dict(POSITION=acc(Q, 'u16', lim=(np.round(Q.min(0) * 65535).tolist(), np.round(Q.max(0) * 65535).tolist())), NORMAL=acc(m['N'], 'i8'))
            if 'C' in m: at['COLOR_0'] = acc(m['C'], 'u8')
            for e, (A, t) in m.get('X', {}).items(): at['_' + e.upper()] = acc(A, t)
            js['meshes'].append(dict(name=n, primitives=[dict(attributes=at, indices=acc(m['I'].ravel(), 'u16', True))])); js['nodes'].append(dict(name=n, mesh=len(js['meshes']) - 1, translation=lo.tolist(), scale=[k] * 3)); js['scenes'][0]['nodes'].append(len(js['nodes']) - 1); assert len(m['P']) < 65536
        while len(B) % 4: B.append(0)
        js['buffers'] = [dict(byteLength=len(B))]; J = json.dumps(js, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); open(file, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(J) + 8 + len(B)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print('glb', file, os.path.getsize(file), 'tris', sum(len(m['I']) for m in s.made.values()))
def letters(word, size, font='/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'):
    F = ImageFont.truetype(font, 200); o = []
    for ch in word: b = F.getbbox(ch); im = Image.new('L', (b[2] - b[0] + 80, 260), 0); ImageDraw.Draw(im).text((40 - b[0], 30), ch, 255, font=F); m = np.asarray(im) > 128; f = distance_transform_edt(~m) - distance_transform_edt(m); o.append((f * size / 137.0, im.width, F.getbbox('H')[3] + 30))
    return o, size / 137.0
def arc(x, y, word, size, R0, mid, gap, out=1):   # signed distance to letters that stand on a circle; out: feet to the middle
    L, k = letters(word, size); w = [(l[1] - 80) * k for l in L]; tot = sum(w) + gap * (len(w) - 1); d = np.full(x.shape, 9.0, np.float32); at = -tot / 2
    for (f, W, base), ww in zip(L, w):
        t = mid - out * (at + ww / 2) / (R0 + size * 0.45 * out); at += ww + gap; c, s = np.cos(t), np.sin(t); u = (x * s - y * c) * out; v = (x * c + y * s - R0) * out; i = np.round(u / k + W / 2).astype(int); j = np.round(base - v / k).astype(int); ok = (i >= 0) & (i < W) & (j >= 0) & (j < f.shape[0]); d[ok] = np.minimum(d[ok], f[np.clip(j, 0, f.shape[0] - 1), np.clip(i, 0, W - 1)][ok])
    return d
def _field(name): _K.field(name)      # only a name goes to the worker
bpy.ops.wm.read_factory_settings(use_empty=True)
