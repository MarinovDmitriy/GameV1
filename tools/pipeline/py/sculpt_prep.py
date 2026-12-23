# Load a sculpt, join it, normalise it (height 1, feet on z=0, facing -Y after a turn by <yaw> degrees) and thin it out.
#   [ONLY=mesh regex] [BONES=scale of the armature against the mesh] python sculpt_prep.py <file> <out prefix> <triangles> <yaw>
import bpy, sys, mathutils, math, os, re, json
src, out, tgt, yaw = sys.argv[-4:]; tgt = int(tgt); yaw = float(yaw); ONLY = os.environ.get('ONLY'); BS = float(os.environ.get('BONES', 1)); M4 = mathutils.Matrix; OFF = mathutils.Vector([float(x) for x in os.environ.get('OFF', '0,0,0').split(',')])   # OFF: shift of its joints, in final units
bpy.ops.wm.read_factory_settings(use_empty=True); e = src.lower().rsplit('.', 1)[1]
{'fbx': lambda: bpy.ops.import_scene.fbx(filepath=src), 'obj': lambda: bpy.ops.wm.obj_import(filepath=src), 'usdc': lambda: bpy.ops.wm.usd_import(filepath=src), 'glb': lambda: bpy.ops.import_scene.gltf(filepath=src)}[e]()
sc = bpy.context.scene; ms = [o for o in sc.objects if o.type == 'MESH' and (not ONLY or re.search(ONLY, o.name))]; bones = {}
for a in sc.objects:
    if a.type == 'ARMATURE':
        for b in a.data.bones: bones[b.name.split(':')[-1]] = [list(a.matrix_world @ b.head_local * BS), list(a.matrix_world @ b.tail_local * BS), b.parent.name.split(':')[-1] if b.parent else '']
for o in ms:
    M = o.matrix_world.copy(); o.modifiers.clear(); o.parent = None; o.data = o.data.copy(); o.data.transform(M); o.matrix_world = M4()
    if M.determinant() < 0: o.data.flip_normals()
    for u in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(u)
    if o.data.uv_layers: o.data.uv_layers[0].name = 'UVMap'
    for g in o.vertex_groups: g.name = g.name.split(':')[-1]
for o in list(sc.objects):
    if o not in ms: bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active; o.name = 'body'; o.animation_data_clear()
R = M4.Rotation(math.radians(yaw), 4, 'Z'); o.data.transform(R)
P = [v.co for v in o.data.vertices]; lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]; H = hi[2] - lo[2]
N = M4.Diagonal((1 / H, 1 / H, 1 / H, 1)) @ M4.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])); o.data.transform(N)
o['bones'] = json.dumps({k: [[round(x, 4) for x in N @ R @ mathutils.Vector(p) + OFF] for p in v[:2]] + [v[2]] for k, v in bones.items()})
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
n = sum(len(p.vertices) - 2 for p in o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tgt / n); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
print('TRIS', n, sum(len(p.vertices) - 2 for p in o.data.polygons), 'half width, depth', [round((hi[i] - lo[i]) / 2 / H, 3) for i in range(2)], 'mats', [s.name for s in o.material_slots])
bpy.ops.wm.save_as_mainfile(filepath=out + '.blend')
