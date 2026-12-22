# cut.py -- json {src,name,box:[x0,x1,y0,y1,z0,z1], drop:[expr], rot:deg, origin:[x,y,z], tris, tex, out}
# Cuts a box out of the scan (scan axes: x, y DOWN, z), decimates, re-unwraps, bakes albedo + normals from the full mesh.
import bpy,sys,json,math,numpy as np,bmesh
c=json.loads(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.open_mainfile(filepath=c['src']); sc=bpy.context.scene
o=[o for o in bpy.data.objects if o.type=='MESH'][0]; me=o.data
n=len(me.vertices); co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); x,y,z=co.T
b=c['box']; keep=(x>b[0])&(x<b[1])&(y>b[2])&(y<b[3])&(z>b[4])&(z<b[5])
nr=np.empty(n*3,np.float32); me.vertex_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3); nx,ny,nz=nr.T
for d in c.get('drop',[]): keep&=~eval(d,{'x':x,'y':y,'z':z,'nx':nx,'ny':ny,'nz':nz,'np':np})
P=len(me.polygons); lt=np.empty(P*3,np.int32); me.loops.foreach_get('vertex_index',lt); F=lt.reshape(-1,3)
uv=np.empty(P*6,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,3,2)
kf=keep[F].all(1); F=F[kf]; uv=uv[kf]
u,inv=np.unique(F,return_inverse=True); V=co[u]; F=inv.reshape(-1,3)
V=V-np.array(c['origin']); V=np.stack([V[:,0],V[:,2],-V[:,1]],1)   # up = +Z
a=math.radians(c.get('rot',0)); R=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); V=V@R.T
m=bpy.data.meshes.new('hi'); m.from_pydata(V.tolist(),[],F.tolist()); ul=m.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv',uv.ravel().astype(np.float32)); m.materials.append(me.materials[0])
hi=bpy.data.objects.new('hi',m); sc.collection.objects.link(hi); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
bm=bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0005)
seen=set(); isl=[]
for v in bm.verts:
    if v in seen: continue
    st=[v]; seen.add(v); L=[]
    while st:
        q=st.pop(); L.append(q)
        for e in q.link_edges:
            w=e.other_vert(q)
            if w not in seen: seen.add(w); st.append(w)
    isl.append(L)
isl.sort(key=len,reverse=True); print('islands',[len(i) for i in isl[:8]],len(isl))
bmesh.ops.delete(bm,geom=[v for L in isl if len(L)<c.get('minisl',300) for v in L],context='VERTS'); bm.to_mesh(m); bm.free()
for p in m.polygons: p.use_smooth=True
lo=hi.copy(); lo.data=m.copy(); lo.name='lo'; sc.collection.objects.link(lo)
bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); bpy.context.view_layer.objects.active=lo
print('hi tris',len(m.polygons)); d=lo.modifiers.new('d','DECIMATE'); d.ratio=min(1,c['tris']/len(m.polygons)); bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0.002); bpy.ops.object.mode_set(mode='OBJECT')
nt=m.materials[0].node_tree; im=[q for q in nt.nodes if q.type=='TEX_IMAGE'][0]; out=[q for q in nt.nodes if q.type=='OUTPUT_MATERIAL'][0]
e=nt.nodes.new('ShaderNodeEmission'); nt.links.new(im.outputs['Color'],e.inputs[0]); nt.links.new(e.outputs[0],out.inputs[0])
S=c['tex']; lm=bpy.data.materials.new(c['name']); lm.use_nodes=True; ln=lm.node_tree; bs=[q for q in ln.nodes if q.type=='BSDF_PRINCIPLED'][0]; bs.inputs['Roughness'].default_value=0.85
alb=bpy.data.images.new('alb',S,S); nrm=bpy.data.images.new('nrm',S,S); nrm.colorspace_settings.name='Non-Color'
ta=ln.nodes.new('ShaderNodeTexImage'); ta.image=alb; tn=ln.nodes.new('ShaderNodeTexImage'); tn.image=nrm
lo.data.materials.clear(); lo.data.materials.append(lm)
sc.render.engine='CYCLES'; sc.cycles.samples=4; sc.cycles.use_denoising=False; bk=sc.render.bake; bk.use_selected_to_active=True; bk.cage_extrusion=0.03; bk.max_ray_distance=0.08; bk.margin=8
bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active=lo
ln.nodes.active=ta; bpy.ops.object.bake(type='EMIT')
ln.nodes.active=tn; bpy.ops.object.bake(type='NORMAL')
# flatten the lamp hot-spots of the scan (low-frequency luminance pulled toward the piece average)
px=np.empty(S*S*4,np.float32); alb.pixels.foreach_get(px); px=px.reshape(S,S,4); L=px[...,:3].mean(2); mk=(L>0.004).astype(np.float32)
def blur(q,k=S//16):
    for ax in (0,1):
        q=np.moveaxis(q,ax,0); cs=np.cumsum(np.pad(q,[(k+1,k),(0,0)],mode='edge'),axis=0,dtype=np.float64); q=((cs[2*k+1:]-cs[:-2*k-1])/(2*k+1)).astype(np.float32); q=np.moveaxis(q,0,ax)
    return q
lf=blur(L*mk)/np.maximum(blur(mk),1e-3); mean=(L*mk).sum()/mk.sum(); g=(mean/np.maximum(lf,0.02))**c.get('flat',0.6); px[...,:3]=np.clip(px[...,:3]*np.clip(g,0.4,2.5)[...,None],0,1); print('mean lum',mean)
alb.pixels.foreach_set(px.ravel()); alb.update()
for i,nm in ((alb,'alb'),(nrm,'nrm')): i.filepath_raw=c['out']+'_'+nm+'.png'; i.file_format='PNG'; i.save()
ln.links.new(ta.outputs['Color'],bs.inputs['Base Color']); q=ln.nodes.new('ShaderNodeNormalMap'); ln.links.new(tn.outputs['Color'],q.inputs['Color']); ln.links.new(q.outputs['Normal'],bs.inputs['Normal'])
bpy.data.objects.remove(hi); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True)
bb=np.array([v.co[:] for v in lo.data.vertices]); print('LO',len(lo.data.polygons),bb.min(0),bb.max(0))
bpy.ops.export_scene.gltf(filepath=c['out']+'.glb',export_format='GLB',export_yup=True,use_selection=True)
