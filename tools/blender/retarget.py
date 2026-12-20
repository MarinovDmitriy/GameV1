# Retarget clips from any humanoid rig onto a target rig (different skeleton, names, proportions, rest pose).
#   <bpy python> tools/blender/retarget.py -- <target.glb|fbx> <out.glb> <name=src_file[#action_substr],...> [keep_existing=1] [map=tgt:src;...]
# Bones are matched through a canonical humanoid map (UE4/UE5 Manny, Mixamo/HumanIK "Character1_LeftArm",
# 3ds Max Biped "Bip001 L UpperArm", Bento, generic "Arm_L"), spine chains proportionally. Per frame, each mapped
# target bone takes the source bone's WORLD rotation change from rest, after its rest direction is aligned to the
# source bone's rest direction — so differing rest poses (A vs T) and bone rolls don't bend limbs. Hips also take
# the source hip translation scaled by leg length. Facing is aligned from the rigs' own left/right/up axes.
import bpy, sys, os, re, math, mathutils
from mathutils import Matrix, Vector, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
tgt_path, out = argv[0], argv[1]
clips = [c.split('=', 1) for c in argv[2].split(',') if c]
KEEP = (argv[3] != '0') if len(argv) > 3 else True
FLAP = argv[5] if len(argv) > 5 else ''
FACE = argv[6] if len(argv) > 6 else ''
# OWN = 'action:canon,canon' — these bones and all their descendants keep the target's own action (looped), e.g.
# walk:clavicle,upperarm keeps a staff-holding arm swing while legs/spine come from the source clip
OWN = argv[7] if len(argv) > 7 else ''
MANUAL = dict(kv.split(':') for kv in argv[4].split(';') if kv) if len(argv) > 4 and argv[4] else {}

def imp(path):
    before = set(bpy.data.objects)
    if path.lower().endswith(('.glb', '.gltf')): bpy.ops.import_scene.gltf(filepath=path)
    else: bpy.ops.import_scene.fbx(filepath=path)
    return [o for o in bpy.data.objects if o not in before]

FING = ('thumb', 'index', 'middle', 'ring', 'pinky', 'finger', 'metacarpal')
def canon(name):
    n = name.lower()
    n = re.sub(r'^(mixamorig[0-9]*:|character[0-9]*_|necromancer_|ork_|bip0*1[ _-]?|def[-_]|b_|sk_)', '', n)
    n = n.replace('-', '_').replace(' ', '_').replace('.', '_')
    toks = [t for t in re.split(r'_+', n) if t]
    side = None
    if n.startswith('left') or 'left' in toks: side = 'l'
    elif n.startswith('right') or 'right' in toks: side = 'r'
    elif 'l' in toks: side = 'l'
    elif 'r' in toks: side = 'r'
    if any(x in n for x in ('twist', 'ik_', '_ik', 'end', 'roll', 'point', 'xtra', 'nub', 'prop', 'weapon', 'deltoid', 'fx_', 'hair', 'wing', 'tail', 'jaw', 'eye', 'lid', 'brow', 'tongue', 'kilt', 'fauld', 'pauldron', 'chain', 'cloth', 'toga', 'rope')):
        return None
    if any(f in n for f in FING): return None
    if n.startswith('left') or n.startswith('right'): n = n[4:] if n.startswith('left') else n[5:]
    core = '_'.join(t for t in re.split(r'_+', n) if t not in ('l', 'r', 'left', 'right'))
    def S(k): return (k + '.' + side) if side else None
    if core in ('pelvis', 'hips', 'hip'): return 'hips'
    if re.fullmatch(r'(spine|chest|upperchest)[0-9_]*', core): return 'spine'
    if re.fullmatch(r'neck[0-9_]*', core): return 'neck'
    if core in ('head',): return 'head'
    if core in ('clavicle', 'shoulder', 'collar'): return S('clavicle')
    if core in ('upperarm', 'arm', 'upper_arm', 'armup'): return S('upperarm')
    if core in ('forearm', 'lowerarm', 'fore_arm', 'lower_arm', 'armlow', 'elbow'): return S('forearm')
    if core in ('hand', 'wrist'): return S('hand')
    if core in ('thigh', 'upleg', 'up_leg', 'legup', 'upperleg', 'upper_leg'): return S('thigh')
    if core in ('calf', 'leg', 'lowerleg', 'lower_leg', 'leglow', 'shin', 'knee'): return S('calf')
    if core in ('foot', 'ankle'): return S('foot')
    if core in ('toe', 'toebase', 'toe_base', 'ball', 'toes', 'toe0'): return S('toe')
    return None

def rig_map(arm):
    m = {}; spines = []
    for b in arm.data.bones:   # hierarchy order (parents first)
        if b.name in MANUAL.values() or b.name in MANUAL: pass
        c = canon(b.name)
        if c is None: continue
        if c == 'spine': spines.append(b.name); continue
        if c == 'neck' and 'neck' in m: continue
        if c not in m: m[c] = b.name
    return m, spines

def world_rest(arm, n): return arm.matrix_world @ arm.data.bones[n].matrix_local
PAIRS = (('thigh.r', 'thigh.l'), ('clavicle.r', 'clavicle.l'), ('upperarm.r', 'upperarm.l'))
def facing(arm, m, other=None):
    W = lambda n: world_rest(arm, n).translation
    right = Vector((1, 0, 0))
    for a, b in PAIRS:
        if a in m and b in m and (other is None or (a in other and b in other)): right = W(m[a]) - W(m[b]); break
    right.z = 0; right.normalize()
    fwd = Vector((0, 0, 1)).cross(right)   # right-handed, z up
    return fwd

# ---------- target
bpy.ops.wm.read_factory_settings(use_empty=True)
FPS = 30
bpy.context.scene.render.fps = FPS; bpy.context.scene.render.fps_base = 1
tobjs = imp(tgt_path)
bpy.context.scene.render.fps = FPS; bpy.context.scene.render.fps_base = 1
T = next(o for o in tobjs if o.type == 'ARMATURE')
tmap, tsp = rig_map(T)
for k, v in MANUAL.items(): tmap[k] = v
print('TARGET_MAP', {k: v for k, v in tmap.items()}, 'spine', tsp)
tad = T.animation_data or T.animation_data_create()
existing = [tr for tr in tad.nla_tracks]
if not KEEP:
    for tr in existing: tad.nla_tracks.remove(tr)
tad.action = None
for pb in T.pose.bones: pb.rotation_mode = 'QUATERNION'
order = [b.name for b in T.data.bones]
Trest = {n: T.data.bones[n].matrix_local.copy() for n in order}   # armature space
Tpar = {n: (T.data.bones[n].parent.name if T.data.bones[n].parent else None) for n in order}
TW = T.matrix_world.copy(); TWi = TW.inverted()

def leg_len(arm, m):
    try: return (world_rest(arm, m['thigh.l']).translation - world_rest(arm, m['foot.l']).translation).length
    except KeyError: return None

for name, spec in clips:
    path, asub = (spec.split('#', 1) + [''])[:2]
    sobjs = imp(path)
    src_fps = bpy.context.scene.render.fps / bpy.context.scene.render.fps_base   # FBX import switches the scene to the file's rate
    bpy.context.scene.render.fps = FPS; bpy.context.scene.render.fps_base = 1
    S = next(o for o in sobjs if o.type == 'ARMATURE')
    act = None
    if S.animation_data and S.animation_data.action and (not asub or asub in S.animation_data.action.name): act = S.animation_data.action
    if act is None:
        act = next((a for a in bpy.data.actions if asub and asub in a.name), None)
        if act is None: print('MISSING', name, spec); [bpy.data.objects.remove(o, do_unlink=True) for o in sobjs]; continue
        S.animation_data_create(); S.animation_data.action = act
        try: S.animation_data.action_slot = act.slots[0]
        except Exception: pass
    smap, ssp = rig_map(S)
    # pair canonical bones
    pairs = {}
    for k, tn in tmap.items():
        if k in smap: pairs[tn] = smap[k]
    if tsp and ssp:
        for i, tn in enumerate(tsp):
            j = round(i * (len(ssp) - 1) / max(1, len(tsp) - 1)); pairs[tn] = ssp[j]
    # facing alignment (rotation about world Z taking source forward onto target forward)
    fs = facing(S, smap, tmap)
    # game GLBs face +Z (three.js) = -Y in Blender; bind poses of some rigs are asymmetric idles, so trust the convention
    ft = Vector((0, -1, 0)) if (tgt_path.lower().endswith('.glb') and FACE != 'bones') else facing(T, tmap, smap)
    yaw = math.atan2(ft.y, ft.x) - math.atan2(fs.y, fs.x)
    Y = Quaternion((0, 0, 1), yaw); Ym = Y.to_matrix().to_4x4()
    # per-bone rest alignment: target rest dir → source rest dir (both in aligned world)
    A = {}
    CHILD = {'clavicle': 'upperarm', 'upperarm': 'forearm', 'forearm': 'hand', 'thigh': 'calf', 'calf': 'foot', 'foot': 'toe'}
    inv_t = {v: k for k, v in tmap.items()}
    def hpos(arm, n): return (arm.matrix_world @ arm.data.bones[n].matrix_local).translation
    for tn, sn in pairs.items():
        A[tn] = Quaternion()
        c = inv_t.get(tn)
        if not c or '.' not in c: continue   # torso / head: world delta only, no direction alignment
        kind, side = c.split('.')
        ch = CHILD.get(kind)
        if not ch or (ch + '.' + side) not in tmap or (ch + '.' + side) not in smap: continue
        dt = hpos(T, tmap[ch + '.' + side]) - hpos(T, tn)
        ds = Y @ (hpos(S, smap[ch + '.' + side]) - hpos(S, sn))
        if dt.length > 1e-6 and ds.length > 1e-6: A[tn] = dt.normalized().rotation_difference(ds.normalized())
    hips_t, hips_s = tmap.get('hips'), smap.get('hips')
    lt, ls = leg_len(T, tmap), leg_len(S, smap)
    k_len = (lt / ls) if (lt and ls) else 1.0
    srest_q = {sn: (S.matrix_world @ S.data.bones[sn].matrix_local).to_quaternion() for sn in set(pairs.values())}
    s_hip_rest = (S.matrix_world @ S.data.bones[hips_s].matrix_local).translation.copy() if hips_s else None
    own_basis = {}
    if OWN:
        oa_name, ocan = OWN.split(':'); oa = bpy.data.actions.get(oa_name)
        roots = {tmap[c + s_] for c in ocan.split(',') for s_ in ('.l', '.r') if (c + s_) in tmap}
        own_set = set()
        for n in order:
            b = T.data.bones[n]
            if n in roots or (b.parent and b.parent.name in own_set): own_set.add(n)
        if oa:
            tad.action = oa
            try: tad.action_slot = oa.slots[0]
            except Exception: pass
            of0, of1 = int(oa.frame_range[0]), int(oa.frame_range[1])
            frames = []
            for f in range(of0, of1 + 1):
                bpy.context.scene.frame_set(f); frames.append({n: T.pose.bones[n].matrix_basis.copy() for n in own_set})
            own_basis = {'frames': frames}
            tad.action = None
            for n in own_set: pairs.pop(n, None)
            print('OWN', oa_name, len(own_set), 'bones', len(frames), 'frames')
    new = bpy.data.actions.new(name); new.use_fake_user = True
    tad.action = new
    f0s, f1s = act.frame_range[0], act.frame_range[1]
    nf = int(round((f1s - f0s) / src_fps * FPS)) + 1
    f0, f1 = 1, nf
    sc = bpy.context.scene
    for f in range(f0, f1 + 1):
        sf = f0s + (f - f0) / FPS * src_fps
        sc.frame_set(int(sf), subframe=sf - int(sf))
        PA = {}   # target pose, armature space
        for n in order:
            p = Tpar[n]
            base = (PA[p] @ Trest[p].inverted() @ Trest[n]) if p else Trest[n].copy()
            if n in pairs:
                sn = pairs[n]
                sq = (S.matrix_world @ S.pose.bones[sn].matrix).to_quaternion()
                D = Y @ (sq @ srest_q[sn].inverted()) @ Y.inverted()
                qw = D @ A[n] @ (TW.to_quaternion() @ Trest[n].to_quaternion())
                qa = TW.to_quaternion().inverted() @ qw
                loc = base.translation.copy()
                if n == hips_t and s_hip_rest is not None:
                    dw = (S.matrix_world @ S.pose.bones[hips_s].matrix).translation - s_hip_rest
                    dw = Y @ dw * k_len
                    loc = (TWi @ ((TW @ Trest[n]).translation + dw))
                want = Matrix.Translation(loc) @ qa.to_matrix().to_4x4() @ Matrix.Diagonal(base.to_scale().to_4d())
                PA[n] = want
                basis = (((PA[p] @ Trest[p].inverted() @ Trest[n]) if p else Trest[n]).inverted()) @ want
                pb = T.pose.bones[n]
                pb.rotation_quaternion = basis.to_quaternion()
                pb.keyframe_insert('rotation_quaternion', frame=f - f0 + 1, group=n)
                if n == hips_t:
                    pb.location = basis.translation; pb.keyframe_insert('location', frame=f - f0 + 1, group=n)
            elif own_basis and n in own_set:
                fr = own_basis['frames']; ob = fr[(f - f0) % len(fr)][n]
                PA[n] = base @ ob
                pb = T.pose.bones[n]
                pb.rotation_quaternion = ob.to_quaternion(); pb.keyframe_insert('rotation_quaternion', frame=f - f0 + 1, group=n)
                if ob.translation.length > 1e-6: pb.location = ob.translation; pb.keyframe_insert('location', frame=f - f0 + 1, group=n)
            else:
                PA[n] = base
    if FLAP:   # procedural wing beat on unmapped wing roots (keys every 2 frames), e.g. Bone_Wing_.*_01:Z:22:1.1
        rx, ax, deg, per = FLAP.split(':'); deg = math.radians(float(deg)); per = float(per)
        fps = sc.render.fps / sc.render.fps_base
        for pb in T.pose.bones:
            if not re.fullmatch(rx, pb.name): continue
            sgn = -1 if re.search(r'(_R_|_r$|\.R|Right)', pb.name) else 1
            for f in range(0, f1 - f0 + 1, 2):
                a = math.sin(2 * math.pi * f / fps / per) * deg * sgn
                pb.rotation_quaternion = Quaternion(Vector({'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[ax]), a)
                pb.keyframe_insert('rotation_quaternion', frame=f + 1, group=pb.name)
    tad.action = None
    tr = tad.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 1, new)
    try: st.action_slot = new.slots[0]
    except Exception: pass
    print('RETARGET', name, os.path.basename(path), 'frames', f1 - f0 + 1, 'pairs', len(pairs), 'yaw', round(math.degrees(yaw)), 'k', round(k_len, 3))
    for o in sobjs: bpy.data.objects.remove(o, do_unlink=True)
    if act.users == 0: bpy.data.actions.remove(act)

# keep target actions referenced by NLA, drop stray imports
used = {st.action for tr in tad.nla_tracks for st in tr.strips}
for a in list(bpy.data.actions):
    if a not in used: bpy.data.actions.remove(a)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    if o.type in ('ARMATURE', 'MESH'): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_materials='EXPORT', export_image_format='WEBP',
                          export_image_quality=90, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_step=1,
                          export_def_bones=False, export_optimize_animation_size=True, export_anim_single_armature=True, export_yup=True,
                          export_apply=False, export_skins=True, export_anim_slide_to_zero=True, export_influence_nb=4, export_all_influences=False)
print('RETARGET_DONE', out, [tr.name for tr in tad.nla_tracks])
