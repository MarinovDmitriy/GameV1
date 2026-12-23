# "VESPERFANG: The Bloodmoon Masquerade" (300 k tris, 4K) -> the merchant's mask: ~34 k tris, 1K webp.
import bpy,sys
from mathutils import Vector
src,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.usd_import(filepath=src)
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in ms: o.select_set(True)
o=bpy.context.view_layer.objects.active=ms[0]; bpy.ops.object.join(); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0003); bpy.ops.object.mode_set(mode='OBJECT')
d=o.modifiers.new('d','DECIMATE'); d.ratio=34000/len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
xs=[v.co for v in o.data.vertices]; c=Vector([(min(v[i] for v in xs)+max(v[i] for v in xs))/2 for i in range(3)]); k=1.35/(max(v.z for v in xs)-min(v.z for v in xs))
for v in o.data.vertices: v.co=(v.co-c)*k
for i in bpy.data.images:
    if i.size[0]>1024: i.scale(1024,1024)
for m in o.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.35; m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=0
print('N',len(o.data.polygons))
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='WEBP',export_image_quality=86,export_animations=False,use_selection=True)
