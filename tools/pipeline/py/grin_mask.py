# The merchant's mask for the Grinning Mask event. Two frames, same light: calm, and torn open to the cheeks with eyes in the holes.
#   python -I grin_mask.py src/assets/env/mask.glb outdir [width]   -> calm.png, grin.png (premultiplied over black, post by grin_post.py)
import bpy,bmesh,sys,math,random
from mathutils import Vector
GAPE=sys.argv[-1]=='gape'; A=sys.argv[:-1] if GAPE else sys.argv; src,out,W=A[-3:]; W=int(W)   # gape: the jaw dropped wide open, for the death scene; same scale and place in the frame as the grin; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
S=bpy.context.scene; o=[k for k in S.objects if k.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for p in o.data.polygons: p.use_smooth=True
def light(loc,e,col,size,t=(0,0,-.1)):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=col; l.size=size; k=bpy.data.objects.new('l',l); S.collection.objects.link(k); k.location=loc; k.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return k
light((.55,-1.5,-1.9),24,(1,.7,.6),.25); light((-1.9,.7,.7),42,(1,.04,.05),.4); light((1.9,.8,1.0),18,(1,.05,.07),.4)
S.render.engine='CYCLES'; S.cycles.samples=110; S.cycles.use_denoising=False; S.render.resolution_x=W; S.render.resolution_y=int(W*(1.5 if GAPE else 1.2)); S.render.film_transparent=True; S.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.006,.004,.006,1)
c=bpy.data.cameras.new('c'); c.lens=62; c.sensor_fit='HORIZONTAL'; c.sensor_width=30; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); co.location=(0,-3.05,-.28); co.rotation_euler=(Vector((0,0,-.03))-co.location).to_track_quat('-Z','Y').to_euler(); S.camera=co
def shot(n): S.render.filepath=f'{out}/{n}.png'; bpy.ops.render.render(write_still=True)
if not GAPE: shot('calm')
def mat(n,col,rough,em=None,es=0,sss=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=es
    if sss: b.inputs['Subsurface Weight'].default_value=sss
    return m
# --- the tear: centre line climbs to the cheekbones, ragged edge
HW=.335
mid=lambda x:-.425+2.35*x*x-3.4*x**4
hh=lambda x:.088*max(0,1-(abs(x)/HW)**2.2)**.62
shape=lambda x:max(0,1-(abs(x)/HW)**2.2)**.62
bm=bmesh.new(); bm.from_mesh(o.data)
if GAPE:
    m0,DROP=mid,.15
    for v in bm.verts:
        if v.co.y<.25 and v.co.z<m0(v.co.x): v.co.z-=DROP*shape(v.co.x)*min(1,(m0(v.co.x)-v.co.z)/.05)
    mid=lambda x:m0(x)-DROP/2*shape(x)
    hh=lambda x:(.088+DROP/2)*shape(x)
near=lambda v:v.y<.05 and abs(v.x)<HW+.03 and abs(v.z-mid(v.x))<hh(v.x)+(.07 if GAPE else .05)
for _ in range(3):
    es=[e for e in bm.edges if (near(e.verts[0].co) or near(e.verts[1].co)) and e.calc_length()>.008]
    bmesh.ops.subdivide_edges(bm,edges=es,cuts=1,use_grid_fill=True)
def jag(x,s): return .008*math.sin(x*61+s)+.006*math.sin(x*143+2*s)
lip=lambda x:.034*max(0,1-(x/.15)**2)
ins=lambda v:v.y<.05 and abs(v.x)<HW and mid(v.x)-hh(v.x)-jag(v.x,1)<v.z<mid(v.x)+hh(v.x)*.86+lip(v.x)+jag(v.x,4)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if ins(v.co)],context='VERTS')
for v in bm.verts:   # the skin round it peels outward and the cheeks bunch up
    if v.co.y<.05 and abs(v.co.x)<HW+.05:
        d=abs(v.co.z-mid(v.co.x))-hh(v.co.x)
        if 0<=d<.05: v.co.y-=.016*(1-d/.05)**2
bm.to_mesh(o.data); bm.free()
# front surface depth, to seat teeth and eyes behind it
dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg)
def depth(x,z,dflt=-.2):
    h,p,_,_=ev.ray_cast(Vector((x,-2,z)),Vector((0,1,0))); return p.y if h and p.y<.1 else dflt
bone=mat('bone',(.5,.4,.27),.24,sss=.1)
def rooted(m):   # blood at the root of each tooth: object z runs along it, 0 in the middle
    N=m.node_tree.nodes; L=m.node_tree.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sx.inputs[0]); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=60; g=N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'],no.inputs['Vector'])
    ad=N.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; L.new(no.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=.7; L.new(sx.outputs[2],ad.inputs[2]); ra=N.new('ShaderNodeValToRGB'); L.new(ad.outputs[0],ra.inputs[0]); ra.color_ramp.elements[0].position=.55; ra.color_ramp.elements[0].color=(.14,.002,.005,1); ra.color_ramp.elements[1].position=.95; ra.color_ramp.elements[1].color=(.5,.4,.27,1); L.new(ra.outputs[0],N['Principled BSDF'].inputs['Base Color'])
rooted(bone); gum=mat('gum',(.16,.006,.012),.22); dark=mat('dark',(.012,.001,.002),.5); blood=mat('blood',(.2,.002,.006),.08)
def tooth(x,z,y,L,r,down,tilt):
    bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=r,radius2=r*.06,depth=L,location=(x,y,z+(-L/2 if down else L/2)),rotation=(math.pi if down else 0,0,0)); t=bpy.context.object
    me=t.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>L*.5],cuts=5)
    for v in bm.verts: k=(v.co.z/L+.5); v.co.x*=1+.35*math.sin(k*3.1); v.co.y=v.co.y*(1+.35*math.sin(k*3.1))+.035*k*k*(1 if down else -1)*L/.1
    bm.to_mesh(me); bm.free(); t.rotation_euler.y+=tilt
    for p in me.polygons: p.use_smooth=True
    me.materials.append(bone)
def curve(pts,r,m):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3; s=cu.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True
    for q,(x,y,z,k) in zip(s.points,pts): q.co=(x,y,z,1); q.radius=k
    k=bpy.data.objects.new('c',cu); S.collection.objects.link(k); cu.materials.append(m)
Y=lambda x:-.27+1.05*x*x   # the jaw's own bend
n=21
for i in range(n):
    x=(i/(n-1)*2-1)*HW*.93; h=hh(x);TL=.085*shape(x)+.015; e=1-(abs(x)/HW)**2
    fang=1.5 if i in (6,14) else 1
    tooth(x+random.uniform(-.003,.003),mid(x)+h*.95+lip(x),Y(x)+.02,(TL if GAPE else h+lip(x)*.6)*random.uniform(1.0,1.3)*fang,.009+.0075*e,True,-x*.7+random.uniform(-.1,.1))
    xx=x+HW*.93/(n-1)
    if i<n-1: hx=hh(xx); tooth(xx,mid(xx)-hx*1.05,Y(xx)+.035,(.07*shape(xx)+.015 if GAPE else hx)*random.uniform(.85,1.15),.008+.007*e,False,xx*.6+random.uniform(-.1,.1))
curve([(x/20*HW,Y(x/20*HW)+.045,mid(x/20*HW)+hh(x/20*HW)*1.0+lip(x/20*HW),1) for x in range(-20,21)],.024,gum); curve([(x/20*HW,Y(x/20*HW)+.055,mid(x/20*HW)-hh(x/20*HW)*1.1,1) for x in range(-20,21)],.024,gum)
bpy.ops.mesh.primitive_plane_add(size=.5,location=(0,.06 if GAPE else .02,-.43 if GAPE else -.25),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(mat('void',(0,0,0),1) if GAPE else dark)   # nothing in there, only black
# spit and blood strung between the rows, blood running from the corners and the eyes
for x in () if GAPE else (-.19,-.07,.045,.16): curve([(x,Y(x)+.005,mid(x)+hh(x)*.7,.9),(x+.006,Y(x)-.004,mid(x),.35),(x+.002,Y(x)+.01,mid(x)-hh(x)*.8,.8)],.0028,blood)
def run(x,z,L):
    pts=[]; dx=0
    for k in range(9): t=k/8; dx+=random.uniform(-.004,.004); zz=z-L*t; pts.append((x+dx,depth(x+dx,zz)-.002,zz,(1-.55*t) if k<8 else 1.25))
    curve(pts,.0052,blood)
for a in [(-.285,-.27,.12),(-.24,-.37,.13),(.285,-.27,.16),(.21,-.4,.08),(-.03,-.52,.07),(.06,-.515,.05),(-.23,-.055,.2),(-.255,-.05,.09),(.235,-.055,.24),(.205,-.052,.12)][6 if GAPE else 0:]: run(*a)
# --- eyes
def eye(x,z):
    m=bpy.data.materials.new('eye'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=.06
    tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0])
    def M(op,a,bb=None):
        k=N.new('ShaderNodeMath'); k.operation=op
        for i,v in enumerate((a,bb)):
            if v is None: continue
            if isinstance(v,(int,float)): k.inputs[i].default_value=v
            else: L.new(v,k.inputs[i])
        return k.outputs[0]
    X,Z=sx.outputs[0],sx.outputs[2]; r=M('SQRT',M('ADD',M('MULTIPLY',X,X),M('MULTIPLY',Z,Z)))
    slit=M('ADD',M('ABSOLUTE',M('DIVIDE',X,.0095)),M('POWER',M('ABSOLUTE',M('DIVIDE',Z,.058)),2.0))   # < 1 inside the pupil
    nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; an=M('ARCTAN2',Z,X); cb=N.new('ShaderNodeCombineXYZ'); L.new(M('MULTIPLY',an,2.6),cb.inputs[0]); L.new(M('MULTIPLY',r,6),cb.inputs[1]); L.new(cb.outputs[0],nz.inputs['Vector'])
    f=M('ADD',M('DIVIDE',r,.06),M('MULTIPLY',M('SUBTRACT',nz.outputs[0],.5),.35)); ra=N.new('ShaderNodeValToRGB'); L.new(f,ra.inputs[0]); R=ra.color_ramp
    R.elements[0].position=.12; R.elements[0].color=(.95,.42,.06,1); R.elements[1].position=1; R.elements[1].color=(.05,.004,.004,1); q=R.elements.new(.62); q.color=(.5,.03,.006,1); q=R.elements.new(.9); q.color=(.25,.004,.004,1)
    k=M('GREATER_THAN',slit,1.0); mx=N.new('ShaderNodeMixRGB'); L.new(k,mx.inputs[0]); mx.inputs[1].default_value=(0,0,0,1); L.new(ra.outputs[0],mx.inputs[2])
    L.new(mx.outputs[0],b.inputs['Base Color']); L.new(mx.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1.5
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.105,location=(x,-.075,z)); k=bpy.context.object; bpy.ops.object.shade_smooth(); k.data.materials.append(m); k.rotation_euler=(-.05,0,.06 if x<0 else -.06)
eye(-.222,.0); eye(.232,.0)
shot('gape' if GAPE else 'grin'); print('N ok')
