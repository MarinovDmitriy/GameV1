import bpy, sys, mathutils
src=sys.argv[sys.argv.index('--')+1]; clip=sys.argv[sys.argv.index('--')+2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
for o in bpy.context.scene.objects:
    if o.type!='MESH': continue
    for slot in o.material_slots:
        pass
    mats=[m.name for m in o.data.materials if m]
    # dominant groups for vertices using the sword material
    vg={g.index:g.name for g in o.vertex_groups}
    for mi,m in enumerate(o.data.materials):
        if not m or 'Longsword' not in m.name: continue
        cnt={}; vs=set()
        for p in o.data.polygons:
            if p.material_index==mi: vs.update(p.vertices)
        for v in vs:
            for g in o.data.vertices[v].groups:
                if g.weight>0.5: cnt[vg[g.group]]=cnt.get(vg[g.group],0)+1
        print(o.name, m.name, len(vs), sorted(cnt.items(), key=lambda x:-x[1])[:4])
        # sword axis in bind pose, expressed in hand_r bone rest frame
        pts=[o.matrix_world@o.data.vertices[v].co for v in vs]
        c=sum(pts,mathutils.Vector())/len(pts)
        # principal axis
        import numpy as np
        P=np.array([[p.x,p.y,p.z] for p in pts]); P-=P.mean(0); u,s,vt=np.linalg.svd(P,full_matrices=False); ax=mathutils.Vector(vt[0])
        proj=P@vt[0]; lo,hi=proj.min(),proj.max()
        b=arm.data.bones['hand_r']; M=arm.matrix_world@b.matrix_local
        Mi=M.inverted()
        print('bind: centroid in hand_r', [round(x,3) for x in Mi@c], 'axis in hand_r', [round(x,3) for x in (Mi.to_3x3()@ax).normalized()], 'len', round(hi-lo,3))
        # handle end: points within 25% of the end closer to the hand
        hp=M.translation
        e1=c+ax*lo; e2=c+ax*hi
        print('ends dist to hand', round((e1-hp).length,3), round((e2-hp).length,3))
