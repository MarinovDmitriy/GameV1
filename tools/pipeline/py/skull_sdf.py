# models a human skull and a femur as smooth SDFs, decimates and bakes normal + cavity-shaded bone colour. args: outdir
import sys; OUT=sys.argv[-1]; 
import bpy,numpy as np,math
sys.path.append(OUT+'/py')
from skimage.measure import marching_cubes
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r): q=(p-np.array(c)); r=np.array(r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/r**2,axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,r0,r1=None):
    a=np.array(a,float); b=np.array(b,float); r1=r0 if r1 is None else r1; ba=b-a; h=np.clip(((p-a)@ba)/(ba@ba),0,1); return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(r0+(r1-r0)*h)
def box(p,c,s,r): q=np.abs(p-np.array(c))-np.array(s)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def noise(p,f,s): 
    a=np.sin(p[...,0]*f+s)*np.sin(p[...,1]*f*1.13+s*2)*np.sin(p[...,2]*f*.93+s*3); return a
# units: decimetres, z up, face toward -y (glTF +z)
def skull(p):
    ax=p.copy(); ax[...,0]=np.abs(ax[...,0])
    d=ell(p,(0,.28,1.38),(.70,.92,.66)); d=smin(d,ell(p,(0,-.28,1.38),(.56,.52,.52)),.25)          # cranium + forehead
    d=smin(d,ell(p,(0,.72,1.08),(.50,.42,.42)),.2)                                                 # occiput
    d=smax(d,-ell(ax,(.80,.0,1.12),(.18,.5,.4)),.12)                                               # temple hollows
    d=smin(d,box(p,(0,-.45,.72),(.36,.32,.34),.14),.16)                                             # maxilla
    d=smin(d,cap(ax,(.12,-.74,1.24),(.50,-.60,1.22),.10,.09),.10)                                   # brow ridge
    d=smin(d,ell(ax,(.46,-.52,.80),(.17,.17,.14)),.10)                                             # cheekbone
    d=smin(d,cap(ax,(.52,-.45,.84),(.66,.12,.92),.06,.06),.05)                                     # zygomatic arch
    d=smin(d,box(p,(0,-.66,.42),(.27,.14,.13),.08),.08)                                             # upper teeth ridge
    jaw=smin(cap(ax,(.10,-.68,.13),(.46,-.10,.22),.12,.10),cap(ax,(.46,-.10,.22),(.56,.10,.80),.10,.09),.08); jaw=smin(jaw,box(p,(0,-.70,.22),(.24,.10,.14),.07),.08)
    # (jawless: ossuary skulls lost theirs long ago)
    d=smax(d,-ell(ax,(.255,-.80,1.00),(.185,.34,.165)),.05)                                         # eye sockets
    d=smax(d,-ell(ax,(.20,-.55,.98),(.09,.35,.09)),.04)
    nose=np.maximum(ell(p,(0,-.82,.74),(.125,.3,.19)),-(p[...,2]-.60)); d=smax(d,-nose,.03)          # nasal opening
    d=smin(d,cap(p,(0,-.76,1.05),(0,-.86,.92),.055,.045),.05)                                       # nasal bone
    t=np.abs(((p[...,0]/.078)%1)-.5)*.078; g=np.where((np.abs(p[...,0])<.32)&(p[...,1]<-.55),1,0)      # teeth: grooves + bite line
    d=np.maximum(d,-(np.maximum(np.maximum(t-.010,np.abs(p[...,2]-.33)-.13),-(d+.045)) if False else np.where(g>0,np.maximum(np.maximum(t-.010,np.abs(p[...,2]-.33)-.12),-d-.04),9)))
    d=np.maximum(d,-np.where(g>0,np.maximum(np.abs(p[...,2]-.325)-.016,-d-.07),9))
    d=smax(d,-ell(p,(0,.15,.25),(.32,.55,.45)),.05)                                                 # hollow underneath
    d+=.007*noise(p,9,1)+.004*noise(p,21,2)
    s=np.abs(p[...,1]-.05-.03*np.sin(p[...,0]*23)); d+=np.where(p[...,2]>1.6,np.clip(.012-s,0,1)*.9,0) # coronal suture
    return d
def femur(p):   # 4.4 dm along y
    q=p.copy(); q[...,2]-=.05*np.cos(p[...,1]*.7)
    d=cap(q,(0,-1.75,0),(0,1.7,0),.125,.115); d=smin(d,cap(q,(0,-1.45,0),(0,-1.9,0),.13,.2),.15)
    d=smin(d,np.minimum(ell(q,(.15,-2.0,-.03),(.17,.24,.22)),ell(q,(-.15,-2.0,-.03),(.16,.22,.21))),.08)
    d=smin(d,cap(q,(0,1.75,0),(-.30,2.0,0),.12,.11),.1); d=smin(d,ell(q,(-.38,2.08,0),(.2,.2,.2)),.05); d=smin(d,ell(q,(.1,1.92,0),(.16,.22,.17)),.1)
    return d+.006*noise(p,11,4)
def build(name,f,lo,hi,step,tris,tex,scale):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    g=[np.arange(a,b,step) for a,b in zip(lo,hi)]; P=np.stack(np.meshgrid(*g,indexing='ij'),-1); D=f(P)
    v,fc,_,_=marching_cubes(D,0,spacing=(step,)*3); v+=np.array(lo); fc=fc[:,::-1]
    m=bpy.data.meshes.new('hi'); m.from_pydata((v*scale).tolist(),[],fc.tolist()); 
    for q in m.polygons: q.use_smooth=True
    hi_=bpy.data.objects.new('hi',m); sc.collection.objects.link(hi_); bpy.context.view_layer.objects.active=hi_; hi_.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    # cavity colour: how enclosed a point is = SDF sampled off the surface along the normal
    n=np.array([q.normal[:] for q in m.vertices]); co=v; occ=np.zeros(len(v))
    for s in (.06,.14,.28,.45): occ+=np.clip((s-f((co+n*s)[None])[0])/s,0,1.2)
    occ/=4; base=np.array([.60,.50,.34]); dirt=np.array([.085,.055,.03]); stain=.5+.5*noise(co,4.3,5)
    k=np.clip(1-occ*2.3,0,1)[:,None]; col=dirt+(base*(.72+.28*stain[:,None])-dirt)*k; low=np.clip((co[:,2:3]-lo[2])/(hi[2]-lo[2]),0,1)
    if name=='skull': col*=.6+.4*np.clip(low*1.8,0,1)
    ca=m.color_attributes.new('c','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).astype(np.float32).ravel())
    mt=bpy.data.materials.new('h'); mt.use_nodes=True; nt=mt.node_tree; e=nt.nodes.new('ShaderNodeEmission'); a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='c'; nt.links.new(a.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],[q for q in nt.nodes if q.type=='OUTPUT_MATERIAL'][0].inputs[0]); m.materials.append(mt)
    lo_=hi_.copy(); lo_.data=m.copy(); sc.collection.objects.link(lo_); bpy.ops.object.select_all(action='DESELECT'); lo_.select_set(True); bpy.context.view_layer.objects.active=lo_
    d=lo_.modifiers.new('d','DECIMATE'); d.ratio=tris/len(m.polygons); d.use_symmetry=False; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
    lm=bpy.data.materials.new(name); lm.use_nodes=True; ln=lm.node_tree; bs=[q for q in ln.nodes if q.type=='BSDF_PRINCIPLED'][0]; bs.inputs['Roughness'].default_value=.7
    im=[bpy.data.images.new(q,tex,tex) for q in ('alb','nrm')]; im[1].colorspace_settings.name='Non-Color'; T=[]
    for i in im: q=ln.nodes.new('ShaderNodeTexImage'); q.image=i; T.append(q)
    lo_.data.materials.clear(); lo_.data.materials.append(lm)
    sc.render.engine='CYCLES'; sc.cycles.samples=8; bk=sc.render.bake; bk.use_selected_to_active=True; bk.cage_extrusion=.12*scale; bk.max_ray_distance=.3*scale; bk.margin=6
    hi_.select_set(True); lo_.select_set(True); bpy.context.view_layer.objects.active=lo_
    ln.nodes.active=T[0]; bpy.ops.object.bake(type='EMIT'); ln.nodes.active=T[1]; bpy.ops.object.bake(type='NORMAL')
    for i in im: i.pack()
    ln.links.new(T[0].outputs[0],bs.inputs['Base Color']); q=ln.nodes.new('ShaderNodeNormalMap'); ln.links.new(T[1].outputs[0],q.inputs['Color']); ln.links.new(q.outputs[0],bs.inputs['Normal'])
    bpy.data.objects.remove(hi_); lo_.select_set(True); print('OUT',name,len(v),len(lo_.data.polygons),lo_.dimensions[:])
    bpy.ops.export_scene.gltf(filepath=OUT+'/c_'+name+'.glb',export_format='GLB',export_yup=True,use_selection=True)
build('skull',lambda p: skull(p+np.array([0,0,.27])),(-.85,-1.1,-.05),(.85,1.3,2.15),.018,214,512,.14)     # 0.28 m tall (a little over life size)
build('femur',femur,(-.65,-2.35,-.3),(.45,2.4,.35),.022,48,256,.125)
