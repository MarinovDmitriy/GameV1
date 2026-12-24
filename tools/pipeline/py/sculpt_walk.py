# A walk built from the feet up, for the sculpt bosses (sculpt_anim.py, clips with gait=dict(...)). Paragon has only jogs for them (12–15 m/s
# at boss size): slowed down to 4 m/s they float and scuff. Here the planted sole is the master: it rolls over the floor without slipping
# (whatever vertex of the real sole touches the floor moves back at exactly v), the pelvis rides on it, the legs are solved by IK and the
# upper body answers with its weight. The stance itself (back, arms, neck) is the hero's idle, so blows start from a familiar pose.
# Space of the rig: height 1, feet on z = 0, facing -Y, left = +X. p = 0…1 is one cycle; the left foot lands at 0, the right one at half.
#   v speed (heights / s) · T cycle (s) · duty share of the cycle a foot stands (where the stance lies under the hip is found: the place that needs the shortest leg)
#   wide foot spacing × rest · toe toes out (deg) · flat toes turned up in the rest pose so that the whole paw lies down (deg)
#   heel landing pitch (deg, + heel first, - claws first) · push heel-off pitch (deg) · off when the heel starts to rise (share of the stance)
#   give how far a hoof / paw heel sinks under the load (deg) · lift, peak height and moment of the swing · hang how long the foot hovers before it comes down
#   drop pelvis under the rest height · bob, lat, surge travel of the pelvis · yaw, list its turns (deg) · knee knees turned out (deg)
#   lean, cyaw, croll, nod chest: forward, against the pelvis, over the standing leg, thrown forward by every landing (deg) · head share of that the head takes back
#   arm, elbow swing of the arms (deg) · back upper arms carried further back (one number, or left and right), fold elbows bent more, droop hands hang (deg) · open arms away from the body (deg) · level how much of the rise over the standing leg is taken out · limp the left step is so much shorter and lands harder
#   run 1 = a run: duty under .5, sinks into the standing leg and leaves the floor between the steps · cloth hip plates and strips follow the thighs
#   pose {bone: direction} turns a bone of the stance (with all it carries); grip_l / grip_r: the direction a weapon points in that fist
import math
from mathutils import Matrix as M4, Vector as V, Quaternion as Q
D = dict(v=.8, T=1.2, duty=.6, wide=1, toe=6, flat=0, heel=14, push=38, off=.55, give=0, lift=.05, peak=.45, hang=0, drop=.03, bob=.014, lat=.016, surge=.006, yaw=7, list=4, knee=0,
         lean=0, cyaw=8, croll=4, nod=4, head=.7, arm=16, elbow=10, back=0, fold=0, droop=0, open=0, level=.5, limp=0, belly=0, wing=0, run=0, cloth=.8, pose=None)
TAU = 2 * math.pi
def sm(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def rot(axis, deg): return Q(axis, math.radians(deg))
def keys(k, s):   # smooth through (s, value) points
    for (a, x), (b, y) in zip(k, k[1:]):
        if s <= b: return x + (y - x) * sm((s - a) / (b - a))
    return k[-1][1]
def hit(u, at, up, down): d = (u - at + .5) % 1 - .5; return math.exp(-(d / (up if d < 0 else down)) ** 2)   # a landing: sudden, dies away slowly

def soles(objs, side):   # every vertex of the foot in the rest pose: (is toe, position)
    out = []
    for o in objs:
        g = {k.index: k.name for k in o.vertex_groups}
        for v in o.data.vertices:
            t = max(v.groups, key=lambda k: k.weight, default=None); n = g[t.group] if t else ''
            if n in ('foot_' + side, 'ball_' + side): out.append((n[0] == 'b', o.matrix_world @ v.co))
    return out

def stance(idle, order, par, rest, pose):   # the idle with some limbs put where the walk wants them
    P = {n: m.copy() for n, m in idle.items()}; kids = {'clavicle': 'upperarm', 'upperarm': 'lowerarm', 'lowerarm': 'hand'}
    for k, d in pose.items():
        n, s = k[:-2], k[-2:]; bone = 'hand' + s if n == 'grip' else k
        if n == 'grip': cur = P['index_01' + s].translation - P['pinky_01' + s].translation
        elif n in kids: cur = P[kids[n] + s].translation - P[bone].translation
        else: cur = P[bone].to_3x3() @ V((0, 1, 0))
        R = M4.Translation(P[bone].translation) @ cur.rotation_difference(V(d)).to_matrix().to_4x4() @ M4.Translation(-P[bone].translation)
        for b in order:
            q = b
            while q and q != bone: q = par[q]
            if q: P[b] = R @ P[b]
    return P

def walk(c, idle, order, par, rest, objs):
    """Frames of world matrices {bone: 4×4} at 30 fps, the last one equal to the first. idle: the stance, the same kind of dict."""
    g = {**D, **c}; idle = stance(idle, order, par, rest, g['pose']) if g['pose'] else idle; soft = lambda n: n.startswith(('kilt', 'fauld')); order = [n for n in order if not soft(n)] + [n for n in order if soft(n)]; N = int(round(g['T'] * 30)); T = N / 30; SUB = 8; RP = {n: rest[n].translation.copy() for n in order}; X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1)); feet = {}
    for s, sg, ph in (('l', 1, 0.0), ('r', -1, .5)):
        S = soles(objs, s); bj, an = RP['ball_' + s], RP['foot_' + s]; k = 1 - g['limp'] * (.5 if s == 'l' else -.5); M = N * SUB; duty = g['duty'] * (1 - g['limp'] * .12 * sg); st = int(round(duty * M)); off = g['off']
        A = [(p - bj) for toe, p in S if not toe and p.z < an.z + .02]; B = [(p - bj) for toe, p in S if toe]; out = rot(Z, sg * g['toe'])   # toes out: about the ball joint
        def low(phi, tau):   # lowest point of the foot: (offset from the ball joint)
            a, b = rot(X, -phi), rot(X, -tau - g['flat']); return min([a @ q for q in A] + [b @ q for q in B], key=lambda q: q.z)
        # pitch of the foot and of the toes through the stance and the swing (deg, + toes up)
        h = g['heel']; land_f, land_t = h, max(h, 0) if h >= 0 else h * .7
        ph_st = [(0, land_f), (.14, g['give']), (off, g['give'] * .6), (1, -g['push'])]; ta_st = [(0, land_t), (.12, 0), (.9, 0), (1, -g['push'] * .25)]
        ph_sw = [(0, -g['push']), (.22, -g['push'] * 1.12), (.72, land_f * .9 + 4), (1, land_f)]; ta_sw = [(0, -g['push'] * .25), (.2, -g['push'] * .75), (.7, land_t + 8), (1, land_t)]
        Yb, Zb, F, U = [0] * (M + 1), [0] * (M + 1), [0] * (M + 1), [0] * (M + 1); L = [0] * (M + 1)
        for i in range(M + 1):
            if i <= st: x = i / st; F[i], U[i] = keys(ph_st, x), keys(ta_st, x); L[i] = 0
            else: x = (i - st) / (M - st); F[i], U[i] = keys(ph_sw, x), keys(ta_sw, x); a = x ** (math.log(.5) / math.log(g['peak'])); L[i] = g['lift'] * math.sin(math.pi * min(1, a)) ** 1.15
            q = low(F[i], U[i]); Zb[i] = L[i] - q.z
        dt = T / M; v = g['v']   # no-slip rolling: what touches the floor goes back at v
        for i in range(st):
            Yb[i + 1] = Yb[i] + v * dt - roll(A, B, g, F[i], U[i], F[i + 1], U[i + 1])
        c0 = sum(Yb[:st + 1]) / (st + 1); hip = RP['thigh_' + s].y
        for i in range(st + 1): Yb[i] += hip - c0 - (g['limp'] * .03 * sg)
        y0, y1 = Yb[st], Yb[0]; sw = (M - st) * dt
        for i in range(st + 1, M + 1):
            x = (i - st) / (M - st); x = x + g['hang'] * math.sin(math.pi * x) ** 2 * x * .5; x = min(1, x); m0, m1 = v * sw * .9, v * sw * (1 - .6 * g['hang'])
            Yb[i] = (2 * x ** 3 - 3 * x * x + 1) * y0 + (x ** 3 - 2 * x * x + x) * m0 + (-2 * x ** 3 + 3 * x * x) * y1 + (x ** 3 - x * x) * m1
        feet[s] = (Yb, Zb, F, U, L, ph, out, st)
    ab = {s: ((RP['calf_' + s] - RP['thigh_' + s]).length, (RP['foot_' + s] - RP['calf_' + s]).length) for s in 'lr'}
    def foot(s, p):   # ankle and ball joint, turns of foot and toes at p
        Yb, Zb, F, U, L, ph, out, st = feet[s]; M = N * SUB; i = int(round(((p - ph) % 1) * M)) % M; i = min(M, i); bj = V((RP['ball_' + s].x * g['wide'] + (.012 * math.sin(math.pi * max(0, (i - st) / (M - st))) * (1 if s == 'l' else -1) if i > st else 0), Yb[i], Zb[i]))
        qf, qt = out @ rot(X, -F[i]), out @ rot(X, -U[i] - g['flat']); return bj + qf @ (RP['foot_' + s] - RP['ball_' + s]), bj, qf, qt
    def pelvis(p):
        a = TAU * p; hard = 1 + 1.6 * g['limp']; b = max(hit(p, .10, .05, .12) * hard, hit(p, .60, .05, .12)); q = rot(Z, -g['yaw'] * math.cos(a - .2)) @ rot(Y, -g['list'] * math.cos(a - TAU * .13)) @ rot(X, g['lean'] * .3)
        dx = g['lat'] * (math.cos(a - TAU * .27) + .18 * math.cos(3 * (a - TAU * .27))); dy = -g['surge'] * math.cos(2 * (a - TAU * .02)); dz = -g['drop'] + g['bob'] * (.55 * math.cos(2 * (a - TAU * .33)) - .9 * b)
        if g['run']: dz = -g['drop'] - g['bob'] * math.cos(2 * (a - TAU * g['duty'] * .5))   # deepest over the standing leg, highest in the air
        return V((dx, dy, dz)), q
    qp0 = idle['pelvis'].to_quaternion(); hipof = lambda d, q, s: RP['pelvis'] + d + q @ (RP['thigh_' + s] - RP['pelvis']); at = [[*pelvis(i / N), {s: foot(s, i / N)[0] for s in 'lr'}] for i in range(N)]
    def reach(mid):   # how far the pelvis must come down, frame by frame, so that no leg would have to be longer than it is
        out = []
        for d, q, an in at:
            over = 0
            for s in 'lr': h = hipof(d, q, s); f = h - an[s]; mx = (ab[s][0] + ab[s][1]) * .985; over = max(over, h.z - an[s].z - math.sqrt(max(1e-4, mx * mx - f.x * f.x - (f.y + mid) ** 2)))
            out.append(over)
        return out
    mid = min((k * .005 for k in range(-30, 31)), key=lambda m: max((V((0, m, 0)) + hipof(d, q, s) - an[s]).length / sum(ab[s]) for d, q, an in at for s in 'lr')); PZ = reach(mid); top = max(PZ); K = [max(PZ[(i + j) % N] for j in (-1, 0, 1)) for i in range(N)]
    for f in feet.values(): f[0][:] = [y - mid for y in f[0]]
    for _ in range(3): K = [(K[i - 1] + 2 * K[i] + K[(i + 1) % N]) / 4 for i in range(N)]
    K = [k + g['level'] * (max(K) - k) for k in K]
    frames = []; tight = 0
    for i in range(N + 1):
        p = (i % N) / N; a = TAU * p; d, qp = pelvis(p); d.z -= K[i % N]; P = {}; lim = g['limp']
        # weight running up the body: every joint a little later than the one under it
        shock = lambda lag: max(hit(p, .10 + lag, .05, .13) * (1 + 1.6 * lim), hit(p, .60 + lag, .05, .13)); cy = lambda lag: g['cyaw'] * math.cos(a - TAU * lag); cr = lambda lag: g['croll'] * math.cos(a - TAU * (.25 + lag))
        def chest(k, lag): return rot(Z, cy(lag) * k) @ rot(Y, cr(lag) * k) @ rot(X, g['lean'] * (.3 + .7 * k) + g['nod'] * shock(lag) * k)
        O = {'pelvis': qp, 'spine_01': qp.slerp(chest(1, .03), .3), 'spine_02': qp.slerp(chest(1, .05), .65), 'spine_03': chest(1, .07)}; hd = 1 - g['head']
        O['neck_01'] = rot(Z, cy(.09) * hd) @ rot(Y, cr(.09) * hd) @ rot(X, g['lean'] * .5 + g['nod'] * .5 * shock(.12)); O['head'] = rot(Z, cy(.12) * hd * .5) @ rot(Y, -cr(.12) * hd * .4) @ rot(X, g['lean'] * .2 + g['nod'] * .7 * shock(.17))
        for s, sg in (('l', 1), ('r', -1)):
            sw = lambda lag: -sg * math.cos(a - TAU * lag); fw = lambda lag: .5 + .5 * sw(lag); C = O['spine_03']; out = rot(Y, -sg * g['open'])   # sw = 1: this arm is in front
            O['clavicle_' + s] = C @ rot(Y, sg * 1.5 * g['nod'] * .4 * shock(.10)) @ rot(Z, -sg * .15 * g['arm'] * sw(.03) * sg); O['upperarm_' + s] = C @ out @ rot(X, (g['back'] if isinstance(g['back'], (int, float)) else g['back'][0 if s == 'l' else 1]) - g['arm'] * sw(.05) + .6 * g['nod'] * shock(.12)); O['lowerarm_' + s] = O['upperarm_' + s] @ rot(X, -g['fold'] - g['elbow'] * fw(.12) + g['nod'] * shock(.17)); O['hand_' + s] = O['lowerarm_' + s] @ rot(X, g['droop'] + .5 * g['elbow'] * math.sin(a - TAU * .2) * -sg + 2 * g['nod'] * shock(.22))
            if g['belly']:   # the little arms at the belly knead the air
                k = g['belly']; w = 2 * a + (0 if s == 'l' else 2.2); O['clavicleB_' + s] = O['spine_01']; O['upperarmB_' + s] = O['spine_01'] @ rot(X, k * .6 * math.sin(w)) @ rot(Z, sg * k * .4 * math.cos(w)); O['lowerarmB_' + s] = O['upperarmB_' + s] @ rot(X, -k * (.5 + .7 * math.sin(w - .9))); O['handB_' + s] = O['lowerarmB_' + s] @ rot(X, -k * 1.2 * math.sin(w - 1.8))
        for n in order:
            q0 = par[n]; base = P[q0] @ rest[q0].inverted() @ rest[n] if q0 else rest[n].copy(); s = n[-1]
            if q0 and n[:-2] not in ('thigh', 'calf', 'foot', 'ball'): base = P[q0] @ idle[q0].inverted() @ idle[n]
            loc = base.translation.copy()
            if n == 'pelvis': loc = RP[n] + d; q = qp @ qp0
            elif q0 is None: P[n] = idle[n].copy(); continue   # the root stands still
            elif n[:-2] == 'thigh':
                ank, bj, qf, qt = foot(s, p); la, lb = ab[s]; E = ank - loc; tight = max(tight, E.length / (la + lb)); Le = max(abs(la - lb) + .004, min(la + lb - .0015, E.length)); u = E.normalized()
                r0 = (RP['foot_' + s] - RP[n]).normalized(); pole0 = RP['calf_' + s] - RP[n]; pole0 = (pole0 - r0 * pole0.dot(r0)).normalized(); sg = 1 if s == 'l' else -1; pole = rot(Z, sg * g['knee'] - g['yaw'] * .5 * math.cos(a)) @ pole0; pole = (pole - u * pole.dot(u)).normalized()
                x = (la * la - lb * lb + Le * Le) / (2 * Le); kn = loc + u * x + pole * math.sqrt(max(0, la * la - x * x)); an = loc + u * Le
                def fr(y, z): y = y.normalized(); z = (z - y * z.dot(y)).normalized(); return M4((y.cross(z), y, z)).transposed()
                P['_h' + s] = math.degrees(math.atan2(loc.y - kn.y, loc.z - kn.z)); q = (fr(kn - loc, pole) @ fr(RP['calf_' + s] - RP[n], pole0).inverted()).to_quaternion() @ rest[n].to_quaternion(); P['_c' + s] = (fr(an - kn, pole) @ fr(RP['foot_' + s] - RP['calf_' + s], pole0).inverted()).to_quaternion() @ rest['calf_' + s].to_quaternion(); P['_f' + s], P['_t' + s] = qf, qt
            elif n[:-2] == 'calf': q = P['_c' + s]
            elif n[:-2] == 'foot': q = P['_f' + s] @ rest[n].to_quaternion()
            elif n[:-2] == 'ball': q = P['_t' + s] @ rest[n].to_quaternion()
            else:
                o = O.get(n); 
                if o is None:   # wings, jaw, … follow their parent; wings give under every landing, tip last
                    if q0 not in O: P[n] = base; continue   # twist bones of the legs
                    o = O[q0]
                    if soft(n): side = [t for t in 'lr' if n.endswith(t)]; h = P['_h' + side[0]] if side else 0; w = {'f': max(0, h), 'c': max(0, h) * .7, 'b': min(0, h), 'q': min(0, h) * .8, 's': h * .4}[n.split('_')[1][0]]; o = o @ rot(X, -g['cloth'] * w)
                    if g['wing'] and n.startswith('wing'): j = int(n[-1]); sg = 1 if n[4] == 'l' else -1; o = o @ rot(Y, sg * g['wing'] * (.35 * math.sin(2 * a - .5 * j) + .8 * shock(.05 + .035 * j))) @ rot(Z, sg * g['wing'] * .4 * math.sin(a - .6 * j))
                O[n] = o; q = o @ idle[n].to_quaternion()
            P[n] = M4.Translation(loc) @ q.to_matrix().to_4x4()
        frames.append(P)
    print('WALK v', g['v'], 'T', round(T, 3), 'steps/s', round(2 / T, 2), 'step', round(g['v'] * T / 2, 3), 'stance', round(mid, 3), 'before the hip, pelvis lowered by', round(top, 3), 'leg used', round(tight, 3)); return frames

def roll(A, B, g, f0, t0, f1, t1):   # how far the touching point travels back in the frame of the ball joint while the foot turns from (f0, t0) to (f1, t1)
    a0, b0, a1, b1 = rot(V((1, 0, 0)), -f0), rot(V((1, 0, 0)), -t0 - g['flat']), rot(V((1, 0, 0)), -f1), rot(V((1, 0, 0)), -t1 - g['flat'])
    best = None
    for L, q0, q1 in ((A, a0, a1), (B, b0, b1)):
        for p in L:
            z = (q0 @ p).z + (q1 @ p).z
            if best is None or z < best[0]: best = (z, p, q0, q1)
    _, p, q0, q1 = best; return (q1 @ p).y - (q0 @ p).y
