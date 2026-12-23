# load a candidate, join, orient to height 1..., save blend + ortho views with a grid
import bpy,sys,mathutils,math,os
src,out,tgt,yaw=sys.argv[-4:]; tgt=int(tgt); yaw=float(yaw)
bpy.ops.wm.read_factory_settings(use_empty=True); e=src.lower().rsplit('.',1)[1]
{'fbx':lambda:bpy.ops.import_scene.fbx(filepath=src),'obj':lambda:bpy.ops.wm.obj_import(filepath=src),'usdc':lambda:bpy.ops.wm.usd_import(filepath=src)}[e]()
sc=bpy.context.scene; ms=[o for o in sc.objects if o.type=='MESH']
for o in ms:
    print('OBJ',o.name,len(o.data.polygons),[m.name if m else None for m in o.data.materials],[u.name for u in o.data.uv_layers])
    o.parent and None
    M=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(M); o.matrix_world=mathutils.Matrix()
    if M.determinant()<0: o.data.flip_normals()
for o in list(sc.objects):
    if o.type!='MESH': bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active=ms[0]
if len(ms)>1: bpy.ops.object.join()
o=bpy.context.view_layer.objects.active; o.name='body'
o.data.transform(mathutils.Matrix.Rotation(math.radians(yaw),4,'Z'))
P=[v.co for v in o.data.vertices]; lo=[min(p[i] for p in P) for i in range(3)]; hi=[max(p[i] for p in P) for i in range(3)]
H=hi[2]-lo[2]; o.data.transform(mathutils.Matrix.Diagonal((1/H,1/H,1/H,1))@mathutils.Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2])))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=out+'_hi.blend')
n=sum(len(p.vertices)-2 for p in o.data.polygons)
m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tgt/n); m.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d')
print('TRIS',n,len(o.data.polygons),'bounds',[(round((lo[i]-hi[i])/2/H,3)) for i in range(2)])
bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
