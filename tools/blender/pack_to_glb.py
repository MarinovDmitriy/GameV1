# Assemble one rigged character + a folder of per-clip FBX files (Maya/HumanIK style packs: "Name@clip.fbx",
# every file carrying the same skeleton) into a single full-resolution GLB with every clip as an NLA track.
# Feed the result to build_glb_mob.py for decimation / texture downsizing / LOD.
#   <bpy python> tools/blender/pack_to_glb.py -- <base.fbx> <out.glb> <clip=file.fbx,...> [mat=albedo|normal|rough,metal;...] [drop_mesh_substr,...] [action_substr]
# - clip FBX files may also be the base file itself (clip=@ActionName takes an action already in the base file)
# - material rules: "MatSubstr=path/to/albedo.png|path/to/normal.png|0.7,0" (normal / rough,metal optional; '-' skips)
#   textures are resized to 2048 max here (the mob build downsizes further)
# - action_substr: when an FBX holds several actions (HumanIK control rigs), take the armature's own action,
#   falling back to the first action whose name contains this substring
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
clips = [c.split('=', 1) for c in argv[2].split(',') if c]
rules = [r.split('=', 1) for r in (argv[3].split(';') if len(argv) > 3 and argv[3] else [])]
drop = [d for d in (argv[4].split(',') if len(argv) > 4 else []) if d]
act_sub = argv[5] if len(argv) > 5 else 'Reference'

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH' and any(d in o.name for d in drop): bpy.data.objects.remove(o, do_unlink=True)
    elif o.type not in ('MESH', 'ARMATURE'): bpy.data.objects.remove(o, do_unlink=True)
base_acts = {a.name: a for a in bpy.data.actions}

# realign: some Maya exports carry meshes in a different space than the joints (scaled ×0.01, rotated): rest pose
# looks fine but every posed bone swings the skin around a pivot metres away. Fit a similarity transform (Umeyama)
# from the weighted-vertex centroid of each bone's group to that bone's midpoint, and move the meshes onto the skeleton.
REALIGN = len(argv) > 6 and argv[6] == '1'
if REALIGN:
    import mathutils, numpy as np
    mats = {b.name: arm.matrix_world @ ((b.head_local + b.tail_local) / 2) for b in arm.data.bones}
    P, Q, Wt = [], [], []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH': continue
        acc = {}
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            for g in v.groups:
                if g.weight < 0.5: continue
                n = o.vertex_groups[g.group].name
                a = acc.setdefault(n, [mathutils.Vector(), 0.0]); a[0] += w * g.weight; a[1] += g.weight
        for n, (s, k) in acc.items():
            if n in mats and k > 0: P.append(s / k); Q.append(mats[n]); Wt.append(k)
    P = np.array([list(p) for p in P]); Q = np.array([list(q) for q in Q]); Wt = np.array(Wt)[:, None]
    mp = (P * Wt).sum(0) / Wt.sum(); mq = (Q * Wt).sum(0) / Wt.sum()
    X = P - mp; Y = Q - mq
    C = (Y * Wt).T @ X / Wt.sum()
    U, D, Vt = np.linalg.svd(C); S = np.eye(3)
    if np.linalg.det(U) * np.linalg.det(Vt) < 0: S[2, 2] = -1
    R = U @ S @ Vt; var = ((X ** 2) * Wt).sum() / Wt.sum(); sc = np.trace(np.diag(D) @ S) / var; t = mq - sc * R @ mp
    T = mathutils.Matrix.Translation(mathutils.Vector(t)) @ mathutils.Matrix([list(r) + [0] for r in (sc * R)] + [[0, 0, 0, 1]])
    T = mathutils.Matrix(((T[0][0], T[0][1], T[0][2], t[0]), (T[1][0], T[1][1], T[1][2], t[1]), (T[2][0], T[2][1], T[2][2], t[2]), (0, 0, 0, 1)))
    err = np.sqrt((((sc * (R @ P.T)).T + t - Q) ** 2).sum(1).mean())
    print('REALIGN pairs', len(P), 'scale', round(sc, 3), 'rms', round(float(err), 3), 'bones span', np.round(Q.max(0) - Q.min(0), 2))
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            mw = T @ o.matrix_world; o.matrix_world = mw

def arm_action(new):
    a = next((o for o in new if o.type == 'ARMATURE'), None)
    if a and a.animation_data and a.animation_data.action: return a.animation_data.action, a.animation_data.action_slot
    for act in bpy.data.actions:
        if act_sub in act.name and act.users: return act, None
    return None, None

ad = arm.animation_data or arm.animation_data_create()
for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
keep_acts = set()
for name, f in clips:
    if f.startswith('@'):
        act = next((a for n, a in base_acts.items() if f[1:] in n), None); slot = None
        if act is None: print('MISSING_CLIP', name, f); continue
        if act.users and act in keep_acts:   # same action reused under another name → copy
            act = act.copy()
        try: slot = act.slots[0]
        except Exception: pass
    else:
        before = set(bpy.data.objects); acts0 = set(bpy.data.actions)
        bpy.ops.import_scene.fbx(filepath=f)
        new = [o for o in bpy.data.objects if o not in before]
        act, slot = arm_action(new)
        if act is None: print('MISSING_CLIP', name, f); continue
        act.use_fake_user = True
        for o in new: bpy.data.objects.remove(o, do_unlink=True)
        for a in set(bpy.data.actions) - acts0:
            if a is not act: bpy.data.actions.remove(a)
    act.name = name; act.use_fake_user = True; keep_acts.add(act)
    tr = ad.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, int(act.frame_range[0]), act)
    if slot is not None:
        try: st.action_slot = slot
        except Exception as e: print('SLOT_FAIL', name, e)
    print('CLIP', name, os.path.basename(f), 'frames', tuple(round(x, 1) for x in act.frame_range))
ad.action = None
for a in list(bpy.data.actions):
    if a not in keep_acts: bpy.data.actions.remove(a)

def img(path):
    im = bpy.data.images.load(path, check_existing=True)
    if max(im.size) > 2048: im.scale(2048, 2048)
    return im

done = set()
for sub, spec in rules:
    parts = spec.split('|')
    for m in bpy.data.materials:
        if sub not in m.name or m.name in done: continue
        done.add(m.name)
        m.use_nodes = True; nt = m.node_tree
        for n in list(nt.nodes): nt.nodes.remove(n)
        bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled'); outn = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(bsdf.outputs[0], outn.inputs[0])
        if parts[0] and parts[0] != '-':
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(parts[0]); nt.links.new(t.outputs[0], bsdf.inputs['Base Color'])
        if len(parts) > 1 and parts[1] and parts[1] != '-':
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(parts[1]); t.image.colorspace_settings.name = 'Non-Color'
            nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bsdf.inputs['Normal'])
        r, mt = (0.75, 0.0)
        if len(parts) > 2 and parts[2]: r, mt = (float(x) for x in parts[2].split(','))
        bsdf.inputs['Roughness'].default_value = r; bsdf.inputs['Metallic'].default_value = mt
        print('MAT', m.name, '<-', [os.path.basename(p) for p in parts[:2]])

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_materials='EXPORT', export_image_format='WEBP',
                          export_image_quality=90, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_step=1,
                          export_def_bones=False, export_optimize_animation_size=True, export_anim_single_armature=True, export_yup=True,
                          export_apply=False, export_skins=True, export_anim_slide_to_zero=True, export_influence_nb=4, export_all_influences=False)
print('PACK_BUILD', os.path.basename(out), 'meshes', len([o for o in bpy.context.scene.objects if o.type == 'MESH']), 'clips', len(keep_acts), 'bones', len(arm.data.bones))
