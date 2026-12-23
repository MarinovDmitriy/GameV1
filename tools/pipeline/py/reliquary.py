# The 777: an ossuary frame of skulls and thigh bones with three windows, and the signs that turn behind them. Same light as the faces.
#   node tools/glb2obj.mjs for skull.glb and femur.glb into objdir first (they are meshopt-packed); python -I reliquary.py objdir arms.glb Eater.ttf outdir samples [frame|title|s1|s2|s3|s4 ...]    -> outdir/<name>.png (graded by reliquary_post.py)
# card1..card5: the level-up cards, a flayed hide laced into a frame of bones; worse with rarity (white, blue, purple, gold, cursed). 3.1 x 4.6 units, the card itself is 2.35 x 3.4 in the middle; cardsUi.js keeps the same numbers.
# The picture of the frame is 5.8 x 4.7 units centred at z -.35, the frame itself 4.6 x 3.2; windows are 1 x 2 at x = -1.22, 0, 1.22 (gap .22). spinUi.js keeps the same numbers.
import bpy,sys,math,random
from mathutils import Vector,Matrix
EYE=(.125,.03)   # the sockets of the skull, for one that is 1 tall
env,arms,font,out,sm,*what=sys.argv[1:]; sm=int(sm); R=math.radians
def mat(n,col,rough,metal=0,bump=0,scale=9,vary=0,em=0,stain=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    if bump:
        t=N.new('ShaderNodeTexCoord'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=scale; n1.inputs['Detail'].default_value=11; n1.inputs['Roughness'].default_value=.68; L.new(t.outputs['Object'],n1.inputs['Vector']); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.05; L.new(n1.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
        if vary: ra=N.new('ShaderNodeValToRGB'); L.new(n1.outputs[0],ra.inputs[0]); ra.color_ramp.elements[0].position=.38; ra.color_ramp.elements[0].color=(*[c*vary for c in col],1); ra.color_ramp.elements[1].position=.62; ra.color_ramp.elements[1].color=(*col,1); L.new(ra.outputs[0],b.inputs['Base Color'])
        if stain:   # wet blood soaked into it in patches, by world place, so neighbours share a splash
            g=N.new('ShaderNodeNewGeometry'); n2=N.new('ShaderNodeTexNoise'); n2.noise_dimensions='4D'; n2.inputs['W'].default_value=card*2.3; n2.inputs['Scale'].default_value=stain; n2.inputs['Detail'].default_value=7; n2.inputs['Distortion'].default_value=.6; L.new(g.outputs['Position'],n2.inputs['Vector']); k=N.new('ShaderNodeValToRGB'); L.new(n2.outputs[0],k.inputs[0]); k.color_ramp.elements[0].position=.53; k.color_ramp.elements[1].position=.6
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
def hand(side,W,D,F,N,curl,m,k=3,thumb=25,seed=0):   # a dead arm: wrist at W, forearm along D, hand along F with the palm facing N; curl = degrees per joint
    rr=random.Random(seed); bpy.ops.object.select_all(action='DESELECT'); before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=arms); new=[o for o in bpy.data.objects if o not in before]
    A=[o for o in new if o.type=='ARMATURE'][0]; o=[o for o in new if o.name.startswith('arms')][0]; MW=A.matrix_world.copy(); f0=Vector((-1,0,0)) if side=='R' else Vector((1,0,0)); n0=Vector((0,0,-1)); P=A.pose.bones; H={b.name:MW@b.head_local for b in A.data.bones}; RW={b.name:(MW@b.matrix_local).to_3x3().normalized() for b in A.data.bones}
    def bas(f,n): f=Vector(f).normalized(); n=(Vector(n)-f*Vector(n).dot(f)).normalized(); return Matrix((f,n.cross(f),n)).transposed()
    rot=lambda f,n: bas(f,n)@bas(f0,n0).transposed()
    def put_(nm,Q,head,th=1): P[nm].matrix=MW.inverted()@(Matrix.Translation(head)@(Q@RW[nm]).to_4x4()@Matrix.Scale(k*th,4)); bpy.context.view_layer.update()
    W=Vector(W); QD=rot(D,N); QF=rot(F,N); w=side+'_wrist'
    put_(side+'_elbow',QD,W-QD@(H[w]-H[side+'_elbow'])*k); put_(w,QF,W); f=Vector(F).normalized(); n=(Vector(N)-f*Vector(N).dot(f)).normalized(); ax=f.cross(n)
    for j,g in enumerate(('point','middle','ring','pink')):
        Q=Matrix.Rotation(R((1.5-j)*7*(1 if side=='R' else -1)*-1+rr.uniform(-4,4)),3,n)@QF; q0=side+'_'+g+'1'; at=W+QF@(H[q0]-H[w])*k
        for i in range(3):
            nm=f'{side}_{g}{i+1}'; Q=Matrix.Rotation(R(curl[i]*rr.uniform(.75,1.2)),3,ax)@Q; put_(nm,Q,at,.84-.06*i); nx=f'{side}_{g}{i+2}'; at=at+Q@(H[nx]-H[nm])*k*1.32
    q0=side+'_thumb1'; at=W+QF@(H[q0]-H[w])*k; Q=QF
    for i in range(3): nm=f'{side}_thumb{i+1}'; Q=Matrix.Rotation(R(thumb*(.5 if i==0 else 1)),3,ax)@Q; put_(nm,Q,at,.86); at=at+Q@(H[f'{side}_thumb{i+2}']-H[nm])*k*1.2
    rest=[(o.matrix_world@v.co).x for v in o.data.vertices]; me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    sg=-1 if side=='R' else 1; bmesh.ops.delete(bm,geom=[v for v,x in zip(list(bm.verts),rest) if x*sg<.57],context='VERTS'); bm.to_mesh(me); bm.free()
    names=[(q.name if q else '') for q in o.data.materials]; me.materials.clear()
    for q in names: me.materials.append(rag if 'sleeve' in q else m)
    x=bpy.data.objects.new('hand',me); S.collection.objects.link(x)
    for q in me.polygons: q.use_smooth=True
    for q in new: bpy.data.objects.remove(q)
    return x
for w in what:
    random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; frame=w=='frame'; card=int(w[4]) if w.startswith('card') else 0; W,H=(5.8,4.7) if frame else (3.1,4.6) if card else (3.6,1.5) if w=='title' else (1.1,1.1); ZC=-.35 if frame else 0
    bone=mat('bone',(.42,.34,.23),.5,bump=.5,vary=.35,stain=1.5 if frame or card else 3); old=mat('old',(.2,.15,.1),.6,bump=.7,vary=.3,stain=1.5 if frame or card else 3); iron=mat('iron',(.02,.016,.018),.55,.2,bump=.8,scale=5); blood=mat('blood',(.2,.002,.006),.07); skull=load('skull',1); femur=load('femur',1); d=femur.dimensions.copy(); skull.location=femur.location=(90,0,0); bpy.context.view_layer.update(); ax=max(range(3),key=lambda i:d[i])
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
        dead=mat('dead',(.27,.25,.2),.5,bump=.65,scale=26,vary=.42,stain=2.2); rag=mat('rag',(.03,.022,.022),.9,bump=.9,scale=14)
        # inside the windows: they pull themselves up over the sill, or hang on to the posts
        for i,(sd,x) in enumerate((('R',-1.45),('L',-.98),('R',.02),('L',1.02),('R',1.5))): hand(sd,(x,.12,-.84+.04*(i%2)),(0,-.75,.6),(.12*(i%3-1),-1,.12),(0,-.1,-1),(48,52,34),dead,3.2,30,i)
        for px,sg,z,sd in ((-.61,1,.45,'R'),(.61,-1,-.1,'L'),(-1.86,1,.15,'R'),(1.86,-1,.62,'L'),(.61,1,.62,'R')): hand(sd,(px+sg*.17,.2,z),(sg*.3,-1,-.3),(-sg*.3,-1,.1),(-sg,-.12,.0),(46,50,30),dead,3.1,30,int(50+z*20))
        # outside: the ones underneath drag the thing down to climb out over it
        for i,(sd,x,z,l) in enumerate((('L',-2.02,-1.98,.2),('R',-1.1,-2.1,-.12),('L',.35,-2.16,.08),('R',1.25,-2.02,-.2),('L',2.15,-1.9,-.1))): hand(sd,(x,-.5,z),(l,-.15,1),(l*.6,.02,1),(0,1,.0),(14,34,30),dead,3.5,14,20+i)
        hand('R',(-2.62,-.3,-.35),(.5,-.2,.9),(.72,-.1,.7),(.1,1,0),(16,42,34),dead,3.4,14,31); hand('L',(2.64,-.3,.3),(-.5,-.2,.9),(-.75,-.1,.62),(-.1,1,0),(16,42,34),dead,3.4,14,32)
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
    elif card:
        from mathutils import Euler,noise
        gold=card==4; bn=mat('gb',(.42,.24,.07),.3,.85,bump=.4,vary=.35,stain=1.6) if gold else mat('black',(.075,.06,.055),.42,bump=.6,vary=.3,stain=1.5) if card==5 else bone; o2=bn if card>3 else old
        hide=mat('hide',(.085,.034,.028),.5,bump=.55,scale=5,vary=.35,stain=1.1); cord=mat('cord',(.05,.02,.016),.7,bump=.6,scale=20)
        # the hide: torn edge, sags in the middle, pulled out into a point at every lace
        nx,ny=90,130; vs=[]; fs=[]; HX,HZ=1.13,1.66
        lace=[(sx,z) for sx in (-1,1) for z in (-1.3,-.78,-.26,.26,.78,1.3)]+[(x,2*sz) for sz in (-1,1) for x in (-.75,-.25,.25,.75)]
        for j in range(ny+1):
            for i in range(nx+1):
                u=i/nx*2-1; v=j/ny*2-1; x=u*HX; z=v*HZ; ex=1-abs(u); ez=1-abs(v)
                pull=max([math.exp(-((z-q)/.13)**2) if abs(k)==1 and k*u>0 else 0 for k,q in lace]); pv=max([math.exp(-((x-k)/.13)**2) if abs(q)==2 and q*v>0 else 0 for k,q in lace])
                n=noise.fractal(Vector((x*2.1,z*2.1,card*3.7)),1,2,4); x*=1-.1*(1-pull)*abs(u)**6*(1+.5*n); z*=1-.06*(1-pv)*abs(v)**6*(1+.5*n)
                vs.append((x,.03+.05*n*min(1,ex*4+.2)-.06*(pull*abs(u)**5+pv*abs(v)**5),z))
        for j in range(ny):
            for i in range(nx): q=j*(nx+1)+i; fs.append((q,q+1,q+nx+2,q+nx+1))
        me=bpy.data.meshes.new('h'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('h',me); S.collection.objects.link(o); me.materials.append(hide); [setattr(f,'use_smooth',True) for f in me.polygons]; so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.03
        def bonev(x,z,L,m,y=-.05,a=0): o=put(femur,m,(x,y,z),(0,0,0),L); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Euler((0,a,0)).to_quaternion()@Euler((0,0,random.uniform(-.5,.5))).to_quaternion()@Euler(F).to_quaternion()
        for sx in (-1,1):
            bonev(sx*1.2,0,3.5,bn,-.07,sx*R(1)); bonev(sx*1.3,.05,3.2,o2,.06,sx*R(-1.4))
        for sz in (-1,1): bonev(0,sz*1.72,2.55,bn,-.1,R(90+sz*1.2)); bonev(.04,sz*1.83,2.3,o2,.05,R(90-sz*2))
        for sx,z in lace:   # laces round the bones
            if abs(sx)==1 and abs(z)!=2: c0=(sx*1.02,z); d0=(sx,random.uniform(-.35,.35))
            else: c0=(sx,z/2*1.53); d0=(random.uniform(-.35,.35),z/2)
            for k in (-.03,.03):
                e=(-d0[1]*k,d0[0]*k); curve([(c0[0]+e[0],-.02,c0[1]+e[1],1),(c0[0]+d0[0]*.06+e[0],-.12,c0[1]+d0[1]*.06+e[1],1),(c0[0]+d0[0]*.18+e[0]*1.6,-.22,c0[1]+d0[1]*.18+e[1]*1.6,1),(c0[0]+d0[0]*.32+e[0]*1.6,-.12,c0[1]+d0[1]*.32+e[1]*1.6,1),(c0[0]+d0[0]*.36,.1,c0[1]+d0[1]*.36,1)],.014,cord)
        def sk(x,z,k,ry=0,rz=0,y=-.2,m=bn): return put(skull,m,(x,y,z),(R(-6),R(ry),R(rz)),k)
        def eyes(x,z,k,col,e,y=-5):
            m=mat('eye',col,.4,em=e); bpy.context.view_layer.update(); D=bpy.context.evaluated_depsgraph_get()
            for sg in (-1,1):
                h,p,*_=S.ray_cast(D,Vector((x+sg*EYE[0]*k,-5,z+EYE[1]*k)),Vector((0,1,0)))
                if h: bpy.ops.mesh.primitive_uv_sphere_add(radius=.034*k,location=(x+sg*EYE[0]*k,p.y-.012,z+EYE[1]*k)); bpy.context.object.data.materials.append(m)
        horn=mat('horn',(.06,.035,.03),.35,bump=.8,scale=16,vary=.3,stain=3)
        def horns(z,k,r1,sw):
            for sg in (-1,1):
                pts=[]; n=46
                for a in range(n+1): t=a/n; an=t*sw; pts.append((sg*k*(.2+.42*math.sin(an)),-.16-.12*t,z+k*(.1+.42*(1-math.cos(an))),(1-t)**.75*(1+.13*math.sin(a*1.6))+.02))
                curve(pts,r1,horn)
        def spikes(n,L):
            for i in range(n):
                for sx in (-1,1):
                    z=-1.45+2.9*i/(n-1); q=L*random.uniform(.6,1.15); bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.035,radius2=.002,depth=q,location=(sx*(1.28+q/2),0,z),rotation=(0,sx*R(90+random.uniform(-16,16)),0)); bpy.context.object.data.materials.append(iron)
        if card==2: sk(0,1.76,.56); eyes(0,1.76,.56,(.01,.12,1),1.3)
        if card==3:
            spikes(8,.2); sk(0,1.78,.7); eyes(0,1.78,.7,(.2,.01,1),1.4)
            for sx in (-1,1): sk(sx*1.2,-1.72,.42,sx*-8,sx*14,m=old)
        if card==4:
            spikes(9,.22); horns(1.74,.86,.075,2.0); sk(0,1.76,.8); eyes(0,1.76,.8,(1,.25,.01),1.5)
            for sx in (-1,1): sk(sx*1.18,-1.7,.5,sx*-8,sx*14); sk(sx*1.2,1.68,.36,sx*8,sx*16)
        if card==5:
            horns(1.72,.9,.085,1.5); sk(0,1.74,.84); eyes(0,1.74,.84,(.01,.7,.55),1.2)
            dead=mat('dead',(.27,.25,.2),.5,bump=.65,scale=26,vary=.42,stain=2.2); rag=mat('rag',(.03,.022,.022),.9,bump=.9,scale=14)
            for i,(sx,z,sd) in enumerate(((-1,.55,'R'),(1,.1,'L'),(-1,-.75,'R'),(1,-1.05,'L'))): hand(sd,(sx*1.46,.12,z),(-sx*.3,-1,.3),(-sx*.75,-.62,.08),(-sx*.4,.9,0),(34,52,34),dead,3.0,30,40+i)
        dg=bpy.context.evaluated_depsgraph_get; bpy.context.view_layer.update(); D=dg()
        def srf(x,z): h,p,*_=S.ray_cast(D,Vector((x,-5,z)),Vector((0,1,0))); return p.y if h else None
        def drip(x,z,L,w,hang=.12):
            pts=[]; y=srf(x,z); n=int(L/.04)+4; o0=0
            if y is None: return
            for a in range(n):
                q=srf(x,z)
                if q is None or q>y+.12:
                    o0+=.04
                    if o0>hang: break
                    pts.append((x,y,z,.5))
                else: y=q if q<y else min(q,y+.05); pts.append((x,y-.003,z,(1.2-.7*a/n)*(1+.18*math.sin(a*1.7+x*9))))
                z-=.04; x+=random.uniform(-.006,.006)
            if len(pts)>4: x,y,z,_=pts[-1]; curve(pts+[(x,y,z-.02,1),(x,y,z-.045,1.5),(x,y,z-.065,.9),(x,y,z-.075,.1)],w,blood)
        for _ in range((16,24,34,40,60)[card-1]): drip(random.uniform(-1.3,1.3),random.uniform(1.55,1.85),random.uniform(.1,.62)**1.2,random.uniform(.007,.015),.1)
        for _ in range((10,14,20,24,34)[card-1]): drip(random.uniform(-1.3,1.3),-1.68,random.uniform(.1,.3),random.uniform(.007,.014),random.uniform(.06,.32))
        if card>1:
            for e in (-.12,.12): drip(e*.7,1.7,.5,.012,.1)
        light((.7,-2.6,2.6),62,(1,.76,.64),.5); light((-2.6,-.4,.8),26,(1,.04,.05),.7); light((2.6,-.3,-.9),20,(1,.05,.06),.7); light((0,-4,-1),24,(.6,.7,1),1.5)
    else:
        if w=='s1':
            for a in (-1,1): o=put(femur,bone,(0,-.05*a,0),(0,0,0),1.12); o.rotation_mode='QUATERNION'; from mathutils import Euler; o.rotation_quaternion=Euler((0,R(42)*a,0)).to_quaternion()@Euler(F).to_quaternion()
        def glow(n,c,e): return mat(n,c,.4,em=e)
        if w in ('s2','s3','s4'): put(skull,bone if w!='s4' else mat('gold',(.5,.27,.07),.28,.9,bump=.35,vary=.4,stain=3),(0,0,{'s2':0,'s3':-.12,'s4':-.16}[w]),(R(-6),0,R(10 if w=='s2' else 0)),{'s2':.82,'s3':.72,'s4':.68}[w])
        horn=mat('horn',(.06,.035,.03),.35,bump=.8,scale=16,vary=.3,stain=3)
        def hornc(sg,big):   # ridged horn sweeping out and up
            pts=[]; n=46
            for a in range(n+1):
                t=a/n; an=t*(2.1 if big else 1.7); r0=.27 if big else .22; pts.append((sg*(.17+r0*math.sin(an)*1.05),-.02-.10*t,(.02 if big else .05)+r0*1.15*(1-math.cos(an)),(1-t)**.75*(1+.13*math.sin(a*1.6))+.02))
            curve(pts,.062 if big else .05,horn)
        if w in ('s3','s4'):
            e=glow('eye',(1,.05,.02) if w=='s3' else (1,.32,.03),1.9 if w=='s3' else 2.6); k=.72 if w=='s3' else .68; z=-.12 if w=='s3' else -.16
            for sg in (-1,1): hornc(sg,w=='s4')
            bpy.context.view_layer.update(); D=bpy.context.evaluated_depsgraph_get(); Z=z+EYE[1]*k
            for sg in (-1,1): h,p,*_=S.ray_cast(D,Vector((sg*EYE[0]*k,-5,Z)),Vector((0,1,0))); bpy.ops.mesh.primitive_uv_sphere_add(radius=.03*k/.7,location=(sg*EYE[0]*k,(p.y if h else 0)-.012,Z)); bpy.context.object.data.materials.append(e)
        if w=='s4':   # a crown of nails, white hot at the tips of the eyes only
            cr=mat('crown',(.6,.33,.08),.22,1,bump=.3)
            for a in range(-4,5):
                an=a*.36; L=.2+.13*(a%2==0); bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.026,radius2=.003,depth=L,location=(.225*math.sin(an),-.02-.2*math.cos(an),.045+L/2+.03*math.cos(an)),rotation=(R(12)*math.cos(an),an*.22,0)); bpy.context.object.data.materials.append(cr)
            pts=[(.235*math.sin(a*.1),-.02-.21*math.cos(a*.1),.05+.03*math.cos(a*.1),1) for a in range(-16,17)]; curve(pts,.02,cr)
        if w=='title':
            cu=bpy.data.curves.new('t','FONT'); cu.font=bpy.data.fonts.load(font); cu.body='777'; cu.size=2.15; cu.space_character=1.08; cu.extrude=.07; cu.bevel_depth=.022; cu.align_x='CENTER'; cu.align_y='CENTER'; o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); o.location=(0,0,.12); o.rotation_euler=(R(90),0,0); cu.materials.append(mat('wet',(.4,.006,.014),.16,bump=.8,scale=8,vary=.3))
        if w!='s1':
            bpy.context.view_layer.update(); D=bpy.context.evaluated_depsgraph_get(); tt=w=='title'
            for _ in range({'title':46,'s2':5,'s3':9,'s4':10}[w]):
                x=random.uniform(-1.7,1.7) if tt else (-.13,.12)[_%2]+random.uniform(-.03,.03) if _<4 else random.uniform(-.2,.2); z=random.uniform(-.35,.5) if tt else random.uniform(.0,.2) if _>3 else -.08; pts=[]; y0=None; over=0
                for a in range(26):
                    zz=z-a*.022; h,p,*_u=S.ray_cast(D,Vector((x,-5,zz)),Vector((0,1,0)))
                    if h: y0=p.y; pts.append((x,y0-.002,zz,1.2-.03*a))
                    elif pts: over+=1; pts.append((x,y0,zz,.55))
                    if over>(9 if tt else 3) or (a>9 and random.random()<.12): break
                if pts: x_,y_,z_,_k=pts[-1]; pts+=[(x_,y_,z_-.015,1.3),(x_,y_,z_-.035,.3)]
                if len(pts)>4: curve(pts,random.uniform(.008,.016) if tt else random.uniform(.005,.009),blood)
        if w=='title': light((.5,-3,-2.2),110,(1,.72,.6),.5); light((-2.6,-.6,1.6),110,(1,.04,.05),.6); light((2.6,-.6,1.8),90,(1,.05,.06),.6)
        light((.4,-1.3,-1.2),18,(1,.72,.6),.2); light((-1.3,.3,.8),34,(1,.04,.05),.35); light((1.3,.3,.9),22,(1,.05,.06),.35); light((0,-2,.6),5,(.6,.7,1),.5)
    skull.hide_render=femur.hide_render=True
    wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.006,.004,.006,1)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='HORIZONTAL'; c.ortho_scale=W; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); co.location=(0,-8,ZC); co.rotation_euler=(R(90),0,0); S.camera=co
    px=1450 if frame else 620 if card else 900 if w=='title' else 300; S.render.engine='CYCLES'; S.cycles.samples=sm; S.cycles.use_denoising=False; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x=px; S.render.resolution_y=round(px*H/W); S.render.resolution_percentage=100 if sm>30 else 60; S.render.filepath=f'{out}/{w}.png'; bpy.ops.render.render(write_still=True); print('N',w)
