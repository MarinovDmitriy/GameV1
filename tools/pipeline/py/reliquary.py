# The 777: an ossuary frame of skulls and thigh bones with three windows, and the signs that turn behind them. Same light as the faces.
#   node tools/glb2obj.mjs for skull.glb and femur.glb into objdir first (they are meshopt-packed); python -I reliquary.py objdir outdir samples [frame|s1|s2|s3|s4 ...]    -> outdir/<name>.png (graded by reliquary_post.py)
# The frame is 4.6 x 3.2 units; windows are 1 x 2 at x = -1.22, 0, 1.22 (gap .22). spinUi.js keeps the same numbers.
import bpy,sys,math,random
from mathutils import Vector
env,out,sm,*what=sys.argv[1:]; sm=int(sm); R=math.radians
def mat(n,col,rough,metal=0,bump=0,scale=9,vary=0,em=0,stain=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    if bump:
        t=N.new('ShaderNodeTexCoord'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=scale; n1.inputs['Detail'].default_value=11; n1.inputs['Roughness'].default_value=.68; L.new(t.outputs['Object'],n1.inputs['Vector']); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.05; L.new(n1.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
        if vary: ra=N.new('ShaderNodeValToRGB'); L.new(n1.outputs[0],ra.inputs[0]); ra.color_ramp.elements[0].position=.38; ra.color_ramp.elements[0].color=(*[c*vary for c in col],1); ra.color_ramp.elements[1].position=.62; ra.color_ramp.elements[1].color=(*col,1); L.new(ra.outputs[0],b.inputs['Base Color'])
        if stain:   # wet blood soaked into it in patches, by world place, so neighbours share a splash
            g=N.new('ShaderNodeNewGeometry'); n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=stain; n2.inputs['Detail'].default_value=7; n2.inputs['Distortion'].default_value=.6; L.new(g.outputs['Position'],n2.inputs['Vector']); k=N.new('ShaderNodeValToRGB'); L.new(n2.outputs[0],k.inputs[0]); k.color_ramp.elements[0].position=.53; k.color_ramp.elements[1].position=.6
            mx=N.new('ShaderNodeMixRGB'); L.new(k.outputs[0],mx.inputs[0]); L.new(ra.outputs[0],mx.inputs[1]); mx.inputs[2].default_value=(.17,.003,.007,1); L.new(mx.outputs[0],b.inputs['Base Color'])
            iv=N.new('ShaderNodeMath'); iv.operation='MULTIPLY_ADD'; L.new(k.outputs[0],iv.inputs[0]); iv.inputs[1].default_value=-rough+.12; iv.inputs[2].default_value=rough; L.new(iv.outputs[0],b.inputs['Roughness'])
    return m
def load(f,H):   # one joined mesh, centred, longest side = H
    before=set(bpy.data.objects); bpy.ops.wm.obj_import(filepath=f'{env}/{f}.obj',forward_axis='NEGATIVE_Z',up_axis='Y'); new=[o for o in bpy.data.objects if o not in before]; ms=[o for o in new if o.type=='MESH' and not o.name.startswith('Icosphere')]
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1: bpy.ops.object.join()
    o=bpy.context.object; o.parent=None; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); vs=[v.co for v in o.data.vertices]; lo=Vector([min(v[i] for v in vs) for i in range(3)]); hi=Vector([max(v[i] for v in vs) for i in range(3)]); c=(lo+hi)/2; k=H/max(hi-lo)
    for v in o.data.vertices: v.co=(v.co-c)*k
    for p in o.data.polygons: p.use_smooth=True
    o.data.materials.clear(); q=o.modifiers.new('w','WELD'); q.merge_threshold=.002; q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=2
    print('N',f,[round(q,2) for q in (hi-lo)*k]); return o
def put(src,m,loc,rot,s=1):
    o=src.copy(); o.data=src.data.copy(); o.data.materials.clear(); o.data.materials.append(m); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(s,)*3; return o
def light(v,e,col,sz,t=(0,0,0)): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=col; l.size=sz; k=bpy.data.objects.new('l',l); S.collection.objects.link(k); k.location=v; k.rotation_euler=(Vector(t)-Vector(v)).to_track_quat('-Z','Y').to_euler()
def curve(pts,r,m):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=4; q=cu.splines.new('NURBS'); q.points.add(len(pts)-1); q.use_endpoint_u=True
    for u,(x,y,z,w) in zip(q.points,pts): u.co=(x,y,z,1); u.radius=w
    o=bpy.data.objects.new('c',cu); S.collection.objects.link(o); cu.materials.append(m)
for w in what:
    random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; frame=w=='frame'; W,H=(4.6,3.2) if frame else (1.1,1.1)
    bone=mat('bone',(.42,.34,.23),.5,bump=.5,vary=.35,stain=1.5 if frame else 3); old=mat('old',(.2,.15,.1),.6,bump=.7,vary=.3,stain=1.5 if frame else 3); iron=mat('iron',(.02,.016,.018),.55,.2,bump=.8,scale=5); blood=mat('blood',(.2,.002,.006),.07); skull=load('skull',1); femur=load('femur',1); d=femur.dimensions.copy(); skull.location=femur.location=(90,0,0); bpy.context.view_layer.update(); ax=max(range(3),key=lambda i:d[i])
    F=(0,0,0) if ax==2 else (0,R(90),0) if ax==0 else (R(90),0,0)   # stands the thigh bone up along z
    if frame:
        def box(x,z,a,b,dep=.3,y=.15): bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(a,dep,b); bpy.ops.object.transform_apply(scale=True); bv=o.modifiers.new('b','BEVEL'); bv.width=.03; bv.segments=3; o.data.materials.append(iron)
        box(0,1.22,4.1,.44); box(0,-1.22,4.1,.44); box(-1.9,0,.36,2.9); box(1.9,0,.36,2.9); box(-.61,0,.22,2.1); box(.61,0,.22,2.1)
        def bonev(x,z,L,m,y=-.08,a=0): from mathutils import Euler; o=put(femur,m,(x,y,z),(0,0,0),L); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Euler((0,a,0)).to_quaternion()@Euler((0,0,random.uniform(-.5,.5))).to_quaternion()@Euler(F).to_quaternion()
        for x in (-.61,.61): bonev(x-.03,0,2.25,bone,-.12,R(1.5)*(1 if x>0 else -1)); bonev(x+.05,-.02,2.1,old,.0,R(-2))
        for s in (-1,1):
            for k,(dx,L,m) in enumerate([(-.02,2.3,bone),(.17,2.2,old),(.33,2.05,bone)]): bonev(s*(1.78+dx),0,L,m,-.1+.05*k,s*R(1.2*k-1))
            for k,(dz,L,m) in enumerate([(-.02,2.15,bone),(.17,2.0,old)]):
                for q in (-.98,.98): bonev(q,s*(1.09+dz),L*.92,m,-.1+.05*k,R(90)+s*q*R(1.2))
        def sk(x,z,k,ry=0,rz=0,y=-.3,m=bone,rx=-6): return put(skull,m,(x,y,z),(R(rx),R(ry),R(rz)),k)
        for sx in (-1,1): sk(sx*1.82,1.16,.78,sx*7,sx*18); sk(sx*1.84,-1.18,.7,sx*-9,sx*16,m=old); sk(sx*.62,1.2,.56,sx*-4,sx*8,m=old); sk(sx*.62,-1.24,.52,sx*5,sx*6); sk(sx*1.2,-1.27,.44,sx*12,sx*-9,y=-.22,m=old)
        sk(0,1.27,.86,0,0,-.42)
        dg=lambda:bpy.context.evaluated_depsgraph_get()
        bpy.context.view_layer.update(); D=dg()
        def srf(x,z): h,p,*_=S.ray_cast(D,Vector((x,-5,z)),Vector((0,1,0))); return p.y if h else None
        def drip(x,z,L,w,hang=.12):   # follows the surface; where it ends the drop hangs a little way and swells
            pts=[]; y=srf(x,z); n=int(L/.045)+4; out0=0
            if y is None: return
            for a in range(n):
                q=srf(x,z)
                if q is None or q>y+.12:
                    out0+=.045
                    if out0>hang: break
                    pts.append((x,y,z,.45+.2*math.sin(a)))
                else: y=q if q<y else min(q,y+.05); pts.append((x,y-.003,z,(1.25-.75*a/n)*(1+.18*math.sin(a*1.7+x*9))))
                z-=.045; x+=random.uniform(-.007,.007)
            if len(pts)<5: return
            x,y,z,_=pts[-1]; pts+=[(x,y,z-.02,1.0),(x,y,z-.045,1.5),(x,y,z-.065,.9),(x,y,z-.075,.1)]; curve(pts,w,blood)
        for _ in range(110): drip(random.uniform(-2.1,2.1),random.uniform(1.0,1.62),random.uniform(.15,1.0)**1.4,random.uniform(.007,.017),random.uniform(.03,.3))
        for _ in range(40): drip(random.uniform(-2.1,2.1),random.uniform(-1.3,.7),random.uniform(.1,.5),random.uniform(.006,.013),.08)
        for sx,z,k in ((0,1.27,.86),(-1.82,1.16,.78),(1.82,1.16,.78)):   # the big ones weep
            for e in (-.12,.12): drip(sx+e*k,z+.0*k,.55,.013,.2)
        light((.6,-2.6,-3.0),190,(1,.7,.58),.5); light((-3.6,-.4,2.2),210,(1,.04,.05),.8); light((3.6,-.2,2.4),150,(1,.05,.06),.8); light((0,-4,.8),26,(.6,.7,1),1.5)
    else:
        if w=='s1':
            for a in (-1,1): o=put(femur,bone,(0,-.05*a,0),(0,0,0),1.12); o.rotation_mode='QUATERNION'; from mathutils import Euler; o.rotation_quaternion=Euler((0,R(42)*a,0)).to_quaternion()@Euler(F).to_quaternion()
        if w in ('s2','s3'): put(skull,bone,(0,0,-.04 if w=='s3' else 0),(R(-6),0,R(14)),.82)
        if w=='s3':   # nailed: iron driven into the crown of the head
            rust=mat('rust',(.2,.13,.1),.45,.4,bump=.6)
            for a in range(7):
                t=(a-3)/3; x=.3*t; z=.36-.16*t*t; bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=.008,radius2=.026,depth=.3,location=(x*1.2,-.1,z+.07),rotation=(0,t*.75,0)); bpy.context.object.data.materials.append(rust); bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=.05,depth=.022,location=(x*1.2+math.sin(t*.75)*.15,-.1,z+.07+math.cos(t*.75)*.15),rotation=(0,t*.75,0)); bpy.context.object.data.materials.append(rust)
        if w=='s4':
            cu=bpy.data.curves.new('t','FONT'); cu.body='7'; cu.size=1.25; cu.extrude=.09; cu.bevel_depth=.028; cu.align_x='CENTER'; cu.align_y='CENTER'; o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); o.rotation_euler=(R(90),0,0); cu.materials.append(mat('wet',(.36,.004,.012),.1,bump=.5,scale=7))
        if w!='s1':
            bpy.context.view_layer.update(); D=bpy.context.evaluated_depsgraph_get()
            for _ in range(14 if w=='s4' else 8):
                x=(random.uniform(-.3,.3) if w=='s4' else (-.13,.12)[_%2]+random.uniform(-.03,.03) if _<4 else random.uniform(-.2,.2)); z=random.uniform(.05,.42) if w=='s4' or _>3 else .02; pts=[]; y0=None
                over=0
                for a in range(26):
                    zz=z-a*.022; h,p,*_u=S.ray_cast(D,Vector((x,-5,zz)),Vector((0,1,0)))
                    if h: y0=p.y; pts.append((x,y0-.002,zz,1.2-.03*a))
                    elif pts: over+=1; pts.append((x,y0,zz,.55))
                    if over>3 or (a>9 and random.random()<.12): break
                if pts: x_,y_,z_,_k=pts[-1]; pts+=[(x_,y_,z_-.015,1.3),(x_,y_,z_-.035,.3)]
                if len(pts)>4: curve(pts,random.uniform(.005,.009),blood)
        light((.4,-1.3,-1.2),18,(1,.72,.6),.2); light((-1.3,.3,.8),34,(1,.04,.05),.35); light((1.3,.3,.9),22,(1,.05,.06),.35); light((0,-2,.6),5,(.6,.7,1),.5)
    skull.hide_render=femur.hide_render=True
    wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.006,.004,.006,1)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='HORIZONTAL'; c.ortho_scale=W; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); co.location=(0,-8,0); co.rotation_euler=(R(90),0,0); S.camera=co
    px=1150 if frame else 260; S.render.engine='CYCLES'; S.cycles.samples=sm; S.cycles.use_denoising=False; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x=px; S.render.resolution_y=round(px*H/W); S.render.resolution_percentage=100 if sm>30 else 60; S.render.filepath=f'{out}/{w}.png'; bpy.ops.render.render(write_still=True); print('N',w)
