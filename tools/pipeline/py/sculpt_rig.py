# Rig an unrigged sculpt: armature from sculpt_rigs.py, nearest-capsule weights smoothed over the surface.
#   python sculpt_rig.py <which> <prep.blend> <out.blend>
import bpy, sys, os, importlib.util, numpy as np
which, src, out = sys.argv[-3:]
sp = importlib.util.spec_from_file_location('rigs', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sculpt_rigs.py')); R = importlib.util.module_from_spec(sp); sp.loader.exec_module(R)
C = R.RIGS[which]; bpy.ops.wm.open_mainfile(filepath=src); sc = bpy.context.scene; o = bpy.data.objects['body']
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
    # coincident vertices of separate shells move together
    deg = np.bincount(E.ravel(), minlength=len(P)).astype(float)
    for _ in range(C['smooth']):
        S = np.zeros_like(W); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); W = .4 * W + .6 * S / np.maximum(deg, 1)[:, None]; W[deg == 0, idx[deg == 0]] = 1
    top = np.argsort(-W, 1)[:, :4]; ob.vertex_groups.clear(); G = [ob.vertex_groups.new(name=n) for n in names]
    for i in range(len(P)):
        w = W[i, top[i]]; w /= w.sum()
        for j, x in zip(top[i], w):
            if x > .01: G[j].add([i], float(x), 'REPLACE')
    print('SKIN', ob.name, len(P), {names[k]: int(c) for k, c in enumerate(np.bincount(idx, minlength=len(names)))})
for ob in [x for x in sc.objects if x.type == 'MESH']:
    if not ob.get('rigid'): skin(ob)
    else: ob.vertex_groups.new(name=ob['rigid']).add(range(len(ob.data.vertices)), 1, 'REPLACE')
    ob.parent = A; m = ob.modifiers.new('arm', 'ARMATURE'); m.object = A
bpy.ops.wm.save_as_mainfile(filepath=out)
