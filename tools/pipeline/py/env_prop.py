# env prop -> GLB: json {src, keep (regex), height, out, mats: {name: {base, alpha?: bool, nrm?}}, decimate?: ratio}
import bpy, sys, json, re, mathutils
cfg = json.loads(sys.argv[sys.argv.index('--') + 1])
bpy.ops.wm.read_factory_settings(use_empty=True)
src = cfg['src']
if src.endswith('.obj'): bpy.ops.wm.obj_import(filepath=src)
else: bpy.ops.wm.open_mainfile(filepath=src)
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH' or not re.fullmatch(cfg['keep'], o.name): bpy.data.objects.remove(o)
ms = [o for o in bpy.context.scene.objects]
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if cfg.get('decimate'):
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = cfg['decimate']; bpy.ops.object.modifier_apply(modifier='d')
bb = [mathutils.Vector(c) for c in o.bound_box]
lo = mathutils.Vector([min(v[i] for v in bb) for i in range(3)]); hi = mathutils.Vector([max(v[i] for v in bb) for i in range(3)])
up = cfg.get('up', 2); h = hi[up] - lo[up]; k = cfg['height'] / h
ctr = (lo + hi) / 2; ctr[up] = lo[up]
if cfg.get('origin') == 'base':   # trunk base: centroid of the lowest vertices
    vs = [v.co for v in o.data.vertices if v.co[up] < lo[up] + h * 0.04]
    ctr = sum(vs, mathutils.Vector()) / len(vs); ctr[up] = lo[up]
    print('BASE', [round(c, 2) for c in ctr], 'n', len(vs))
o.data.transform(mathutils.Matrix.Scale(k, 4) @ mathutils.Matrix.Translation(-ctr))
for slot in o.material_slots:
    mt = slot.material; spec = cfg['mats'].get(mt.name)
    if not spec: continue
    mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(bs.outputs[0], out.inputs[0])
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(spec['base']); nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
    if spec.get('alpha'): nt.links.new(im.outputs['Alpha'], bs.inputs['Alpha']); mt.blend_method = 'CLIP' if hasattr(mt, 'blend_method') else None
    else: bs.inputs['Alpha'].default_value = 1
    if spec.get('nrm'):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(spec['nrm']); n.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bs.inputs['Normal'])
    bs.inputs['Roughness'].default_value = spec.get('rough', 0.85)
print('TRIS', len(o.data.polygons), 'size', [round((hi[i] - lo[i]) * k, 2) for i in range(3)])
bpy.ops.export_scene.gltf(filepath=cfg['out'], export_format='GLB', export_yup=True, export_apply=True)
