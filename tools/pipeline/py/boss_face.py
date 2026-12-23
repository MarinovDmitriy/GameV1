# Boss heads for the pre-boss cutscene: the game models, a hard light from below, a red edge, the rest left to the dark.
#   python -I boss_face.py mobsdir outdir px samples id [id ...]    -> outdir/<id>.png (grade: face_post.py)
import bpy,bmesh,sys,math,random
from mathutils import Vector
A,out,px,sm,*ids=sys.argv[1:]; px=int(px); sm=int(sm)
from mathutils import Matrix, Euler, Quaternion
# One entry per boss. face: (x, z between the eyes, k): k is the size of the face, everything below is counted in it (0,0,0 = between the eyes, -y = to you).
# clip/f: the attack it is caught in; the head is then put back to where the face was measured, so the body bends round it. arms: side -> (wrist, where the hand points, elbow pole).
# cam: distance, azimuth, height, roll, lens. mouth: options of maw(). glow: embers (x, z, size). fly: what is in the air.
L_,R_=-1,1
def reach(s,x=.85,y=-.7,z=-.75,h=(-.2,-.4,1),p=None): return (s,(s*x,y,z),(s*-h[0]*-1,h[1],h[2]),p or (s*1,.3,-1))
F=dict(
 bishop=dict(glb='witch',face=(-.003,1.583,.118),clip=('b_thrust',18),arms=[reach(R_,0.81,-.95,-.72),reach(L_,1.23,-.1,.1,(.1,-.7,.9))],cam=(1.56,.28,-0.36,.2,24),mouth=dict(wide=1.35,drop=.34,rage=1,tongue=0),blood=1),
 verdigris=dict(glb='witch',face=(-.003,1.583,.118),clip=('v_hex',36),arms=[reach(R_,1.0,-.2,-.35),reach(L_,1.3,-.3,-.75)],cam=(1.45,-.3,-.1,-.36,24),mouth=dict(wide=1.6,drop=.16,rage=.6,tongue=1.2),blood=1),
 choir=dict(glb='witch',face=(-.003,1.583,.118),clip=('c_sing',27),arms=[(L_,(-.72,-.34,-.62),(.35,-.15,1),(-1,-.2,-1)),(R_,(.72,-.34,-.62),(-.35,-.15,1),(1,-.2,-1))],cam=(1.36,0,-0.49,.08,24),mouth=dict(wide=.95,drop=.5,rage=.4,hollow=1),blood=1.6),
 bellwarden=dict(ys=.75,lit=3.2,glb='knight',face=(-.012,1.632,.15),clip=('k_c',14),arms=[reach(L_,0.81,-.8,-.6),reach(R_,1.10,.15,.75,(-.2,-.5,1),(1,.4,.2))],cam=(1.5,.2,-.42,-.24,24),mouth=dict(wide=1.05,drop=.28,rage=.3),blood=1),
 penitent=dict(glb='zombie',face=(-.025,3.32,.5),clip=('leap',30),arms=[reach(L_,1.35,-.3,-.95),reach(R_,1.25,-.35,-.6)],cam=(1.7,-.2,-.35,.22,24),mouth=dict(drop=.4,rage=.8),blood=1.3),
 unlit=dict(lit=1.3,glb='demon',face=(0,5.26,.56),skin=(.1,.09,.1),clip=('l_ult',18),arms=[reach(L_,0.94,-1.0,-.5),reach(R_,0.98,-.8,-.7)],cam=(1.3,.25,-.3,.24,22),mouth=dict(wide=1.35,drop=.42,rage=1,tongue=1.3),blood=1),
 moths=dict(lit=1.9,glb='reaper',face=(-.1,49.95,2.3),clip=('f_ult2',18),arms=[reach(R_,1.02,-1.0,-.7)],cam=(1.79,-.3,-0.26,-.2,24),mouth=dict(wide=1.1,drop=.3,rage=.8),blood=.8,fly='moth'),
 herald=dict(ys=.6,lit=1.9,glb='reaper',face=(-.1,49.95,2.3),clip=('atkC',22),arms=[reach(L_,0.94,-1.0,-.55),reach(R_,1.36,-.2,.5,(-.1,-.6,.9))],cam=(1.75,.25,-.5,.16,22),mouth=dict(wide=1.3,drop=.42,rage=1),blood=1.2),
 sixfold=dict(dim=.4,glb='sixfold',face=(-.0015,.968,.1),clip=('x_pull',18),arms=[reach(L_,0.85,-1.0,-.7),reach(R_,0.89,-.9,-.45)],cam=(1.5,.12,-.28,-.16,22),mouth=dict(wide=1.2,drop=.36,rage=.8),blood=1.2),
 stag=dict(mouth=dict(eyes=0,wide=.75,drop=.34),lit=2.2,glb='stag',face=(0,.8,.23),clip=('s_roar',60),arms=[reach(L_,0.85,-.9,-.7),reach(R_,0.94,-.6,-.3)],cam=(1.6,.25,-.3,.24,22),glow=[(-.05,.8,.016),(.05,.8,.016)],blood=1),
 widow=dict(glb='widow',face=(-.012,.888,.085),off=('eyes','veil'),lit=1.4,ys=.8,clip=('m_wail',38),arms=[(L_,(-.95,-.4,.0),(.5,-.4,.8),(-1,0,-.6)),reach(R_,1.0,-.9,-.6)],cam=(1.9,-.22,-.22,-.2,24),mouth=dict(drop=.42,wide=1.25,rage=.6),blood=1),
 count=dict(glb='count',face=(.008,.923,.098),off=('eyes',),clip=('y_q',30),arms=[reach(L_,.95,-.8,-.55),reach(R_,1.05,-.4,-.2)],cam=(1.6,.25,-.3,.24,24),mouth=dict(wide=1.3,drop=.38,rage=1),blood=1.1),
 horn=dict(glb='horn',face=(0,.837,.075),off=('eyes',),lit=1.8,clip=('t_hit',12),arms=[],cam=(2.3,-.22,-.35,-.2,22),mouth=dict(wide=1.2,drop=.45,rage=.8),blood=1.2),
 wing=dict(glb='wing',face=(0,.863,.077),off=('eyes',),clip=('a_e',30),arms=[reach(L_,1.2,-.8,-.7),reach(R_,1.2,-.5,-.35)],cam=(2.2,.22,-.35,.22,22),mouth=dict(wide=1.0,drop=.42,rage=.8),blood=1.2),
 duke=dict(glb='duke',face=(0,.925,.076),off=('eyes',),lit=1.4,clip=('g_e',16),arms=[reach(L_,1.3,-.6,-.7),reach(R_,1.4,-.3,.2)],cam=(2.2,.2,-.3,-.2,22),mouth=dict(wide=1.1,drop=.36,rage=.6),blood=1.1),
 clutch=dict(glb='clutch',face=(0,.676,.092),off=('eyes',),lit=1.6,clip=('c_idle',30),arms=[],cam=(1.7,-.12,-.2,.2,22),mouth=dict(wide=.95,drop=.4,rage=.5,tongue=1.2),blood=1.2),
 hunter=dict(glb='hunter',face=(.0005,.925,.08),off=('eyes',),clip=('r_e',20),arms=[reach(L_,1.0,-.9,-.6)],cam=(1.7,-.25,-.28,-.22,24),mouth=dict(wide=1.3,drop=.36,rage=1),blood=1.2),
 tyrant=dict(glb='tyrant',face=(0,.74,.15),lit=1.7,clip=('u_roar',18),arms=[reach(L_,1.3,-.6,-.6),reach(R_,1.3,-.4,-.4)],cam=(1.6,.3,-.3,.24,20),blood=1.4),
 matriarch=dict(glb='queen',face=(0,.72,.8),clip=('leap',34),cam=(1.15,.35,-.25,.24,20),blood=1.2),
 stalker=dict(lit=1.7,glb='stalker',face=(0,1.5,.8),turn=1,clip=('roar',24),glow=[(-.11,1.6,.05),(.11,1.6,.05),(-.2,1.52,.035),(.2,1.52,.035),(-.07,1.72,.03),(.07,1.72,.03)],cam=(1.72,.3,-0.33,.22,20),blood=1),
 wyrm=dict(glb='wyrm',face=(0,.8,2.4),skin=(.33,.27,.19),cam=(1.56,.42,-0.23,.2,20),blood=1.2),
)
def mat(n,col,rough,em=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    return m
def ray(S,x,z):
    h,p,_,_,o,_=S.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((x,YS,z)),Vector((0,1,0))); return p.y if h else YS+.6*KS
YS,KS=-900,0   # rays start just before the face, behind any arm that is in the way
def ember(S,x,z,sz,back=0):
    if back: h,p,*_=S.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((x,900,z)),Vector((0,-1,0))); y=(p.y if h else 0)+.1*sz
    else: y=ray(S,x,z)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(x,y-.05*sz,z)); k=bpy.context.object; k.scale=(sz,sz*.3,sz*.42); k.rotation_euler=(0,.25 if x<0 else -.25,0); k.data.materials.append(mat('em',(1,.045,.008),.4,2.6)); bpy.context.view_layer.update()
def maw(S,body,ex,ez,k,wide=1,hollow=0,drop=0,rage=0,tongue=0,eyes=1):
    """Tear the mouth to the ears and put teeth in it; hollow the eyes and light them. Mask units (eye line at 0) times k."""
    random.seed(5); mw=body.matrix_world; mi=mw.inverted(); HW=.31*wide
    sh=lambda x:max(0,1-(abs(x)/HW)**2.2)**.62; m0=lambda x:-.50+2.1*x*x/wide**1.4; h0=lambda x:.085*wide**.6*sh(x); mid=lambda x:m0(x)-drop/2*sh(x); hh=lambda x:h0(x)+drop/2*sh(x); jag=lambda x,q:.008*math.sin(x*61+q)+.006*math.sin(x*143+2*q)
    if not eyes: hollow=1
    eye=lambda X,Z:9 if not eyes else min((abs((X-e*.225)*math.cos(e*.22)-(Z)*math.sin(e*.22))/.105)**1.7+(abs((Z)*math.cos(e*.22)+(X-e*.225)*math.sin(e*.22))/.052)**1.7 for e in (-1,1))
    Ys={q:ray(S,ex+q*HW/10*k,ez+mid(q*HW/10)*k) for q in range(-10,11)}; y0=Ys[0]; Ey={e:ray(S,ex+e*.225*k,ez) for e in (-1,1)}
    def Y(x): q=max(-10,min(9,math.floor(x/HW*10))); f=x/HW*10-q; return Ys[q]*(1-f)+Ys[q+1]*f
    bm=bmesh.new(); bm.from_mesh(body.data); U=lambda v:((mw@v.co).x-ex)/k; V=lambda v:((mw@v.co).z-ez)/k
    front=lambda v:(mw@v.co).y<y0+.75*k
    for v in bm.verts:   # the jaw falls open; the brow comes down over the eyes and juts
        if not front(v): continue
        x,z=U(v),V(v); dz=dy=0
        if drop and z<m0(x): dz-=drop*sh(x)*min(1,(m0(x)-z)/.05)*max(0,min(1,(z+1.5)/.6))
        if rage:
            for e in (-1,1):
                g=math.exp(-(((x-e*.13)/.12)**2+((z-.13)/.07)**2)); dz-=.075*rage*g; dy-=.06*rage*g
                g=math.exp(-(((x-e*.27)/.07)**2+((z+.2)/.07)**2)); dz+=.05*rage*g; dy-=.045*rage*g
            g=math.exp(-((x/.06)**2+((z-.05)/.1)**2)); dy+=.03*rage*g*math.sin(z*90)
        if dz or dy: w=mw@v.co; w.z+=dz*k; w.y+=dy*k; v.co=mi@w
    def near(v): x,z=U(v),V(v); return front(v) and ((abs(x)<HW+.05 and abs(z-mid(x))<hh(x)+.07) or eye(x,z)<2.2)
    for _ in range(5):
        es=[e for e in bm.edges if (near(e.verts[0]) or near(e.verts[1])) and (mw.to_3x3()@(e.verts[0].co-e.verts[1].co)).length>.02*k]
        if not es: break
        bmesh.ops.subdivide_edges(bm,edges=es,cuts=1,use_grid_fill=True)
    def ins(v): x,z=U(v),V(v); return front(v) and ((abs(x)<HW and mid(x)-hh(x)-jag(x,1)<z<mid(x)+hh(x)+jag(x,4)) or eye(x,z)<1)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if ins(v)],context='VERTS'); bm.to_mesh(body.data); bm.free()
    bone=mat('bone',(.46,.36,.24),.25); gum=mat('gum',(.13,.004,.01),.2); dark=mat('dark',(.004,.0005,.001),.9); blood=mat('blood',(.17,.002,.005),.08)
    def P(x,y,z): return (ex+x*k,y,ez+z*k)
    def tooth(x,z,L,r,down):
        bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=r*k,radius2=r*k*.05,depth=L*k,location=P(x,Y(x)+(.03 if down else .045)*k,z+(-L/2 if down else L/2)),rotation=(math.pi if down else 0,(-x if down else x)*.6+random.uniform(-.12,.12),0)); t=bpy.context.object; t.data.materials.append(bone)
        for p in t.data.polygons: p.use_smooth=True
    n=19
    for a in range(n):
        x=(a/(n-1)*2-1)*HW*.92; h=hh(x); e=1-(abs(x)/HW)**2; tooth(x,mid(x)+h+.012,h0(x)*random.uniform(1.05,1.4)*(1.4 if a in(5,13) else 1)+.01,.009+.0085*e,True)
        xx=x+HW*.92/(n-1)
        if a<n-1: hx=hh(xx); tooth(xx,mid(xx)-hx-.012,h0(xx)*random.uniform(.9,1.25)+.01,.008+.008*e,False)
    def curve(pts,r,m):
        cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r*k; cu.bevel_resolution=3; q=cu.splines.new('NURBS'); q.points.add(len(pts)-1); q.use_endpoint_u=True
        for u,(x,y,z,w) in zip(q.points,pts): u.co=(*P(x,y,z),1); u.radius=w
        o=bpy.data.objects.new('c',cu); S.collection.objects.link(o); cu.materials.append(m)
    X=[a/20*HW for a in range(-20,21)]
    curve([(x,Y(x)+.075*k,mid(x)+hh(x)+.02,1) for x in X],.03,gum); curve([(x,Y(x)+.085*k,mid(x)-hh(x)-.02,1) for x in X],.03,gum)
    for x in (-.17,-.05,.06,.15): curve([(x,Y(x),mid(x)+hh(x)*.7,.9),(x+.006,Y(x)-.004*k,mid(x),.35),(x,Y(x)+.01*k,mid(x)-hh(x)*.8,.8)],.0032,blood)
    bpy.context.view_layer.update()
    for x,z,L in [(-.27*wide,-.36,.16),(.27*wide,-.36,.2),(-.12,-.6,.16),(.05,-.62,.2),(.13,-.6,.1),(-.24,-.05,.26),(.21,-.05,.18),(.25,-.05,.3)]:
        pts=[]; dx=0
        for a in range(9): t=a/8; dx+=random.uniform(-.004,.004); zz=z-L*t; pts.append((x+dx,ray(S,ex+(x+dx)*k,ez+zz*k)-.002*k,zz,(1-.5*t) if a<8 else 1.2))
        if max(q[1] for q in pts)-min(q[1] for q in pts)<.25*k: curve(pts,.0055,blood)
    if tongue:   # it lashes out at you
        t0=(0,.3,mid(0)-hh(0)*.55); q=[(math.sin(a*.75)*.05*a*tongue,.3-.17*a,t0[2]-.012*a*a+(.05*a if a>4 else 0),(1.25-.13*a)) for a in range(9)]
        curve([(x,y0+y*k,z,w) for x,y,z,w in q],.052,mat('tongue',(.24,.012,.02),.12))
    bpy.ops.mesh.primitive_plane_add(size=1,location=(ex,y0+.42*k,ez-(.45+drop/2)*k),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(.4*k*wide,(.24+drop*.5)*k,1); o.data.materials.append(dark)
    for e in () if hollow else (-1,1):   # eyeball, iris, upright pupil
        c=Vector((ex+e*.225*k,Ey[e]+.10*k,ez)); bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.1*k,location=c); bpy.context.object.data.materials.append(mat('ball',(.03,.002,.003),.05))
        for r,col,em,sx in ((.064,(.5,.018,.004),1.1,1),(.034,(1,.2,.02),1.7,1),(.056,(0,0,0),0,.13)):
            bpy.ops.mesh.primitive_circle_add(vertices=40,radius=r*k,fill_type='NGON',location=c+Vector((0,(-.1-.004*sx-(.008 if sx<1 else .004 if r<.03 else 0))*k,0)),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(sx,1,1); o.data.materials.append(mat('ir',col,.3,em))
def aim(arm,pb,kid,d):   # turn a bone so that the way to its child runs along d (armature space)
    v=(kid.head-pb.head) if kid else (pb.tail-pb.head)
    if v.length<1e-9: return
    q=v.normalized().rotation_difference(d.normalized()).to_matrix().to_4x4(); H=Matrix.Translation(pb.head); pb.matrix=H@q@H.inverted()@pb.matrix; bpy.context.view_layer.update()
def pose(S,arm,o,ex,ez,k,face):
    ps=arm.pose.bones; hb=next(b for b in ps if b.name.lower().replace('bip001-','').replace('character1_','') in ('head','headbone')); mw=arm.matrix_world; M0=mw@hb.matrix; M0=M0.copy()
    act=next((a for a in bpy.data.actions if a.name.split('|')[-1].startswith(o['clip'][0]) and a.name.split('|')[-1][:len(o['clip'][0])]==o['clip'][0]),None); ad=arm.animation_data or arm.animation_data_create()
    for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
    ad.action=act; 
    if act and getattr(act,'slots',None): ad.action_slot=act.slots[0]
    S.frame_set(o['clip'][1]); bpy.context.view_layer.update(); keep={b.name:b.matrix_basis.copy() for b in ps}; ad.action=None
    for b in ps: b.matrix_basis=keep[b.name]
    bpy.context.view_layer.update(); M1=mw@hb.matrix; C=M0@M1.inverted(); Ci=(mw.inverted()@C.inverted()); rot=Ci.to_3x3(); sc=rot.col[0].length; face=Vector(face)
    def wid(b): return (C@mw@b.head).x-ex
    hands=[b for b in ps if 'hand' in b.name.lower() and 'fx' not in b.name.lower() and not any(z in b.name.lower() for z in ('index','thumb','ring','pinky','middle','handc','prop','slot'))]
    for s_,tgt,hd,pole in o.get('arms',[]):
        hs=[b for b in hands if (b.name.lower().endswith(('_l','.l')) or 'left' in b.name.lower() or '-l-' in b.name.lower())==LEFT(hands,wid,s_)]
        if not hs: print('N nohand',o['glb']); continue
        h=hs[0]; f=h.parent
        while f and 'arm' not in f.name.lower(): f=f.parent
        if not f:   # the hand is a loose control bone: follow the forearm instead
            sx=h.name[-2:]; f=next((b for b in ps if b.name.endswith(sx) and ('lowerarm' in b.name.lower() or b.name.startswith('Arm2'))),None)
        u=f.parent if f else None
        while u and 'arm' not in u.name.lower(): u=u.parent
        if not u: print('N noarm',[b.name for b in h.parent_recursive][:4]); continue
        T=Ci@(face+Vector(tgt)*k); A=u.head.copy(); a=(f.head-u.head).length; b=(h.head-f.head).length; dv=T-A; D=max(abs(a-b)*1.02,min((a+b)*.99,dv.length)); n=dv.normalized(); P=(rot@Vector(pole)).normalized(); P=(P-n*P.dot(n)).normalized(); ca=(a*a+D*D-b*b)/(2*a*D); el=A+n*a*ca+P*a*math.sqrt(max(0,1-ca*ca))
        aim(arm,u,f,el-A); aim(arm,f,h,A+n*D-f.head); hv=(rot@Vector(hd)).normalized(); kids=[c for c in h.children if c.children] or list(h.children)
        if kids: mid_=kids[len(kids)//2]; aim(arm,h,mid_,hv)
        side=(rot@Vector((1,0,0))).normalized(); up=(rot@Vector((0,0,1))).normalized()
        for q,c in enumerate(kids):   # claws: spread, then hooked
            t=(q/(max(1,len(kids)-1))-.5)*2; fw=(rot@Vector((0,-1,0))).normalized(); d=hv+side*t*.6*(1 if (wid(kids[-1])>wid(kids[0])) else -1); hook=[d,d*.35+fw,fw-hv*.55,fw*.6-hv]
            j=c; a_=0
            while j and j.children: aim(arm,j,j.children[0],hook[min(a_,3)]); j=j.children[0]; a_+=1
    return C
def LEFT(hands,wid,s_):   # is the hand on that side of the picture the rig's left one?
    l=[b for b in hands if b.name.lower().endswith(('_l','.l')) or 'left' in b.name.lower() or '-l-' in b.name.lower()]; r=[b for b in hands if b not in l]; return (sum(map(wid,l))/max(1,len(l))>sum(map(wid,r))/max(1,len(r)))==(s_>0)
def gore(m,k,c,amt):   # soak whatever material it is in blood, most of it round the mouth
    N=m.node_tree.nodes; L=m.node_tree.links; b=next((n for n in N if n.type=='BSDF_PRINCIPLED'),None)
    if not b: return
    g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.6/k; n.inputs['Detail'].default_value=9; n.inputs['Distortion'].default_value=.9; L.new(g.outputs['Position'],n.inputs['Vector']); d=N.new('ShaderNodeVectorMath'); d.operation='DISTANCE'; L.new(g.outputs['Position'],d.inputs[0]); d.inputs[1].default_value=c
    a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; L.new(d.outputs['Value'],a.inputs[0]); a.inputs[1].default_value=-.13/k; L.new(n.outputs[0],a.inputs[2]); e=N.new('ShaderNodeVectorMath'); e.operation='DISTANCE'; L.new(g.outputs['Position'],e.inputs[0]); e.inputs[1].default_value=c+Vector((0,0,.62*k)); mr=N.new('ShaderNodeMapRange'); L.new(e.outputs['Value'],mr.inputs[0]); mr.inputs[1].default_value=.25*k; mr.inputs[2].default_value=.5*k; mr.inputs[3].default_value=-.09; mr.inputs[4].default_value=0   # leave the eyes readable
    a2=N.new('ShaderNodeMath'); L.new(a.outputs[0],a2.inputs[0]); L.new(mr.outputs[0],a2.inputs[1]); a=a2
    r_=N.new('ShaderNodeValToRGB'); L.new(a.outputs[0],r_.inputs[0]); t=.5-.05*amt; r_.color_ramp.elements[0].position=t; r_.color_ramp.elements[1].position=t+.05
    I=b.inputs['Base Color']; mx=N.new('ShaderNodeMixRGB'); L.new(r_.outputs[0],mx.inputs[0]); mx.inputs[2].default_value=(.16,.002,.006,1)
    if I.is_linked: L.new(I.links[0].from_socket,mx.inputs[1])
    else: mx.inputs[1].default_value=I.default_value
    dm=N.new('ShaderNodeMixRGB'); dm.blend_type='MULTIPLY'; dm.inputs[0].default_value=1; dm.inputs[2].default_value=(DIM,DIM,DIM,1); s0=mx.inputs[1]
    if s0.is_linked: L.new(s0.links[0].from_socket,dm.inputs[1]); L.new(dm.outputs[0],s0)
    else: s0.default_value=[v*DIM for v in s0.default_value[:3]]+[1]
    L.new(mx.outputs[0],I); iv=N.new('ShaderNodeMapRange'); L.new(r_.outputs[0],iv.inputs[0]); iv.inputs[3].default_value=.42; iv.inputs[4].default_value=.1; L.new(iv.outputs[0],b.inputs['Roughness'])
def spray(S,c,cam,k,amt,seed):   # blood thrown out of the mouth at the lens: threads that break up into drops
    random.seed(seed); m=mat('spray',(.2,.002,.006),.06); f=(cam-c).normalized(); D=(cam-c).length
    q0=(cam-c); rt=f.cross(Vector((0,0,1))).normalized(); up=rt.cross(f)
    def drop(w,r_,v):
        if (w-cam).length<.45*k: return
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r_*k*((w-cam).length/D),location=w); o=bpy.context.object; bpy.ops.object.shade_smooth(); o.scale=(1,1,random.uniform(1,2.6)); o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); o.data.materials.append(m)
    for _ in range(int(13*amt)):   # a flung rope of it: thick and thin, bent by its own weight, tearing into drops
        a=random.uniform(-2.6,2.6)-1.57; v=(rt*math.cos(a)+up*math.sin(a))*random.uniform(.5,1)+f*random.uniform(0,.45); n=random.randint(9,16); t0=random.uniform(.22,.5)*k; L=random.uniform(.12,.42)*k; w1,w2=random.uniform(0,6),random.uniform(5,11); pts=[]
        for q in range(n): t=t0+L*q/n; w=c+v*t-Vector((0,0,.5*t*t/k))+up*math.sin(q*.9+w1)*.022*k+rt*math.cos(q*1.3+w1)*.018*k; pts.append((*w,max(.06,(.25+abs(math.sin(q*w2)))*(1-q/n)**.6)))
        cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=random.uniform(.006,.016)*k; cu.bevel_resolution=3; u=cu.splines.new('NURBS'); u.points.add(n-1); u.use_endpoint_u=True
        for h,(x,y,z,w) in zip(u.points,pts): h.co=(x,y,z,1); h.radius=w
        o=bpy.data.objects.new('c',cu); S.collection.objects.link(o); cu.materials.append(m)
        for q in range(24): t=t0+L*random.uniform(.4,3.2); drop(c+v*t-Vector((0,0,.5*t*t/k))+Vector([random.gauss(0,.055)*k for _ in range(3)]),random.choice((.003,.004,.005,.007,.011)),v)
def junk(S,c,k,what,seed):   # what flies round it
    random.seed(seed+4)
    if what=='moth':
        m=mat('moth',(.1,.07,.05),.8)
        for _ in range(46):
            a=random.uniform(0,6.283); R=random.uniform(.75,2.2)*k; p=c+Vector((math.cos(a)*R,random.uniform(-1.2,.8)*k,math.sin(a)*R)); s=random.uniform(.05,.13)*k; fl=random.uniform(.2,1.2); v=[(0,0,-.5),(0,0,.5)]; fa=[]
            for e in (-1,1): n=len(v); v+=[(e*1.5*math.cos(fl),-1.5*math.sin(fl),.9),(e*1.7*math.cos(fl),-1.7*math.sin(fl),.1),(e*.9*math.cos(fl),-.9*math.sin(fl),-.9)]; fa.append((1,n,n+1,n+2,0))
            me=bpy.data.meshes.new('m'); me.from_pydata([[q*s for q in w] for w in v],[],fa); o=bpy.data.objects.new('m',me); S.collection.objects.link(o); o.location=p; o.rotation_euler=[random.uniform(-1,1) for _ in range(3)]; me.materials.append(m)
        return
    m=mat('stone',(.07,.06,.06),.8)
    for _ in range(20):   # broken stone, thrown up by the lunge
        a=random.uniform(0,6.283); R=random.uniform(1.0,2.6)*k; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.03,.13)*k,location=c+Vector((math.cos(a)*R,random.uniform(-.9,1.2)*k,math.sin(a)*R))); o=bpy.context.object; o.scale=[random.uniform(.4,1.2) for _ in range(3)]; o.rotation_euler=[random.uniform(0,6) for _ in range(3)]; o.data.materials.append(m)
        for v in o.data.vertices: v.co*=random.uniform(.7,1.25)
for i in ids:
    o=F[i]; ex,ez,k=o['face']; seed=sum(map(ord,i))
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f"{A}/{o['glb']}.glb"); S=bpy.context.scene
    for q in [q for q in S.objects if q.name.startswith('Icosphere') or q.name.split('.')[0] in o.get('off',())]: bpy.data.objects.remove(q)
    bpy.context.view_layer.update(); sg=-1 if o.get('turn') else 1; Tn=Matrix.Rotation(math.pi,4,'Z') if o.get('turn') else Matrix()
    fy=S.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((sg*ex,-900*sg,ez)),Vector((0,sg,0))); face=Vector((ex,(Tn@fy[1]).y if fy[0] else 0,ez)); arm=next((q for q in S.objects if q.type=='ARMATURE'),None)
    C=pose(S,arm,o,ex,ez,k,face) if arm and 'clip' in o else Matrix(); C=Tn@C
    dg=bpy.context.evaluated_depsgraph_get(); old=[q for q in S.objects if q.type=='MESH' and not q.hide_render]; new=[]
    for q in old:   # bake the pose
        me=bpy.data.meshes.new_from_object(q.evaluated_get(dg)); nb=bpy.data.objects.new('b',me); nb.matrix_world=C@q.matrix_world; new.append(nb)
    for q in list(S.objects): bpy.data.objects.remove(q)
    for q in new:
        S.collection.objects.link(q)
        for p in q.data.polygons: p.use_smooth=True
        for t in q.material_slots:
            if 'skin' in o and len(q.data.polygons)>900:
                m=bpy.data.materials.new('s'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*o['skin'],1); N=m.node_tree.nodes; L=m.node_tree.links; t.material=m
                n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=10/k; n.inputs['Detail'].default_value=9; g=N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'],n.inputs['Vector']); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.6; bu.inputs['Distance'].default_value=.03*k; L.new(n.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    bpy.context.view_layer.update(); body=max(new,key=lambda q:len(q.data.polygons)); mz=face+Vector((0,-.05*k,-.62*k)) if 'mouth' in o else face
    YS,KS=face.y-o.get('ys',.42)*k,k
    if 'mouth' in o: maw(S,body,ex,ez,k,**o['mouth'])
    for g in o.get('glow',[]): ember(S,*g)
    DIM=o.get('dim',1)
    for m in {t.material for q in new for t in q.material_slots if t.material and t.material.use_nodes}: gore(m,k,mz,o.get('blood',1))
    D,az,el,roll,lens=o['cam']; cn=face+Vector((0,0,-.24*k)); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el))); cam=bpy.data.cameras.new('c'); cam.lens=lens; cam.clip_start=.01*k; cam.clip_end=1e4*k; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); co.location=cn+d*D*k; co.rotation_euler=((cn-co.location).to_track_quat('-Z','Y')@Quaternion((0,0,1),roll)).to_euler(); S.camera=co
    cam.dof.use_dof=True; cam.dof.focus_distance=D*k*.93; cam.dof.aperture_fstop=2.8*36/1000/(.05*k) if False else 8
    cam.dof.use_dof=False
    spray(S,mz,co.location,k,o.get('blood',1),seed); junk(S,cn,k,o.get('fly'),seed)
    r=Vector((math.cos(az),math.sin(az),0)); f=Vector((math.sin(az),-math.cos(az),0)); up=Vector((0,0,1)); w=1.5*k
    def light(v,e,col,sz): l=bpy.data.lights.new('l','AREA'); l.energy=e*w*w*o.get('lit',1); l.color=col; l.size=sz*w; q=bpy.data.objects.new('l',l); S.collection.objects.link(q); q.location=cn+(f*v[0]+r*v[1]+up*v[2])*w; q.rotation_euler=(cn-q.location).to_track_quat('-Z','Y').to_euler()
    light((.55,.35,-.75),13,(1,.7,.56),.14); light((-.9,-1.3,.6),62,(1,.03,.04),.4); light((-.9,1.3,.9),44,(1,.05,.06),.4); light((1.4,-.9,1.0),3,(.55,.65,1),.5)
    wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.004,.003,.005,1)
    S.render.engine='CYCLES'; S.cycles.samples=sm; S.cycles.use_denoising=False; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x=S.render.resolution_y=px; S.render.filepath=f'{out}/{i}.png'; bpy.ops.render.render(write_still=True); print('N',i,len(new))
