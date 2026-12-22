import bpy, sys
src, out, target = sys.argv[sys.argv.index('--')+1:][:3]
target=int(target)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.usd_import(filepath=src)
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
tot=sum(len(o.data.polygons) for o in ms)
for o in ms:
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,target/tot); bpy.ops.object.modifier_apply(modifier='d')
    for mt in o.data.materials:
        if mt and mt.use_nodes:
            for n in mt.node_tree.nodes:
                if n.type=='BSDF_PRINCIPLED':
                    for l in list(n.inputs['Alpha'].links): mt.node_tree.links.remove(l)
                    n.inputs['Alpha'].default_value=1
        if mt: mt.blend_method='OPAQUE' if hasattr(mt,'blend_method') else None
print('TRIS', sum(len(o.data.polygons) for o in ms))
for o in ms: print(o.name, [ (n.image.name, n.image.size[:]) for mt in o.data.materials if mt for n in mt.node_tree.nodes if n.type=='TEX_IMAGE'])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True)
