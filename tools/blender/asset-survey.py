import bpy, sys, os, json, math, mathutils, traceback
src, out_png, out_json = sys.argv[sys.argv.index('--')+1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
ext = os.path.splitext(src)[1].lower()
info = {'file': src}
try:
    if ext == '.fbx': bpy.ops.import_scene.fbx(filepath=src)
    elif ext == '.obj': bpy.ops.wm.obj_import(filepath=src)
    elif ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=src)
    elif ext in ('.usdz', '.usd', '.usdc', '.usda'): bpy.ops.wm.usd_import(filepath=src)
    elif ext == '.blend':
        with bpy.data.libraries.load(src) as (a, b): b.objects = a.objects
        for o in b.objects:
            if o: bpy.context.scene.collection.objects.link(o)
    elif ext == '.stl': bpy.ops.wm.stl_import(filepath=src)
except Exception as e:
    info['error'] = str(e)[:200]
sc = bpy.context.scene
# --- texture fixup: find pack root (dir containing textures/), remap missing images, hook basecolor
root = os.path.dirname(os.path.abspath(src))
for _ in range(5):
    if os.path.isdir(os.path.join(root, 'textures')): break
    root = os.path.dirname(root)
alltex = {}
for dp, dn, fn in os.walk(root):
    for f in fn:
        if f.lower().endswith(('.png', '.jpg', '.jpeg', '.tga', '.webp')): alltex.setdefault(f.lower(), os.path.join(dp, f))
for im in bpy.data.images:
    if im.source == 'FILE' and not os.path.exists(bpy.path.abspath(im.filepath)):
        b = os.path.basename(im.filepath.replace('\\', '/')).lower()
        if b in alltex: im.filepath = alltex[b]; im.reload()
BC = ('basecolor', 'base_color', 'albedo', 'diffuse', '_dif', 'diff', 'color', 'col.', '_d.', 'basecolour')
bcs = [p for k, p in alltex.items() if any(t in k for t in BC) and 'normal' not in k and 'emiss' not in k]
hooked = 0
for m in bpy.data.materials:
    if not m.use_nodes: continue
    pb = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not pb or pb.inputs['Base Color'].is_linked or not bcs: continue
    mn_ = m.name.lower().split('.')[0]
    cand = [p for p in bcs if mn_ and mn_ in os.path.basename(p).lower()] or (bcs if len(bcs) == 1 else [])
    if not cand: cand = bcs[:1]
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(cand[0], check_existing=True)
    m.node_tree.links.new(t.outputs[0], pb.inputs['Base Color']); hooked += 1
info['hooked'] = hooked
dg =bpy.context.evaluated_depsgraph_get()
tris = 0; meshes = 0; bones = 0; mn = mathutils.Vector((1e9,)*3); mx = -mn
for o in sc.objects:
    if o.type == 'ARMATURE': bones += len(o.data.bones)
    if o.type != 'MESH': continue
    meshes += 1
    me = o.evaluated_get(dg).to_mesh()
    tris += sum(len(p.vertices) - 2 for p in me.polygons)
    for v in me.vertices:
        w = o.matrix_world @ v.co; mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    o.evaluated_get(dg).to_mesh_clear()
info.update(tris=tris, meshes=meshes, bones=bones, actions=len(bpy.data.actions),
            images=len([i for i in bpy.data.images if i.size[0] > 0]), dims=[round(x, 3) for x in (mx - mn)] if meshes else None)
if meshes:
    c = (mn + mx) / 2; r = max((mx - mn).length / 2, 1e-4)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam)
    cam.data.lens = 50
    d = mathutils.Vector((1.0, -1.3, 0.7)).normalized()
    if (mx - mn).z < (mx - mn).y * 0.5 and (mx - mn).z < (mx - mn).x * 0.5:  # flat-ish in Z, maybe Y-up long object
        pass
    cam.location = c + d * r * 2.6
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.clip_end = r * 20; cam.data.clip_start = r * 0.01
    sc.camera = cam
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.55, 0.6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.8, 0.2, 0.6); sc.collection.objects.link(sun)
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    sc.render.resolution_x = sc.render.resolution_y = 320
    sc.render.film_transparent = False
    sc.render.filepath = out_png
    try: bpy.ops.render.render(write_still=True)
    except Exception as e: info['render_error'] = str(e)[:200]
json.dump(info, open(out_json, 'w'))
