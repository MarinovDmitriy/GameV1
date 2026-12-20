# Measure a mob GLB's clips so the game config uses real numbers instead of guesses:
#   <bpy python> tools/blender/clip-stats.py -- <in.glb> [out.json]
# per clip: dur (s), impact (fraction of the clip where the fastest hand/weapon swing peaks), settle (fraction after
# which the pose stops changing — the rest is idle padding), stride speed in body-heights/s (from the planted foot
# sliding backwards in in-place clips, or from root travel), pelvis height at the end vs rest (deaths must end lying),
# and the ground clearance of the lowest foot (floating / sinking feet).
import bpy, sys, json, mathutils
argv = sys.argv[sys.argv.index('--') + 1:]
src = argv[0]; outp = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
arm = next(o for o in sc.objects if o.type == 'ARMATURE')
ad = arm.animation_data or arm.animation_data_create()
for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
names = [b.name for b in arm.pose.bones]
low = {n: n.lower() for n in names}
def find(*keys, side=None, excl=()):
    for n in names:
        l = low[n]
        if all(k in l for k in keys) and not any(e in l for e in excl):
            if side is None: return n
            s = l.replace('-', '_').replace(' ', '_').replace('.', '_')
            if side == 'l' and (s.endswith('_l') or '_l_' in s or 'left' in s or s.endswith('l') and 'r' not in s[-2:]): return n
            if side == 'r' and (s.endswith('_r') or '_r_' in s or 'right' in s): return n
    return None
hands = [h for h in (find('hand', side='l', excl=('ik', 'thumb', 'index', 'middle', 'ring', 'pinky', 'finger')),
                      find('hand', side='r', excl=('ik', 'thumb', 'index', 'middle', 'ring', 'pinky', 'finger')),
                      find('weapon'), find('prop1')) if h]
feet = [f for f in (find('foot', side='l', excl=('ik', 'finger', 'toe')), find('foot', side='r', excl=('ik', 'finger', 'toe'))) if f]
pelvis = find('pelvis') or find('hips') or names[1 if len(names) > 1 else 0]
meshes = [o for o in sc.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)]
def wpos(n): return arm.matrix_world @ arm.pose.bones[n].head
def height():
    dg = bpy.context.evaluated_depsgraph_get(); zs = []
    for o in meshes:
        e = o.evaluated_get(dg); me = e.to_mesh(); zs += [(o.matrix_world @ v.co).z for v in list(me.vertices)[::5]]; e.to_mesh_clear()
    return min(zs), max(zs)
ad.action = None; sc.frame_set(0)
arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
z0, z1 = height(); H = z1 - z0; rest_pelvis = wpos(pelvis).z - z0
arm.data.pose_position = 'POSE'
fps = sc.render.fps / sc.render.fps_base
res = {'H': round(H, 3), 'bones': {'hands': hands, 'feet': feet, 'pelvis': pelvis}, 'clips': {}}
for a in bpy.data.actions:
    ad.action = a
    try: ad.action_slot = a.slots[0]
    except Exception: pass
    f0, f1 = int(a.frame_range[0]), int(a.frame_range[1])
    P = [];
    for f in range(f0, f1 + 1):
        sc.frame_set(f)
        P.append({n: wpos(n).copy() for n in hands + feet + [pelvis, names[0]]})
    n = len(P); dur = (f1 - f0) / fps
    # swing speed of the hands
    sp = [0.0] + [max([(P[i][h] - P[i - 1][h]).length for h in hands] or [0]) * fps / H for i in range(1, n)]
    # settle: last frame where any tracked bone still moves noticeably (relative to body height)
    mv = [0.0] + [max((P[i][k] - P[i - 1][k]).length for k in P[i]) * fps / H for i in range(1, n)]
    thr = max(0.08, max(mv) * 0.12); last = max([i for i in range(n) if mv[i] > thr] or [n - 1])
    lo = max(1, int(n * 0.08)); win = range(lo, max(lo + 1, last + 1))
    pk = max(win, key=lambda i: sp[i]) if n > 2 else 0
    # stride: root travel, else planted-foot backward slide
    rt = max((P[-1][names[0]] - P[0][names[0]]), (P[-1][pelvis] - P[0][pelvis]), key=lambda v: v.xy.length); travel = mathutils.Vector((rt.x, rt.y, 0)).length / H / max(dur, 1e-3)
    slide = []
    for i in range(1, n):
        if not feet: break
        lowf = min(feet, key=lambda f: P[i][f].z)
        d = P[i][lowf] - P[i - 1][lowf]; slide.append(mathutils.Vector((d.x, d.y, 0)).length * fps / H)
    slide.sort(); stride = slide[len(slide) // 2] if slide else 0
    footz = min(min(P[i][f].z for f in feet) for i in range(n)) - z0 if feet else 0
    res['clips'][a.name] = {'dur': round(dur, 3), 'impact': round(pk / max(1, n - 1), 3), 'peak': round(sp[pk], 2),
        'settle': round(last / max(1, n - 1), 3), 'travel': round(travel, 3), 'stride': round(stride, 3),
        'pelvisEnd': round((P[-1][pelvis].z - z0) / H, 3), 'pelvisRest': round(rest_pelvis / H, 3), 'footMin': round(footz / H, 3)}
    print('STAT', a.name, json.dumps(res['clips'][a.name]))
print('STATS_H', res['H'], res['bones'])
if outp: json.dump(res, open(outp, 'w'), indent=1)
