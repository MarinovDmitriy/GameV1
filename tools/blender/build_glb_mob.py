# Build a game-ready skinned mob GLB from a rigged glTF character that already carries its clips (e.g. Bento packs).
#   <bpy python> tools/blender/build_glb_mob.py -- <in.glb> <out.glb> <target_tris> <keep_mesh,...> <clip=action,...> [tex_main=1024] [tex_small=512] [main_mat_substr=Body]
# - keeps the listed meshes, drops shape keys, decimates every part by one shared ratio, joins them into one
#   multi-material mesh (one glTF mesh, one primitive per material)
# - keeps only the listed actions, renamed to the game's clip names, as NLA tracks
# - downsizes embedded textures (the main material to tex_main, the rest to tex_small) and exports them as WebP
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
src, out, target = argv[0], argv[1], int(argv[2])
keep = [k for k in argv[3].split(',') if k]
clips = [c.split('=') for c in argv[4].split(',') if c]
# optional trim: name=action@a-b (fractions of the action's frame range) drops idle padding from long pack clips
TRIM = {}
for c in clips:
    if '@' in c[1]:
        c[1], r = c[1].split('@'); a, b = r.split('-'); TRIM[c[0]] = (float(a), float(b))
tex_main = int(argv[5]) if len(argv) > 5 else 1024
tex_small = int(argv[6]) if len(argv) > 6 else 512
main_sub = argv[7] if len(argv) > 7 else 'Body'
UNSUB = int(argv[8]) if len(argv) > 8 else 0
LOD = int(argv[9]) if len(argv) > 9 else 0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH' and (('*' not in keep and o.name not in keep) or not any(m.type == 'ARMATURE' for m in o.modifiers)):
        bpy.data.objects.remove(o, do_unlink=True)   # unskinned leftovers (glTF bone-shape Icospheres) never ship
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
tris0 = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
ratio = min(1.0, target / tris0)
for o in meshes:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if o.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=False)
    # glTF import splits vertices at every normal/UV seam; weld them (UVs live on loops, so seams survive) or collapse shreds the mesh
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode='OBJECT')
    if ratio < 1.0:
        # dense sculpt-subdivided parts: merge tris back to quads and un-subdivide first (clean, keeps UVs), then collapse the rest
        t0 = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if t0 > 20000 and UNSUB > 0:
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.tris_convert_to_quads(face_threshold=0.698, shape_threshold=0.698, uvs=True, seam=True, sharp=True, materials=True)
            bpy.ops.object.mode_set(mode='OBJECT')
            u = o.modifiers.new('unsub', 'DECIMATE'); u.decimate_type = 'UNSUBDIV'; u.iterations = UNSUB
            o.modifiers.move(o.modifiers.find('unsub'), 0); bpy.ops.object.modifier_apply(modifier='unsub')
        t1 = sum(len(p.vertices) - 2 for p in o.data.polygons)
        r = min(1.0, t0 * ratio / max(1, t1))
        print('PART', o.name, t0, '->unsub', t1, 'ratio', round(r, 3))
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = r; m.use_collapse_triangulate = True
        o.modifiers.move(o.modifiers.find('dec'), 0)
        bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
body = bpy.context.view_layer.objects.active; body.name = 'body'
# drop unused material slots
bpy.ops.object.material_slot_remove_unused()
tris1 = sum(len(p.vertices) - 2 for p in body.data.polygons)

# clips
ad = arm.animation_data or arm.animation_data_create()
for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
ad.action = None
want = {}
for name, act_name in clips:
    act = bpy.data.actions.get(act_name)
    if act is None: print('MISSING_CLIP', act_name); continue
    want[act_name] = name
for a in list(bpy.data.actions):
    if a.name not in want: bpy.data.actions.remove(a)
for name, act_name in clips:
    act = bpy.data.actions.get(act_name)
    if act is None: continue
    act.name = name; act.use_fake_user = True
    if name in TRIM:
        f0, f1 = act.frame_range; a, b = TRIM[name]
        act.use_frame_range = True; act.frame_start = f0 + (f1 - f0) * a; act.frame_end = f0 + (f1 - f0) * b
    tr = ad.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, int(act.frame_range[0]), act)
    try:
        sl = [x for x in act.slots if x.identifier == 'OB' + arm.name] or list(act.slots)
        if sl: st.action_slot = sl[0]
    except Exception: pass
    print('CLIP', name, act_name, 'frames', tuple(round(x, 1) for x in act.frame_range))

# textures
used = set()
for slot in body.material_slots:
    m = slot.material
    if not (m and m.use_nodes): continue
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image: used.add((n.image, main_sub in m.name))
done = set()
for im, main in sorted(used, key=lambda t: not t[1]):
    if im.name in done: continue
    done.add(im.name)
    s = tex_main if main else tex_small
    if im.size[0] > s:
        im.scale(s, s); im.pack()
    print('TEX', im.name, tuple(im.size))

bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); body.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_materials='EXPORT', export_image_format='WEBP',
                          export_image_quality=82,
                          export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_step=1,
                          export_def_bones=True, export_optimize_animation_size=True, export_anim_single_armature=True,
                          export_yup=True, export_apply=False, export_skins=True, export_anim_slide_to_zero=True, export_influence_nb=4,
                          export_all_influences=False)
print('MOB_BUILD', os.path.basename(out), 'tris', tris0, '->', tris1, 'mats', len(body.material_slots), 'clips', len(want), 'bones', len(arm.data.bones))

# far LOD: same rig + material names, far fewer triangles, no clips, no images (the game reuses the main materials by name)
if LOD:
    t = sum(len(p.vertices) - 2 for p in body.data.polygons)
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
    m = body.modifiers.new('lod', 'DECIMATE'); m.ratio = min(1.0, LOD / t); m.use_collapse_triangulate = True
    body.modifiers.move(body.modifiers.find('lod'), 0); bpy.ops.object.modifier_apply(modifier='lod')
    for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
    arm.select_set(True)
    lod_out = out.replace('.glb', '_lod.glb')
    bpy.ops.export_scene.gltf(filepath=lod_out, export_format='GLB', use_selection=True, export_materials='EXPORT', export_image_format='NONE',
                              export_animations=False, export_def_bones=True, export_yup=True, export_apply=False, export_skins=True,
                              export_influence_nb=4, export_all_influences=False)
    print('LOD_BUILD', os.path.basename(lod_out), 'tris', sum(len(p.vertices) - 2 for p in body.data.polygons))
