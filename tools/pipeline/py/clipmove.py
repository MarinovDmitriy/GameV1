import bpy, sys
src=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
print('bones',len(arm.data.bones))
sc=bpy.context.scene
for act in bpy.data.actions:
    arm.animation_data.action=act
    f0,f1=[int(x) for x in act.frame_range]
    import mathutils
    pos={}
    for f in range(f0,f1+1,max(1,(f1-f0)//12)):
        sc.frame_set(f)
        for b in arm.pose.bones:
            p=(arm.matrix_world@b.head).copy()
            pos.setdefault(b.name,[]).append(p)
    mx=0; who=''
    for n,ps in pos.items():
        lo=mathutils.Vector((min(p.x for p in ps),min(p.y for p in ps),min(p.z for p in ps)))
        hi=mathutils.Vector((max(p.x for p in ps),max(p.y for p in ps),max(p.z for p in ps)))
        d=(hi-lo).length
        if d>mx: mx=d; who=n
    print(act.name, f0,f1, 'max bone travel %.3f'%mx, who)
