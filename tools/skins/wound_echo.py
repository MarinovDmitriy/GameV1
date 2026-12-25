# The iron of "The Wound" as its Procession wears it: one light mesh out of wound.glb.   python -I wound_echo.py <wound.glb> <out.glb>
import sys, bpy, numpy as np
src, out = sys.argv[-2:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); n = lambda o: o.name.split('.')[0]
WANT = dict(shank=70, rings=150, rag=60, jaw=130, bow=40); L = []
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH' or n(o) not in WANT: continue
    if o.data.shape_keys: o.shape_key_clear()
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, WANT[n(o)] / len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    L.append(o)
jaw = next(o for o in L if n(o) == 'jaw'); twin = jaw.copy(); twin.data = jaw.data.copy(); bpy.context.collection.objects.link(twin); twin.scale.x *= -1; twin.location.x *= -1; L.append(twin)
bpy.ops.object.select_all(action='DESELECT')
for o in L: o.select_set(True)
bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.view_layer.objects.active = twin; bpy.ops.object.select_all(action='DESELECT'); twin.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
for o in L: o.select_set(True)
bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); o = L[0]; o.data.materials.clear(); bpy.ops.object.shade_smooth_by_angle(angle=np.radians(40)); print('N', len(o.data.polygons), [tuple(round(c, 2) for c in b) for b in (o.bound_box[0], o.bound_box[6])])
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_yup=True, export_materials='NONE')
