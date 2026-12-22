import bpy, sys
src=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
if src.endswith('.obj'): bpy.ops.wm.obj_import(filepath=src)
else: bpy.ops.wm.open_mainfile(filepath=src)
for o in bpy.context.scene.objects:
    if o.type=='MESH':
        import mathutils
        bb=[o.matrix_world@mathutils.Vector(c) for c in o.bound_box]
        print(o.name, len(o.data.polygons), [m.name for m in o.data.materials if m], 'min', [round(min(v[i] for v in bb),2) for i in range(3)], 'max', [round(max(v[i] for v in bb),2) for i in range(3)])
