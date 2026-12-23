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

# A sculpt without textures: paint it (two tones broken by noise, dirt in the creases, worn edges, fine bump) and bake that to two images.
#   looks: material name regex -> (dark, light, rough, worn edge colour)
def paint(name, looks, size=1024, bump=.35, scale=9, two=False, metal=0):
    import re
    me = body.data; bpy.context.view_layer.objects.active = body; body.select_set(True)
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    ims = [bpy.data.images.new(name + k, size, size, is_data=k == '_n') for k in ('_c', '_n')]; olds = [x.material.name if x.material else '' for x in body.material_slots] or ['']; ms = []
    for old in olds:
        dark, light, rough, edge = next(v for k, v in looks.items() if re.search(k, old)); m = bpy.data.materials.new('paint'); m.use_nodes = True; nt = m.node_tree; L = nt.links.new; N = nt.nodes.new; b = nt.nodes['Principled BSDF']; ms.append(m)
        co = N('ShaderNodeTexCoord'); n1 = N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 8; L(co.outputs['Object'], n1.inputs['Vector'])
        n2 = N('ShaderNodeTexVoronoi'); n2.inputs['Scale'].default_value = scale * 9; L(co.outputs['Object'], n2.inputs['Vector'])
        r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .66; r.color_ramp.elements[0].color = (*dark, 1); r.color_ramp.elements[1].color = (*light, 1); L(n1.outputs['Fac'], r.inputs[0])
        ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .05; ao.samples = 16; pw = N('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6; L(ao.outputs['AO'], pw.inputs[0])
        g = N('ShaderNodeNewGeometry'); e = N('ShaderNodeValToRGB'); e.color_ramp.elements[0].position = .53; e.color_ramp.elements[1].position = .64; L(g.outputs['Pointiness'], e.inputs[0])
        a = N('ShaderNodeMix'); a.data_type = 'RGBA'; a.inputs['B'].default_value = (*edge, 1) if False else (0, 0, 0, 1)
        mx = [q for q in a.inputs if q.type == 'RGBA']; L(e.outputs['Color'], a.inputs['Factor']); L(r.outputs['Color'], mx[0]); mx[1].default_value = (*edge, 1); oa = next(q for q in a.outputs if q.type == 'RGBA')
        d = N('ShaderNodeMix'); d.data_type = 'RGBA'; d.blend_type = 'MULTIPLY'; d.inputs['Factor'].default_value = 1; dx = [q for q in d.inputs if q.type == 'RGBA']; L(oa, dx[0]); L(pw.outputs[0], dx[1]); od = next(q for q in d.outputs if q.type == 'RGBA')
        em = N('ShaderNodeEmission'); L(od, em.inputs['Color']); m['em'] = em.name
        bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .004; ad = N('ShaderNodeMath'); L(n1.outputs['Fac'], ad.inputs[0]); L(n2.outputs['Distance'], ad.inputs[1]); L(ad.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
        t = N('ShaderNodeTexImage'); t.name = 'T'; nt.nodes.active = t
    pick = [p.material_index for p in me.polygons]; me.materials.clear(); [me.materials.append(m) for m in ms]
    for p, k in zip(me.polygons, pick): p.material_index = min(k, len(ms) - 1); p.use_smooth = True
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12; sc.render.bake.margin = 6
    for im, kind in zip(ims, ('EMIT', 'NORMAL')):
        for m in ms:
            nt = m.node_tree; nt.nodes['T'].image = im; nt.nodes.active = nt.nodes['T']; o_ = nt.nodes['Material Output']
            nt.links.new(nt.nodes[m['em']].outputs[0] if kind == 'EMIT' else nt.nodes['Principled BSDF'].outputs[0], o_.inputs['Surface'])
        bpy.ops.object.bake(type=kind); im.pack()
    rough = next(iter(looks.values()))[2]; fin = mat(name, rough=rough, metal=metal, base=ims[0], normal=ims[1], two=two); setm(body, [fin]); [bpy.data.materials.remove(m) for m in ms]
def eyes(x, z, m, size=.012, r=.0045, tilt=.4, y0=-1, xc=0):   # two slits of light on the face
    t = bvh(); g = []
    for s in (1, -1):
        h = t.ray_cast(V((xc + s * x, y0, z)), V((0, 1, 0)))[0]; g.append(shard(V((xc + s * x, h.y - .0015, z)), size, r, 6, V((s, 0, tilt)), 1))
    add('eyes', *join_parts(g), m, rigid='head'); print('EYES', [round(c, 3) for c in h])
def apron(z0, z1, rx, ry, cy, m, reach=.13, gap=.55, seed=3, front=-2):   # rags round the hips, open at the sides
    NA, NZ = 40, 8; vs = []; fs = []; t = bvh()
    for j in range(NZ):
        u = j / (NZ - 1)
        for i in range(NA):
            a = 2 * math.pi * i / NA; c = abs(math.cos(a)); L = (z0 - z1) * (gap + (1 - gap) * c ** 2) * (1 + .12 * math.sin(i * 2.7 + seed)); z = z0 - L * u; dv = V((math.sin(a), -math.cos(a), 0)); h = t.ray_cast(V((0, cy, z)) + dv * reach, -dv, reach)
            q = math.hypot(rx * math.sin(a), ry * math.cos(a)) * (1 + .22 * u + .05 * u * math.sin(i * 1.9))
            if h[0] and u < .35: q = max(q, (h[0] - V((0, cy, z))).length + .006)
            vs.append(V((0, cy, z)) + dv * q)
    fs = [(j * NA + i, (j + 1) * NA + i, (j + 1) * NA + (i + 1) % NA, j * NA + (i + 1) % NA) for j in range(NZ - 1) for i in range(NA) if math.cos(2 * math.pi * (i + .5) / NA) > front]
    return add('rags', vs, fs, m)

if which == 'beast':
    setm(body, [mat('hide', rough=.62, base=img('defaultMat_baseColor.jpg'), normal=img('defaultMat_normal.jpg', data=True))])
    t = bvh()   # ember eyes under the brow
    g = [shard(V((s * .045, t.ray_cast(V((s * .045, -1, .79)), V((0, 1, 0)))[0].y - .001, .79)), .016, .006, 6, V((s * 1, 0, .35)), 1) for s in (1, -1)]
    add('eyes', *join_parts(g), mat('ember', (.02, 0, 0), emit=(1, .12, .03), strength=6), rigid='head')
    apron(.44, .10, .07, .07, -.09, mat('rags', (.02, .01, .012), .9, two=True), reach=.15)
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
EMBER = lambda c=(1, .1, .03), k=6: mat('ember', (.02, 0, 0), emit=c, strength=k)
if which == 'count':
    import numpy as np   # the pale trousers and patched hem go nearly black
    im = img('material_0_baseColor.jpg'); q = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(q); q = q.reshape(-1, 4); r_, b_ = q[:, 0], q[:, 2]; k_ = (r_ > q[:, 1]) & (q[:, 1] > b_) & (r_ < .78) & (r_ > .2) & ((r_ - b_) / np.maximum(r_, .01) > .08) & ((r_ - b_) / np.maximum(r_, .01) < .42); w_, h_ = im.size; in_ = np.zeros((h_, w_), bool); uv = body.data.uv_layers.active.data
    for p in body.data.polygons:   # only where the trousers and the hem are painted: never the face or the hands
        c = p.center
        if c.z > .57 or (c.z > .38 and abs(c.x) > .095): continue
        t_ = np.array([uv[i].uv[:] for i in p.loop_indices][:3]) * (w_, h_); lo = np.floor(t_.min(0)).astype(int) - 1; hi = np.ceil(t_.max(0)).astype(int) + 2; lo = np.maximum(lo, 0); hi = np.minimum(hi, (w_, h_))
        if (hi <= lo).any(): continue
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); A_, B_, C_ = t_; d_ = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (B_[1] - A_[1]) * (C_[0] - A_[0])
        if abs(d_) < 1e-9: continue
        u = ((gx - A_[0]) * (C_[1] - A_[1]) - (gy - A_[1]) * (C_[0] - A_[0])) / d_; v = ((B_[0] - A_[0]) * (gy - A_[1]) - (B_[1] - A_[1]) * (gx - A_[0])) / d_; m_ = .8 / max(1, abs(d_) ** .5)
        in_[lo[1]:hi[1], lo[0]:hi[0]] |= (u > -m_) & (v > -m_) & (u + v < 1 + m_)
    k_ &= in_.ravel(); q[k_, :3] *= .28; im.pixels.foreach_set(q.ravel()); im.update(); im.pack()
    setm(body, [mat('coat', rough=.6, base=im, two=True)]); eyes(.022, .923, EMBER(), .0045, .0022, .25, xc=.009)
elif which == 'horn':
    setm(body, [mat('hide', rough=.55, base=img('demon_Albedo.png'), normal=img('demon_Normal.png', data=True))]); eyes(.018, .835, EMBER((1, .35, .05)), .009, .0035)
    apron(.475, .20, .075, .06, 0, mat('rags', (.03, .012, .012), .9, two=True))
elif which == 'wing':
    setm(body, [mat('flesh', rough=.5, base=img('Corps_Demon_copie.jpg'), normal=img('Corps_Demon_normals.jpg', data=True), two=True)]); eyes(.018, .862, EMBER((1, .55, .15)), .007, .003)
    apron(.50, .23, .06, .05, -.14, mat('rags', (.02, .01, .012), .9, two=True))
elif which == 'duke':
    paint('plate', {'Armor': ((.012, .012, .016), (.06, .06, .075), .42, (.32, .29, .27)), '.*': ((.012, .006, .008), (.075, .02, .022), .42, (.22, .10, .08))}); eyes(.017, .925, EMBER((.95, .05, .1)), .008, .0035)
    apron(.60, .18, .075, .06, 0, mat('rags', (.025, .006, .01), .9, two=True))
elif which == 'clutch':
    paint('chitin', {'.*': ((.012, .014, .012), (.075, .08, .055), .5, (.30, .27, .19))}); eyes(.018, .675, EMBER((.6, 1, .15)), .010, .004)
elif which == 'tyrant':
    paint('scale', {'Armor': ((.10, .08, .06), (.30, .25, .18), .55, (.5, .44, .34)), '.*': ((.02, .012, .02), (.10, .035, .05), .55, (.22, .1, .1))}); eyes(.04, .76, EMBER((1, .3, .02)), .014, .006)
    apron(.47, .12, .10, .10, -.27, mat('rags', (.02, .01, .012), .9, two=True), reach=.2, front=.1)
elif which == 'hunter':
    for m in body.data.materials:
        m.use_backface_culling = False
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and max(n.image.size) > 512: n.image.scale(512, 512)
    for p in body.data.polygons: p.use_smooth = True
    eyes(.018, .925, EMBER((1, .05, .05)), .005, .002)
    # his gun: the game's own Cinderhail (tools/glb2obj.mjs), thinned out, in the right fist, barrel along the forearm
    had = set(sc.objects); bpy.ops.wm.obj_import(filepath=os.path.join(TD, 'cinder.obj')); g = [x for x in sc.objects if x not in had]; bpy.ops.object.select_all(action='DESELECT')
    for x in g: x.select_set(True); x.data.transform(x.matrix_world); x.matrix_world = M()
    bpy.context.view_layer.objects.active = g[0]; bpy.ops.object.join(); g = bpy.context.view_layer.objects.active; g.name = 'gun'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.object.mode_set(mode='OBJECT')
    m = g.modifiers.new('d', 'DECIMATE'); m.ratio = .2; bpy.ops.object.modifier_apply(modifier='d')
    d = V((-.07, -.04, -.11)).normalized(); r = d.cross(V((0, -1, 0))).normalized(); u = r.cross(d); R_ = M((r, d, u)).transposed().to_4x4()
    g.data.transform(M.Translation(V((-.272, -.045, .525))) @ R_ @ M.Scale(.5, 4) @ M.Translation(V((0, .03, .06)))); g['rigid'] = 'hand_r'; setm(g, [mat('gunmetal', (.035, .03, .032), .36, .85, two=True)])
for o in sc.objects:
    if o.type == 'MESH': print('PART', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), [m.name for m in o.data.materials])
bpy.ops.wm.save_as_mainfile(filepath=out)
