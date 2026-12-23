# Rig an unrigged sculpt: armature from sculpt_rigs.py, nearest-capsule weights smoothed over the surface.
#   python sculpt_rig.py <which> <prep.blend> <out.blend>
import bpy, bmesh, sys, os, importlib.util, numpy as np
which, src, out = sys.argv[-3:]
sp = importlib.util.spec_from_file_location('rigs', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sculpt_rigs.py')); R = importlib.util.module_from_spec(sp); sp.loader.exec_module(R)
C = R.RIGS[which]; bpy.ops.wm.open_mainfile(filepath=src); sc = bpy.context.scene; o = bpy.data.objects['body']
if 'own' in C:   # joints from the armature the model came with (kept by sculpt_prep)
    import json
    J = json.loads(o['bones']); own = C['own']; own = {k: v for k, v in own.items() if v in J}; inv = {v: k for k, v in own.items()}
    def up(n):
        while n and n not in inv: n = J[n][2]
        return inv.get(n, '')
    B = {}
    def nxt(k):   # where the limb goes on
        kids = [j for j in own if up(J[own[j]][2]) == k]; same = [j for j in kids if j[:4] == k[:4]] or [j for j in kids if j[-2:] == k[-2:] and k[-2] == '_'] or kids
        return J[own[same[0]]][0] if same else J[own[k]][1]
    for k, v in own.items():
        h, t = J[v][0], nxt(k)
        if k.startswith('ball'): t = [h[0], h[1] - .06, .01]
        if sum((a - b) ** 2 for a, b in zip(h, t)) < 1e-6: t = [h[0], h[1], h[2] + .03]
        pa = '' if k == 'pelvis' else C.get('parent', {}).get(k, up(J[v][2]))
        if k.startswith('hand') and pa: q = J[own[pa]][0]; L = sum((a - b) ** 2 for a, b in zip(h, q)) ** .5; t = [a + (a - b) / L * .08 for a, b in zip(h, q)]
        if k == 'head': t = [h[0], h[1] - .03, h[2] + .07]
        B[k] = (h, t, pa)
    seen = []; B0 = dict(B)   # parents first
    for _ in range(40):
        for k in list(B):
            if not B[k][2] or B[k][2] in seen: seen.append(k); B.pop(k)
    C['bones'] = {k: B0[k] for k in seen}; C.setdefault('caps', []); C.setdefault('rad', {}); C.setdefault('smooth', 0); o['joints'] = json.dumps(C['bones'])
ad = bpy.data.armatures.new('rig'); A = bpy.data.objects.new('rig', ad); sc.collection.objects.link(A); bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in C['bones'].items(): b = ad.edit_bones.new(n); b.head, b.tail = h, t; b.roll = 0
for n, (h, t, p) in C['bones'].items():
    if p: ad.edit_bones[n].parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
names = [n for n in C['bones'] if n not in C.get('noskin', ())]
def rad(n): return next((r for k, r in sorted(C['rad'].items(), key=lambda x: -len(x[0])) if n.startswith(k)), .05)
caps = [(n, C['bones'][n][0], C['bones'][n][1], rad(n)) for n in names] + list(C['caps'])
def dist(P, a, b):
    a, b = np.array(a), np.array(b); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
def skin(ob):
    me = ob.data; P = np.array([v.co for v in me.vertices]); E = np.array([e.vertices for e in me.edges])
    D = np.stack([dist(P, a, b) / r for _, a, b, r in caps], 1); near = D.argmin(1); idx = np.array([names.index(c[0]) for c in caps])[near]
    W = np.zeros((len(P), len(names))); W[np.arange(len(P)), idx] = 1
    if 'cut' in C:   # a sleeve melted into the coat: open the seam
        ca, cb = [np.array([any(names[k].startswith(q) for q in s_) for k in idx]) for s_ in C['cut']]; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        bad = [f for f in bm.faces if any(ca[v.index] for v in f.verts) and any(cb[v.index] for v in f.verts) and min(v.co.z for v in f.verts) < C.get('cutz', .74)]
        print('CUT', len(bad)); bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY'); bm.to_mesh(me); bm.free(); E = np.array([e.vertices for e in me.edges if e.vertices[0] < len(P)])
        keep = ~((ca[E[:, 0]] & cb[E[:, 1]]) | (cb[E[:, 0]] & ca[E[:, 1]])); E = E[keep]
    deg = np.bincount(E.ravel(), minlength=len(P)).astype(float)
    for _ in range(C['smooth']):
        S = np.zeros_like(W); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); W = .4 * W + .6 * S / np.maximum(deg, 1)[:, None]; W[deg == 0, idx[deg == 0]] = 1
    if 'own' in C and ob.vertex_groups:   # its own weights, merged onto our bones
        W[:] = 0; gn = {g.index: g.name for g in ob.vertex_groups}
        for v in me.vertices:
            for g in v.groups:
                k = up(gn[g.group]) if gn[g.group] in J else ''
                W[v.index, names.index(k or 'pelvis')] += g.weight
        W[W.sum(1) == 0, names.index('pelvis')] = 1
    top = np.argsort(-W, 1)[:, :4]; ob.vertex_groups.clear(); G = [ob.vertex_groups.new(name=n) for n in names]
    for i in range(len(P)):
        w = W[i, top[i]]; w /= w.sum()
        for j, x in zip(top[i], w):
            if x > .01 and w.sum() > 0: G[j].add([i], float(x), 'REPLACE')
    print('SKIN', ob.name, len(P), {names[k]: int(c) for k, c in enumerate(np.bincount(idx, minlength=len(names)))})
for ob in [x for x in sc.objects if x.type == 'MESH']:
    if not ob.get('rigid'): skin(ob)
    else: ob.vertex_groups.new(name=ob['rigid']).add(range(len(ob.data.vertices)), 1, 'REPLACE')
    ob.parent = A; m = ob.modifiers.new('arm', 'ARMATURE'); m.object = A
bpy.ops.wm.save_as_mainfile(filepath=out)
