# Cuts the supplied church interior (.blend) into bay modules for the Monastery Nave and bakes vertex AO into them.
#   python -I church_cut.py -- <church.blend> <outDir> [--lod=0.25] [piece ...]     (--lod writes <piece>_lo.glb, decimated further, for far bays)
# Module frame: one bay = 16 m (source period 15.6 units), floor at y = 0. Each piece: origin on its bay axis.
# Faces are picked by centre box from the evaluated meshes; materials are renamed to the game's slots.
import bpy, bmesh, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = A[0], A[1]; LOD = next((float(a[6:]) for a in A if a.startswith('--lod=')), 0); ONLY = [a for a in A[2:] if a[0] != '-']
K = 16 / 15.6; Z0 = -34.04
bpy.ops.wm.open_mainfile(filepath=SRC, load_ui=False, use_scripts=False)
for o in bpy.data.objects:   # cheap topology first: the game smooths by angle itself
    for m in list(o.modifiers):
        if m.type in ('EDGE_SPLIT', 'SOLIDIFY', 'COLLISION') or (m.type == 'SUBSURF' and o.name.startswith('chain')): o.modifiers.remove(m)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()

SLOT = {'colonne': 'col', 'colonne-ext': 'col', 'pied-colonne': 'base', 'arche.001': 'mould', 'arche.002': 'mould', 'arche.005': 'mould', 'arche': 'web',
        'mur-haut': 'wall', 'mur-bas': 'wall', 'mur-bas-ext': 'wall', 'mur-bas.002': 'wall', 'debord-mur': 'mould', 'banc': 'wood', 'or': 'gold', 'chain': 'gold',
        'pied-autel': 'stone', 'autel': 'marble', 'estrade-contour': 'stone', 'estrade-centre': 'tile', 'ampoule': 'bulb', 'verre-or': 'gold', 'drap': 'carpet',
        'vitrail-bas': 'glass84', 'vitrail-droite': 'glass98a', 'vitrail-gauche': 'glass98b', 'vitrail-fond': 'glass126a', 'vitrail-fond.001': 'glass126b',
        'vitrail-fond.002': 'glass126c', 'vitrail-fond.003': 'glass120a', 'vitrail-fond.004': 'glass120b', 'vitrail-fond.005': 'glass120c'}
TEX = {'glass84': '0084_1', 'glass98a': '0098_1', 'glass98b': '0098_2', 'glass126a': '0126_5', 'glass126b': '0126_7', 'glass126c': '0126_8', 'glass120a': '0120_2', 'glass120b': '0120_3', 'glass120c': '0120_4'}
OUTM = {}
def outmat(name):
    if name in OUTM: return OUTM[name]
    m = bpy.data.materials.new('ch_' + name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes.get('Principled BSDF')
    n = len(OUTM) + 1; bs.inputs['Base Color'].default_value = (0.5 + n * 0.012, 0.5, 0.5, 1); bs.inputs['Roughness'].default_value = 0.9
    tex = os.path.join(os.path.dirname(SRC), '..', 'textures', f'TexturesCom_WindowStainedGlass{TEX[name]}_M.jpg') if name in TEX else os.path.join(os.path.dirname(SRC), '..', 'textures', 'TexturesCom_PersianCarpets0012_1_alphamask.png') if name == 'carpet' else None
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
        if name == 'carpet': nt.links.new(t.outputs['Alpha'], bs.inputs['Alpha'])
    OUTM[name] = m; return m

# occluders for the AO (whole church, glass excluded)
vs, ps = [], []
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name.startswith(('Textures', 'vitrail', 'ampoul', 'chain', 'Doors')): continue
    me = o.evaluated_get(dg).to_mesh(); b = len(vs); vs += [o.matrix_world @ v.co for v in me.vertices]; ps += [[b + i for i in p.vertices] for p in me.polygons]
BVH = BVHTree.FromPolygons(vs, ps)
random.seed(3)
HEMI = []
for i in range(40):
    u = (i + 0.5) / 40; a = i * 2.39996; r = math.sqrt(u); HEMI.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
def ao(p, n):
    t = n.orthogonal().normalized(); b = n.cross(t); q = p + n * 0.06; h = 0.0
    for x, y, z in HEMI:
        d = t * x + b * y + n * z; loc, nn, idx, dist = BVH.ray_cast(q, d, 9.0)
        if loc is not None: h += 1 - (dist / 9.0) ** 0.6
    return max(0.0, 1 - h / len(HEMI))

def pick(sel):
    """sel: list of (object name prefix | exact, predicate(cx,cy,cz)[, opts]) -> joined bmesh in world units"""
    bms = []
    for it in sel:
        if LOD and 'Window' in it[0]: continue   # the game lays the glass itself
        nm, pred = it[0], it[1]; opt = it[2] if len(it) > 2 else {}
        for o in bpy.data.objects:
            if o.type != 'MESH' or not (o.name == nm or (nm.endswith('*') and o.name.startswith(nm[:-1]))): continue
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me); bm.transform(o.matrix_world)
            for co, no in opt.get('cut', []):
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
            kill = [f for f in bm.faces if not pred(*f.calc_center_median())]
            bmesh.ops.delete(bm, geom=kill, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
            if opt.get('split') and not LOD:   # long flat walls get a grid so the AO has somewhere to live
                for ax in range(3):
                    lo = min((v.co[ax] for v in bm.verts), default=0); hi = max((v.co[ax] for v in bm.verts), default=0); s = opt['split']; k = lo + s
                    while k < hi - s * 0.4:
                        nrm = [0, 0, 0]; nrm[ax] = 1; co = [0, 0, 0]; co[ax] = k
                        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=nrm); k += s
            out = bpy.data.meshes.new(nm); bm.to_mesh(out); bm.free()
            ob = bpy.data.objects.new('p', out); bpy.context.scene.collection.objects.link(ob)
            for i, m in enumerate(me.materials): out.materials.append(m) if len(out.materials) <= i else None
            rt = opt.get('ratio', 1) * (LOD or 1)
            if rt < 1 and len(out.polygons) > 8:
                md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = rt; md.use_collapse_triangulate = True
                bpy.context.view_layer.update(); d2 = bpy.context.evaluated_depsgraph_get(); nm2 = bpy.data.meshes.new_from_object(ob.evaluated_get(d2)); ob.modifiers.clear(); ob.data = nm2
            if len(ob.data.polygons): bms.append(ob)
            else: bpy.data.objects.remove(ob)
    return bms

def emit(name, sel, origin, yaw=0, scale=K, angle=32, aok=1.0):
    if ONLY and name not in ONLY: return
    obs = pick(sel); d = bpy.context.scene; name += '_lo' if LOD else ''
    M = Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(scale, 4) @ Matrix.Translation(-Vector((origin[0], origin[1], Z0 + (origin[2] if len(origin) > 2 else 0))))
    tot = 0; finals = []
    for ob in obs:
        me = ob.data
        # material slots
        for i, m in enumerate(me.materials):
            s = SLOT.get(m.name.replace('ch_', ''), None) if m else None; me.materials[i] = outmat(s or 'wall')
        glass = all(m.name[3:].startswith(('glass', 'bulb', 'carpet')) for m in me.materials)
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(angle))
        me.update(); cn = me.corner_normals
        if not glass:
            col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); cache = {}
            for lp in me.loops:
                n = cn[lp.index].vector; key = (lp.vertex_index, round(n.x, 1), round(n.y, 1), round(n.z, 1)); v = cache.get(key)
                if v is None: v = cache[key] = ao(me.vertices[lp.vertex_index].co, n) if aok else 1
                g = 1 - aok * (1 - v); col.data[lp.index].color = (g, g, g, 1)
            me.color_attributes.active_color = col
        else:
            col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
            for c in col.data: c.color = (1, 1, 1, 1)
        while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
        if not me.uv_layers: me.uv_layers.new()
        me.transform(M); me.update(); uv = me.uv_layers[0]
        if not glass:   # box projection in metres (v up)
            for p in me.polygons:
                n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
                for li in p.loop_indices:
                    c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (c.x, c.y) if ax == 2 else ((c.y, c.z) if ax == 0 else (c.x, c.z))
        tot += sum(len(p.vertices) - 2 for p in me.polygons); finals.append(ob)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in finals: ob.select_set(True)
    bpy.context.view_layer.objects.active = finals[0]
    if len(finals) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = name; ob.data.name = name
    bb = [Vector(c) for c in ob.bound_box]
    print('PIECE', name, 'tris', tot, 'lo', [round(min(c[i] for c in bb), 2) for i in range(3)], 'hi', [round(max(c[i] for c in bb), 2) for i in range(3)], [m.name for m in ob.data.materials], flush=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='JPEG' if not name.startswith('ch_altar') else 'AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    bpy.data.objects.remove(ob)

box = lambda x0, x1, y0, y1, z0=-99, z1=99: (lambda x, y, z: x0 <= x <= x1 and y0 <= y <= y1 and Z0 + z0 <= z <= Z0 + z1)
PX, PY = -39.05, -12.78; BX = -31.25   # pier line, arcade line, bay centre
bay = lambda x0, x1: [((x0, 0, 0), (-1, 0, 0)), ((x1, 0, 0), (1, 0, 0))]

# nave side is +Y in the source -> -Z in the GLB; +X runs along the nave
emit('ch_pier', [('Cylinder.002', box(PX - 3, PX + 3, -15, -10)), ('Cylinder.004', box(PX - 3, PX + 3, -15, -10), {'ratio': 0.3})], (PX, PY))
emit('ch_bay', [('Circle.006', box(-38.6, -23.9, -14.5, -11.5), {'split': 2.2}), ('Circle.000', box(-38.6, -23.9, -14.5, -11.5)),
                ('Circle.001', box(-39.05, -23.45, -15, -11), {'cut': bay(-39.05, -23.45), 'split': 2.2}), ('Cube.000', box(-39.05, -23.45, -15, -11), {'cut': bay(-39.05, -23.45)}),
                ('TexturesCom_WindowStainedGlass0098_1*', box(-36, -27, -15, -11))], (BX, PY))
emit('ch_navevault', [('Circle.019', box(-39.2, -23.4, -12.7, 12.7, 30)), ('Circle.055', box(-38.4, -24.1, -12.7, 12.7, 30))], (BX, 0))
emit('ch_navearch', [('Circle.055', box(-39.6, -38.6, -12.5, 12.5, 30))], (PX, 0))
emit('ch_aislevault', [('Circle.019', box(-39.2, -23.4, -25, -12.4, 0, 20)), ('Circle.055', box(-38.4, -24.1, -24.05, -12.4, 0, 20))], (BX, -18.35))
emit('ch_aislearch', [('Circle.055', box(-39.6, -38.55, -24.2, -12.2, 0, 20))], (PX, -18.01))
emit('ch_aislewall', [('Circle.050', box(-38.2, -24.2, -26, -24, 0, 20), {'split': 2.2}), ('Circle.055', box(-38.2, -24.2, -25, -24.0, 0, 20)), ('TexturesCom_WindowStainedGlass0084*', box(-38, -24.5, -26, -24))], (BX, -24.35))
emit('ch_aislepier', [('Circle.020', box(-41, -37, -26, -22), {'ratio': 0.2})], (PX, -24.3))
ap = lambda x, y, z: x > 7.2 and x < 40
emit('ch_apse', [('Cylinder.002', lambda x, y, z: x > 12), ('Cylinder.004', lambda x, y, z: x > 10.5, {'ratio': 0.22}), ('Circle.020', lambda x, y, z: x > 12, {'ratio': 0.16}),
                 ('Circle.006', ap, {'split': 2.6}), ('Circle.000', ap), ('Circle.001', lambda x, y, z: x > 7.75, {'cut': [((7.75, 0, 0), (-1, 0, 0))], 'split': 2.6}), ('Cube.000', lambda x, y, z: x > 7.75, {'cut': [((7.75, 0, 0), (-1, 0, 0))]}),
                 ('Circle.013', ap, {'ratio': 0.5}), ('Circle.019', lambda x, y, z: x > 7.4), ('Circle.055', lambda x, y, z: x > 7.4), ('Circle.050', ap, {'split': 2.6}), ('vitrail-fond*', ap)], (7.75, 0))
emit('ch_altar', [('Plane.004', box(5, 20, -5, 5)), ('TexturesCom_PersianCarpets*', box(5, 20, -5, 5), {'ratio': 0.4}), ('Circle', box(5, 20, -5, 5), {'ratio': 0.35}), ('Circle.016', lambda x, y, z: x > 5 and z < Z0 + 6, {'ratio': 0.4})], (12.2, 0, 0.77), yaw=math.pi / 2, scale=K * 0.85)
emit('ch_cross', [('Circle.016', lambda x, y, z: x > 5 and z > Z0 + 6)], (18.7, 0, 13.6), yaw=math.pi / 2)
emit('ch_pew', [('Plane.001', box(-25.4, -23.5, -5.9, -1.6), {'ratio': 0.5})], (-24.5, -3.8), yaw=math.pi / 2, scale=0.62, aok=0.7)
emit('ch_chandelier', [('Circle.016', lambda x, y, z: x < -25, {'ratio': 0.15}), ('ampoules*', lambda x, y, z: x < -25, {'ratio': 0.12}), ('chain.004', lambda x, y, z: True, {'ratio': 0.18})], (-31.27, -0.02, 29.3), aok=0.6)
emit('ch_glassb', [('TexturesCom_WindowStainedGlass0098_2*', box(-36, -27, 10, 15))], (BX, -PY))
