# Skull for the relief tiles: subdivided and roughened. python -I smooth.py skull.obj out.glb   (skull.obj comes from tools/glb2obj.mjs)
import bpy,sys
src,out=sys.argv[-2:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.obj_import(filepath=src); o=bpy.context.selected_objects[0]; bpy.context.view_layer.objects.active=o
if len(bpy.context.selected_objects)>1: bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005*max(o.dimensions)); bpy.ops.object.mode_set(mode='OBJECT')
for m in list(o.modifiers): o.modifiers.remove(m)
s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=3; t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.09*max(o.dimensions); d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=.02*max(o.dimensions)
o.data.materials.clear(); bpy.ops.export_scene.gltf(filepath=out,export_apply=True,export_normals=True,export_materials='NONE',use_selection=True)
