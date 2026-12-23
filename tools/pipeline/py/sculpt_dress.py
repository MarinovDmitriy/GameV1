# Materials and added parts of the sculpt bosses, between sculpt_prep and sculpt_rig.
#   python sculpt_dress.py <which> <prep.blend> <out.blend> <texture dir>
import bpy, sys, os, math, bmesh, random
from mathutils import Vector as V, Matrix as M
from mathutils.bvhtree import BVHTree
which, src, out, TD = sys.argv[-4:]
bpy.ops.wm.open_mainfile(filepath=src); sc = bpy.context.scene; body = bpy.data.objects['body']; random.seed(5)
def img(name, size=1024, data=False):
    im = bpy.data.images.load(os.path.join(TD, name)); 
    if max(im.size) > size: im.scale(size, size)
    if data: im.colorspace_settings.name = 'Non-Color'
    im.pack(); return im
def mat(name, col=(.5, .5, .5), rough=.7, metal=0, base=None, normal=None, emit=None, strength=1, two=False, nstr=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; m.use_backface_culling = not two
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if base: t = nt.nodes.new('ShaderNodeTexImage'); t.image = base; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if normal: t = nt.nodes.new('ShaderNodeTexImage'); t.image = normal; n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = nstr; nt.links.new(t.outputs['Color'], n.inputs['Color']); nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = strength
    return m
def setm(o, mats, pick=None):
    me = o.data; me.materials.clear(); [me.materials.append(m) for m in mats]
    for p in me.polygons: p.material_index = pick(o.matrix_world @ p.center, p) if pick else 0; p.use_smooth = True
def add(name, verts, faces, m, rigid=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m); me.uv_layers.new(name='UVMap')
    for p in me.polygons: p.use_smooth = smooth
    if rigid: o['rigid'] = rigid
    return o
def shard(c, h, r, n=6, up=V((0, 0, 1)), low=.5):   # a long bipyramid
    q = V((0, 0, 1)).rotation_difference(up.normalized()); vs = [c + q @ V((0, 0, h)), c + q @ V((0, 0, -h * low))] + [c + q @ V((r * math.cos(i * 2 * math.pi / n), r * math.sin(i * 2 * math.pi / n), 0)) for i in range(n)]
    return vs, [(0, 2 + i, 2 + (i + 1) % n) for i in range(n)] + [(1, 2 + (i + 1) % n, 2 + i) for i in range(n)]
def join_parts(parts):
    vs, fs = [], []
    for a, b in parts: k = len(vs); vs += a; fs += [tuple(i + k for i in f) for f in b]
    return vs, fs
def bvh(): bm = bmesh.new(); bm.from_mesh(body.data); t = BVHTree.FromBMesh(bm); bm.free(); return t

if which == 'beast':
    setm(body, [mat('hide', rough=.62, base=img('defaultMat_baseColor.jpg'), normal=img('defaultMat_normal.jpg', data=True))])
    t = bvh()   # ember eyes under the brow
    g = [shard(V((s * .045, t.ray_cast(V((s * .045, -1, .79)), V((0, 1, 0)))[0].y - .001, .79)), .016, .006, 6, V((s * 1, 0, .35)), 1) for s in (1, -1)]
    add('eyes', *join_parts(g), mat('ember', (.02, 0, 0), emit=(1, .12, .03), strength=6), rigid='head')
elif which == 'six':
    setm(body, [mat('saint', rough=.75, base=img('Default Material_Flattened_Diffuse.jpg'), normal=img('Default Material_Flattened_Normal3.jpg', 512, True), two=True)])
elif which == 'widow':
    skin = mat('claw', rough=.5, base=img('material_0_baseColor.jpg')); cloth = mat('crepe', (.022, .02, .026), .86, two=True)
    setm(body, [cloth, skin], lambda c, p: 1 if c.y < -.10 and c.z > .7 else 0)
    t = bvh(); ax = V((.03, .115, 0)); NA, NZ = 44, 18; rows = []; prev = [0] * NA
    def hem(a):   # a: 0 = front (-Y); the veil opens over the arms and falls long behind
        d = abs((a + math.pi) % (2 * math.pi) - math.pi); arm = math.exp(-((d - .95) / .34) ** 2)
        return (.765 if d < 1.2 else .765 - (d - 1.2) * .16) + arm * .075
    for j in range(NZ):
        row = []
        for i in range(NA):
            a = 2 * math.pi * i / NA; dv = V((math.sin(a), -math.cos(a), 0)); u = j / (NZ - 1); z = 1.012 + (hem(a) + .012 * math.sin(a * 11 + 1) - 1.012) * u
            r = 0
            if z < .998:
                h = t.ray_cast(ax + dv * .16 + V((0, 0, z)), -dv, .16); r = (h[0] - ax - V((0, 0, z))).length if h[0] else 0
                if abs(math.sin(a)) > .3 and math.cos(a) > -.2 and z < .87: r = min(r, .105)
            r = max(r + .011, prev[i] * (1.004 if u > .15 else 1)) if j else .004
            row.append(r)
        row = [(row[i - 1] + 2 * row[i] + row[(i + 1) % NA]) / 4 for i in range(NA)]; prev = row
        rows.append([ax + V((math.sin(a), -math.cos(a), 0)) * (rr + .0045 * u2 * math.sin(a * 9 + 2)) + V((0, 0, 1.012 + (hem(a) + .012 * math.sin(a * 11 + 1) - 1.012) * (j / (NZ - 1)))) for a, rr, u2 in ((2 * math.pi * i / NA, row[i], j / (NZ - 1)) for i in range(NA))])
    vs = [p for r in rows for p in r]; fs = [(j * NA + i, (j + 1) * NA + i, (j + 1) * NA + (i + 1) % NA, j * NA + (i + 1) % NA) for j in range(NZ - 1) for i in range(NA)]
    add('veil', vs, fs, mat('veil', (.03, .026, .036), .7, two=True))
    front = min(p.y for r in rows for p in r if abs(p.x - .03) < .02 and .9 < p.z < .95)
    add('eyes', *join_parts([shard(V((.03 + s * .019, front - .001, .93)), .011, .0035, 6, V((s, 0, .45)), 1) for s in (1, -1)]), mat('gaze', (0, 0, 0), emit=(.8, .55, 1), strength=5), rigid='head')
    # a tiara of iron thorns over the veil
    add('thorns', *join_parts([shard(V((.03 + .062 * math.sin(a), .115 - .062 * math.cos(a), .985)), .045 + .025 * (k % 2), .005, 5, V((math.sin(a) * .5, -math.cos(a) * .5, 1)), .2) for k, a in enumerate(i * math.pi / 5 - math.pi / 2 for i in range(6))]), mat('iron', (.25, .2, .12), .35, .9), rigid='head', smooth=False)
    c = V((.30, -.02, .80)); cr = mat('crystal', (.05, .01, .09), .15, emit=(.42, .08, .85), strength=1.6); bl = mat('blaze', (0, 0, 0), emit=(.85, .4, 1), strength=6)
    add('crystal', *join_parts([shard(c, .085, .027, 6, low=.9), shard(c + V((.028, 0, -.03)), .035, .011, 5, V((.5, 0, 1)), .8), shard(c + V((-.025, .012, -.02)), .03, .010, 5, V((-.5, .2, 1)), .8)]), cr, rigid='crystal', smooth=False)
    fl = []
    for k in range(14):
        a = k * 2.4; z = -.05 + .11 * (k / 13); d = V((math.cos(a), math.sin(a), .9)); fl.append(shard(c + V((math.cos(a) * .034, math.sin(a) * .034, z)), .035 + .02 * random.random(), .0055, 4, d, .4))
    add('blaze', *join_parts(fl), bl, rigid='blaze', smooth=False)
for o in sc.objects:
    if o.type == 'MESH': print('PART', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), [m.name for m in o.data.materials])
bpy.ops.wm.save_as_mainfile(filepath=out)
