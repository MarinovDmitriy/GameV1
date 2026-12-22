# Convert an asset gun to a viewmodel GLB in gun-space: Blender +Y = barrel forward (three -Z), +Z up, origin = shooting hand.
# args: json {src, keep, C (barrel back point), T (muzzle point), U (up hint), O (hand origin), scale, out, decimate?, empties?: {name: point}}
import bpy, sys, json, mathutils, re
cfg = json.loads(sys.argv[sys.argv.index('--') + 1])
V = mathutils.Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
src = cfg['src']
if src.endswith(('.usdz', '.usd')): bpy.ops.wm.usd_import(filepath=src)
elif src.endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=src)
elif src.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=src)
else: bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
for o in list(sc.objects):
    if o.type == 'MESH' and not re.fullmatch(cfg['keep'], o.name): bpy.data.objects.remove(o)
for o in list(sc.objects):
    if o.type not in ('MESH',): pass
meshes = [o for o in sc.objects if o.type == 'MESH']
# bake world transforms into mesh data, unparent
for o in meshes:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in list(sc.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
C, T, U, O = V(cfg['C']), V(cfg['T']), V(cfg['U']), V(cfg['O'])
F = (T - C).normalized(); U = (U - F * U.dot(F)).normalized(); R = F.cross(U)
M = mathutils.Matrix(((R.x, R.y, R.z, 0), (F.x, F.y, F.z, 0), (U.x, U.y, U.z, 0), (0, 0, 0, 1)))
S = mathutils.Matrix.Scale(cfg['scale'], 4) @ M @ mathutils.Matrix.Translation(-O)
for o in meshes:
    o.data.transform(S); o.data.update()
    if cfg.get('decimate') and len(o.data.polygons) > cfg['decimate'][1]:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = cfg['decimate'][0]
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dec')
# optional: one PBR material from loose texture files for every mesh (FBX packs that ship textures separately)
if cfg.get('tex'):
    T_ = cfg['tex']; mt = bpy.data.materials.new(cfg.get('matname', 'blade')); mt.use_nodes = True
    nt = mt.node_tree; bsdf = nt.nodes['Principled BSDF']
    def img(path, cs):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path); n.image.colorspace_settings.name = cs; return n
    if T_.get('base'): nt.links.new(img(T_['base'], 'sRGB').outputs['Color'], bsdf.inputs['Base Color'])
    if T_.get('rough'): nt.links.new(img(T_['rough'], 'Non-Color').outputs['Color'], bsdf.inputs['Roughness'])
    if T_.get('metal'): nt.links.new(img(T_['metal'], 'Non-Color').outputs['Color'], bsdf.inputs['Metallic'])
    if T_.get('nrm'):
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(img(T_['nrm'], 'Non-Color').outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if T_.get('emis'):
        nt.links.new(img(T_['emis'], 'sRGB').outputs['Color'], bsdf.inputs['Emission Color']); bsdf.inputs['Emission Strength'].default_value = 1.0
    for o in meshes: o.data.materials.clear(); o.data.materials.append(mt)
for o in meshes:
    for m in o.data.materials:
        if not (m and m.use_nodes): continue
        for n in m.node_tree.nodes:   # always opaque: no alpha links, alpha 1
            if n.type == 'BSDF_PRINCIPLED':
                for l in list(n.inputs['Alpha'].links): m.node_tree.links.remove(l)
                n.inputs['Alpha'].default_value = 1.0
# join into one object per material for fewer draws
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active; body.name = 'body'
emp = dict(cfg.get('empties', {})); emp.setdefault('muzzle', cfg['T'])
for name, p in emp.items():
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e)
    e.location = (S @ V(p).to_4d()).to_3d()
mn = V((1e9,) * 3); mx = -mn
for v in body.data.vertices: mn = V(map(min, mn, v.co)); mx = V(map(max, mx, v.co))
print('OUTBOUNDS', [round(x, 3) for x in mn], [round(x, 3) for x in mx], 'tris', sum(len(p.vertices) - 2 for p in body.data.polygons))
print('MATS', [m.name for m in body.data.materials])
bpy.ops.export_scene.gltf(filepath=cfg['out'], export_format='GLB', export_image_format='WEBP', export_animations=False, export_extras=False)
