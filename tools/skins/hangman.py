# The executioner of SAYONARA "After You", all of him (src/combat/hangman.js): a tall stooped man in a coarse robe, a hide over the shoulders, a deep cowl, and in it nothing but the hood he works in and two wet eyes.
# His clothes are sewn as patterns, put on a body and left to fall: a small cloth solver (hangman_cloth.c, compiled here) drapes them, then he raises one arm, offers the other, bows, and every rest of the cloth is kept.
#   python -I hangman.py outdir [sim] [mesh] [bake] [glb] [look=front,near,...]      (bpy, numpy, scipy, pillow, meshoptimizer, gcc.)  Without a stage named: all of them.
# Space: metres, up +Y, he looks along +Z, his right hand is at -X. 2.05 high; the runtime makes him as big as it needs.
import os, sys, json, struct, ctypes, subprocess, io, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/hangman'; ARGS = sys.argv[2:]; os.makedirs(OUT, exist_ok=True)
STAGES = [a for a in ARGS if '=' not in a] or ['sim', 'mesh', 'bake', 'glb']; OPT = dict(a.split('=', 1) for a in ARGS if '=' in a)
V3 = lambda *a: np.array(a, float); nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

# ---- the body. Bones: 0 pelvis, 1 chest, 2 head, 3/4/5 his right upper arm, forearm, hand, 6/7/8 the left ones
BONES = ['pelvis', 'chest', 'head', 'uaR', 'faR', 'haR', 'uaL', 'faL', 'haL']; PAR = [-1, 0, 1, 1, 3, 4, 1, 6, 7]
PEL, SPI, NEK, SHO, UA, FA = V3(0, 1.02, 0), V3(0, 1.20, -0.02), V3(0, 1.71, 0.02), V3(0.280, 1.632, -0.010), 0.340, 0.305
def arm(e, wrist, pole, lift=(0, 0, 0)): return dict(w=np.array(wrist, float), p=np.array(pole, float), s=np.array(lift, float))
# a pose: pelvis, chest, head as (x, y, z) angles; each arm: where the wrist is, where the elbow points, how far the shoulder goes with it; the hand: where the fingers point, where its back looks
POSE = {
 'dress': dict(pel=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), R=arm(-1, (-0.70, 1.21, 0.05), (0, 0.2, -1)), L=arm(1, (0.70, 1.21, 0.05), (0, 0.2, -1)), hR=((-0.7, -0.7, 0.1), (-0.7, 0.7, 0)), hL=((0.7, -0.7, 0.1), (0.7, 0.7, 0))),
 'rest': dict(pel=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), R=arm(-1, (-0.405, 1.055, 0.150), (-0.45, 0, -1)), L=arm(1, (0.415, 1.075, 0.120), (0.45, 0, -1)), hR=((0.05, -0.93, 0.36), (-0.88, 0.05, 0.40)), hL=((-0.02, -0.95, 0.30), (0.90, 0.05, 0.35))),
 'side': dict(pel=(0, 0, 0), chest=(0, 0, 0.03), head=(0, 0, 0), R=arm(-1, (-0.800, 1.86, 0.12), (-0.3, -1, -0.3), (0.01, 0.03, 0)), L=arm(1, (0.52, 1.20, 0.22), (0.5, -0.3, -1)), hR=((-0.6, 0.7, 0.3), (-0.7, -0.6, -0.4)), hL=((0.5, -0.5, 0.7), (0.5, -0.6, -0.4))),
 'offer': dict(pel=(0, 0, 0.012), chest=(0.02, 0.05, 0.075), head=(0.10, -0.05, -0.07), R=arm(-1, (-0.415, 2.205, 0.135), (-0.9, -0.25, 0.35), (0.030, 0.055, 0.0)), L=arm(1, (0.625, 1.270, 0.255), (0.35, -0.75, -0.8), (0.01, -0.01, 0.02)), hR=((0.10, 0.55, 0.82), (-0.95, 0.20, 0.25)), hL=((0.76, -0.06, 0.65), (0.10, -0.99, 0.0))),
 'bow': dict(pel=(0.10, 0, 0), chest=(0.50, 0.03, 0.02), head=(0.24, 0, 0), R=arm(-1, (-0.400, 0.975, 0.330), (-0.5, 0.2, -1)), L=arm(1, (0.075, 1.285, 0.560), (1, -0.35, 0.1), (-0.02, 0, 0.02)), hR=((0.06, -0.97, 0.22), (-0.90, 0.05, 0.38)), hL=((-0.93, 0.34, -0.02), (0.02, 0.35, 0.93))),
}
def mix_pose(a, b, k):
    m = lambda p, q: np.asarray(p, float) * (1 - k) + np.asarray(q, float) * k; o = {q: m(a[q], b[q]) for q in ('pel', 'chest', 'head')}
    for s in 'RL': o[s] = {q: m(a[s][q], b[s][q]) for q in 'wps'}; o['h' + s] = (m(a['h' + s][0], b['h' + s][0]), m(a['h' + s][1], b['h' + s][1]))
    return o
def frame(d, up): d = nrm(np.asarray(d, float)); u = np.asarray(up, float); u = nrm(u - d * (u @ d)); return np.stack([d, u, np.cross(d, u)], 1)
def solve(P):   # → for every bone where its joint is and how it stands (a frame of its own for the limbs, a turn from rest for the trunk)
    E = lambda a: ry(a[1]) @ rx(a[0]) @ rz(a[2]); R0 = E(P['pel']); R1 = R0 @ E(P['chest']); R2 = R1 @ E(P['head']); p1 = PEL + R0 @ (SPI - PEL); p2 = p1 + R1 @ (NEK - SPI); F = [(PEL, R0), (p1, R1), (p2, R2)]
    for s, e in (('R', -1), ('L', 1)):
        A = P[s]; sh = p1 + R1 @ (SHO * V3(e, 1, 1) + A['s'] * V3(1, 1, 1) - SPI); d = A['w'] - sh; l = np.linalg.norm(d); L = min(l, (UA + FA) * 0.997); d = d / l; a = (UA * UA + L * L - FA * FA) / (2 * L); h = np.sqrt(max(UA * UA - a * a, 0)); p = A['p'] - d * (A['p'] @ d); p = nrm(p); el = sh + d * a + p * h; wr = sh + d * L
        H = frame(*P['h' + s]); F += [(sh, frame(el - sh, p)), (el, frame(wr - el, H[:, 1])), (wr, H)]      # the forearm turns with the hand: that is what its two bones are for
    return F
REST = solve(POSE['rest'])
def bones(P):   # the turn and the shift of every bone from the rest pose
    o = []
    for (p, R), (q, Q) in zip(solve(P), REST): T = R @ Q.T; o.append((T, p - T @ q))
    return o
CAPS = [   # what the cloth lies on: bone, from, to, radii. Written where they are at rest; the arms along their bones
 (0, (-0.105, 1.00, 0.00), (0.105, 1.00, 0.00), 0.165, 0.165), (0, (-0.075, 1.10, 0.045), (0.075, 1.10, 0.045), 0.165, 0.165), (0, (-0.115, 0.95, 0), (-0.150, 0.52, 0.03), 0.105, 0.078), (0, (0.115, 0.95, 0), (0.140, 0.52, 0.05), 0.105, 0.078), (0, (-0.150, 0.52, 0.03), (-0.160, 0.05, -0.01), 0.072, 0.055), (0, (0.140, 0.52, 0.05), (0.155, 0.05, 0.03), 0.072, 0.055),
 (1, (-0.085, 1.24, 0.040), (0.085, 1.24, 0.040), 0.180, 0.180), (1, (-0.125, 1.43, 0.010), (0.125, 1.43, 0.010), 0.168, 0.168), (1, (-0.10, 1.53, -0.025), (0.10, 1.53, -0.025), 0.125, 0.125), (1, (0, 1.665, -0.03), (-0.255, 1.632, -0.015), 0.092, 0.086), (1, (0, 1.665, -0.03), (0.255, 1.632, -0.015), 0.092, 0.086),
 (1, (0, 1.62, -0.03), (0, 1.80, 0.055), 0.078, 0.070), (2, (0, 1.885, 0.075), (0, 1.850, 0.105), 0.112, 0.105), (2, (0, 1.80, 0.120), (0, 1.79, 0.150), 0.070, 0.050)]
SHR = [(0.0, UA, 0.082, 0.060), (0.0, FA, 0.066, 0.043), (0.0, 0.115, 0.042, 0.044)]
def caps(P):
    B = bones(P); F = solve(P); a, b, r = [], [], []
    for k, p, q, r0, r1 in CAPS: T, t = B[k]; a.append(T @ V3(*p) + t); b.append(T @ V3(*q) + t); r.append((r0, r1))
    for k in range(3, 9): u, v, r0, r1 = SHR[(k - 3) % 3]; o, R = F[k]; a.append(o + R[:, 0] * u); b.append(o + R[:, 0] * v); r.append((r0, r1))
    return np.array(a, np.float32), np.array(b, np.float32), np.array(r, np.float32)
NC = len(CAPS) + 6

# ---- the patterns. Each is a net of nu × nv threads: where it starts, how long every thread is when nothing pulls, what holds it and how stiff it is
class Cloth: pass
def net(name, X, W, H, closed, thick, bend, pins, inflate, mask, fric=0.35, mass=1.0):   # X (nv, nu, 3); W (nv, nu): width of each cell; H (nv-1, nu): height
    c = Cloth(); c.name, c.X, c.W, c.H, c.closed, c.thick, c.bend, c.pins, c.inflate, c.mask, c.fric, c.mass = name, X.astype(np.float32), W, H, closed, thick, bend, pins, inflate, mask, fric, mass; c.nv, c.nu = X.shape[:2]; return c
RNG = np.random.default_rng(4)
def wob(a, n, seed, lo=2): g = np.random.default_rng(seed); return sum(g.normal() / np.sqrt(k) * np.cos(k * a + g.uniform(0, 7)) for k in range(lo, lo + n))      # a line round him that never repeats itself
BELT = 1.055
def robe():
    nu = 336; a = np.arange(nu) / nu * 2 * np.pi; up, dn = 36, 86; Y, S, R, Pn = [], [], [], []; sx, sz = np.sin(a), np.cos(a); out = []; W = []
    ga = np.cumsum(1 + 0.55 * wob(a, 9, 3) * 0.35); ga = ga / ga[-1] * 2 * np.pi      # the gathers are not even
    for j in range(up + 1 + dn):
        if j <= up: t = j / up; top = 1.60 - 0.10 * np.abs(sx) ** 6; y = top * (1 - t) + BELT * t; rx_ = np.interp(t, [0, 0.4, 0.8, 1], [0.250, 0.290, 0.285, 0.262]); rz_ = np.interp(t, [0, 0.4, 0.8, 1], [0.165, 0.182, 0.205, 0.205]); zc = np.interp(t, [0, 1], [-0.015, 0.025]); w = np.interp(t, [0, 0.5, 1], [1.70, 2.10, 2.40]) 
        else: t = (j - up) / dn; y = BELT * (1 - t) + 0.030 * t + 0 * sx; rx_ = 0.262 + 0.20 * t ** 0.8; rz_ = 0.212 + 0.20 * t ** 0.8; zc = 0.025; w = 2.45 + 1.85 * t
        g = 1 + 0.050 * np.sin(ga * 27) * np.clip(np.abs(t - 0) if j > up else t, 0.25, 1) + 0.012 * wob(a, 12, 7); out.append(np.stack([sx * rx_ * g, y, sz * rz_ * g + zc], 1)); W.append(np.full(nu, w / nu) * (1 + 0.25 * wob(a, 6, 11) * 0.4))
    X = np.array(out); H = np.linalg.norm(np.diff(X, axis=0), axis=-1); H = np.repeat(H.mean(1, keepdims=True), nu, 1); H[:up] = np.linalg.norm(np.diff(X[:up + 1], axis=0), axis=-1).mean(0)[None] * 1.11; H[up:] = (BELT - 0.030) / dn * (1.0 + 0.012 * wob(a, 5, 21))[None]
    pins = {0: ('hard', 1), up: ('hard', 0)}; return net('robe', X, np.array(W), H, True, 0.0052, 5e-6, pins, 0.004, [k for k in range(NC) if k < 12])
def cape():   # the hide: as wide as it is, with the legs of the beast still hanging
    nu, nv, L = 224, 52, 0.590; a = np.arange(nu) / nu * 2 * np.pi; X, W = [], []; T = np.array([(0, 0.118, 0.105, 1.735), (0.10, 0.180, 0.145, 1.755), (0.22, 0.300, 0.210, 1.738), (0.36, 0.430, 0.290, 1.650), (0.60, 0.620, 0.420, 1.500), (1, 0.860, 0.580, 1.26)])
    for j in range(nv): t = j / (nv - 1); r1, r2, y = (np.interp(t, T[:, 0], T[:, i]) for i in (1, 2, 3)); X.append(np.stack([np.sin(a) * r1, np.full(nu, y), np.cos(a) * r2 - 0.01 + 0.02 * t], 1)); s = t * L; W.append(np.full(nu, (0.74 + s * 4.3) / nu) * (1 + 0.10 * wob(a, 5, 31)))
    X = np.array(X); H = np.full((nv - 1, nu), L / (nv - 1)); return net('cape', X, np.array(W), H, True, 0.0062, 4e-7, {0: ('soft', 1, 2e-6), 1: ('soft', 1, 1e-5)}, 0.018, [k for k in range(NC) if k not in (2, 3, 4, 5, 12, 13)], 0.36, 1.6)
def cowl():   # a ring round the face that goes back over the crown and down on to the shoulders. a = 0 is the chin
    nu, nv = 208, 74; a = np.arange(nu) / nu * 2 * np.pi; c, s = np.cos(a), np.sin(a)
    # rings: tilt of its plane (0 upright, 90 lying), the near point (y, z), how far to the far point, half its width
    K = np.array([(0, -8, 1.715, 0.262, 0.345, 0.122), (0.10, 4, 1.708, 0.236, 0.358, 0.138), (0.24, 34, 1.695, 0.195, 0.385, 0.155), (0.40, 66, 1.685, 0.175, 0.350, 0.158), (0.54, 88, 1.675, 0.170, 0.300, 0.158), (0.70, 92, 1.665, 0.200, 0.340, 0.205), (0.85, 92, 1.635, 0.230, 0.410, 0.270), (1, 92, 1.590, 0.255, 0.470, 0.320)])
    def rings(K):
        X = []
        for j in range(nv): t = j / (nv - 1); th, y, z, D, w = (np.interp(t, K[:, 0], K[:, i]) for i in range(1, 6)); th = np.radians(th); e = V3(0, np.cos(th), -np.sin(th)); k = (1 - c) / 2; X.append(V3(0, y, z)[None] + e[None] * (k * D)[:, None] + V3(1, 0, 0)[None] * (s * w * (1 + 0.10 * c * (t < 0.5)))[:, None])
        return np.array(X)
    Q = K.copy(); Q[5:, 2:] = [(1.760, 0.225, 0.400, 0.235), (1.750, 0.315, 0.580, 0.345), (1.695, 0.385, 0.720, 0.440)]; S, X = rings(Q), rings(K)      # it is put on over the hide, when that has settled
    X = np.array(X); X[..., 2] += 0.004 * wob(a, 8, 5)[None]; d = np.linalg.norm(np.roll(X, -1, 1) - X, axis=-1); t = np.arange(nv) / (nv - 1); W = d * np.interp(t, [0, 0.1, 0.35, 0.6, 0.85, 1], [1.0, 1.04, 1.16, 1.42, 1.22, 1.16])[:, None]; H = np.linalg.norm(np.diff(X, axis=0), axis=-1) * np.interp(t[:-1], [0, 0.2, 0.5, 0.8, 1], [1.02, 1.12, 1.35, 1.20, 1.05])[:, None] + 0.0006; S[..., 2] += 0.004 * wob(a, 8, 5)[None]
    return net('cowl', S, W, H, True, 0.0050, 3e-6, {0: ('soft', 2, 1.2e-5), 1: ('soft', 2, 3e-5), 2: ('soft', 2, 9e-5)}, 0.042, [7, 8, 9, 10, 11, 12, 13, 14, 17], 0.45)
def sleeve(e):
    nu, nv, L = 96, 66, 0.690 if e < 0 else 0.655; a = np.arange(nu) / nu * 2 * np.pi; F = solve(POSE['dress']); k = 3 if e < 0 else 6; (o, R), (q, Q), (w, _) = F[k], F[k + 1], F[k + 2]; X, W = [], []
    for j in range(nv): t = j / (nv - 1); s = t * L - 0.03; p = o + R[:, 0] * s if s < UA else q + Q[:, 0] * (s - UA); r = np.interp(t, [0, 0.2, 0.55, 1], [0.096, 0.100, 0.098, 0.125]); X.append(p[None] + (R[:, 1][None] * np.sin(a)[:, None] + R[:, 2][None] * np.cos(a)[:, None]) * (r * (1 + 0.03 * wob(a, 8, 40 + (e > 0))))[:, None]); W.append(np.full(nu, np.interp(t, [0, 0.25, 0.55, 0.8, 1], [0.66, 0.64, 0.56, 0.80, 1.06]) / nu))
    m = [6, 7, 8] + ([14, 15, 16] if e < 0 else [17, 18, 19]); return net('sleeveR' if e < 0 else 'sleeveL', np.array(X), np.array(W), np.full((nv - 1, nu), L / (nv - 1) * 1.05), True, 0.0050, 4e-6, {0: ('hard', 3 if e < 0 else 6), 1: ('soft', 3 if e < 0 else 6, 1e-5)}, 0.003, m, 0.60)
CLOTHES = [robe, lambda: sleeve(-1), lambda: sleeve(1), cape, cowl]

SHOW = [('dress', 0.0), ('dress', 1.5), ('rest', 2.3), ('rest', 3.9), ('side', 4.4), ('offer', 4.9), ('offer', 6.5), ('side', 7.0), ('rest', 7.5), ('bow', 8.3), ('bow', 9.9)]; KEEP = {'rest': 3.88, 'offer': 6.48, 'bow': 9.88}
def at(t):
    for (a, ta), (b, tb) in zip(SHOW, SHOW[1:]):
        if t <= tb: return mix_pose(POSE[a], POSE[b], float(ss(ta, tb, t)))
    return POSE[SHOW[-1][0]]
def sim():
    so = OUT + '/cloth.so'; subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so, HERE + '/hangman_cloth.c', '-lm']); lib = ctypes.CDLL(so); C = [f() for f in CLOTHES]; ptr = lambda A: A.ctypes.data_as(ctypes.c_void_p)
    X, Wm, Th, Pid, Gi, Goal, Gc, Gb, CI, CJ, CR, CC, CT = [[] for _ in range(13)]; base = 0
    for k, c in enumerate(C):
        nv, nu = c.nv, c.nu; I = base + np.arange(nv * nu).reshape(nv, nu); X.append(c.X.reshape(-1, 3)); w = np.full((nv, nu), 1 / c.mass, np.float32); gc = np.full((nv, nu), -1.0, np.float32); gb = np.zeros((nv, nu), np.int32); th = np.minimum(c.thick, 0.42 * np.minimum(c.W, np.vstack([c.H, c.H[-1:]])))
        for r, p in c.pins.items():
            gb[r] = p[1]
            if p[0] == 'hard': w[r] = 0; gc[r] = 0
            else: gc[r] = p[2]
        Wm.append(w.ravel()); Gc.append(gc.ravel()); Gb.append(gb.ravel()); Th.append(th.astype(np.float32).ravel()); Pid.append(np.full(nv * nu, k, np.int32)); Gi.append(np.stack(np.meshgrid(np.arange(nv), np.arange(nu), indexing='ij'), -1).reshape(-1, 2))
        def add(A, B, L, cc, ty): CI.append(A.ravel()); CJ.append(B.ravel()); CR.append(np.broadcast_to(L, A.shape).ravel()); CC.append(np.full(A.size, cc)); CT.append(np.full(A.size, ty))
        W, H, r1, r2 = c.W, c.H, np.roll(I, -1, 1), np.roll(I, -2, 1); W2 = W + np.roll(W, -1, 1); add(I, r1, W, 2e-8, 0); add(I[:-1], I[1:], H, 1e-8, 0); Dg = np.hypot((W[:-1] + W[1:]) / 2, H); add(I[:-1], r1[1:], Dg, 1.5e-6, 0); add(r1[:-1], I[1:], Dg, 1.5e-6, 0)
        add(I, r2, W2 * 0.985, c.bend, 1); add(I[:-2], I[2:], (H[:-1] + H[1:]) * 0.985, c.bend, 1); r4 = np.roll(I, -4, 1); add(I, r4, (W2 + np.roll(W2, -2, 1)) * 0.93, c.bend * 5, 1); add(I[:-4], I[4:], (H[:-3] + H[1:-2] + H[2:-1] + H[3:]) * 0.93, c.bend * 5, 1); base += nv * nu
    cat = lambda A, t: np.ascontiguousarray(np.concatenate(A).astype(t)); X, Wm, Gc, Gb, Th, Pid, Gi, CI, CJ, CR, CC, CT = cat(X, np.float32), cat(Wm, np.float32), cat(Gc, np.float32), cat(Gb, np.int32), cat(Th, np.float32), cat(Pid, np.int32), cat(Gi, np.int32), cat(CI, np.int32), cat(CJ, np.int32), cat(CR, np.float32), cat(CC, np.float32), cat(CT, np.int32)
    N = len(X); o = np.random.default_rng(1).permutation(len(CI) // 64 + 1); o = (o[:, None] * 64 + np.arange(64)).ravel(); o = o[o < len(CI)]; CI, CJ, CR, CC, CT = (np.ascontiguousarray(A[o]) for A in (CI, CJ, CR, CC, CT)); print('threads', N, 'springs', len(CI), flush=True)
    V = np.zeros_like(X); mask = np.zeros((len(C), NC), np.int32); To = np.array([c.thick * 1.15 for c in C], np.float32); infl = np.array([c.inflate for c in C], np.float32); fr = np.array([c.fric for c in C], np.float32); nus = np.array([c.nu for c in C], np.int32)
    for k, c in enumerate(C): mask[k, c.mask] = 1
    # a pin remembers where it is on its bone when he is dressed
    B0 = bones(at(0)); loc = np.zeros((N, 3)); pinned = Gc >= 0
    for b in range(9): m = pinned & (Gb == b); T, t = B0[b]; loc[m] = (X[m] - t) @ T
    def goals(P):
        G = X.copy(); B = bones(P)
        for b in range(9):
            m = pinned & (Gb == b)
            if m.any(): T, t = B[b]; G[m] = loc[m] @ T.T + t
        return np.ascontiguousarray(G.astype(np.float32))
    dt, sub = 1 / 60, int(OPT.get('sub', 16)); t = 0.0; A0, B_, R_ = caps(at(0)); G0 = goals(at(0)); w_ = None; keep = {}; f = 0; end = float(OPT.get('until', SHOW[-1][1])); import time; t0 = time.time()
    while t < end - 1e-6:
        if f == 0: w_ = Wm.copy(); Wm[Pid == 4] = 0; G_ = X.copy()
        if t > 0.75 and w_ is not None: Wm[:] = w_; w_ = None
        P = at(t + dt); A1, B1, _ = caps(P); G1 = goals(P)
        if w_ is not None: G1[Pid == 4] = G_[Pid == 4]
        calm = t < 1.5 or any(abs(t - q) < 0.6 for q in KEEP.values())
        lib.frame(N, ptr(X), ptr(V), ptr(Wm), ptr(Th), ptr(To), ptr(Pid), ptr(Gi), ptr(nus), ptr(Gc), ptr(G0), ptr(G1), len(CI), ptr(CI), ptr(CJ), ptr(CR), ptr(CC), ptr(CT), NC, ptr(A0), ptr(B_), ptr(A1), ptr(B1), ptr(R_), ptr(mask), ptr(infl), ptr(fr), ctypes.c_float(dt), sub, ctypes.c_float(6.0 if calm else 1.6), ctypes.c_float(t))
        A0, B_, G0 = A1, B1, G1; t += dt; f += 1
        for q, w in KEEP.items():
            if q not in keep and t >= w: keep[q] = X.copy()
        if f % 60 == 0: print(f'{t:.2f}s  {time.time() - t0:.0f}s  low {X[:, 1].min():.3f} speed {np.abs(V).max():.2f} mean {np.linalg.norm(V, axis=1).mean():.4f}', flush=True); np.save(OUT + '/now.npy', X)
    keep.setdefault('rest', X.copy()); keep.setdefault('offer', X.copy()); keep.setdefault('bow', X.copy()); np.savez(OUT + '/sim.npz', **keep, W=np.concatenate([c.W.ravel() for c in C]), H=np.concatenate([np.vstack([c.H, c.H[-1:]]).ravel() for c in C]), pid=Pid, gi=Gi, nus=nus, nvs=[c.nv for c in C])
if 'sim' in STAGES: sim()

# ---- from the cloth to the figure. Every garment keeps its net (that is its map), thinned only where it is smooth in all three poses
S = 1024; RECT = {'robe': (0, 0, 1024, 428), 'cape': (0, 432, 510, 260), 'cowl': (514, 432, 510, 260), 'sleeveR': (0, 696, 300, 284), 'sleeveL': (304, 696, 300, 284), 'hand': (608, 696, 256, 284), 'hood': (868, 696, 156, 284), 'rope': (0, 988, 1024, 32)}
NAMES = ['robe', 'sleeveR', 'sleeveL', 'cape', 'cowl']; KIND = {'robe': 0, 'sleeveR': 0, 'sleeveL': 0, 'cape': 1, 'cowl': 2, 'hood': 3, 'eye': 4, 'hand': 5, 'rope': 6, 'line': 7}; BUDGET = {'robe': 1680, 'sleeveR': 400, 'sleeveL': 420, 'cape': 850, 'cowl': 900, 'hand': 470, 'hood': 120}      # six thousand for all of him: what is finer than that is in the maps
def nets():   # the three rests of every garment as nets (nv, nu + 1, 3), cut open down the back
    Z = np.load(OUT + '/sim.npz'); o, b = {}, 0
    for n, nu, nv in zip(NAMES, Z['nus'], Z['nvs']):
        c = Cloth(); c.nu, c.nv = int(nu), int(nv); g = slice(b, b + nu * nv); roll = nu // 2; f = lambda A: (lambda B: np.concatenate([B, B[:, :1]], 1))(np.roll(A[g].reshape(nv, nu, -1), roll, 1)); c.P = {k: f(Z[k]).astype(float) for k in KEEP}; c.W, c.H = f(Z['W'])[..., 0], f(Z['H'])[..., 0]; b += nu * nv
        U = np.concatenate([np.zeros((nv, 1)), np.cumsum(c.W[:, :-1], 1)], 1); c.U = U - U[:, -1:] / 2; c.V = np.concatenate([np.zeros((1, nu + 1)), np.cumsum(c.H[:-1], 0)], 0); o[n] = c      # how far round and how far down in the cloth itself, metres
    return o
def netnormals(P): a = np.gradient(P, axis=1); a[:, 0] = a[:, -1] = (P[:, 1] - P[:, -2]) / 2; return nrm(np.cross(np.gradient(P, axis=0), a))
def lbs(P, W, pose): B = bones(POSE[pose]); return sum(W[:, i:i + 1] * (P @ B[i][0].T + B[i][1]) for i in range(9))
def weights(n, P, c, uv):
    W = np.zeros((len(P), 9)); x, y = P[:, 0], P[:, 1]; t = uv[:, 1]
    if n == 'robe': W[:, 1] = ss(1.06, 1.40, y); W[:, 0] = 1 - W[:, 1]; loose = np.clip((1.04 - y) / 1.0, 0, 1) ** 1.3
    elif n == 'cape': k = 0.85 * ss(0.17, 0.36, np.abs(x)); W[:, 3] = k * (x < 0); W[:, 6] = k * (x > 0); W[:, 1] = 1 - k; loose = 0.30 * t ** 1.6
    elif n == 'cowl': W[:, 2] = 1 - ss(0.38, 0.64, t); W[:, 1] = 1 - W[:, 2]; loose = 0.10 * np.sin(np.pi * np.clip(t, 0, 1)) + 0.12 * ss(0.7, 1, t)
    else: b = 3 if n[-1] == 'R' else 6; o, R = REST[b]; q, Q = REST[b + 1]; s = np.where((P - q) @ R[:, 0] > 0, UA + (P - q) @ Q[:, 0], (P - o) @ R[:, 0]); f = ss(UA - 0.08, UA + 0.08, s); k = 0.5 * (1 - ss(0, 0.12, s)); W[:, b + 1] = f; W[:, 1] = k * (1 - f); W[:, b] = (1 - k) * (1 - f); loose = 0.55 * ss(0.35, 1, t) ** 1.5
    return W, loose
def thin(P, attr, wts, F, target, lock=False):   # meshoptimizer: a subset of the same points, so whatever they knew they still know
    from meshoptimizer._loader import lib; z, f, p = ctypes.c_size_t, ctypes.c_float, ctypes.c_void_p; g = lib.meshopt_simplifyWithAttributes; g.argtypes, g.restype = [p, p, z, p, z, z, p, z, p, z, p, z, f, ctypes.c_uint, p], z; q = lambda A: A.ctypes.data_as(p)
    idx, X, A, w = F.astype(np.uint32).ravel(), np.ascontiguousarray(P, np.float32), np.ascontiguousarray(attr, np.float32), np.array(wts, np.float32); dst = np.zeros_like(idx); n = g(q(dst), q(idx), len(idx), q(X), len(X), 12, q(A), 4 * A.shape[1], q(w), len(w), None, target * 3, 1.0, 0, None); G = dst[:n].reshape(-1, 3).astype(int); u, i = np.unique(G, return_inverse=True); return u, i.reshape(-1, 3)
def place(n, uv): x, y, w, h = RECT[n]; return np.stack([(x + 0.5 + uv[:, 0] * (w - 1)) / S, (y + 0.5 + uv[:, 1] * (h - 1)) / S], 1)
def tube(C, r, sides, rep, up=(0, 0, 1)):   # a rope along points C; it is a strip of the sheet that repeats along itself
    C = np.asarray(C, float); T = nrm(np.gradient(C, axis=0)); u = np.asarray(up, float); P, UV, F = [], [], []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; r = np.broadcast_to(r, (len(C),))
    for i in range(len(C)):
        a = nrm(np.cross(T[i], u)); u = np.cross(a, T[i])
        for k in range(sides + 1): q = k / sides * 2 * np.pi; P.append(C[i] + r[i] * (a * np.cos(q) + u * np.sin(q))); UV.append((L[i] * rep, k / sides))
    m = sides + 1
    for i in range(len(C) - 1):
        for k in range(sides): a = i * m + k; F += [(a, a + 1, a + m), (a + 1, a + m + 1, a + m)]
    x, y, w, h = RECT['rope']; UV = np.array(UV); return np.array(P), np.stack([UV[:, 0], (y + 1 + UV[:, 1] * (h - 2)) / S], 1), np.array(F)

# ---- his hands are the hunter's own (arms.glb), taken by their joints: one closed round a rope, one open
FN = ['point', 'middle', 'ring', 'pink', 'thumb']; HB = 1.17
def Rm(ax, a): a = np.radians(a); ax = nrm(np.array(ax, float)); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def bare():
    b = open(ROOT + '/src/assets/weapons/arms.glb', 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); off = 28 + l
    def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(b, t, a['count'] * n, off + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    p = next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name'] == 'bare'); A = p['attributes']; V, N, UV, J, W, F = acc(A['POSITION']).astype(float), acc(A['NORMAL']).astype(float), acc(A['TEXCOORD_0']).astype(float), acc(A['JOINTS_0']), acc(A['WEIGHTS_0']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int); par = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
    wp = lambda i: np.array(j['nodes'][i].get('translation', [0, 0, 0]), float) + (wp(par[i]) if i in par else 0); jn = j['skins'][0]['joints']; names = [j['nodes'][i]['name'] for i in jn]; pos = {n: wp(i) for n, i in zip(names, jn)}; F = F[(V[F][:, :, 0] < 0).all(1)]; u, i = np.unique(F, return_inverse=True); D = np.zeros((len(u), len(names))); W = W / W.sum(1, keepdims=True)
    for k in range(4): np.add.at(D, (np.arange(len(u)), J[u, k]), W[u, k])
    return V[u], N[u], UV[u], D, names, pos, i.reshape(-1, 3)
def pose_hand(H, flex, spread, thumb, twist=0):   # flex: three angles down for each finger; thumb: (turn in, three bends)
    V, N, UV, W, names, Jt, F = H; M = {n: (np.eye(3), np.zeros(3)) for n in names}
    for f in FN:
        R, t = np.eye(3), np.zeros(3); d = nrm(Jt[f'R_{f}3'] - Jt[f'R_{f}1']); ax = nrm(np.cross(d, (0, 1.0, 0))) if f != 'thumb' else nrm(np.cross(d, (0.45, 0.35, 0.82)))
        for j in range(4):
            n = f'R_{f}{j + 1}'; c = Jt[n]; an = (thumb[1 + j] if f == 'thumb' else flex[f][j]) if j < 3 else 0; q, half = Rm(ax, -an), Rm(ax, -an / 2)
            if j == 0: s = Rm((0, 1, 0), spread.get(f, 0)) if f != 'thumb' else Rm((-1, 0, 0), thumb[0]); q, half = s @ q, s @ half
            if n + 'h' in M: Rh = R @ half; M[n + 'h'] = (Rh, R @ c + t - Rh @ c)
            Rn = R @ q; t = R @ c + t - Rn @ c; R = Rn; M[n] = (R, t)
    P, Q = np.zeros_like(V), np.zeros_like(V)
    for i, n in enumerate(names):
        if W[:, i].any(): R, t = M[n]; P += W[:, i:i + 1] * (V @ R.T + t); Q += W[:, i:i + 1] * (N @ R.T)
    w = Jt['R_wrist']; return (P - w) * HB, nrm(Q), V[:, 0] - w[0]
GRIP = dict(flex={'point': (62, 84, 48), 'middle': (66, 88, 50), 'ring': (70, 86, 52), 'pink': (74, 80, 50)}, spread={'point': 0, 'ring': 0, 'pink': 0}, thumb=(38, 14, 34, 30))
OPEN = dict(flex={'point': (4, 12, 8), 'middle': (10, 18, 12), 'ring': (16, 24, 16), 'pink': (20, 28, 18)}, spread={'point': 7, 'middle': 1, 'ring': -4, 'pink': -11}, thumb=(-4, 2, 8, 12))
def hands():   # → for each: high points, normals, uv, triangles, weights; laid on his arms as they are at rest
    H = bare(); uv = H[2]; a = uv[:, 1] > .667; uv = np.where(a[:, None], np.stack([.56 + uv[:, 0] * .78, .705 + (uv[:, 1] - .667) * .86], 1), uv / .7); o = {}
    for s, e, P in (('R', -1, GRIP), ('L', 1, OPEN)):
        p, n, x = pose_hand(H, **P); F = H[6]
        if e > 0: p, n, F = p * V3(-1, 1, 1), n * V3(-1, 1, 1), F[:, ::-1]
        b = 3 if e < 0 else 6; f = 1 - ss(-0.02, 0.055, x * 1.0); B = V3(-e * 0 + e, 1, 1); L = np.stack([p[:, 0] * e, p[:, 1], p[:, 2] * e], 1); q, Q = REST[b + 2]; q1, Q1 = REST[b + 1]      # in the frame of a limb: along it, its back, across
        if e > 0: L[:, 1:] *= (1 - 0.42 * ss(-0.05, -0.20, L[:, 0]))[:, None]      # the sleeve lies on this one: nothing of it may look through
        A, C = L @ Q.T + q, L @ Q1.T + q1 + Q1[:, 0] * FA; f = ss(-0.030, 0.030, L[:, 0])[:, None]; W = np.zeros((len(p), 9)); W[:, b + 2] = f[:, 0]; W[:, b + 1] = 1 - f[:, 0]; Ln = np.stack([n[:, 0] * e, n[:, 1], n[:, 2] * e], 1); keep = (L[F][:, :, 0] > -0.27).all(1)
        o[s] = dict(P=A * f + C * (1 - f), N=nrm((Ln @ Q.T) * f + (Ln @ Q1.T) * (1 - f)), uv=uv, F=F[keep], W=W, L=L)
    return o
def hood():
    b = open(ROOT + '/src/assets/skins/headsman.glb', 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); off = 28 + l; p = next(m for m in j['meshes'] if m['name'] == 'hood')['primitives'][0]
    def acc(i, t, n): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; return np.frombuffer(b, t, a['count'] * n, off + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    V, C, F = acc(p['attributes']['POSITION'], '<f4', 3).astype(float) / 0.052, acc(p['attributes']['COLOR_0'], '<u2', 4) / 65535, acc(p['indices'], '<u2', 1).reshape(-1, 3).astype(int); k = (V[F][:, :, 2].min(1) > -0.10) & (V[F][:, :, 1].min(1) > -0.62); F = F[k]; u, i = np.unique(F, return_inverse=True); return V[u], C[u, :3], i.reshape(-1, 3)
HOOD = lambda V: V * V3(0.250, 0.250, 0.250) + V3(0, 1.868, 0.082)
def shade(P, F, key=None):   # smooth normals that do not know about the cut in the map (the runtime does the same)
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); _, i = np.unique(np.round((P if key is None else key) * 2e4).astype(int), axis=0, return_inverse=True); i = i.ravel(); N = np.zeros((i.max() + 1, 3))
    for k in range(3): np.add.at(N, i[F[:, k]], n)
    return nrm(N[i])
def mesh():
    C = nets(); parts = []      # name, P, uv, F, W, loose, {pose: P}
    for n, c in C.items():
        I = np.arange(c.nv * (c.nu + 1)).reshape(c.nv, -1); F = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); g = np.stack(np.meshgrid(np.linspace(0, 1, c.nu + 1), np.linspace(0, 1, c.nv)), -1).reshape(-1, 2); P = {k: v.reshape(-1, 3) for k, v in c.P.items()}
        N = np.concatenate([netnormals(c.P[k]).reshape(-1, 3) * 0.035 for k in KEEP], 1); u, G = thin(P['rest'], np.concatenate([P['offer'], P['bow'], N], 1), [1.0] * 3 + [0.8] * 3 + [1] * 9, F, BUDGET[n]); R = {k: v[u] for k, v in P.items()}; W, lo = weights(n, R['rest'], c, g[u]); parts.append([n, R['rest'], place(n, g[u]), G, W, lo, R]); print(n, len(u), len(G), flush=True)
    rigid = lambda n, P, uv, F, W, lo=0.0: parts.append([n, P, uv, F, W, np.broadcast_to(lo, (len(P),)).astype(float), {k: lbs(P, W, k) if k != 'rest' else P for k in KEEP}])
    for s, h in hands().items(): u, G = thin(h['P'], h['N'] * 0.012, [1] * 3, h['F'], BUDGET['hand']); rigid('hand', h['P'][u], place('hand', h['uv'][u]), G, h['W'][u]); print('hand', s, len(u), len(G))
    V, K, F = hood(); u, G = thin(HOOD(V), K * 0.02, [1] * 3, F, BUDGET['hood']); m = V[u][G].mean(1); G = G[np.hypot(np.abs(m[:, 0]) - 0.142, m[:, 1] - 0.012) > 0.085]; W = np.zeros((len(u), 9)); W[:, 2] = 1; rigid('hood', HOOD(V[u]), place('hood', np.stack([V[u, 0] / 0.9 + 0.5, 0.5 - V[u, 1] / 1.3], 1)), G, W)
    for e in (-1, 1):      # eyes
        a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 7), np.linspace(0.02, np.pi / 2, 3)); P = np.stack([np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)], -1).reshape(-1, 3) * 0.0155 + HOOD(V3(0.142 * e, 0.012, 0.300)); I = np.arange(21).reshape(3, 7); F = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); W = np.zeros((21, 9)); W[:, 2] = 1; rigid('eye', P, np.stack([(b * np.cos(a)).ravel(), (b * np.sin(a)).ravel()], 1), F, W)
    # the rope he is girt with: twice round, a knot, two ends; and the one he holds
    w = C['robe'].P['rest'][36, :-1]; w = np.roll(w, -(len(w) // 2), 0); c = w.mean(0); a = np.arctan2(w[:, 0] - c[0], w[:, 2] - c[2]); r = np.hypot(w[:, 0] - c[0], w[:, 2] - c[2]); t = np.linspace(0, 4 * np.pi, 37); rr = np.array([np.max(r[np.abs((a - q + np.pi) % (2 * np.pi) - np.pi) < 0.20]) for q in t]) + 0.020; kn = V3(0.045, 0, 0)
    B = np.stack([c[0] + np.sin(t) * rr, BELT - 0.004 - 0.034 * t / (4 * np.pi) + 0.012 * np.sin(t * 0.5 + 1) - 0.018 * np.cos(t), c[2] + np.cos(t) * rr], 1); W1 = lambda n: np.eye(9)[np.zeros(n, int)]
    P, uv, F = tube(B, 0.0155, 4, 6.0, (0, 1, 0)); rigid('rope', P, uv, F, W1(len(P))); f = B[0]
    sk = C['robe'].P['rest'].reshape(-1, 3); front = lambda x, y: sk[(np.abs(sk[:, 0] - x) < 0.03) & (np.abs(sk[:, 1] - y) < 0.03) & (sk[:, 2] > 0)][:, 2].max() + 0.014
    for x, l in ((0.020, 0.52), (-0.028, 0.40)): y = np.linspace(0, l, 7); Q = np.array([(f[0] + x * (1 + 1.2 * q) + 0.006 * np.sin(q * 17), f[1] - q, max(front(f[0] + x * (1 + 1.2 * q), f[1] - q), f[2] + 0.012 if q < 0.05 else 0)) for q in y]); Q[1:-1] = (Q[:-2] + Q[1:-1] * 2 + Q[2:]) / 4; rad = np.full(7, 0.0120); rad[-2] = 0.022; rad[-1] = 0.014; P, uv, F = tube(Q, rad, 4, 6.0); rigid('rope', P, uv, F, W1(len(P)), np.repeat(np.clip(y / 1.0, 0, 1) ** 1.2, 5))
    q = np.linspace(0, 1, 7) * 2 * np.pi; P, uv, F = tube(np.stack([f[0] + 0.024 * np.cos(q), f[1] + 0.022 * np.sin(q), f[2] + 0.016 + 0.010 * np.sin(q * 2)], 1), 0.0145, 4, 6.0, (0, 0, 1)); rigid('rope', P, uv, F, W1(len(P)))
    y = np.r_[np.linspace(-0.42, 0.3, 7), np.linspace(0.6, 3.4, 5)]; P, uv, F = tube(np.stack([0.012 * np.sin(y * 7) * (np.abs(y) > 0.06), y, 0.010 * np.sin(y * 5 + 1) * (np.abs(y) > 0.06)], 1), 0.0170, 5, 4.0); W = np.zeros((len(P), 9)); parts.append(['line', P, uv, F, W, np.zeros(len(P)), {k: P for k in KEEP}])
    print('triangles', sum(len(p[3]) for p in parts), 'points', sum(len(p[1]) for p in parts)); np.save(OUT + '/mesh.npy', np.array(parts, object), allow_pickle=True)
if 'mesh' in STAGES: mesh()

# ---- what the cloth is: relief in metres and paint, both written along the threads (U round him, V down), then the light in the folds. GAIN: the paint is so dark that the map keeps it lighter; the runtime takes it back
from scipy import ndimage as nd
GAIN = 2.6; _L = {}
def nz(x, y, seed=0):
    if seed not in _L: _L[seed] = nd.spline_filter(np.random.default_rng(900 + seed).uniform(-1, 1, (256, 256)), 3, mode='grid-wrap')
    return nd.map_coordinates(_L[seed], [np.asarray(y) + 128.3, np.asarray(x) + 128.7], order=3, mode='grid-wrap', prefilter=False)
def fbm(x, y, f, o=4, seed=0, g=0.5): return sum(g ** i * nz(x * f * 2.03 ** i, y * f * 2.03 ** i, seed + i) for i in range(o))
def ridge(x, y, f, o=3, seed=0): return sum(0.5 ** i * (1 - 2 * np.abs(nz(x * f * 2.03 ** i, y * f * 2.03 ** i, seed + i))) for i in range(o))
lerp = lambda a, b, k: a + (b - a) * k; col = lambda *c: np.array(c, float)
def over(C, c, k): return C * (1 - k[..., None]) + np.asarray(c, float) * k[..., None]
def seam(d, s, gap=0.030, w=0.0035):   # d: how far from the seam, s: along it → relief, where the thread is. Two edges turned in and a thick stitch over them, none of them straight
    i = np.floor(s / gap); f = s / gap - i - 0.5; tilt = 0.5 * nz(i * 3.1, i * 0 + 2, 60); st = np.clip(1 - np.abs(f + tilt * d / 0.03) * gap / 0.0032, 0, 1) * (np.abs(d) < 0.013 + 0.003 * nz(i * 1.7, i * 0, 61)); h = 0.0045 * np.exp(-((np.abs(d) - 0.007) / 0.005) ** 2) - 0.0050 * np.exp(-(d / w) ** 2); hole = np.exp(-((np.abs(d) - 0.0135) / 0.003) ** 2) * (np.abs(f) * gap < 0.004); return h - 0.003 * hole + 0.0050 * np.sqrt(st), np.clip(st * 1.6, 0, 1)
def wool(U, V, s): return 0.00055 * (nz(U * 118, V * 23, s) + nz(U * 26, V * 118, s + 1)) + 0.0034 * fbm(U, V * 0.8, 9, 3, s + 2) + 0.0013 * np.clip(ridge(U, V, 12, 2, s + 5), 0, 9) ** 2 + 0.0012 * nz(U * 60, V * 60, s + 8)
def ragged(U, V, end, e0, e1, tears, seed):   # what is left of an edge: 1 cloth, 0 nothing. Threads hang out of it
    e = e0 + e1 * np.clip(0.5 + 0.9 * fbm(U, U * 0 + 3, 7, 3, seed), 0, 2) + 0.012 * np.abs(nz(U * 90, U * 0, seed + 4)) + 0.020 * np.clip(nz(U * 170, V * 6, seed + 5), 0, 1) ** 2; d = end - V - e; a = d > 0; g = np.random.default_rng(seed)
    for _ in range(tears): u, l, w = g.uniform(U.min() * 0.95, U.max() * 0.95), g.uniform(0.05, 0.24), g.uniform(0.003, 0.012); c = np.abs(U - u - 0.012 * nz(V * 14, V * 0 + u * 9, seed + 6)); a &= ~((c < w * np.clip(1 - d / l, 0, 1) + 0.002 * nz(V * 80, V * 0, seed + 7)) & (d < l))
    return a, np.clip(1 - d / 0.05, 0, 1)
def raster(uv, F, A, W=S, H=S):   # A: values at the corners → a picture of them, and which triangle
    o, T = np.zeros((H, W, A.shape[1])), np.full((H, W), -1); q = uv * [W, H]
    for k, t in enumerate(F):
        p = q[t]; x0, y0 = np.floor(p.min(0) - 0.5).astype(int); x1, y1 = np.ceil(p.max(0) + 0.5).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); (ax, ay), (bx, by), (cx, cy) = p; D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(D) < 1e-9: continue
        u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / D; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / D; w = 1 - u - v; m = (u > -0.02) & (v > -0.02) & (w > -0.02); s = o[y0:y1, x0:x1]; s[m] = u[m][:, None] * A[t[0]] + v[m][:, None] * A[t[1]] + w[m][:, None] * A[t[2]]; T[y0:y1, x0:x1][m] = k
    return o, T
def tangent(P, uv, F, T, N, Nh):   # the fine normal as the coarse one will read it: three.js builds the frame out of the slope of the map, so the same frame is built here
    e1, e2, s1, s2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]], uv[F[:, 1]] - uv[F[:, 0]], uv[F[:, 2]] - uv[F[:, 0]]; m = T >= 0; t = T[m]; n = nrm(N[m]); q1p, q0p = np.cross(e2[t], n), np.cross(n, e1[t]); A = q1p * s1[t, 0:1] + q0p * s2[t, 0:1]; B = q1p * s1[t, 1:2] + q0p * s2[t, 1:2]; sg = np.sign((np.cross(e1[t], e2[t]) * n).sum(1, keepdims=True)); k = sg / np.sqrt(np.maximum((A * A).sum(1), (B * B).sum(1)))[:, None]
    M = np.stack([A * k, B * k, n], 2); o = np.zeros(N.shape); o[..., 2] = 1; r = nrm(np.linalg.solve(M + np.eye(3) * 1e-6, Nh[m][..., None])[..., 0]); r[:, 2] = np.maximum(r[:, 2], 0.15); o[m] = nrm(r); return o
def bake():
    import bpy; from mathutils.bvhtree import BVHTree; from PIL import Image
    C = nets(); parts = list(np.load(OUT + '/mesh.npy', allow_pickle=True)); COL, ALB, AO, NRM = np.zeros((S, S, 3)), np.ones((S, S), bool), np.ones((S, S)), np.zeros((S, S, 3)); NRM[..., 2] = 1
    def solid(ns):
        V, F, b = [], [], 0
        for n in ns: c = C[n]; P = c.P['rest'][:, :-1]; I = b + np.arange(c.nv * c.nu).reshape(c.nv, c.nu); r = np.roll(I, -1, 1); V.append(P.reshape(-1, 3)); F.append(np.stack([I[:-1], I[1:], r[1:], r[:-1]], -1).reshape(-1, 4)); b += P.shape[0] * P.shape[1]
        return BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist())
    trunk = solid(['robe', 'cape', 'cowl']); T = {n: trunk for n in ('robe', 'cape', 'cowl')}; T.update({n: solid([n, 'cape']) for n in ('sleeveR', 'sleeveL')}); g = np.random.default_rng(2); D = nrm(g.normal(size=(44, 3))); FAR = 0.30
    for n, c in C.items():
        P = c.P['rest']; N = netnormals(P); lo = next(p for p in parts if p[0] == n); fl = shade(lo[1], lo[3]); A = np.zeros((c.nv, c.nu + 1)); tr = T[n]
        for j in range(c.nv):
            for i in range(c.nu): m = N[j, i]; o = (P[j, i] + m * 0.007).tolist(); h = [tr.ray_cast(o, d.tolist(), FAR)[3] for d in np.where((D @ m)[:, None] > 0, D, -D)[:28]]; A[j, i] = np.mean([1 if q is None else (q / FAR) ** 1.2 for q in h])
        A[:, -1] = A[:, 0]; A = nd.gaussian_filter(A, 0.7); L = nd.laplace(P, mode='nearest', axes=(0, 1)) if False else sum(np.roll(P, s, a) for s, a in ((1, 0), (-1, 0), (2, 1), (-2, 1))) / 4 - P; K = nd.gaussian_filter(-(L * N).sum(-1), 0.8); K[[0, 1, -1, -2]] = 0; K = np.clip(K / (np.percentile(np.abs(K), 88) + 1e-9), -1.5, 1.5)
        x, y, w, h = RECT[n]; gy, gx = np.meshgrid(np.linspace(0, c.nv - 1, h), np.linspace(0, c.nu, w), indexing='ij'); at_ = lambda Z: nd.map_coordinates(Z, [gy, gx], order=1 if Z.ndim == 2 else 1, mode='nearest'); fine = lambda Z: np.stack([nd.map_coordinates(Z[..., k], [gy, gx], order=3, mode='nearest') for k in range(3)], -1)
        Q, NQ, U, V, ao, k = fine(P), nrm(fine(N)), at_(c.U), at_(c.V), at_(A), at_(K); end = c.V[-1].max(); X, Y, Z = Q[..., 0], Q[..., 1], Q[..., 2]; k = k + (0.35 if n == 'cape' else 0.14) * fbm(U, V, 14, 3, 30); a = np.ones(U.shape, bool); u = gx / c.nu
        wear, dust = ss(0.25, 1.5, k), 0.5 + 0.5 * fbm(U, V, 5, 4, 33)
        if n in ('robe', 'sleeveR', 'sleeveL'):
            sd = {'robe': 0, 'sleeveR': 40, 'sleeveL': 80}[n]; H = wool(U, V, sd); C_ = col(.0185, .0160, .0158) * (0.86 + 0.24 * dust)[..., None]; C_ = over(C_, (.036, .032, .030), wear * 0.50); C_ = over(C_, (.026, .022, .019), 0.4 * ss(0.3, 1.0, fbm(U, V, 3, 4, 35)))
            if n == 'robe': a, ed = ragged(U, V, end, 0.008, 0.050, 26, 5); up = Y; soak = ss(0.10, -0.10, up - 0.25 - 0.10 * fbm(U, V * 0.6, 4, 5, 36, 0.6) - 0.10 * np.clip(nz(U * 16, V * 1.2, 37), 0, 1)); rim = np.exp(-((soak - 0.35) / 0.22) ** 2); mud = ss(0.16, 0.02, up + 0.05 * fbm(U, V, 8, 3, 38)) * (0.4 + 0.6 * dust); C_ = over(C_, (.0215, .0046, .0034), soak * 0.72); C_ = over(C_, (.0120, .0022, .0018), rim * 0.45); C_ = over(C_, (.062, .049, .037), mud * (0.30 + 0.45 * wear)); H = H * (1 - 0.4 * soak)
            else: a, ed = ragged(U, V, end, 0.006, 0.030, 7, 6 + sd); soak = ss(0.10, -0.08, end - V - 0.09 - 0.12 * fbm(U, V, 7, 3, 36 + sd)); C_ = over(C_, (.0290, .0050, .0036), soak * (0.85 if n[-1] == 'R' else 0.45))
            C_ = over(C_, (.055, .047, .040), 0.6 * ed ** 3)
        elif n == 'cape':
            q = U + 0.025 * fbm(U, V, 5, 2, 50); H = 0.0050 * fbm(U, V, 6, 3, 41) + 0.0042 * np.clip(ridge(U + 0.02 * nz(U * 9, V * 9, 49), V * 0.55, 13, 3, 44), 0, 9) ** 2 + 0.0006 * nz(U * 105, V * 105, 47) + 0.0004 * nz(U * 150, V * 60, 48); a, ed = ragged(U, V, end, 0.010, 0.062, 17, 9)
            H = H - 0.0035 * np.clip(ridge(U, V * 1.3, 24, 2, 53) - 0.75, 0, 1)      # it has cracked where it folds
            C_ = col(.030, .0195, .0135) * (0.55 + 0.75 * dust)[..., None]; C_ = over(C_, (.085, .060, .042), wear * 0.60 * (0.4 + 0.6 * dust)); C_ = over(C_, (.013, .009, .0075), ss(0.2, 0.9, fbm(U, V, 4, 4, 51))); th = np.zeros(U.shape)
            Uw = U / (np.abs(U).max(1, keepdims=True) + 1e-9)      # panels: the seams run from the neck outward
            for b, on in ((0.115, 1), (-0.47, 1), (0.56, 1), (-0.93, 1)): d = (Uw - b) * np.abs(U).max(1, keepdims=True) + 0.010 * nz(V * 9, V * 0 + b * 20, 52); r, t = seam(d, V + b); H += r * (V > 0.03); th = np.maximum(th, t * (V > 0.03))
            d = V - 0.36 - 0.14 * (Uw + 0.17) - 0.008 * nz(U * 9, U * 0, 54); on = (Uw > -0.47) & (Uw < 0.115); r, t = seam(d, U); H += np.where(on, r, 0); th = np.maximum(th, t * on); C_ = over(C_, (.110, .085, .058), th * 0.75)
            drip = ss(0.35, 0.75, nz(U * 24, V * 2.2, 56) + 0.4 * fbm(U, V, 9, 3, 57)) * ss(0.20, 0.45, V); C_ = over(C_, (.0230, .0036, .0026), 0.75 * drip * (Z > 0)); C_ = over(C_, (.075, .055, .040), 0.7 * ed ** 3)
        else:
            H = wool(U, V, 120) * 0.8; C_ = col(.0150, .0130, .0132) * (0.7 + 0.5 * dust)[..., None]; C_ = over(C_, (.042, .036, .033), wear * 0.55); hem = np.exp(-((V - 0.012) / 0.010) ** 2); H += 0.0040 * hem - 0.0028 * np.exp(-((V - 0.028) / 0.004) ** 2); st = (np.abs(((U / 0.016) % 1) - 0.5) < 0.30) * np.exp(-((V - 0.028) / 0.0028) ** 2); H += 0.0026 * st; C_ = over(C_, (.060, .050, .042), 0.7 * st + 0.25 * hem * (0.5 + 0.5 * dust)); L_ = np.abs(U).max(1, keepdims=True); d = L_ - np.abs(U); r, t = seam(d, V, 0.022, 0.003); H += r * 0.55 * (V < 0.75); C_ = over(C_, (.050, .042, .036), 0.5 * t * (V < 0.75))
            pu, pv = (U - 0.235) + 0.12 * (V - 0.23), V - 0.235; b = np.maximum(np.abs(pu) / 0.062, np.abs(pv) / 0.050) + 0.05 * nz(U * 25, V * 25, 58); e = (b - 1) * 0.055; H += 0.0022 * ss(0.003, -0.003, e); on = (np.abs(e + 0.004) < 0.006) & (np.abs((((U + V) / 0.014) % 1) - 0.5) < 0.22); H += 0.0022 * on; C_ = over(C_, (.026, .019, .015), 0.8 * ss(0.003, -0.003, e)); C_ = over(C_, (.075, .060, .048), 0.7 * nd.gaussian_filter(on * 1.0, 0.6)); a, ed = ragged(U, V, end, 0.004, 0.022, 9, 12); C_ = over(C_, (.050, .042, .036), 0.6 * ed ** 3)
        R = Q + NQ * H[..., None]; Nh = nrm(np.cross(np.gradient(R, axis=0), np.gradient(R, axis=1))); Nh *= np.sign((Nh * NQ).sum(-1, keepdims=True)); cav = np.clip(0.5 + (H - nd.gaussian_filter(H, 3.5)) / 0.0032, 0, 1)
        Nl, tri = raster(lo[2], lo[3], fl); sl = np.s_[y:y + h, x:x + w]; hi = np.zeros((S, S, 3)); hi[sl] = Nh; f2 = np.zeros((S, S), bool); f2[sl] = True; tri = np.where(f2, tri, -1); NRM[sl] = tangent(lo[1], lo[2], lo[3], tri, Nl, hi)[sl]; COL[sl] = C_ * (0.62 + 0.52 * cav)[..., None]; AO[sl] = np.clip(ao * 1.10 + 0.09, 0, 1) * (0.55 + 0.45 * cav); ALB[sl] = a; print(n, 'ao', ao.mean().round(3), 'tilt', np.degrees(np.arccos(np.clip(NRM[sl][..., 2], -1, 1))).mean().round(1), flush=True)
    # the hand: the fine one is the hunter's; on it the dirt of the trade, veins, and what does not wash off
    h = hands()['L']; lo = [p for p in parts if p[0] == 'hand'][1]; uv = place('hand', h['uv']); V0, N0, UV0, W0, names, Jt, F0 = bare(); M, tri = raster(uv, h['F'], np.concatenate([h['P'], h['N'], V0 - Jt['R_wrist']], 1)); ok = tri >= 0; P, N, L = M[..., :3], nrm(M[..., 3:6]), M[..., 6:]; q = [L[..., k] for k in range(3)]; d, ix = nd.distance_transform_edt(~ok, return_indices=True)
    a_, b_, c_ = -q[0], q[1], q[2]; n3 = lambda f, s: (nz(a_ * f, c_ * f, s) + nz(b_ * f + 9, a_ * f, s + 1) + nz(c_ * f, b_ * f + 5, s + 2)) / 1.7; vein = np.clip(1 - np.abs(nz(a_ * 14, c_ * 40 + 3 * nz(a_ * 12, c_ * 12, 71), 70)) / 0.13, 0, 1) * ss(-0.01, 0.02, b_) * ss(0.125, 0.07, a_); H = 0.0016 * vein + 0.0009 * n3(70, 72) + 0.0007 * n3(170, 75) - 0.0009 * np.clip(1 - np.abs(nz(a_ * 190, c_ * 14, 78)) / 0.18, 0, 1) * ss(0.06, 0.09, a_)
    R = P + N * H[..., None]; Nh = nrm(np.cross(np.gradient(R, axis=0), np.gradient(R, axis=1))); Nh *= np.sign((Nh * N).sum(-1, keepdims=True)); inn = nd.binary_erosion(ok, iterations=2); Nh = np.where(inn[..., None], nrm(Nh), N); Nl, t2 = raster(lo[2], lo[3], shade(lo[1], lo[3])); x, y, w, hh = RECT['hand']; f2 = np.zeros((S, S), bool); f2[y:y + hh, x:x + w] = True; T_ = tangent(lo[1], lo[2], lo[3], np.where(f2, t2, -1), Nl, Nh)
    dirt = ss(-0.25, 0.9, n3(26, 80) + 0.9 * ss(0.10, 0.20, a_) - 0.1); bl = ss(0.10, 0.45, n3(20, 83) + 0.5 * ss(0.09, 0.19, a_) - 0.25 * ss(0, 0.03, b_) - 0.10); skin = col(.150, .098, .074) * (0.85 + 0.25 * n3(9, 86))[..., None]; skin = over(skin, (.115, .055, .045), 0.45 * ss(0.2, 0.8, n3(15, 87))); skin = over(skin, (.085, .072, .075), 0.45 * vein); skin = over(skin, (.030, .021, .016), 0.72 * dirt); skin = over(skin, (.034, .0050, .0035), 0.80 * bl); cv = np.clip(0.5 + (H - nd.gaussian_filter(H, 3)) / 0.0016, 0, 1); skin = skin * (0.55 + 0.6 * cv)[..., None]
    near = f2 & (d < 9); COL[near] = skin[ix[0], ix[1]][near]; NRM[near] = np.where((t2 >= 0)[..., None], T_, T_[ix[0], ix[1]])[near]; AO[near] = (0.75 + 0.25 * cv)[ix[0], ix[1]][near]
    # the hood he works in: only its dark is ever seen
    lo = next(p for p in parts if p[0] == 'hood'); V, K, F = hood(); M, tri = raster(place('hood', np.stack([V[:, 0] / 0.9 + 0.5, 0.5 - V[:, 1] / 1.3], 1)), F, np.concatenate([HOOD(V), shade(V, F), K], 1)); ok = tri >= 0; ix = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); Nl, t2 = raster(lo[2], lo[3], shade(lo[1], lo[3])); x, y, w, hh = RECT['hood']; f2 = np.zeros((S, S), bool); f2[y:y + hh, x:x + w] = True; N = M[..., 3:6]; N = nrm(N * np.where((N * Nl).sum(-1) < 0, -1, 1)[..., None]); T_ = tangent(lo[1], lo[2], lo[3], np.where(f2 & ok, t2, -1), Nl, N); yy, xx = np.mgrid[0:S, 0:S] / 90.0; C_ = col(.040, .026, .018) * (0.5 + 0.5 * M[..., 6:7] + 0.35 * fbm(xx, yy, 1, 4, 90)[..., None]); COL[f2] = np.clip(C_, 0.004, 1)[ix[0], ix[1]][f2]; NRM[f2] = T_[f2]; AO[f2] = np.clip(M[..., 6], 0.1, 1)[ix[0], ix[1]][f2]
    # the rope: three strands
    x, y, w, h = RECT['rope']; yy, xx = np.mgrid[0:h, 0:w]; v = (yy - 1) / (h - 2); f = (xx / w * 9 + v * 1.0) * 1.0; s = (f * 1.0) % 1; hgt = np.sqrt(np.clip(1 - ((s - 0.5) * 2) ** 2, 0, 1)); fib = nz(xx * 0.18 + v * 40, v * 3 + xx * 0.02, 95); H = hgt * 5 + fib * 0.9; gx_ = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2; gy_ = np.gradient(H, axis=0); NRM[y:y + h] = nrm(np.stack([-gx_, -gy_ * 0.8, np.full(H.shape, 1.6)], -1)); COL[y:y + h] = (col(.165, .120, .075) * (0.35 + 0.75 * hgt + 0.18 * fib)[..., None] * (0.8 + 0.3 * nz(xx / w * 12, v * 0, 96))[..., None]).clip(0.004, 1); COL[y:y + h] = over(COL[y:y + h], (.030, .006, .004), 0.6 * ss(0.1, 0.7, nz(xx / w * 9, v * 0.5, 97))); AO[y:y + h] = 0.35 + 0.65 * hgt
    lin = np.clip(COL * GAIN, 0, 1); srgb = np.where(lin < .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055); px = np.concatenate([srgb, ALB[..., None] * 1.0], -1); im = Image.fromarray((px * 255 + 0.5).astype(np.uint8), 'RGBA'); im.save(OUT + '/hangman_c.webp', quality=int(OPT.get('qc', 82)), method=6, alpha_quality=60, exact=True); im.save(OUT + '/c.png')
    nm = np.stack([NRM[..., 0] * 0.5 + 0.5, NRM[..., 1] * 0.5 + 0.5, AO], -1); im = Image.fromarray((np.clip(nm, 0, 1) * 255 + 0.5).astype(np.uint8)); im.save(OUT + '/n.png'); im.save(OUT + '/hangman_n.webp', quality=int(OPT.get('qn', 84)), method=6, use_sharp_yuv=True); print('maps', [os.path.getsize(OUT + '/hangman_' + q + '.webp') // 1024 for q in 'cn'], 'KB')
if 'bake' in STAGES: bake()

# ---- the file: points and their three rests as shorts, the paint beside it. The runtime makes the normals, it needs one set for each rest anyway
def glb():
    parts = list(np.load(OUT + '/mesh.npy', allow_pickle=True)); P, UV, F, J, W, K, DR, DL, DB = [[] for _ in range(9)]; b = 0
    for n, p, uv, f, w, lo, R in parts:
        if n == 'line': w = np.zeros((len(p), 9)); d = np.zeros((2, len(p), 3)); j = np.full((len(p), 4), 9); wt = np.tile([1.0, 0, 0, 0], (len(p), 1))
        else: d = [R[k] - lbs(p, w, k) for k in ('offer', 'bow')]; j = np.argsort(-w, 1)[:, :4]; wt = np.take_along_axis(w, j, 1); wt = wt / wt.sum(1, keepdims=True); j = np.where(wt > 0, j, 0)
        side = 1 - ss(-0.08, 0.08, p[:, 0:1]); P.append(p); UV.append(uv); F.append(f + b); J.append(j); W.append(wt); K.append(np.stack([np.full(len(p), KIND[n]), lo * 255], 1)); DR.append(d[0] * side); DL.append(d[0] * (1 - side)); DB.append(d[1]); b += len(p)
    P, UV, F, J, W, K, DR, DL, DB = (np.concatenate(a) for a in (P, UV, F, J, W, K, DR, DL, DB)); bl, views, acc, attr = b'', [], [], {}
    def put(name, A, ct, ty, norm=False, target=34962):
        nonlocal bl; A = np.ascontiguousarray(A); raw = A.tobytes(); raw += b'\0' * (-len(raw) % 4); views.append(dict(buffer=0, byteOffset=len(bl), byteLength=len(raw), target=target, **({'byteStride': A.shape[1] * A.itemsize} if target == 34962 else {}))); a = dict(bufferView=len(views) - 1, componentType=ct, count=len(A) if A.ndim > 1 else A.size, type=ty); a.update({'normalized': True} if norm else {}); a.update(dict(min=A.min(0).tolist(), max=A.max(0).tolist()) if name == 'POSITION' else {}); acc.append(a); bl += raw; attr[name] = len(acc) - 1
    q = {}; four = lambda A: np.concatenate([A, np.zeros((len(A), 1))], 1)
    for nm, A in (('POSITION', P), ('_DR', DR), ('_DL', DL), ('_DB', DB)): m = float(np.abs(A).max()); q[nm] = m; put(nm, np.round(four(A) / m * 32767).astype('<i2')[:, :3] if False else np.round(four(A) / m * 32767).astype('<i2'), 5122, 'VEC4')
    um = float(np.abs(UV).max()); q['uv'] = um; put('_UV', np.round(UV / um * 32767).astype('<i2'), 5122, 'VEC2'); put('_JNT', J.astype('u1'), 5121, 'VEC4'); put('_WGT', np.round(W * 255).astype('u1'), 5121, 'VEC4', True); put('_KND', np.concatenate([np.round(K), np.zeros((len(K), 2))], 1).astype('u1'), 5121, 'VEC4'); prim = {k: v for k, v in attr.items()}; put('i', F.astype('<u2').ravel(), 5123, 'SCALAR', target=34963); ix = attr['i']; prim['_POS'] = prim.pop('POSITION'); acc[prim['_POS']].pop('min'); acc[prim['_POS']].pop('max')
    poses = {}      # every bone against its father: where its joint is, how it is turned (x, y, z, w)
    def quat(R): import bpy; from mathutils import Matrix; v = Matrix(R.tolist()).to_quaternion(); return [v.x, v.y, v.z, v.w]
    for k in ('rest', 'side', 'offer', 'bow'):
        B = bones(POSE[k]); o = []
        for i in range(9): T, t = B[i]; jt = T @ REST[i][0] + t; pr = PAR[i]; T0, t0 = B[pr] if pr >= 0 else (np.eye(3), np.zeros(3)); o.append([round(float(v), 5) for v in [*(T0.T @ (jt - t0)), *quat(T0.T @ T)]])
        poses[k] = o
    ex = dict(q=q, joints=[[round(float(v), 5) for v in r[0]] for r in REST], par=PAR, poses=poses, gain=GAIN, high=2.05, grip=[round(float(v), 5) for v in REST[5][0] + REST[5][1] @ V3(0.098, -0.030, 0) * HB])
    js = dict(asset=dict(version='2.0', generator='hangman.py'), extensionsUsed=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name='hangman', extras=ex)], meshes=[dict(primitives=[dict(attributes=prim, indices=ix)])], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bl))]); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); out = b'glTF' + struct.pack('<II', 2, 28 + len(j) + len(bl)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(bl)) + b'BIN\0' + bl; open(OUT + '/hangman.glb', 'wb').write(out); print('glb', len(out) // 1024, 'KB', len(P), 'points', len(F), 'triangles')
if 'glb' in STAGES: glb()
