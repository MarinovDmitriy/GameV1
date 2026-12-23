# Boss heads for the pre-boss cutscene: the game models, a hard light from below, a red edge, the rest left to the dark.
#   python -I boss_face.py mobsdir outdir px samples id [id ...]    -> outdir/<id>.png (grade: face_post.py)
import bpy,bmesh,sys,math,random
from mathutils import Vector
A,out,px,sm,*ids=sys.argv[1:]; px=int(px); sm=int(sm)
# glb, centre of the face (x, y or None = found by a ray, z), frame width, camera yaw, camera pitch from below, options
# maw / eyes: (x, z of the point between the eyes, scale: 1 = the mask's own metre). glow: [x, z, size] embers on the surface
W=dict(maw=(-.003,1.583,.118,1.5))
F=dict(
 bellwarden=('knight',.045,1.64,.40,-.45,.2,dict(glow=[(.0,1.628,.013),(.062,1.628,.013)])), bishop=('witch',0,1.56,.33,.42,.25,W), verdigris=('witch',0,1.56,.31,-.5,.1,W), choir=('witch',0,1.55,.29,0,.34,W),
 penitent=('zombie',-.03,3.26,.95,.4,.2,dict(glow=[(-.14,3.32,.05),(.09,3.32,.05)])), unlit=('demon',0,5.2,.95,.38,.2,dict(skin=(.05,.045,.05),maw=(0,5.26,.56,1.15))), matriarch=('queen',0,.62,1.35,.28,.05,{}),
 moths=('reaper',-.1,49.6,13,.42,.2,dict(glow=[(-.62,49.95,.3),(.42,49.95,.3)])), herald=('reaper',-.1,49.6,8.5,-.3,.28,dict(glow=[(-.62,49.95,.26),(.42,49.95,.26)])), stalker=('stalker',-.35,1.25,1.7,math.pi+.4,.05,{}), wyrm=('wyrm',0,.7,4.5,.55,.12,dict(skin=(.42,.36,.27))),
 sixfold=('sixfold',.0,.955,.21,.35,.2,dict(glow=[(-.024,.968,.0065),(.021,.968,.0065)])), stag=('stag',.05,.8,.75,.35,.16,dict(y=-.47)), widow=('widow',-.01,.9,.36,.38,.2,{}),
)
def mat(n,col,rough,em=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    return m
def ray(S,x,z):
    h,p,_,_,o,_=S.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((x,-900,z)),Vector((0,1,0))); return p.y if h else 0
def ember(S,x,z,sz):
    y=ray(S,x,z); bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(x,y-.05*sz,z)); k=bpy.context.object; k.scale=(sz,sz*.3,sz*.42); k.rotation_euler=(0,.25 if x<0 else -.25,0); k.data.materials.append(mat('em',(1,.045,.008),.4,2.6)); bpy.context.view_layer.update()
def maw(S,body,ex,ez,k,wide=1):
    """Tear the mouth to the ears and put teeth in it; hollow the eyes and light them. Mask units (eye line at 0) times k."""
    random.seed(5); mw=body.matrix_world; mi=mw.inverted(); HW=.31*wide
    mid=lambda x:-.50+2.1*x*x/wide**1.4; hh=lambda x:.085*wide**.6*max(0,1-(abs(x)/HW)**2.2)**.62; jag=lambda x,q:.008*math.sin(x*61+q)+.006*math.sin(x*143+2*q)
    eye=lambda X,Z:min((abs((X-e*.225)*math.cos(e*.22)-(Z)*math.sin(e*.22))/.105)**1.7+(abs((Z)*math.cos(e*.22)+(X-e*.225)*math.sin(e*.22))/.052)**1.7 for e in (-1,1))
    Ys={q:ray(S,ex+q*HW/10*k,ez+mid(q*HW/10)*k) for q in range(-10,11)}; y0=Ys[0]; Ey={e:ray(S,ex+e*.225*k,ez) for e in (-1,1)}
    def Y(x): q=max(-10,min(9,math.floor(x/HW*10))); f=x/HW*10-q; return Ys[q]*(1-f)+Ys[q+1]*f
    bm=bmesh.new(); bm.from_mesh(body.data); U=lambda v:((mw@v.co).x-ex)/k; V=lambda v:((mw@v.co).z-ez)/k
    front=lambda v:(mw@v.co).y<y0+.75*k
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
        x=(a/(n-1)*2-1)*HW*.92; h=hh(x); e=1-(abs(x)/HW)**2; tooth(x,mid(x)+h+.012,h*random.uniform(1.05,1.4)*(1.4 if a in(5,13) else 1)+.01,.009+.0085*e,True)
        xx=x+HW*.92/(n-1)
        if a<n-1: hx=hh(xx); tooth(xx,mid(xx)-hx-.012,hx*random.uniform(.9,1.25)+.01,.008+.008*e,False)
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
    bpy.ops.mesh.primitive_plane_add(size=1,location=(ex,y0+.42*k,ez-.45*k),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(.4*k*wide,.24*k,1); o.data.materials.append(dark)
    for e in (-1,1):   # eyeball, iris, upright pupil
        c=Vector((ex+e*.225*k,Ey[e]+.10*k,ez)); bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.1*k,location=c); bpy.context.object.data.materials.append(mat('ball',(.03,.002,.003),.05))
        for r,col,em,sx in ((.064,(.5,.018,.004),1.1,1),(.034,(1,.2,.02),1.7,1),(.056,(0,0,0),0,.13)):
            bpy.ops.mesh.primitive_circle_add(vertices=40,radius=r*k,fill_type='NGON',location=c+Vector((0,(-.1-.004*sx-(.008 if sx<1 else .004 if r<.03 else 0))*k,0)),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(sx,1,1); o.data.materials.append(mat('ir',col,.3,em))
for i in ids:
    glb,x,z,w,yaw,pit,o=F[i]
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{A}/{glb}.glb'); S=bpy.context.scene
    for k in [k for k in S.objects if k.name.startswith('Icosphere')]: bpy.data.objects.remove(k)
    for k in S.objects:
        if k.type!='MESH': continue
        for p in k.data.polygons: p.use_smooth=True
        if len(k.data.polygons)>2500:
            try: k.data.normals_split_custom_set([(0,0,0)]*len(k.data.loops))
            except Exception: pass
        for s in k.material_slots:
            m=s.material
            if not m or not m.use_nodes: continue
            b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
            if 'skin' in o and len(k.data.polygons)>900:
                m=bpy.data.materials.new('s'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*o['skin'],1); s.material=m; N=m.node_tree.nodes; L=m.node_tree.links
                n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=26/w; n.inputs['Detail'].default_value=9; bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.5; bu.inputs['Distance'].default_value=.02*w; tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],n.inputs['Vector']); L.new(n.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
            if b and not b.inputs['Roughness'].is_linked: b.inputs['Roughness'].default_value=.42
    bodies=[k for k in S.objects if k.type=='MESH']; body=max(bodies,key=lambda k:len(k.data.polygons)); bpy.context.view_layer.update()
    if 'maw' in o:   # bake the rest pose, then cut
        dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(body.evaluated_get(dg)); nb=bpy.data.objects.new('body',me); nb.matrix_world=body.matrix_world.copy(); bpy.data.objects.remove(body); S.collection.objects.link(nb); bpy.context.view_layer.update(); maw(S,nb,*o['maw'])
    for g in o.get('glow',[]): ember(S,*g)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); d=Vector((math.sin(yaw),-math.cos(yaw),0))
    hit,p,*_=S.ray_cast(dg,Vector((x,0,z))+d*w*6,-d); c=p if hit else Vector((x,0,z)); c=Vector((x,o.get('y',c.y),z))
    cam=bpy.data.cameras.new('c'); cam.lens=62; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); D=w*62/36; co.location=c+d*D*math.cos(pit)+Vector((0,0,-D*math.sin(pit))); co.rotation_euler=(c-co.location).to_track_quat('-Z','Y').to_euler(); S.camera=co; cam.clip_start=w*.01; cam.clip_end=w*90
    r=Vector((math.cos(yaw),math.sin(yaw),0)); up=Vector((0,0,1))
    def light(v,e,col,sz): l=bpy.data.lights.new('l','AREA'); l.energy=e*w*w; l.color=col; l.size=sz*w; k=bpy.data.objects.new('l',l); S.collection.objects.link(k); k.location=c+(d*v[0]+r*v[1]+up*v[2])*w; k.rotation_euler=(c-k.location).to_track_quat('-Z','Y').to_euler()
    light((.9,.45,-1.15),26,(1,.72,.6),.22); light((-.9,-1.2,.5),44,(1,.03,.04),.4); light((-.9,1.2,.75),26,(1,.05,.06),.4); light((1.6,-.7,.9),1.2,(.55,.65,1),.5)
    wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.004,.003,.005,1)
    S.render.engine='CYCLES'; S.cycles.samples=sm; S.cycles.use_denoising=False; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x=S.render.resolution_y=px; S.render.filepath=f'{out}/{i}.png'; bpy.ops.render.render(write_still=True); print('N',i,hit,flush=True)
