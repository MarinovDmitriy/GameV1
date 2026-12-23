# The infernal reliquary: black coffin (sketch fab coffin.fbx) + skull (skull lantern.glb), dressed with horns, chains, claws, candles
# and burning cracks, everything baked into one 1K atlas.  python -I coffin.py coffin.fbx skull.glb out.glb
# Nodes: body, lid (origin on the back hinge), chainL, chainR (origin at floor centre). Metres, front = -Y (three: +Z).
import bpy, sys, math, random, os, tempfile
from mathutils import Vector, Matrix, noise
SRC, SKULL, OUT = sys.argv[-3:]; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.fbx(filepath=SRC)
O = bpy.data.objects
def only(*os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
def apply(o): only(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
cof, lid = O['coffin2'], O['lid1']
# the closed pair: the lid that lies on its coffin is 'lid'/'coffin'
cof, lid = O['coffin'], O['lid']
for o in (cof, lid): apply(o)
for o in list(O):
    if o not in (cof, lid): O.remove(o)
xs = [v.co for v in cof.data.vertices]; mn = Vector([min(v[i] for v in xs) for i in range(3)]); mx = Vector([max(v[i] for v in xs) for i in range(3)])
FOOT, L, W, H = .15, 1.72, .84, .46; k = Vector((L/(mx.x-mn.x), W/(mx.y-mn.y), H/(mx.z-mn.z)))
for o in (cof, lid):
    for v in o.data.vertices: v.co = Vector(((v.co.x-(mn.x+mx.x)/2)*k.x, (v.co.y-(mn.y+mx.y)/2)*k.y, (v.co.z-mn.z)*k.z+FOOT))
lz = [v.co.z for v in lid.data.vertices]; print('N lid z', min(lz), max(lz), 'body top', FOOT+H)
TOP = max(lz); SEAM = min(lz)
wide = max(lid.data.vertices, key=lambda v: abs(v.co.y)).co.x; print('N widest at x', wide)   # shoulders
hd = 1 if wide > 0 else -1                                                                       # head side
# half width of the coffin at x
def half(x):
    d = abs(x-wide); far = (x-wide)*hd < 0
    return W/2 - (d/(L/2+abs(wide)) * W*.25 if far else d/(L/2-abs(wide)) * W*.22)

# ---------- materials (colour goes to the bake through a value we keep apart: base, rough, metal, emission)
MATS = {}
def mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, K = nt.nodes, nt.links
    out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); K.new(em.outputs[0], out.inputs[0]); m['e'] = em.name
    pr = N.new('ShaderNodeBsdfPrincipled'); bump = N.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = .012; K.new(bump.outputs[0], pr.inputs['Normal'])
    tc = N.new('ShaderNodeTexCoord'); geo = N.new('ShaderNodeNewGeometry'); ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; ao.samples = 12
    def nz(scale, detail=5, stretch=None, rough=.6):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        if stretch: mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; K.new(tc.outputs['Object'], mp.inputs[0]); K.new(mp.outputs[0], n.inputs['Vector'])
        else: K.new(tc.outputs['Object'], n.inputs['Vector'])
        return n.outputs[0]
    def ramp(v, *st):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for el, (p, c) in zip(e, st): el.position = p; el.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        K.new(v, r.inputs[0]); return r.outputs[0]
    def mix(f, a, b, t='MIX'):
        n = N.new('ShaderNodeMixRGB'); n.blend_type = t
        for s, v in zip(n.inputs, (f, a, b)):
            if hasattr(v, 'is_output'): K.new(v, s)
            else: s.default_value = (*v, 1) if isinstance(v, tuple) else v
        return n.outputs[0]
    h = {}
    build(nz, ramp, mix, ao.outputs['AO'], geo, N, K, tc, h)
    m['nt'] = 1; MATS[name] = dict(m=m, em=em, out=out, pr=pr, **{q: h.get(q) for q in ('base', 'rough', 'metal', 'emit')})
    K.new(h['height'], bump.inputs['Height']) if h.get('height') else None
    bump.inputs['Strength'].default_value = h.get('bump', .5); return m
def dark(mix, ramp, ao, c, wet=(.16, .002, .006)):   # folds hold dried blood, edges stay clean
    return mix(ramp(ao, (.25, 1.), (.8, 0.)), c, wet)
def wood(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(9, 8, (1, 9, 9)); c = ramp(g, (.3, (.006, .004, .005)), (.6, (.030, .017, .016)), (.8, (.062, .034, .028)))
    spl = ramp(nz(4.5, 6), (.56, 0.), (.63, 1.)); c = mix(spl, c, (.11, .002, .005)); h['base'] = dark(mix, ramp, ao, c)
    h['rough'] = mix(spl, ramp(g, (.3, .8), (.8, .5)), .22 and (.24, .24, .24)); h['metal'] = None
    v = N.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 5.5; mp = N.new('ShaderNodeMixRGB'); mp.blend_type = 'ADD'; mp.inputs[0].default_value = .22; K.new(tc.outputs['Object'], mp.inputs[1])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 7; K.new(tc.outputs['Object'], n2.inputs['Vector']); K.new(n2.outputs[1], mp.inputs[2]); K.new(mp.outputs[0], v.inputs['Vector'])
    line = ramp(v.outputs['Distance'], (0., 1.), (.012, .5), (.030, 0.)); mask = ramp(nz(2.6, 3), (.53, 0.), (.60, 1.))
    h['emit'] = mix(1., mix(1., line, mask, 'MULTIPLY'), (1., .055, .02), 'MULTIPLY'); h['height'] = mix(1., g, mix(1., line, mask, 'MULTIPLY'), 'SUBTRACT'); h['bump'] = .7
def iron(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(26, 6); c = ramp(g, (.3, (.012, .010, .011)), (.6, (.040, .034, .036)), (.78, (.11, .030, .018)))
    edge = ramp(geo.outputs['Pointiness'], (.56, 0.), (.75, 1.)); h['base'] = dark(mix, ramp, ao, mix(edge, c, (.17, .14, .14))); h['rough'] = ramp(g, (.3, .34), (.75, .72)); h['metal'] = ramp(g, (.55, .9), (.8, .3)); h['height'] = g; h['bump'] = .35
def bone(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(16, 8); c = ramp(g, (.3, (.20, .12, .075)), (.55, (.44, .33, .23)), (.8, (.62, .52, .40))); fold = ramp(geo.outputs['Pointiness'], (.44, 1.), (.5, 0.))
    c = mix(fold, c, (.05, .012, .008)); run = ramp(nz(7, 4, (3, 3, .35)), (.55, 0.), (.62, 1.)); c = mix(run, c, (.17, .003, .006)); h['base'] = mix(ramp(ao, (.2, 1.), (.75, 0.)), c, (.018, .002, .003)); h['rough'] = mix(run, .55 and (.6, .6, .6), (.22, .22, .22)); h['height'] = g; h['bump'] = .4
def horn(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(30, 5, (1, 1, 3)); c = ramp(g, (.3, (.010, .006, .006)), (.7, (.075, .042, .032))); h['base'] = dark(mix, ramp, ao, c); h['rough'] = ramp(g, (.3, .28), (.7, .55)); h['height'] = g; h['bump'] = .8
def wax(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(12, 3); h['base'] = dark(mix, ramp, ao, ramp(g, (.3, (.20, .006, .010)), (.7, (.40, .020, .024)))); h['rough'] = ramp(g, (.3, .25), (.7, .4)); h['height'] = g; h['bump'] = .3
def satin(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(10, 4); h['base'] = dark(mix, ramp, ao, ramp(g, (.3, (.05, .001, .004)), (.7, (.20, .004, .012)))); h['rough'] = ramp(g, (.3, .4), (.7, .6)); h['height'] = g; h['bump'] = .6
    h['emit'] = ramp(g, (.35, (.16, .003, .002)), (.7, (.65, .03, .012)))
def fire(nz, ramp, mix, ao, geo, N, K, tc, h):
    g = nz(9, 2); h['base'] = ramp(g, (0., (.1, .0, .0)), (1., (.1, .0, .0))); h['rough'] = ramp(g, (0., 1.), (1., 1.)); h['emit'] = ramp(g, (.2, (.85, .025, .010)), (.8, (1., .13, .035)))
for f in (wood, iron, bone, horn, wax, satin, fire): mat(f.__name__, f)
M = lambda n: MATS[n]['m']

# ---------- pieces
def add(prim, m, loc=(0, 0, 0), rot=(0, 0, 0), sc_=(1, 1, 1), **kw):
    getattr(bpy.ops.mesh, 'primitive_'+prim+'_add')(location=loc, rotation=rot, **kw); o = bpy.context.object; o.scale = sc_; o.data.materials.clear(); o.data.materials.append(M(m)); apply(o); return o
def tube(pts, rad, m, sides=6):   # tapered tube through points
    me = bpy.data.meshes.new('t'); vs, fs = [], []; up = Vector((.13, .2, 1)).normalized()
    for i, p in enumerate(pts):
        p = Vector(p); d = (Vector(pts[min(i+1, len(pts)-1)])-Vector(pts[max(i-1, 0)])).normalized(); a = d.cross(up).normalized(); b = d.cross(a)
        r = rad(i/(len(pts)-1))
        for j in range(sides): t = j/sides*2*math.pi; vs.append(p+(a*math.cos(t)+b*math.sin(t))*r)
    for i in range(len(pts)-1):
        for j in range(sides): fs.append((i*sides+j, i*sides+(j+1)%sides, (i+1)*sides+(j+1)%sides, (i+1)*sides+j))
    fs.append(tuple(range(sides))[::-1]); fs.append(tuple((len(pts)-1)*sides+j for j in range(sides)))
    me.from_pydata(vs, [], fs); me.materials.append(M(m)); o = O.new('t', me); sc.collection.objects.link(o); only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
def curl(p, dirs, step, r0, m, n=8, sides=6, pw=1.):   # grow along a direction that turns
    p = Vector(p); a, b = Vector(dirs[0]), Vector(dirs[1]); pts = [p.copy()]
    for i in range(n): d = a.lerp(b, i/(n-1)).normalized(); p = p+d*step; pts.append(p.copy())
    return tube(pts, lambda t: r0*max(.04, (1-t)**pw), m, sides)
B, D = [], []   # body, lid
for o in (cof, lid):
    o.data.materials.clear(); o.data.materials.append(M('wood'))
    for p in o.data.polygons: p.material_index = 0
# handles of the source coffin are thin iron: faces hanging outside the box
cof.data.materials.append(M('iron')); cof.data.materials.append(M('satin'))
for p in cof.data.polygons:
    c = p.center; w = half(c.x)
    if abs(c.y) > w+.012 and p.area < .003: p.material_index = 1
    elif abs(c.y) < w-.03 and abs(c.x) < L/2-.05 and FOOT+.03 < c.z < SEAM+.05 and (Vector((0, 0, .4+FOOT))-c).dot(p.normal) > 0 and c.z > FOOT+9: p.material_index = 2
print('N mats', [sum(1 for p in cof.data.polygons if p.material_index == i) for i in range(3)])
only(cof); B.append(cof); D.append(lid)
# claw feet
for x in (-.66, .66):
    for s in (-1, 1):
        y = s*(half(x)-.05); B.append(add('uv_sphere', 'iron', (x, y, FOOT+.01), (0, 0, 0), (.105, .09, .10), segments=10, ring_count=6, radius=1))
        for t in (-.55, 0, .55): out = Vector((math.sin(t)*.8+(.25 if x > 0 else -.25), s*math.cos(t), 0)); B.append(curl((x+out.x*.04, y+out.y*.04, FOOT+.02), (out+Vector((0, 0, .35)), out*.35+Vector((0, 0, -1.4))), .032, .036, 'horn', 7, 5, .8))
# iron corner posts with thorns; thorns along the body
for x in (-L/2+.03, wide, L/2-.03):
    for s in (-1, 1):
        hit = cof.ray_cast(Vector((max(-L/2+.05, min(L/2-.05, x)), s*2, FOOT+.2)), Vector((0, -s, 0))); y = (hit[1].y if hit[0] else s*half(x))+s*.004; B.append(add('cube', 'iron', (x, y, FOOT+.2), (0, 0, 0), (.036, .018, .205)))
        for z in (FOOT+.09, FOOT+.3): B.append(add('cone', 'iron', (x, y+s*.05, z), (-s*math.pi/2, 0, 0), vertices=5, radius1=.026, radius2=0, depth=.085))
# ---------- lid: raised slab, thorns, spine, horned skull, candles
only(lid); bpy.ops.object.duplicate(); up = bpy.context.object
for v in up.data.vertices: v.co = Vector(((v.co.x-wide)*.78+wide, v.co.y*.70, (v.co.z-SEAM)*1.0+TOP-.012))
D.append(up); T2 = max(v.co.z for v in up.data.vertices)
for i, x in enumerate([-.70, -.50, -.30, -.10, .10, .30, .50, .70]):
    for s in (-1, 1): D.append(curl((x, s*(half(x)-.035), TOP-.015), (Vector((0, s*.9, .8)), Vector((-hd*.5, -s*.25, 1))), .022, .021, 'horn', 6, 5, .8))
for i in range(7):   # vertebrae down the middle, from the skull to the foot
    x = wide-hd*(.27+i*.13); r = .052-i*.004; D.append(add('uv_sphere', 'bone', (x, 0, T2+.006), (0, 0, 0), (r*.95, r*1.5, r*.8), segments=8, ring_count=5, radius=1)); D.append(curl((x, 0, T2+.02), (Vector((-hd*.2, 0, 1)), Vector((-hd*1.2, 0, .55))), .021-i*.001, .020, 'bone', 5, 5))
    for s in (-1, 1): D.append(curl((x, s*.04, T2+.01), (Vector((-hd*.2, s, .35)), Vector((-hd*.8, s*.5, -.9))), .030-i*.002, .014, 'bone', 6, 4, .5))
bpy.ops.import_scene.gltf(filepath=SKULL); sk = O['craneo']; apply(sk)
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH' or (o.name.startswith(('craneo.', 'Circle', 'Cylinder', 'Torus', 'Daco')) and o not in B+D): O.remove(o)
only(sk); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.002); bpy.ops.object.mode_set(mode='OBJECT')
d = sk.modifiers.new('d', 'DECIMATE'); d.ratio = 3800/len(sk.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
sk.data.materials.clear(); sk.data.materials.append(M('bone'))
for p in sk.data.polygons: p.material_index = 0
vs = [v.co for v in sk.data.vertices]; c = Vector([(min(v[i] for v in vs)+max(v[i] for v in vs))/2 for i in range(3)]); ks = .50/(max(v.z for v in vs)-min(v.z for v in vs))
SK = Vector((wide+hd*.03, -.13, T2+.105)); R = Matrix.Rotation(math.radians(-14), 3, 'X') @ Matrix.Rotation(math.radians(hd*-12), 3, 'Z')   # looks at whoever stands in front
for v in sk.data.vertices: v.co = R @ ((v.co-c)*ks)+SK
sk.name = 'skull'; only(sk); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
isl = list(bpy.context.selected_objects); big = max(isl, key=lambda o: len(o.data.vertices)); zc = min(v.co.z for v in big.data.vertices)
for o in isl:
    zs = [v.co.z for v in o.data.vertices]
    if o is not big and sum(zs)/len(zs) < zc+.02:   # the jaw hangs open, but not off the face
        for v in o.data.vertices: v.co += R @ Vector((0, .022, .112))
D += isl; D.append(add('uv_sphere', 'fire', SK+R@Vector((0, .01, -.03)), (0, 0, 0), (.034, .04, .024), segments=8, ring_count=5, radius=1))
for s in (-1, 1):
    D.append(curl(SK+Vector((s*.085, .03, .17)), (Vector((s*1.0, .35, .35)), Vector((-s*.15, -.55, 1.))), .052, .040, 'horn', 11, 8, .85))
    D.append(curl(SK+Vector((s*.05, .0, .215)), (Vector((s*.5, .2, 1.)), Vector((s*.2, .9, .5))), .022, .020, 'horn', 7, 6))
    e = SK+R@Vector((s*.042, -.082, .122)); D.append(add('uv_sphere', 'fire', e, (0, 0, 0), (.014, .012, .013), segments=8, ring_count=5, radius=1)); globals()['E%d' % (s > 0)] = e
for x, y, h in ((wide+hd*.24, .19, .13), (wide+hd*.17, .27, .07), (wide+hd*.25, -.22, .09), (-hd*.62, .14, .12), (-hd*.70, .05, .06), (-hd*.66, -.13, .085)):   # candles, half drowned in their own wax
    D.append(add('cylinder', 'wax', (x, y, TOP+h/2-.01), (0, 0, 0), vertices=9, radius=.028, depth=h+.02)); D.append(add('uv_sphere', 'wax', (x, y, TOP+.003), (0, 0, 0), (.058, .052, .016), segments=9, ring_count=5, radius=1))
    for j in range(4): t = random.random()*6.28; D.append(curl((x+math.cos(t)*.026, y+math.sin(t)*.026, TOP+h-.002), (Vector((math.cos(t)*.5, math.sin(t)*.5, -.2)), Vector((0, 0, -1))), h*random.uniform(.05, .11), .0085, 'wax', 7, 4, .3))
    D.append(add('uv_sphere', 'fire', (x, y, TOP+h+.032), (0, 0, 0), (.0105, .0105, .030), segments=6, ring_count=5, radius=1))
# ---------- chains: a loop around each half, link by link, with a lock-spike on top
CH = []
for x0, lean in ((-.14, .10), (.42, -.10)):
    w = half(x0)+.045; path = [(-w, FOOT-.01), (-w, FOOT+.2), (-w-.005, SEAM), (-w+.035, TOP+.022), (-w*.62, TOP+.03), (-w*.60+.03, T2+.026), (0, T2+.03), (w*.60-.03, T2+.026), (w*.62, TOP+.03), (w-.035, TOP+.022), (w+.005, SEAM), (w, FOOT+.2), (w, FOOT-.01)]
    P = [Vector((x0+lean*(y/w), y, z)) for y, z in path]; seg = [(P[i+1]-P[i]).length for i in range(len(P)-1)]; tot = sum(seg); nl = int(tot/.050); parts = []
    for i in range(nl):
        t = (i+.5)/nl*tot; j = 0
        while t > seg[j]: t -= seg[j]; j += 1
        p = P[j].lerp(P[j+1], t/seg[j]); dr = (P[j+1]-P[j]).normalized(); q = dr.to_track_quat('X', 'Z') @ Matrix.Rotation(math.pi/2*(i % 2)+random.uniform(-.25, .25), 3, 'X').to_quaternion()
        bpy.ops.mesh.primitive_torus_add(major_segments=7, minor_segments=3, major_radius=.026, minor_radius=.0085); o = bpy.context.object
        for v in o.data.vertices: v.co = q @ Vector((v.co.x*1.42, v.co.y*.92, v.co.z))+p
        o.data.materials.append(M('iron')); parts.append(o)
    only(*parts); bpy.ops.object.join(); CH.append(bpy.context.object)
def join(lst, name):
    lst = [o for o in lst if o]; only(*lst); bpy.ops.object.join(); o = bpy.context.object; o.name = name
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38)); return o
body, lid = join(B, 'kit_body'), join(D, 'kit_lid'); chL, chR = join([CH[0]], 'kit_chainL'), join([CH[1]], 'kit_chainR'); ALL = (body, lid, chL, chR)
print('N tris', {o.name: sum(len(p.vertices)-2 for p in o.data.polygons) for o in ALL}, 'seam', SEAM, 'top', TOP, 'T2', T2, 'eyes', E0, E1, 'skull', SK)
only(*ALL); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0015, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
# chains barely need texels
# ---------- bake
sc.render.engine = 'CYCLES'; sc.cycles.samples = 6; sc.render.bake.margin = 4
def bake(kind, size, cs):
    im = bpy.data.images.new(kind, size, size, float_buffer=False); im.colorspace_settings.name = cs
    for d in MATS.values():
        nt = d['m'].node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n
        for l in list(d['em'].inputs[0].links): nt.links.remove(l)
        for l in list(d['out'].inputs[0].links): nt.links.remove(l)
        if kind == 'normal': nt.links.new(d['pr'].outputs[0], d['out'].inputs[0]); continue
        nt.links.new(d['em'].outputs[0], d['out'].inputs[0])
        if kind == 'orm':
            cb = nt.nodes.new('ShaderNodeCombineColor'); cb.inputs[0].default_value = 1; cb.inputs[1].default_value = .6; cb.inputs[2].default_value = 0
            if d['rough']: nt.links.new(d['rough'], cb.inputs[1])
            if d['metal']: nt.links.new(d['metal'], cb.inputs[2])
            nt.links.new(cb.outputs[0], d['em'].inputs[0])
        elif d[kind]: nt.links.new(d[kind], d['em'].inputs[0])
        else: d['em'].inputs[0].default_value = (0, 0, 0, 1)
    only(*ALL)
    if kind == 'normal': bpy.ops.object.bake(type='NORMAL')
    else: bpy.ops.object.bake(type='EMIT')
    return im
ims = {k: bake(k, s, c) for k, s, c in (('base', 1024, 'sRGB'), ('normal', 1024, 'Non-Color'), ('orm', 512, 'Non-Color'), ('emit', 1024, 'sRGB'))}
fm = bpy.data.materials.new('coffin'); fm.use_nodes = True; nt = fm.node_tree; ps = nt.nodes['Principled BSDF']
tx = {}
for k, im in ims.items(): im.pack(); n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; tx[k] = n
nt.links.new(tx['base'].outputs[0], ps.inputs['Base Color']); nt.links.new(tx['emit'].outputs[0], ps.inputs['Emission Color']); ps.inputs['Emission Strength'].default_value = 1
sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tx['orm'].outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], ps.inputs['Roughness']); nt.links.new(sp.outputs[2], ps.inputs['Metallic'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tx['normal'].outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], ps.inputs['Normal'])
for o in ALL: o.data.materials.clear(); o.data.materials.append(fm); [setattr(p, 'material_index', 0) for p in o.data.polygons]
hinge = Vector((0, W/2-.02, SEAM))
for v in lid.data.vertices: v.co -= hinge
lid.location = hinge
only(*ALL); bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_animations=False, use_selection=True)
