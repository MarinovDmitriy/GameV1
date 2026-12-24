# Animate a rigged sculpt (sculpt_rig.py) with Paragon clips. The sculpt keeps its own stance: torso, head and pelvis take the source's
# change from the hero's idle; arms take the source's absolute directions; digitigrade legs are solved by IK to the source's feet;
# (or, with gait=…, the whole walk is built by sculpt_walk.py);
# gown, veil and tail are simulated chains. Loops are simulated twice so they close.
#   python sculpt_anim.py <which> <rigged.blend> <out.glb|-> <clips dir> [film dir] [only=clip,clip]
import bpy, sys, os, math, importlib.util, json
from mathutils import Matrix as M4, Vector as V, Quaternion as Q
args = sys.argv[sys.argv.index('--') + 1:]
which, src, out, PDIR = args[:4]; film = args[4] if len(args) > 4 else ''; only = args[5].split(',') if len(args) > 5 else None
def load(n):
    sp = importlib.util.spec_from_file_location(n, os.path.join(os.path.dirname(os.path.abspath(__file__)), n + '.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
C = load('sculpt_rigs').RIGS[which]; K = load('sculpt_clips').CLIPS[which]; FPS = 30
bpy.ops.wm.open_mainfile(filepath=src); sc = bpy.context.scene; A = bpy.data.objects['rig']
rest = {b.name: b.matrix_local.copy() for b in A.data.bones}; order = [b.name for b in A.data.bones]; par = {b.name: b.parent.name if b.parent else None for b in A.data.bones}; tailp = {b.name: b.tail_local.copy() for b in A.data.bones}
if K.get('rags'):   # the torn cloth round the hips hangs from the pelvis and only leans on the thighs: bound to legs and tail it was a sheet stretched between them
    o = next(x for x in sc.objects if x.type == 'MESH' and x.name.startswith('rags')); G = {n: o.vertex_groups.get(n) or o.vertex_groups.new(name=n) for n in ('pelvis', 'thigh_l', 'thigh_r')}; top = max(v.co.z for v in o.data.vertices); ease = lambda x: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, x)))
    for v in o.data.vertices:
        leg = K['rags'] * ease((top - v.co.z) / .12) * (.45 + .55 * ease(abs(v.co.x) / .07)); left = ease(.5 + v.co.x / .09)
        for g in o.vertex_groups: g.remove([v.index])
        for n, w in (('pelvis', 1 - leg), ('thigh_l', leg * left), ('thigh_r', leg * (1 - left))): G[n].add([v.index], w, 'REPLACE')
RQ = {n: rest[n].to_quaternion() for n in order}; RP = {n: rest[n].translation.copy() for n in order}
A.animation_data_create()
for pb in A.pose.bones: pb.rotation_mode = 'QUATERNION'
SP = ['spine_01', 'spine_02', 'spine_03']; SRC = {'spine_01': 'spine_02', 'spine_02': 'spine_04', 'spine_03': 'spine_05'}
BASE = ['pelvis', 'spine_02', 'spine_04', 'spine_05', 'neck_01', 'head'] + [f'{b}_{s}' for s in 'lr' for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]
def sample(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=os.path.join(PDIR, path)); new = [o for o in bpy.data.objects if o not in before]
    sf = sc.render.fps / sc.render.fps_base; S = next(o for o in new if o.type == 'ARMATURE'); act = S.animation_data.action; W = S.matrix_world
    names = [b for b in BASE if b in S.data.bones]; 
    if 'spine_05' not in S.data.bones: raise SystemExit('spine names')
    R = {n: (W @ S.data.bones[n].matrix_local) for n in names}
    right = R['thigh_r'].translation - R['thigh_l'].translation; right.z = 0; right.normalize(); f = V((0, 0, 1)).cross(right); Y = Q((0, 0, 1), -math.pi / 2 - math.atan2(f.y, f.x))
    f0, f1 = act.frame_range; n = int(round((f1 - f0) / sf * FPS)) + 1; fr = []
    for i in range(n):
        x = f0 + i / FPS * sf; sc.frame_set(int(x), subframe=x - int(x)); d = {}
        W = S.matrix_world.copy(); root = W.translation   # root motion sits on the object
        for b in names:
            m = W @ S.pose.bones[b].matrix; p = m.translation - V((root.x, root.y, 0)); d[b] = (Y @ m.to_quaternion() @ Y.inverted() , Y @ p)
        fr.append(d)
    rs = {b: (Y @ R[b].to_quaternion() @ Y.inverted(), Y @ R[b].translation) for b in names}
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    for a in list(bpy.data.actions):
        if a.users == 0 and a.get('mine') is None: bpy.data.actions.remove(a)
    sc.render.fps = FPS; sc.render.fps_base = 1
    return rs, fr
cache = {}
def get(p):
    if p not in cache: cache[p] = sample(p)
    return cache[p]
def lerpf(fr, t, loop):
    n = len(fr); x = t * FPS
    if loop: x %= (n - 1)
    x = max(0, min(n - 1, x)); i = min(n - 2, int(x)); u = x - i; a, b = fr[i], fr[i + 1]; return {k: (a[k][0].slerp(b[k][0], u), a[k][1].lerp(b[k][1], u)) for k in a}
def gain(q, g): return Q().slerp(q if q.w >= 0 else -q, g) if g <= 1 else Q((q if q.w >= 0 else -q).axis, (q if q.w >= 0 else -q).angle * g)
rsI, frI = get(K['idle']); I0 = frI[0]; legs = 'thigh_l' in rest
hipT = RP['pelvis'].z; kk = K.get('scale') or (hipT / I0['pelvis'][1].z)
ARM = ('upperarm', 'lowerarm', 'hand')
def adir(rs, tn, sn, s, suf):   # sculpt rest direction → hero rest direction
    ch = {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'hand': 'hand'}[tn]
    if tn == 'hand': tn, ch = 'lowerarm', 'hand'
    a = (RP[f'{ch}{suf}_{s}'] - RP[f'{tn}{suf}_{s}']).normalized(); b = (rs[f'{ch}_{s}'][1] - rs[f'{tn}_{s}'][1]).normalized(); return a.rotation_difference(b)
def aim(q0dir, q, d): return q
def pose(c, rs, fr, t, loop, dur):
    P = {}; d = lerpf(fr, t, loop); spd = c.get('gain', {})
    def rel(b): return d[b][0] @ I0[b][0].inverted()
    for n in order:
        p = par[n]; base = (P[p] @ rest[p].inverted() @ rest[n]) if p else rest[n].copy(); q = None; loc = base.translation.copy(); s = n[-1] if n[-2:] in ('_l', '_r') else ''; core = n[:-2] if s else n
        g = K.get('gain', {}); G = spd.get(core, g.get(core, 1))
        if n == 'pelvis':
            q = gain(rel('pelvis'), G) @ RQ[n]; dp = (d['pelvis'][1] - I0['pelvis'][1]) * kk
            m = K.get('move', (1, 1, 1)); dp.z = min(dp.z, 1e9) * (c.get('lowz', 1) if dp.z > 0 else 1); loc = RP[n] + V((dp.x * m[0], dp.y * m[1], dp.z * m[2]))
            for (h0, h1, h) in c.get('lift', []):   # extra height arc (hover bosses)
                if h0 <= t <= h1: loc.z += h * math.sin(math.pi * (t - h0) / (h1 - h0))
        elif n in SP: q = gain(rel(SRC[n]), G) @ RQ[n]
        elif n in ('neck_01', 'head'): q = gain(rel(n), G) @ RQ[n]
        elif core in ('clavicle', 'clavicleB', 'clavicleC'): q = gain(rel('clavicle_' + s), G * .8) @ RQ[n]; q = gain(rel(SRC['spine_03']), 1) @ RQ[n] if core != 'clavicle' else q
        elif core.rstrip('BC') in ARM:
            suf = core[-1] if core[-1] in 'BC' else ''; k = core.rstrip('BC'); dd = d; X = Q()
            if suf:
                lag, up, fw = K['pairs'][suf]; lag = c.get('lag', {}).get(suf, lag); dd = lerpf(fr, (t - lag) if loop else max(0, t - lag), loop)
                sg = 1 if s == 'l' else -1; X = Q((0, 0, 1), math.radians(-sg * fw)) @ Q((0, 1, 0), math.radians(-sg * up))
            ab = X @ (dd[f'{k}_{s}'][0] @ rs[f'{k}_{s}'][0].inverted()) @ adir(rs, k, k, s, suf) @ RQ[n]
            w = K.get('arms', 1); q = ab
            if w < 1: q = ((X @ d[f'{k}_{s}'][0] @ I0[f'{k}_{s}'][0].inverted()) @ RQ[n]).slerp(ab, w)
        elif core == 'thigh' and legs:
            hip = base.translation; pel = d['pelvis'][1]
            o = (d['foot_' + s][1] - pel) - (rs['foot_' + s][1] - rs['pelvis'][1]); Rh = RP['foot_' + s]
            F = V((P['pelvis'].translation.x + Rh.x - RP['pelvis'].x + o.x * kk * K.get('legx', 1), P['pelvis'].translation.y + Rh.y - RP['pelvis'].y + o.y * kk * K.get('stride', 1), Rh.z + (d['foot_' + s][1].z - I0['foot_' + s][1].z) * kk))
            kn, ft = 'calf_' + s, 'foot_' + s; a, b = (RP[kn] - RP[n]).length, (RP[ft] - RP[kn]).length; D = F - hip; L = max(abs(a - b) + .004, min(a + b - .003, D.length)); D.normalize()
            r0 = (RP[ft] - RP[n]).normalized(); pole0 = (RP[kn] - RP[n]); pole0 = (pole0 - r0 * pole0.dot(r0)).normalized(); pole = rel('pelvis') @ pole0; pole = (pole - D * pole.dot(D)).normalized()
            x = (a * a - b * b + L * L) / (2 * L); kp = hip + D * x + pole * math.sqrt(max(0, a * a - x * x)); fp = hip + D * L
            def fr3(y, pl): y = y.normalized(); z = (pl - y * pl.dot(y)).normalized(); return M4((y.cross(z), y, z)).transposed()
            q = (fr3(kp - hip, pole) @ fr3(RP[kn] - RP[n], pole0).inverted()).to_quaternion() @ RQ[n]; P['_calf_' + s] = (fr3(fp - kp, pole) @ fr3(RP[ft] - RP[kn], pole0).inverted()).to_quaternion() @ RQ[kn]
        elif core == 'calf' and legs: q = P['_calf_' + s]
        elif core in ('foot', 'ball') and legs: q = rel(n) @ RQ[n]
        elif n in ('crystal', 'blaze'):
            w = dur / max(1, round(dur / 3.4)) if loop else 3.4; a = 2 * math.pi * t / w
            if n == 'crystal': loc = V((RP['pelvis'].x + .30 + .03 * math.cos(a), RP[n].y + .06 * math.sin(a), RP[n].z + .02 * math.sin(a * (1 if loop else 1.3)) + (P['pelvis'].translation.z - RP['pelvis'].z) * .6)); q = Q((0, 0, 1), a) @ RQ[n]
            else:
                imp = c.get('hit', []); e = max([math.exp(-((t - x) / (.16 if t > x else .42)) ** 2) for x in imp] + [0]); s_ = .55 + .12 * math.sin(a * 2) + 1.05 * e; P[n] = base @ M4.Diagonal((s_, s_, s_, 1)); continue
        P[n] = M4.Translation(loc) @ (q.to_matrix().to_4x4()) if q else base
    return P
CH = {}
for n in order:
    for k in C['dyn']:
        if n.startswith(k): CH[n] = k
def simulate(c, frames, loop, dur):   # frames: list of pose dicts, 30 fps
    st = {}; n = len(frames); seq = list(range(n - 1)) * 3 + [0] if loop else [0] * 45 + list(range(n)); keep = len(seq) - n; drag = V(c.get('drag', (0, 0, 0)))
    for si, fi in enumerate(seq):
        P = frames[fi]; tt = fi / FPS if loop else (si - keep) / FPS
        for b in order:
            if b not in CH: continue
            D = C['dyn'][CH[b]]; p = par[b]; seg = int(b[-1]) if b[-1].isdigit() else 1; ph = sum(map(ord, b[:-1])) * 1.7; bm = P[p] @ rest[p].inverted() @ rest[b]
            head = bm.translation; L = (tailp[b] - RP[b]).length; tq = bm.to_quaternion()
            if CH[b] == 'gown': tq = tq.slerp(RQ[b], .45)
            if CH[b] == 'tail' : tq = tq.slerp(RQ[b], .25)
            dirT = (tq @ RQ[b].inverted()) @ (tailp[b] - RP[b]); per = dur / max(1, round(dur / D['per'])) if loop else D['per']; w = 2 * math.pi * tt / per + ph - seg * .9
            dirT = dirT + (V((math.sin(w), .6 * math.cos(w * (1 if loop else .8)), 0)) * D['wind'] + drag * (.6 + .3 * seg)) * L
            tgt = head + dirT.normalized() * L
            if b not in st: st[b] = [tgt.copy(), tgt.copy()]
            cur, prev = st[b]
            for _ in range(2):
                nx = cur + (cur - prev) * D['damp'] + (tgt - cur) * D['k']; nx = head + (nx - head).normalized() * L; prev, cur = cur, nx
            a = (cur - head).normalized(); td = dirT.normalized(); ang = a.angle(td, 0); lim = math.radians(D.get('lim', 55))
            if ang > lim: cur = head + td.lerp(a, lim / ang).normalized() * L
            floor = c.get('floor', K.get('floor'))
            if floor is not None and cur.z < floor: cur.z = floor
            st[b] = [cur, prev]; d1 = (cur - head).normalized(); d0 = (tq @ RQ[b].inverted()) @ (tailp[b] - RP[b]).normalized()
            P2 = M4.Translation(head) @ (d0.rotation_difference(d1) @ tq).to_matrix().to_4x4(); P[b] = P2
        if si >= keep: frames_out[fi if not loop else si - keep] = dict(P)
info = {}
for name, c in K['clips'].items():
    if only and name not in only: continue
    rs, fr = get(c.get('src', K['idle'])); loop = c.get('loop', False); t0, t1 = c.get('cut', (0, (len(fr) - 1) / FPS)); sp = c.get('speed', 1); fr = fr[int(t0 * FPS):int(round(t1 * FPS)) + 1]
    dur = (len(fr) - 1) / FPS / sp; n = int(round(dur * FPS)) + 1
    if loop and c.get('close', True):   # close a loop whose ends differ a little
        a, b = fr[0], fr[-1]
        for i, f in enumerate(fr):
            u = i / (len(fr) - 1)
            fr[i] = {k: ((Q().slerp(a[k][0] @ b[k][0].inverted() if (a[k][0] @ b[k][0].inverted()).w >= 0 else -(a[k][0] @ b[k][0].inverted()), u)) @ f[k][0], f[k][1] + (a[k][1] - b[k][1]) * u) for k in f}
    ed = c.get('ease', 0); T = [i / FPS * sp for i in range(n)]; c2 = dict(c); c2['hit'] = [h * sp for h in c.get('hit', [])]
    if 'gait' in c:   # no source clip: a walk built on the planted foot, in the stance of the idle
        frames = load('sculpt_walk').walk(c['gait'], pose({}, rsI, [I0, I0], 0, False, 1), order, par, rest, [o for o in sc.objects if o.type == 'MESH']); n = len(frames); dur = (n - 1) / FPS
    else: frames = [pose(c2, rs, fr, t, loop, dur * sp) for t in T]
    frames_out = [None] * n; simulate(c, frames, loop, dur)
    act = bpy.data.actions.new(name); act['mine'] = 1; act.use_fake_user = True; A.animation_data.action = act; lastq = {}; best = (0, 0); ph = None
    for i, P in enumerate(frames_out):
        for b in order:
            p = par[b]; base = (P[p] @ rest[p].inverted() @ rest[b]) if p else rest[b]; m = base.inverted() @ P[b]; pb = A.pose.bones[b]; q = m.to_quaternion()
            if b in lastq and q.dot(lastq[b]) < 0: q.negate()
            lastq[b] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=i + 1, group=b)
            if b in ('pelvis', 'crystal'): pb.location = m.translation; pb.keyframe_insert('location', frame=i + 1, group=b)
            if b == 'blaze': pb.scale = m.to_scale(); pb.keyframe_insert('scale', frame=i + 1, group=b)
        h = [P[x].translation for x in ('hand_l', 'hand_r')]
        if ph and .12 * n < i < .88 * n: best = max(best, (max((a - b).length for a, b in zip(h, ph)), i / FPS))
        ph = h
    lz = min((frames_out[i][x].translation.z for i in range(n) for x in ('ball_l', 'ball_r')), default=0) if legs else 0
    info[name] = act; print('CLIP', name, 'dur', round(dur, 2), 'handpeak', round(best[1], 2), 'lowest ball', round(lz, 3))
    A.animation_data.action = None; tr = A.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 1, act); st.action_slot = act.slots[0]; tr.mute = True
if film:
    from mathutils import Vector
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.render.film_transparent = False; sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = K.get('view', 1.7); d = Vector((.75, -1, .25)).normalized(); cam.location = Vector((0, 0, .5)) + d * 6; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sn = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sn.data.energy = 5; sn.rotation_euler = (.7, .2, .6); sc.collection.objects.link(sn); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, 0)); fl = bpy.context.object
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.render.resolution_x = sc.render.resolution_y = 230
    for name, act in info.items():
        A.animation_data.action = act; A.animation_data.action_slot = act.slots[0]; n = int(act.frame_range[1])
        for j in range(8): sc.frame_set(1 + round(j * (n - 1) / 7)); sc.render.filepath = f'{film}/{which}_{name}_{j}.png'; bpy.ops.render.render(write_still=True)
    A.animation_data.action = None
if out != '-':
    for tr in A.animation_data.nla_tracks: tr.mute = False
    bpy.ops.object.select_all(action='DESELECT')
    for o in sc.objects:
        if o == A or (o.type == 'MESH' and o.parent == A): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=88, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_def_bones=False, export_optimize_animation_size=True, export_anim_single_armature=True, export_yup=True, export_skins=True, export_influence_nb=4)
    print('OUT', out, os.path.getsize(out))
