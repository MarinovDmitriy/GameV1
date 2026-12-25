# The moon sword as the Procession sees it: one light mesh out of moon.glb.   python -I moon_echo.py <moon.glb> <out.glb>
import sys, bpy, numpy as np
src, out = sys.argv[-2:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
L = [o for o in bpy.context.scene.objects if o.type == 'MESH']; n = lambda o: o.name.split('.')[0]
for o in L:
    want = 90 if n(o).startswith('shard') else 170 if n(o) == 'crescent' else 200 if n(o) == 'forearm' else 120 if n(o) in ('wrist', 'moon') else 46
    bpy.context.view_layer.objects.active = o
    # a cut edge may be stored as split points: weld them, or thinning tears the piece apart
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want / len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
bpy.ops.object.select_all(action='DESELECT')
for o in L: o.select_set(True)
bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
bpy.ops.object.shade_smooth_by_angle(angle=np.radians(32)); o.data.materials.clear(); print('N', len(o.data.polygons), [round(x, 3) for x in o.dimensions], [tuple(round(c, 2) for c in b) for b in (o.bound_box[0], o.bound_box[6])])
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_yup=True, export_materials='NONE')
