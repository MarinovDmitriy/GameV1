# Build a game-ready skinned mob GLB from a UE-skeleton character + Paragon (Manny) animation FBXs.
#   <bpy python> tools/blender/build_mob.py -- <character.fbx> <clips_dir> <out.glb> <target_tris> <keep_mesh,...> <clip=File,...>
# - keeps only the listed meshes (joined into one), decimates to ~target_tris (skin weights survive the collapse),
#   drops bones that carry no weights and no children with weights (fingers/twists the horde never needs stay if weighted)
# - imports every clip FBX, moves its action onto the character armature as an NLA track named after the clip
# - exports GLB: mesh + skin + one glTF animation per clip (sampled), no materials/textures (the game builds them)
# Paragon and the mutant share the UE5 Manny bone names and rest frames, so actions transfer by bone name directly.
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
src, clip_dir, out, target = argv[0], argv[1], argv[2], int(argv[3])
keep = set(argv[4].split(','))
clips = [c.split('=') for c in argv[5].split(',')]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in meshes:
    if o.name.split('.')[0] not in keep: bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = 'body'
tris0 = sum(len(p.vertices) - 2 for p in body.data.polygons)
if target < tris0:
    m = body.modifiers.new('dec', 'DECIMATE'); m.ratio = target / tris0; m.use_collapse_triangulate = True
    # keep the armature modifier last so decimation happens in rest pose
    body.modifiers.move(body.modifiers.find('dec'), 0)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier='dec')
tris1 = sum(len(p.vertices) - 2 for p in body.data.polygons)
# one material slot is enough (the game assigns its own)
body.data.materials.clear()

# clips → NLA tracks on the character armature
if not arm.animation_data: arm.animation_data_create()
start = 1
for name, file in clips:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=os.path.join(clip_dir, file + '.FBX'))
    new = [o for o in bpy.data.objects if o not in before]
    src_arm = next(o for o in new if o.type == 'ARMATURE')
    act = src_arm.animation_data.action
    act.name = name; act.use_fake_user = True
    # report root-motion drift (root/pelvis translation) so in-place problems show up at build time
    drift = []
    for fc in getattr(act, 'fcurves', []) or []:
        if fc.data_path.endswith('"].location') and ('"root"' in fc.data_path or '"pelvis"' in fc.data_path) and fc.array_index in (0, 1):
            ks = [k.co[1] for k in fc.keyframe_points]
            if ks: drift.append(round(max(ks) - min(ks), 1))
    print('CLIP', name, file, 'frames', act.frame_range[:], 'drift', drift)
    slot = src_arm.animation_data.action_slot
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, int(act.frame_range[0]), act)
    try: st.action_slot = slot
    except Exception: pass
    tr.mute = False
arm.animation_data.action = None

bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); body.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_materials='NONE',
                          export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_step=1,
                          export_def_bones=True, export_optimize_animation_size=True, export_anim_single_armature=True,
                          export_yup=True, export_apply=False, export_skins=True, export_anim_slide_to_zero=True, export_influence_nb=4,
                          export_all_influences=False)
print('MOB_BUILD', os.path.basename(out), 'tris', tris0, '->', tris1, 'clips', len(clips), 'bones', len(arm.data.bones))
