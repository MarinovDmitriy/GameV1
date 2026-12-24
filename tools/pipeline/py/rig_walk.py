# A walk of sculpt_walk.py for a game mob GLB on the common skeleton (knight.glb, witch.glb): nothing in the GLB is touched, the result carries
# only the new clips, which pipeline/gt/injectclips.mjs then adds under new names (the other creatures on that rig keep theirs).
#   python rig_walk.py -- <game.glb> <out.glb> <clip>=<stance clip>@<second> [clip=…]      numbers of the walk: WALKS below
#   node injectclips.mjs game.glb out.glb game.glb <all clips to keep> <clip>=<clip>
import bpy, sys, os, importlib.util
from mathutils import Matrix as M4
W = importlib.util.spec_from_file_location('sculpt_walk', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sculpt_walk.py')); w = importlib.util.module_from_spec(W); W.loader.exec_module(w)
WALKS = {
 # an iron bell-knight: the hammer hangs from the right fist and swings after him, the free arm keeps the balance
 'k_walk': dict(v=.80, T=1.16, duty=.59, wide=1.05, toe=12, heel=5, push=34, off=.5, lift=.05, drop=.03, bob=.014, lat=.022, lean=6, croll=6, cyaw=7, nod=5, arm=9, elbow=5, pose={'upperarm_r': (-.5, .12, -.85), 'lowerarm_r': (-.2, .02, -1), 'grip_r': (-.3, .2, -.93), 'upperarm_l': (.42, 0, -.9), 'lowerarm_l': (.12, -.45, -.9), 'hand_l': (0, -.2, -1)}),
 # an acid lady: one leg is worse than the other, and nothing above the hips shows it
 'v_walk': dict(v=.66, T=1.1, duty=.6, wide=.6, toe=4, heel=8, push=36, lift=.03, drop=.025, bob=.004, lat=.012, list=5, lean=0, croll=1.5, cyaw=4, nod=.8, head=.95, arm=5, elbow=4, limp=.45),
}
src, out, *jobs = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); sc = bpy.context.scene; A = next(o for o in sc.objects if o.type == 'ARMATURE'); objs = [o for o in sc.objects if o.type == 'MESH' and o.parent == A]
for t in list(A.animation_data.nla_tracks): A.animation_data.nla_tracks.remove(t)
order = [b.name for b in A.data.bones]; par = {b.name: b.parent.name if b.parent else None for b in A.data.bones}; H = max(v.co.z for o in objs for v in o.data.vertices); S, U = M4.Scale(1 / H, 4), M4.Scale(H, 4)
unit = lambda m: M4.Translation(m.translation / H) @ m.to_quaternion().to_matrix().to_4x4()
real = lambda m: M4.Translation(m.translation * H) @ m.to_quaternion().to_matrix().to_4x4()
rest0 = {b.name: b.matrix_local.copy() for b in A.data.bones}; rest = {n: unit(m) for n, m in rest0.items()}; old = {a.name: a for a in bpy.data.actions}
class Obj:   # the mesh in the units of the walk
    def __init__(s, o): s.vertex_groups = o.vertex_groups; s.data = o.data; s.matrix_world = S @ o.matrix_world
acts = []
for j in jobs:
    name, st = j.split('='); clip, t = st.split('@'); a = old[clip]; A.animation_data.action = a; A.animation_data.action_slot = a.slots[0]; sc.frame_set(int(a.frame_range[0] + float(t) * sc.render.fps)); bpy.context.view_layer.update()
    idle = {n: unit(A.pose.bones[n].matrix) for n in order}; frames = w.walk(WALKS[name], idle, order, par, rest, [Obj(o) for o in objs]); act = bpy.data.actions.new(name); act.use_fake_user = True; A.animation_data.action = act; acts.append(act); last = {}
    for i, P in enumerate(frames):
        for n in order:
            p = par[n]; base = real(P[p]) @ rest0[p].inverted() @ rest0[n] if p else rest0[n]; m = base.inverted() @ real(P[n]); pb = A.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; q = m.to_quaternion()
            if n in last and q.dot(last[n]) < 0: q.negate()
            last[n] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=i + 1, group=n)
            if n == 'pelvis' or m.translation.length > 1e-4 * H: pb.location = m.translation; pb.keyframe_insert('location', frame=i + 1, group=n)
for a in list(bpy.data.actions):
    if a not in acts: bpy.data.actions.remove(a)
sc.render.fps = 30; A.animation_data.action = None
for a in acts: t = A.animation_data.nla_tracks.new(); t.name = a.name; s = t.strips.new(a.name, 1, a); s.action_slot = a.slots[0]
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_anim_single_armature=True, export_yup=True, export_image_format='NONE'); print('OUT', out)
