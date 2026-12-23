# Rigs the co-op partner. Source: "Female Vampire in trench coat with rifle" (one watertight 500k-tri sculpt, rifle fused into the hands).
#   python -I partner.py scene.usdc partner.glb
# 1. cut the rifle and both hands away, cap the cuffs, add plain gloved fists  2. decimate  3. armature + region weights, diffused over the surface
# Output: metres, feet at the origin, facing -Z (game forward), bones listed in BONES below. The pose maths lives in src/net/avatar.js.
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector, Matrix
src, out = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.usd_import(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in ms: M = o.matrix_world.copy(); o.parent = None; o.matrix_world = M
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = ms[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for x in list(bpy.data.objects):
    if x is not o: bpy.data.objects.remove(x)
m = o.data; bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(m); bm.free()

def coords(): c = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', c); return c.reshape(-1, 3)
def seg(co, a, b, ra=0, rb=0):   # distance to a segment minus its (tapering) radius
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip((co - a) @ d / (d @ d), 0, 1); return np.linalg.norm(co - a - t[:, None] * d, axis=1) - ra - (rb - ra) * t

# ---------------------------------------------------------------- cut
co = coords(); G = np.zeros(len(co), bool)
gun = [(-.49, .2, .035, .085), (-.33, .125, .07, .066), (-.24, .065, .075, .068), (-.1, -.005, .12, .058), (0, -.07, .1, .055), (.12, -.16, .06, .075), (.24, -.25, .02, .05), (.5, -.5, -.09, .05)]
for a, b in zip(gun, gun[1:]): G |= seg(co, a[:3], b[:3], a[3], b[3]) < 0
G |= seg(co, (.06, -.1, .1), (.14, -.12, .28)) < .035   # a dagger hilt stuck on the barrel
ARM = {'R': ((-.36, .23, .23), (-.262, .045, .145)), 'L': ((.13, .24, .23), (.105, -.04, .12))}   # elbow, end of the cuff
for k, (E_, W_) in ARM.items():
    E_, W_ = np.array(E_), np.array(W_); L = np.linalg.norm(W_ - E_); d = (W_ - E_) / L; s = (co - W_) @ d; r = np.linalg.norm(co - W_ - s[:, None] * d, axis=1)
    arm = (s <= 0) & (s > -L) & (r < .082)
    if k == 'R': arm &= ~((co[:, 2] < .105) & (s < -.03))   # the stock runs right under this cuff
    G &= ~arm; G |= (s > 0) & (s < .2) & (r < .11) & (co[:, 1] < .056)
bm = bmesh.new(); bm.from_mesh(m); bm.verts.ensure_lookup_table(); uv = bm.loops.layers.uv.active
bmesh.ops.delete(bm, geom=[v for v in bm.verts if G[v.index]], context='VERTS')
seen, best = set(), []
for v in bm.verts:
    if v in seen: continue
    st, comp = [v], [v]; seen.add(v)
    while st:
        for e in st.pop().link_edges:
            for w in e.verts:
                if w not in seen: seen.add(w); st.append(w); comp.append(w)
    if len(comp) > len(best): best = comp
keep = set(best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context='VERTS')
at = {v: v.link_loops[0][uv].uv.copy() for e in bm.edges if e.is_boundary for v in e.verts if v.link_loops}
fill = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)['faces']; fill = bmesh.ops.triangulate(bm, faces=fill)['faces']
for f in fill:
    q = at.get(f.verts[0])
    for l in f.loops: l[uv].uv = q if q is not None else (0, 0)
bm.to_mesh(m); bm.free()
bpy.context.view_layer.objects.active = o; o.select_set(True)
d = o.modifiers.new('d', 'DECIMATE'); d.ratio = 20000 / len(m.polygons); bpy.ops.object.modifier_apply(modifier='d'); m = o.data

# ---------------------------------------------------------------- joints (source space; R is the character's right, x < -.09)
J = dict(hips=(-.09, .19, .03), spine=(-.09, .2, .17), chest=(-.09, .2, .32), head=(-.09, .2, .56),
  uarmR=(-.265, .2, .46), farmR=ARM['R'][0], handR=ARM['R'][1], uarmL=(.075, .2, .46), farmL=ARM['L'][0], handL=ARM['L'][1],
  thighR=(-.195, .185, .0), shinR=(-.25, .185, -.38), footR=(-.255, .23, -.73), thighL=(.0, .185, .0), shinL=(.02, .185, -.38), footL=(.035, .23, -.73),
  coatBR=(-.17, .27, .08), coatBR2=(-.2, .34, -.24), coatBL=(-.01, .27, .08), coatBL2=(.03, .34, -.24), coatFR=(-.27, .17, .06), coatFR2=(-.34, .17, -.28), coatFL=(.09, .17, .06), coatFL2=(.16, .17, -.28))
TIP = dict(head=(-.09, .2, .88), handR=(-.2, -.03, .1), handL=(.095, -.13, .09), footR=(-.4, .06, -.84), footL=(.12, .06, -.84), coatBR2=(-.25, .42, -.56), coatBL2=(.07, .42, -.56), coatFR2=(-.44, .18, -.62), coatFL2=(.25, .18, -.62))
PAR = dict(spine='hips', chest='spine', head='chest', coatBR2='coatBR', coatBL2='coatBL', coatFR2='coatFR', coatFL2='coatFL')
for k in 'RL': PAR.update({'uarm' + k: 'chest', 'farm' + k: 'uarm' + k, 'hand' + k: 'farm' + k, 'thigh' + k: 'hips', 'shin' + k: 'thigh' + k, 'foot' + k: 'shin' + k, 'coatB' + k: 'hips', 'coatF' + k: 'hips'})
NEXT = {v: k for k, v in PAR.items() if v not in ('hips', 'chest')}; NEXT.update(hips='spine', chest='head')
end = lambda b: TIP.get(b) or J[NEXT[b]]

# ---------------------------------------------------------------- hard regions, then diffusion
co = coords(); n = len(co); names = list(J); ix = {b: i for i, b in enumerate(names)}; x, y, z = co.T
leg = {k: np.minimum(seg(co, J['thigh' + k], J['shin' + k], .105, .07), seg(co, J['shin' + k], J['foot' + k], .075, .07)) for k in 'RL'}
torso = np.hypot((x + .09) / np.interp(z, [0, .2, .35, .5, .56], [.16, .13, .15, .17, .08]), (y - .19) / .14) - 1
arm = {k: np.minimum(seg(co, J['uarm' + k], J['farm' + k], .07, .065), seg(co, J['farm' + k], J['hand' + k], .07, .07)) for k in 'RL'}
lab = np.full(n, ix['hips'])
lab[z > .1] = ix['spine']; lab[z > .25] = ix['chest']; lab[(z > .545) & (np.hypot(x + .09, y - .16) < .1)] = ix['head']; lab[z > .645] = ix['head']
for k, sg in (('R', -1), ('L', 1)):
    side = (x + .09) * sg > 0
    low = side & (z < .0); L_ = low & ((leg[k] < .012) | (z < -.67))
    lab[L_] = ix['thigh' + k]; lab[L_ & (z < -.38)] = ix['shin' + k]; lab[L_ & (z < -.735)] = ix['foot' + k]
    c = side & (z < .07) & ~L_ & ((z < 0) | (y > .2) | (np.abs(x + .09) > .15)) & (z > -.68); back = y > .25 + np.clip(.02 - z, 0, 1) * .05
    for q, mk in (('B', back), ('F', ~back)): lab[c & mk] = ix[f'coat{q}{k}']; lab[c & mk & (z < -.26)] = ix[f'coat{q}{k}2']
    A = side & (z > .03) & (z < .52) & (arm[k] < .012) & (torso * .13 > arm[k]) & (np.abs(x + .09) > .145)
    fore = seg(co, J['farm' + k], J['hand' + k]) < seg(co, J['uarm' + k], J['farm' + k]); lab[A] = ix['uarm' + k]; lab[A & fore] = ix['farm' + k]
def edges(): e = np.empty(len(m.edges) * 2, int); m.edges.foreach_get('vertices', e); return e.reshape(-1, 2)
def islands(mask, e):   # connected pieces of the surface inside a mask
    q = np.arange(n); k = e[mask[e[:, 0]] & mask[e[:, 1]]]
    while True:
        old = q.copy(); lo = np.minimum(q[k[:, 0]], q[k[:, 1]]); np.minimum.at(q, k[:, 0], lo); np.minimum.at(q, k[:, 1], lo); q = q[q]
        if (q == old).all(): return q
e = edges(); G_ = lambda *b: np.isin(lab, [ix[q] for q in b])
# patches of coat that only happen to pass close to an arm or a leg go back to the coat, and the other way round
for k, sg in (('R', -1), ('L', 1)):
    for grp, alt in ((('uarm' + k, 'farm' + k), None), (('thigh' + k, 'shin' + k, 'foot' + k), 'coat'), (tuple(f'coat{q}{k}{i}' for q in 'BF' for i in ('', '2')), 'leg')):
        mk = G_(*grp); q = islands(mk, e); u, c = np.unique(q[mk], return_counts=True)
        for r in u[c < c.max()]:
            v = np.where(mk & (q == r))[0]
            if alt == 'leg' and len(v) > 150: continue
            for i in v:
                if alt == 'leg': lab[i] = ix[('thigh' if z[i] > -.38 else 'shin') + k]
                elif z[i] > .25: lab[i] = ix['chest']
                elif z[i] > .1: lab[i] = ix['spine']
                else: lab[i] = ix[('coatB' if y[i] > .25 + max(0, .02 - z[i]) * .05 else 'coatF') + k + ('2' if z[i] < -.26 else '')]
# sleeves and boots that the sculpt fused with the coat: open the seam, close both sides
armv = {k: G_('farm' + k) | (G_('uarm' + k) & (z < .3)) for k in 'RL'}; legv = {k: G_('shin' + k, 'foot' + k) | (G_('thigh' + k) & (z < -.1)) for k in 'RL'}; bad = set()
for f in m.polygons:
    v = list(f.vertices)
    for k in 'RL':
        a_ = armv[k][v]; own = G_('uarm' + k, 'farm' + k)[v]; l_ = legv[k][v]; lown = G_('thigh' + k, 'shin' + k, 'foot' + k)[v]
        if (a_.any() and not own.all()) or (l_.any() and not lown.all()): bad.add(f.index)
print('N seam faces', len(bad))
bm = bmesh.new(); bm.from_mesh(m); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv.active; at = {v: v.link_loops[0][uv].uv.copy() for i in bad for v in bm.faces[i].verts}
bmesh.ops.delete(bm, geom=[bm.faces[i] for i in bad], context='FACES_ONLY')
for q in [q for q in bm.edges if not q.link_faces]: bm.edges.remove(q)
fill = bmesh.ops.holes_fill(bm, edges=[q for q in bm.edges if q.is_boundary], sides=0)['faces']
fill = bmesh.ops.triangulate(bm, faces=fill)['faces']
for f in fill:
    for l in f.loops: l[uv].uv = at.get(f.verts[0], l[uv].uv)
bm.to_mesh(m); bm.free(); e = edges(); print('N caps', len(fill))
W = np.zeros((n, len(names))); W[np.arange(n), lab] = 1
deg = np.bincount(e.ravel(), minlength=n)[:, None].astype(float)
for _ in range(9):
    A_ = np.zeros_like(W); np.add.at(A_, e[:, 0], W[e[:, 1]]); np.add.at(A_, e[:, 1], W[e[:, 0]]); W = .45 * W + .55 * A_ / np.maximum(deg, 1)

# ---------------------------------------------------------------- gloved fists
def fist(k):
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=12, v_segments=8, radius=1)
    p, t = Vector(J['hand' + k]), Vector(TIP['hand' + k]); d = (t - p).normalized(); up = Vector((0, 0, 1)); s = d.cross(up).normalized(); u = s.cross(d)
    M = Matrix((s, d, u)).transposed().to_4x4()
    for v in b.verts: q = v.co; q.x = math.copysign(abs(q.x) ** .7, q.x) * .034; q.y = math.copysign(abs(q.y) ** .75, q.y) * .062; q.z = math.copysign(abs(q.z) ** .7, q.z) * .043
    for v in b.verts: v.co = p + M @ (v.co + Vector((0, .05, 0)))
    th = bmesh.new(); bmesh.ops.create_uvsphere(th, u_segments=8, v_segments=6, radius=1); inn = 1 if k == 'R' else -1
    for v in th.verts: v.co = p + M @ (Vector((v.co.x * .014, v.co.y * .036, v.co.z * .015)) + Vector((inn * .028, .062, .026)))
    out_ = []
    for g in (b, th): me = bpy.data.meshes.new('f'); g.to_mesh(me); ob = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(ob); out_.append(ob)
    for ob in out_:
        for f in ob.data.polygons: f.use_smooth = True
        ob.data.materials.append(glove); ob.vertex_groups.new(name='hand' + k).add(range(len(ob.data.vertices)), 1, 'REPLACE')
    return out_
glove = bpy.data.materials.new('glove'); glove.use_nodes = True; bs = glove.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (.03, .024, .022, 1); bs.inputs['Roughness'].default_value = .55
for b in names: o.vertex_groups.new(name=b)
for i in range(n):
    w = W[i]; top = np.argsort(-w)[:4]; w = w[top]; w = w / w.sum()
    for b, q in zip(top, w):
        if q > .01: o.vertex_groups[int(b)].add([i], float(q), 'REPLACE')
m.shade_smooth(); extra = fist('R') + fist('L')
bpy.ops.object.select_all(action='DESELECT')
for q in extra + [o]: q.select_set(True)
bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
# ---------------------------------------------------------------- to game space: metres, feet at 0, facing +Y here (= -Z in glTF)
c = coords(); K = 1.8 / (c[:, 2].max() - c[:, 2].min()); T = Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Scale(K, 4) @ Matrix.Translation((.09, -.19, -c[:, 2].min()))
m.transform(T)
ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', ad); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for b in names: q = ad.edit_bones.new(b); q.head = T @ Vector(J[b]); q.tail = T @ Vector(end(b))
for b, p in PAR.items(): ad.edit_bones[b].parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
o.parent = rig; o.modifiers.new('a', 'ARMATURE').object = rig
for mt in o.data.materials:
    q = mt.node_tree.nodes.get('Principled BSDF') or next(k for k in mt.node_tree.nodes if k.type == 'BSDF_PRINCIPLED')
    for l in list(q.inputs['Alpha'].links): mt.node_tree.links.remove(l)
    q.inputs['Alpha'].default_value = 1
for i in bpy.data.images:
    if i.size[0] > 1024: i.scale(1024, 1024)
print('N tris', len(m.polygons), 'verts', len(m.vertices), 'bones', len(names))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_animations=False, export_yup=True)
if '--blend' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=out + '.blend')
