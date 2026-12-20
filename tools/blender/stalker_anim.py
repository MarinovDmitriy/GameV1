# Iron Stalker (Fab, FBX v004): the pack ships only IdleBreathing, so every gameplay clip is authored here.
# Feet are placed by Blender IK (a constraint per leg, chain 3, target = an empty the script moves), the body, tail,
# front scythes, head and jaw get procedural rotations on top of the idle's first frame. Each frame's evaluated pose
# is captured and written back as plain keys (visual bake), then the constraints are removed and the GLB exported
# with one action per clip.
#   <bpy python> tools/blender/stalker_anim.py -- <Iron-Stalker.fbx> <out.glb>
# Tail material: its textures were lost in the truncated archive → plain dark gunmetal with a brass tint.
import bpy, sys, math, mathutils
from mathutils import Vector, Quaternion, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
FPS = 30
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src, anim_offset=0)
sc = bpy.context.scene; sc.render.fps = FPS
arm = next(o for o in sc.objects if o.type == 'ARMATURE')
for o in list(sc.objects):
    if o.type == 'MESH' and (o.name.startswith('NurbsPath') or not o.vertex_groups): bpy.data.objects.remove(o, do_unlink=True)
    elif o.type not in ('MESH', 'ARMATURE'): bpy.data.objects.remove(o, do_unlink=True)

# ---- materials: opaque, tail = flat gunmetal
for m in bpy.data.materials:
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    try: m.blend_method = 'OPAQUE'
    except Exception: pass
    if not m.node_tree: continue
    nt = m.node_tree; bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None: continue
    for l in list(bsdf.inputs['Alpha'].links): nt.links.remove(l)
    bsdf.inputs['Alpha'].default_value = 1
    if m.name.startswith('Tail'):
        for n in list(nt.nodes):
            if n.type == 'TEX_IMAGE': nt.nodes.remove(n)
        bsdf.inputs['Base Color'].default_value = (0.11, 0.095, 0.085, 1)
        bsdf.inputs['Metallic'].default_value = 0.85; bsdf.inputs['Roughness'].default_value = 0.42
        try: bsdf.inputs['Emission Strength'].default_value = 0
        except Exception: pass

# ---- base pose = idle frame 1
idle = arm.animation_data.action if arm.animation_data else None
sc.frame_set(1); bpy.context.view_layer.update()
P = arm.pose.bones
for pb in P: pb.rotation_mode = 'QUATERNION'
sc.frame_set(1); bpy.context.view_layer.update()
BASE = {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy(), pb.scale.copy()) for pb in P}
idle_name = idle.name if idle else None

LEGS = {   # name: (hip, foot bone) — chain = foot bone + 2 parents
    'L1': 'LegBone.1.L.003', 'L2': 'LegBone.2.L.003', 'L3': 'Leg3.L.003',
    'R1': 'RegBone1.031.R', 'R2': 'RegBone2.003.R', 'R3': 'RegBone3.R',
}
GROUP_A = ('L1', 'R2', 'L3')
TAIL = ['TailBone', 'TailBone.001', 'TailBone.002', 'TailBone.003', 'TailBone.004']
CLAW = {'L': ['s.L', 'Bone.002.L', 'Bone.003.L', 'Bone.004.L'], 'R': ['s.R', 'Bone.002.R', 'Bone.003.R', 'Bone.004.R']}
BODY, HEAD, JAW = 'Bone', 'HeadBone', 'JawMain'

def reset_pose():
    for pb in P:
        l, q, s = BASE[pb.name]; pb.location = l; pb.rotation_quaternion = q; pb.scale = s

arm.animation_data.action = None
reset_pose(); bpy.context.view_layer.update()
foot0 = {k: (arm.matrix_world @ P[b].tail).copy() for k, b in LEGS.items()}
body0 = (arm.matrix_world @ P[BODY].head).copy()
print('feet', {k: tuple(round(c, 2) for c in v) for k, v in foot0.items()})

# IK targets
tg = {}
for k, b in LEGS.items():
    e = bpy.data.objects.new('IK_' + k, None); sc.collection.objects.link(e); e.location = foot0[k]; tg[k] = e
    c = P[b].constraints.new('IK'); c.target = e; c.chain_count = 3; c.use_tail = True; c.iterations = 200
bpy.context.view_layer.update()

def rot_local(pb_name, axis_world, ang):
    """rotate a pose bone by ang about a world axis (expressed in its rest frame), on top of its current basis"""
    pb = P[pb_name]; ax = (arm.matrix_world.to_3x3() @ pb.bone.matrix_local.to_3x3()).inverted() @ Vector(axis_world)
    if ax.length < 1e-6: return
    pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(ax.normalized(), ang)

def move_body(dx=0, dy=0, dz=0, pitch=0, roll=0, yaw=0):
    pb = P[BODY]; R = (arm.matrix_world.to_3x3() @ pb.bone.matrix_local.to_3x3()).inverted()
    pb.location = pb.location + R @ Vector((dx, dy, dz))
    if pitch: rot_local(BODY, (1, 0, 0), pitch)
    if roll: rot_local(BODY, (0, 1, 0), roll)
    if yaw: rot_local(BODY, (0, 0, 1), yaw)

smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
def env(t, a, b): return smooth((t - a) / (b - a)) if b > a else float(t >= a)
def pulse(t, a, m, b): return env(t, a, m) * (1 - env(t, m, b))

CLIPS = {}
def clip(name, frames, loop=False):
    def deco(fn): CLIPS[name] = (frames, fn, loop); return fn
    return deco

# ---------------- clips (t = 0..1 over the clip, f = frame) ----------------
S, H = 1.5, 0.55          # stride (m) and foot lift
@clip('walk', 36, True)
def _walk(t, f):
    for k in LEGS:
        p = (t + (0 if k in GROUP_A else 0.5)) % 1
        if p < 0.5: y = S / 2 - S * (p / 0.5); z = 0
        else: q = (p - 0.5) / 0.5; y = -S / 2 + S * smooth(q); z = H * math.sin(math.pi * q)
        tg[k].location = foot0[k] + Vector((0, y, z))
    move_body(dz=-0.05 + 0.05 * math.cos(4 * math.pi * t), roll=0.03 * math.sin(2 * math.pi * t), yaw=0.03 * math.sin(2 * math.pi * t))
    for i, b in enumerate(TAIL): rot_local(b, (0, 0, 1), 0.05 * math.sin(2 * math.pi * t - i * 0.6))
    rot_local(HEAD, (0, 0, 1), -0.05 * math.sin(2 * math.pi * t))

@clip('idle', 72, True)
def _idle(t, f):
    move_body(dz=0.04 * math.sin(2 * math.pi * t), pitch=0.015 * math.sin(2 * math.pi * t))
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), 0.04 * math.sin(2 * math.pi * t - i * 0.5)); rot_local(b, (0, 0, 1), 0.03 * math.sin(2 * math.pi * t * 2 - i))
    for s, ch in CLAW.items(): rot_local(ch[1], (1, 0, 0), 0.05 * math.sin(2 * math.pi * t + (0 if s == 'L' else 1)))
    rot_local(JAW, (1, 0, 0), 0.08 * max(0, math.sin(2 * math.pi * t * 2)))

@clip('sting', 45)        # tail strike over the head: coil back, whip forward and down (impact at 0.5 = 0.75 s), recover
def _sting(t, f):
    coil = pulse(t, 0.0, 0.36, 0.46); hit = pulse(t, 0.4, 0.5, 0.98)
    move_body(dy=-0.3 * coil + 0.5 * hit, dz=0.1 * coil - 0.2 * hit, pitch=0.14 * coil - 0.2 * hit)
    W = [0.34, 0.26, 0.18, 0.1, 0.05]
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), 0.09 * coil - W[i] * hit)
    rot_local(JAW, (1, 0, 0), 0.4 * hit)
    for s_, ch in CLAW.items(): rot_local(ch[1], (1, 0, 0), 0.3 * coil)

@clip('claw', 33)         # both scythes: rear up, then chop down crossing (impact at 0.45 ≈ 0.5 s)
def _claw(t, f):
    up = pulse(t, 0.0, 0.33, 0.45); dn = pulse(t, 0.38, 0.45, 0.95)
    move_body(dy=-0.15 * up + 0.5 * dn, dz=0.3 * up - 0.18 * dn, pitch=0.32 * up - 0.16 * dn)
    for s_, ch in CLAW.items():
        sg = -1 if s_ == 'L' else 1
        rot_local(ch[0], (0, 0, 1), sg * (0.35 * up - 0.45 * dn))
        rot_local(ch[1], (1, 0, 0), 1.3 * up - 0.9 * dn)
        rot_local(ch[2], (1, 0, 0), 0.7 * up - 0.5 * dn)
    for k in ('L1', 'R1'): tg[k].location = foot0[k] + Vector((0, 0.35 * dn - 0.1 * up, 0.5 * up))
    rot_local(JAW, (1, 0, 0), 0.5 * up); rot_local(HEAD, (1, 0, 0), 0.2 * up)

@clip('charge', 36)       # glaive-dash stand-in: drop low and draw back (0.85 s), then lunge with scythes and tail forward
def _charge(t, f):
    d = env(t, 0.0, 0.6); go = env(t, 0.7, 0.78)
    move_body(dy=-0.4 * d * (1 - go) + 0.5 * go, dz=-0.35 * d, pitch=-0.12 * d - 0.1 * go)
    for s_, ch in CLAW.items():
        sg = -1 if s_ == 'L' else 1
        rot_local(ch[0], (0, 0, 1), sg * -0.2 * go); rot_local(ch[1], (1, 0, 0), 0.5 * d - 0.6 * go)
    W = [0.2, 0.15, 0.1, 0.06, 0.03]
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), -W[i] * (d * 0.5 + go))
    rot_local(JAW, (1, 0, 0), 0.5 * go)

@clip('leap', 57)         # matches bossAI.leapSlam: crouch 0.4 s, 1.1 s in the air (the AI flies the arc), land at 1.5 s
def _leap(t, f):
    T = t * 57 / FPS
    cr = env(T, 0, 0.35) * (1 - env(T, 0.38, 0.5)); air = env(T, 0.4, 0.6) * (1 - env(T, 1.3, 1.5)); land = env(T, 1.48, 1.56) * (1 - env(T, 1.6, 1.9))
    move_body(dz=-0.5 * cr - 0.55 * land, pitch=-0.1 * cr + 0.12 * air - 0.06 * land)
    for k in LEGS:
        c = foot0[k]; inv = Vector((c.x, c.y, 0)) * 0.22
        tg[k].location = c + Vector((0, 0, 1.0 * air)) - inv * air + inv * 0.4 * land
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), 0.08 * air - 0.08 * land)
    for s_, ch in CLAW.items(): rot_local(ch[1], (1, 0, 0), 0.7 * air - 0.3 * land)
    rot_local(JAW, (1, 0, 0), 0.4 * land)

@clip('hit', 14)
def _hit(t, f):
    k = pulse(t, 0, 0.2, 1)
    move_body(dy=-0.25 * k, dz=0.05 * k, pitch=0.12 * k, roll=0.05 * k)
    rot_local(JAW, (1, 0, 0), 0.3 * k)
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), 0.08 * k)

@clip('roar', 60)         # rear up, scythes wide, jaw open, tail shaking high; slam down at 0.9 s (shockwave)
def _roar(t, f):
    T = t * 60 / FPS
    k = env(T, 0, 0.6) * (1 - env(T, 0.8, 0.92)); slam = env(T, 0.85, 0.93) * (1 - env(T, 1.2, 1.9))
    sh = math.sin(f * 2.2) * 0.04 * k
    move_body(dy=-0.35 * k, dz=0.55 * k - 0.35 * slam, pitch=0.42 * k + sh - 0.12 * slam)
    for s_, ch in CLAW.items():
        sg = -1 if s_ == 'L' else 1
        rot_local(ch[0], (0, 0, 1), sg * (0.6 * k)); rot_local(ch[1], (1, 0, 0), 1.2 * k - 0.6 * slam)
    for k2 in ('L1', 'R1'): tg[k2].location = foot0[k2] + Vector((0, -0.3 * k, 1.1 * k))
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), -0.06 * k + sh * 2)
    rot_local(JAW, (1, 0, 0), 0.7 * k + 0.3 * slam); rot_local(HEAD, (1, 0, 0), 0.3 * k)

@clip('die', 60)          # legs buckle outward one by one, the body crashes down and rolls a little, tail flops
def _die(t, f):
    drop = env(t, 0.15, 0.55); roll = env(t, 0.35, 0.8)
    move_body(dz=-1.15 * drop, roll=0.22 * roll, pitch=-0.08 * drop + 0.05 * math.sin(min(1, t * 2) * math.pi) * (1 - drop))
    order = ['L1', 'R2', 'L3', 'R1', 'L2', 'R3']
    for i, k in enumerate(order):
        g = env(t, 0.05 + i * 0.06, 0.4 + i * 0.06); c = foot0[k]; outv = Vector((c.x, c.y, 0)).normalized()
        tg[k].location = c + outv * 0.9 * g + Vector((0, 0, 0.35 * g * (1 - env(t, 0.6, 0.9)) + 0.05))
    tl = env(t, 0.3, 0.85)
    for i, b in enumerate(TAIL): rot_local(b, (1, 0, 0), -0.35 * tl + (0.05 * i) * tl); rot_local(b, (0, 0, 1), 0.12 * tl)
    for s, ch in CLAW.items(): rot_local(ch[1], (1, 0, 0), -0.4 * drop); rot_local(ch[0], (0, 0, 1), (-1 if s == 'L' else 1) * 0.3 * drop)
    rot_local(JAW, (1, 0, 0), 0.5 * env(t, 0.1, 0.4)); rot_local(HEAD, (1, 0, 0), -0.2 * drop)

# ---------------- bake ----------------
names = [pb.name for pb in P]
def capture():
    """evaluated (constraint-applied) local basis of every bone"""
    bpy.context.view_layer.update()
    res = {}
    for pb in P:
        b = pb.bone
        if pb.parent: rest = b.parent.matrix_local.inverted() @ b.matrix_local; M = (pb.parent.matrix @ rest).inverted() @ pb.matrix
        else: M = b.matrix_local.inverted() @ pb.matrix
        l, q, s = M.decompose(); res[pb.name] = (l, q, s)
    return res

baked = {}
for name, (N, fn, loop) in CLIPS.items():
    frames = []
    for f in range(N + (1 if not loop else 0)):
        reset_pose()
        for k in LEGS: tg[k].location = foot0[k]
        fn(f / N, f)
        frames.append(capture())
    baked[name] = frames
    print('baked', name, len(frames))

for pb in P:
    for c in list(pb.constraints): pb.constraints.remove(c)
for e in tg.values(): bpy.data.objects.remove(e, do_unlink=True)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
reset_pose()

arm.animation_data_create()
for name, frames in baked.items():
    act = bpy.data.actions.new(name); arm.animation_data.action = act
    prevq = {}
    for fi, fr in enumerate(frames):
        for n, (l, q, s) in fr.items():
            pb = P[n]
            if n in prevq and prevq[n].dot(q) < 0: q = -q   # keep quaternion hemisphere continuous
            prevq[n] = q
            pb.location = l; pb.rotation_quaternion = q; pb.scale = s
            pb.keyframe_insert('location', frame=fi + 1); pb.keyframe_insert('rotation_quaternion', frame=fi + 1); pb.keyframe_insert('scale', frame=fi + 1)
    trk = arm.animation_data.nla_tracks.new(); trk.name = name; trk.strips.new(name, 1, act); arm.animation_data.action = None
    act.use_fake_user = True
reset_pose()
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
                          export_def_bones=False, export_image_format='AUTO', export_apply=False)
print('wrote', out)
