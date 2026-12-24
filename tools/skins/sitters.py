# The models of the game sit for the drawings on the walls of the hall: grey clay, one hard light, hundreds of poses.  python -I sitters.py mobsdir outdir n id [id ...]
import bpy,sys,math,random,os
from mathutils import Vector
A,out,n,*ids=sys.argv[1:]; n=int(n)
def look(c,p,t,roll=0):
    q=(t-p).to_track_quat('-Z','Y'); c.location=p; c.rotation_mode='QUATERNION'; from mathutils import Quaternion; c.rotation_quaternion=q@Quaternion((0,0,1),roll)
for g in ids:
    R=random.Random(g); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f'{A}/{g}.glb')
    S.render.engine='CYCLES'; S.cycles.samples=10; S.cycles.use_denoising=False; S.cycles.max_bounces=2; S.render.resolution_x=S.render.resolution_y=480; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.threads_mode='FIXED'; S.render.threads=1
    m=bpy.data.materials.new('clay'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.8,.8,.8,1); b.inputs['Roughness'].default_value=.55; bpy.context.view_layer.material_override=m
    M=[o for o in bpy.data.objects if o.type=='MESH' and len(o.data.polygons)>400]; arm=next((o for o in bpy.data.objects if o.type=='ARMATURE'),None)
    for o in bpy.data.objects:
        if o.type=='MESH' and o not in M: o.hide_render=True
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.02,1)
    L=bpy.data.objects.new('L',bpy.data.lights.new('L','SUN')); L.data.energy=5; L.data.angle=.12; S.collection.objects.link(L); L2=bpy.data.objects.new('L2',bpy.data.lights.new('L2','SUN')); L2.data.energy=1.2; S.collection.objects.link(L2)
    C=bpy.data.objects.new('C',bpy.data.cameras.new('C')); S.collection.objects.link(C); S.camera=C; C.data.clip_start=.001; C.data.clip_end=1e5
    acts=[a for a in bpy.data.actions]; R.shuffle(acts)
    for i in range(n):
        if arm and acts:
            a=acts[i%len(acts)]; ad=arm.animation_data or arm.animation_data_create()
            for t in ad.nla_tracks: t.mute=True
            ad.action=a
            try: ad.action_slot=a.slots[0]
            except Exception: pass
            f0,f1=a.frame_range; S.frame_set(int(f0+(f1-f0)*R.uniform(.15,.85)))
        dg=bpy.context.evaluated_depsgraph_get(); P=[]
        for o in M: e=o.evaluated_get(dg); mw=e.matrix_world; P+=[mw@v.co for v in list(e.data.vertices)[::7]]
        lo=Vector((min(p[k] for p in P) for k in range(3))); hi=Vector((max(p[k] for p in P) for k in range(3))); H=max(hi-lo); mid=(lo+hi)/2
        def bone(*N):
            if not arm: return None
            B=[b for b in arm.pose.bones if any(q in b.name.lower() for q in N) and 'end' not in b.name.lower()]; 
            if not B: return None
            b=B[0] if N[0]=='head' else R.choice(B); return arm.matrix_world@((b.head+b.tail)/2)
        kind='body' if not arm else ['head','body','head','bust','hand','head','body'][i%7]; az=R.gauss(0,.55); T=mid; r=H*1.0; up=R.uniform(-.35,.3)
        h=bone('head')
        if kind=='head' and h: T=h+Vector((0,0,H*.02)); r=H*R.uniform(.2,.3)
        if kind=='bust' and h: T=h.lerp(mid,.3); r=H*.5
        if kind=='hand':
            q=bone('hand','wrist'); 
            if q: T=q; r=H*.22; az=R.uniform(-1.2,1.2)
        lens=R.choice([22,28,50]) if kind!='body' else 35; C.data.lens=lens; D=r*lens/18*.62+r*.25
        d=Vector((math.sin(az)*math.cos(up),-math.cos(az)*math.cos(up),math.sin(up))); look(C,T+d*D,T,R.gauss(0,.16)); s=R.choice([-1,1]); lp=Vector((s*R.uniform(.5,1.1),-.6,R.choice([1,.9,-.9]))); look(L,lp,Vector()); look(L2,Vector((-s,.7,.3)),Vector())
        S.render.filepath=f'{out}/{g}_{i:02d}_{kind}.png'; bpy.ops.render.render(write_still=True)
