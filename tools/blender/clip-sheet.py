# Render a contact sheet of a GLB's clips: N frames per clip, one row per clip (Cycles CPU, tiny, for eyeballing).
#   <bpy python> tools/blender/clip-sheet.py -- <in.glb> <out.png> [clip,clip,...|*] [frames=4] [px=200]
import bpy, sys, os, math, mathutils
argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
want = argv[2] if len(argv) > 2 else '*'
NF = int(argv[3]) if len(argv) > 3 else 4
PX = int(argv[4]) if len(argv) > 4 else 200
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
arm = next(o for o in sc.objects if o.type == 'ARMATURE')
ad = arm.animation_data or arm.animation_data_create()
for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
acts = [a for a in bpy.data.actions]
if want != '*': acts = [a for n in want.split(',') for a in acts if a.name == n]
meshes = [o for o in sc.objects if o.type == 'MESH']
# camera framing from rest bbox
dg = bpy.context.evaluated_depsgraph_get()
mn = mathutils.Vector((1e9,) * 3); mx = -mn
for o in meshes:
    for c in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(c); mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
c = (mn + mx) / 2; r = (mx - mn).length / 2
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
d = mathutils.Vector((0.9, -1.4, 0.45)).normalized(); cam.location = c + d * r * 2.4
cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = r * 50
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 3; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 1
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.5, 0.55, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.8, 0.2, 0.6); sc.collection.objects.link(sun)
sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
tiles = []
tmp = os.path.splitext(out)[0] + '_tmp'
os.makedirs(tmp, exist_ok=True)
for ai, a in enumerate(acts):
    ad.action = a
    try:
        sl = [x for x in a.slots]
        if sl: ad.action_slot = sl[0]
    except Exception: pass
    f0, f1 = a.frame_range
    row = []
    for k in range(NF):
        f = f0 + (f1 - f0) * k / max(1, NF - 1)
        sc.frame_set(int(round(f)))
        p = os.path.join(tmp, f'{ai}_{k}.png'); sc.render.filepath = p
        bpy.ops.render.render(write_still=True); row.append(p)
    tiles.append((a.name, row))
# compose with bpy images (no PIL in bpy python)
W, H = PX * NF, PX * len(tiles)
outim = bpy.data.images.new('sheet', W, H)
px = [0.0] * (W * H * 4)
for ri, (name, row) in enumerate(tiles):
    for k, p in enumerate(row):
        im = bpy.data.images.load(p); s = list(im.pixels)
        for y in range(PX):
            dy = (H - (ri + 1) * PX + y) * W * 4 + k * PX * 4
            px[dy:dy + PX * 4] = s[y * PX * 4:(y + 1) * PX * 4]
outim.pixels = px; outim.filepath_raw = out; outim.file_format = 'PNG'; outim.save()
print('SHEET', out, [t[0] for t in tiles])
