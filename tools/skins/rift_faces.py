# The people inside "They Are Closer" (src/combat/vmRift.js): six heads, four states each (asleep, awake, moaning, screaming), and hands.
#   python -I rift_faces.py <scan.npz of rift_scan.py> <h_zb.npy, depth of the hand of the game> <out dir> [states] [who]     (with states: only pictures of those, to look at)
# The skin is a real one (Infinite, 3D Head Scan by Lee Perry-Smith, CC BY 3.0) and nobody is himself: other bones, other proportions, long dead, and one thing about each of them is wrong:
#   0 film    - he is pressed against it from inside: it is stretched over all of him, and he screams into it          3 throat - no eyes where they should be. There is one, though
#   1 double  - two pupils in every eye                                                                                4 inside - somebody's hand, under the skin of the face
#   2 holes   - the flesh of one cheek is full of holes, and they are not empty                                        5 halves - two halves that were never one face
# The eyes are left without a pupil: the game puts it in, turned on whoever is looking, under a lid that twitches.
# Out: rift.webp (lossless: R and the high half of G = height, the low half of G = how much of an eye it is, B = how dark it is in there), rift_hide.webp (the skin; alpha: how wet), the places of the eyes, printed.
import sys, multiprocessing as mp, numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as N; from scipy.interpolate import RBFInterpolator
scan, hand, out = sys.argv[1:4]; S, SC = 256, 384; H, W, AX, U = 768, 567, .738, 757.     # a cell: H x W, square on the map; U: pixels of the scan in the height of a cell
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); blur = N.gaussian_filter; norm = lambda a: (a - a.mean()) / a.std()
D = np.load(scan); Z = D['z'].astype(float); OK = np.isfinite(Z); OK2 = N.binary_fill_holes(N.binary_closing(OK, iterations=7)); ix = N.distance_transform_edt(~OK, return_distances=False, return_indices=True); Z = Z[tuple(ix)] * 1024 / U; OK = OK2; COL = D['col'].astype(float)[tuple(ix)]; SPEC = D['spec'].astype(float)[tuple(ix)]
X0, EY, MY, CY, NY = 496., 296., 453., 577., 387.; EX = 79.; _x = np.abs(np.arange(1024) - X0)[None]; _y = np.arange(1024)[:, None]; HEAD = N.binary_erosion(OK, iterations=5) & (_y < CY + 6 - 104 * (_x / 143) ** 2.4) & (_x < 205 - 27 * ss(225, 300, _y)); ix = N.distance_transform_edt(~HEAD, return_distances=False, return_indices=True); Z, COL, SPEC = (a[tuple(ix)] for a in (Z, COL, SPEC)); HEAD = blur(HEAD.astype(float), 3.0); yy, xx = np.mgrid[0:H, 0:W].astype(float); xx = (xx / (W - 1) - .5) * AX * U; yy = yy / (H - 1) * U - 46      # units: pixels of the scan, x from the middle of the face, y from the crown
g = lambda x, y, a, b, p=1.: np.exp(-(((x / a) ** 2 + (y / b) ** 2) ** p))
def fbm(r, f, o=4, k=.55): return norm(sum(N.zoom(r.normal(size=(int(f * 2 ** i) + 3, int(f * 2 ** i * .75) + 3)), (H / (f * 2 ** i + 2), W / (int(f * 2 ** i * .75) + 2)), order=3)[:H, :W] * k ** i for i in range(o)))
def vessels(r, seeds, wide, gen=5, turn=.35, step=5, ln=26):   # they branch and get thinner, and never run straight. 0..1
    im = Image.new('L', (W * 2, H * 2)); d = ImageDraw.Draw(im); L = [(x, y, a, w, 0) for x, y, a, w in seeds]
    while L:
        x, y, a, w, k = L.pop()
        for _ in range(int(ln * (.5 + r.random()) / (1 + .25 * k))):
            a += r.normal() * turn; x1, y1 = x + np.cos(a) * step, y + np.sin(a) * step; d.line((x * 2, y * 2, x1 * 2, y1 * 2), fill=int(255 * min(1, .35 + .65 * w / wide)), width=max(1, int(w * 2))); x, y = x1, y1
            if k < gen and r.random() < .13: L.append((x, y, a + r.choice((-1, 1)) * (.4 + .7 * r.random()), w * .62, k + 1))
    return np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.
px = lambda x, y: ((x / (AX * U) + .5) * (W - 1), (y + 46) / U * (H - 1))      # from units to pixels of the working picture
sm = lambda m, c, q: m * (1 - q[..., None]) + np.asarray(c, float) * q[..., None]
def lens(x, y, cx, cy, hw, up, dn, p=.62):   # an opening: upper and lower edge, and how deep inside (in units, > 0 inside)
    c = np.clip(1 - np.abs((x - cx) / hw) ** (2.2 if p < .7 else 2.0), 0, 1) ** p; t, b = cy - up * c, cy + dn * c; return c, t, b, np.minimum(np.minimum(y - t, b - y), (hw - np.abs(x - cx)) * .8)
def face(who, st):
    P = WHO[who]; r = np.random.default_rng(P['seed']); o = [0, P.get('ajar', .10), .50, 1][st]; J = P['jaw'] * o; x, y = xx.copy(), yy.copy()
    lean = P.get('lean', 0) * (y - 300) + P.get('twist', 0) * o * ss(400, 620, y); x = x - lean; half = None; zoom = 1.17 if P.get('film') else 1; x, y = x / zoom, 300 + (y - 300) / zoom
    if P.get('halves'): half = x + 7 * np.sin(y / 31.) + 4 * np.sin(y / 13. + 1) > 0; y = np.where(half, y - 40 - .05 * x, y + 6); x = np.where(half, x * .90 - 5, x * 1.10 - 2)
    # ---- where every point comes from: the lids, then the jaw, then other bones
    X, Y = x.copy(), y.copy(); eyes = []; wet = np.zeros((H, W)); lid = np.zeros((H, W)); ball = np.zeros((H, W)); rimE = np.zeros((H, W))
    my, mw = MY + P.get('mdy', 0), P['mw'] * (1 - P.get('mg', .20) * o); up = J * .30 + 2 * o; c, t, b, inm = lens(x, y, P.get('mdx', 0), my, mw, up, J * .86, .56); wob = 1.7 * o * (np.sin(x / 7. + who) + .6 * np.sin(x / 3.1 + 2 * who) + .5 * fbm(r, 30, 2)); inm = inm + wob; t = t - wob; b = b + wob
    fall = ss(215, 90, np.abs(x)); Jx = J * .94 * fall; low = y > (t + b) / 2; Yl = np.where(y < CY + Jx, my + (y - b) * (CY - my) / np.maximum(CY + Jx - b, 1), CY + (y - CY - Jx) * 1.0); Yu = y + (my - t) * np.exp(-np.maximum(t - y, 0) / 46); jawY = np.where(low, Yl, Yu); X = X * (1 + .16 * o * g(x, y - my - J * .4, 120, 95 + J * .5)); Y = jawY + 15 * o * g(np.abs(x) - 34, y - 232, 34, 34) - 5 * o * g(np.abs(x) - 118, y - 236, 34, 30)
    # ---- eyes: how far open, how large. Never the two alike
    for i, s in enumerate((-1, 1)):
        E = P['eyes'][i]
        if not E: continue
        big, opn, dy = E; opn = opn * [.0, .72, .9, 1.12][st]; cx, cy = s * EX, EY + dy; hw = 37 * big; a, d_ = 17.5 * big * opn, 9.5 * big * opn; c, t, b, ins = lens(X, Y + .06 * s * (X - cx), cx, cy + 5, hw, a, d_, .60 + .1 * i); near = g(X - cx, Y - cy, 62 * big, 46 * big, 2)
        Ye = np.where(Y < (t + b) / 2, Y + a * c * np.exp(-np.maximum(t - Y, 0) / (13 * big)), Y - d_ * c * np.exp(-np.maximum(Y - b, 0) / 16)); Y = Y * (1 - near) + Ye * near
        X = X + (cx - X) * (1 - 1 / big) * near; Y = Y + (cy - Y) * (1 - 1 / big) * near
        wet = np.maximum(wet, ss(-.6, 1.2, ins) * (opn > .05)); ball = np.maximum(ball, np.sqrt(np.clip(1 - ((x - cx) / (hw * 1.05)) ** 2 - ((y - cy) / (hw * 1.0)) ** 2, 0, 1)) * near); lid = np.maximum(lid, np.exp(-((ins + 2.2) / 2.2) ** 2) * near * (opn > .05)); rimE = np.maximum(rimE, np.exp(-(np.maximum(-ins, 0) / (15 * big))) * near); eyes.append((cx, cy + (d_ - a) * .25 + 3, hw))
    q = P['bones']; pts = np.array([(-EX, EY), (EX, EY), (0, NY), (0, MY), (0, CY), (-150, 430), (150, 430), (-203, 230), (203, 230), (0, 0), (-110, 545), (110, 545), (0, EY), (-120, 372), (120, 372), (0, 150)], float); mv = np.zeros_like(pts); [mv.__setitem__(k, v) for k, v in q.items()]; f = RBFInterpolator(pts + mv, pts, kernel='thin_plate_spline', smoothing=1e-3); sm_ = f(np.stack([X[::6, ::6].ravel(), Y[::6, ::6].ravel()], -1)); shp = X[::6, ::6].shape; lift = lambda a: N.map_coordinates(a.reshape(shp), np.mgrid[0:H, 0:W] / 6., order=1, mode='nearest'); X, Y = lift(sm_[:, 0]), lift(sm_[:, 1]); X = N.uniform_filter(X, 3); Y = N.uniform_filter(Y, 3)
    at = [Y, X + X0]; w = N.map_coordinates(blur(Z, 2.0), at, order=1, mode='nearest'); col = np.stack([N.map_coordinates(COL[..., k], at, order=1) for k in range(3)], -1); sp = N.map_coordinates(SPEC, at, order=1); on = ss(.30, .80, N.map_coordinates(HEAD, at, order=1))
    zs = np.median(Z[int(EY) - 5:int(EY) + 5, int(X0 - 6):int(X0 + 6)]); w = .335 + (w - zs) * 1.0; w -= .10 * (1 - ss(.2, 1, on)) ** 2
    # ---- flesh: what is left of it lies in the hollows
    old = P.get('old', .5); thin = P.get('thin', .5)
    for s in (-1, 1):
        w -= (.022 * thin + .018 * o) * g(x - s * 118, y - 405 - J * .3, 40, 75); w += .012 * thin * g(x - s * 128, y - 338, 48, 17); w -= .022 * thin * g(x - s * EX, y - EY + 2, 58, 34); w -= .014 * thin * g(x - s * 175, y - 215, 34, 60)
        for k in range(2): w -= (.0055 + .007 * o) * np.exp(-((x - s * (60 + 30 * k + .16 * (y - 380) + 10 * np.sin((y - 380) / 90.) + 4 * np.sin(y / 23. + s))) / (6.5 + 3 * k)) ** 2) * ss(372, 410, y) * ss(my + J * .8 + 40, my + J * .4, y)      # folds from the nose down past the mouth
        for k in range(5): w -= (.0020 + .0030 * old) * np.exp(-((y - (330 + 8 * k) - 5 * np.sin((x - s * EX) / 28. + k)) / 2.4) ** 2) * g(x - s * EX, 0, 34, 1)
    for k in range(6): w -= (.0022 + .0050 * old) * (.4 + .6 * o) * np.exp(-((y - (128 + 19 * k) - 9 * np.sin(x / 70. + k * 1.7) - 3 * np.sin(x / 21. + k)) / 3.0) ** 2) * g(x, 0, 135, 1, 2)
    hp = norm(sp - blur(sp, 1.6)); hc = col.mean(-1); hc = hc - blur(hc, 4.0); micro = np.clip(hp, -3, 3)
    d = np.zeros((H, W)); gl = .10 + .22 * np.clip(sp, 0, 1)
    # ---- colour: nobody in there has blood under the skin any more, except where it has burst
    lum = col.mean(-1); col = lum[..., None] * .45 + col * .55; col = np.clip(col + (hc * 1.8)[..., None] + (micro * .020)[..., None], .02, 1); tint = np.array(P['tint']); col = col * tint; n1, n2, n3 = fbm(r, 4), fbm(r, 9), fbm(r, 26, 3)
    col = sm(col, tint * [.52, .56, .50], .55 * ss(.2, 1.6, n1)); col = sm(col, [.36, .25, .33], .42 * ss(.5, 1.8, n2)); col = sm(col, [.62, .58, .40], .28 * ss(.4, 1.6, -n1)); col *= (1 + .050 * n3)[..., None]; spots = ss(1.75, 2.3, fbm(r, 60, 2)); col = sm(col, [.30, .16, .12], .55 * spots)
    for s in (-1, 1): col = sm(col, [.24, .13, .19], .62 * g(x - s * EX, y - EY - 6, 62, 40, 1.3)); col = sm(col, [.40, .36, .20], .30 * g(x - s * EX, y - EY - 36, 74, 22))
    col = sm(col, [.42, .13, .12], .70 * rimE ** 1.5)
    V1 = vessels(r, [(*px(s * (60 + 130 * r.random()), 60 + 170 * r.random()), r.random() * 6.3, 2.0 + r.random()) for s in (-1, 1) for _ in range(5)] + [(*px(s * 150, 420 + 60 * r.random()), 1.5, 2.2) for s in (-1, 1) for _ in range(2)], 3, 3, .20, 6, 34); V1 = blur(V1, .9); col = sm(col, [.20, .20, .30], .55 * V1); w += .0032 * blur(V1, 1.4)      # veins, blue, and one can feel them
    V2 = vessels(r, [(*px(s * (30 + 105 * r.random()), 330 + 90 * r.random()), r.random() * 6.3, .9) for s in (-1, 1) for _ in range(20)] + [(*px(s * EX + 42 * np.cos(a), EY + 27 * np.sin(a)), a + 3.1 * 0, .9) for s in (-1, 1) for a in r.random(12) * 6.3], 1, 4, .55, 3, 16); col = sm(col, [.40, .045, .045], .72 * V2 * (.5 + .5 * ss(-.6, .8, n2)))      # and burst ones
    pet = ss(2.0, 2.5, fbm(r, 90, 1)) * ss(.0, 1.2, n2); col = sm(col, [.36, .05, .05], .6 * pet)
    lip = np.exp(-(np.maximum(-inm, 0) / (6 + 7 * o)) ** 2) * (np.abs(x) < mw + 10); col = sm(col, [.27, .13, .15], .60 * lip); crk = ss(.55, .95, np.abs(np.sin(x / 3.3 + 1.2 * n2 + .02 * y))) * lip; col = sm(col, [.16, .03, .03], (.20 + .4 * o) * crk); w -= .0026 * o * crk
    # ---- the mouth
    mi = ss(-1.0, 2.2, inm) * (o > .04) * (J > 3); deep = ss(0, 26 + J * .10, inm)
    if J > 3:
        w = w * (1 - mi) + (w - .020 - .115 * deep) * mi; w += .010 * np.exp(-((inm + 5) / 5) ** 2) * (np.abs(x) < mw + 6) * o; ms = lambda c_, k: sm(col, c_, k * mi)
        col = ms([.115, .022, .024], 1); col = ms([.012, .003, .004], ss(.15, .85, deep)); tg = g(x - 8 * P.get('mdx', 0) * 0 - 5, y - my - J * .84, mw * .56, J * .30, 2.2) * mi
        if not P.get('throat'): col = sm(col, [.21, .085, .085], .80 * tg); col = sm(col, [.36, .30, .24], .35 * tg * ss(.2, 1.4, n3)); w += .050 * tg; d -= .30 * tg
        rt = np.random.default_rng(P['seed'] + 5); teeth = np.zeros((H, W))
        for tp, cnt in ((1, 7), (0, 6)):      # a few are left; stained at the root, worn, and none stands straight
            for k in range(cnt):
                if rt.random() < P.get('gone', .4): rt.random(4); continue
                cx = ((k + .5) / cnt - .5) * mw * 1.18 + rt.normal() * 1.5; hw = mw * 1.18 / cnt * (.36 + .10 * rt.random()); ln = (11 + 6 * rt.random()) * (1 - .4 * (cx / mw) ** 2) * min(1, .35 + o); e0 = (t if tp else b); u = (y - e0) if tp else (e0 - y); lx = (x - cx - rt.normal() * .12 * u) / hw; m_ = ss(1.12, .86, np.abs(lx) ** 1.5 + np.clip((u - ln * .75) / (ln * .3), 0, 2) ** 2) * ss(-1, 1.5, u) * mi
                if P.get('throat') and abs(cx) < 40 and not tp: continue
                sh = np.sqrt(np.clip(1 - np.clip(np.abs(lx), 0, 1) ** 2.4, 0, 1)); tc = np.array([.44, .37, .25])[None, None] * (.42 + .58 * sh)[..., None] * (1 - .60 * np.exp(-np.clip(u, 0, 99) / 4.5) - .22 * (micro > .8))[..., None]; col = col * (1 - m_[..., None]) + tc * m_[..., None]; w += m_ * (.030 + .080 * deep) * sh; teeth = np.maximum(teeth, m_)
        d = np.maximum(d, mi * (.30 + .62 * ss(.05, .8, deep)) * (1 - .92 * teeth) * (1 - .62 * tg * (not P.get('throat')))); gl = np.maximum(gl, mi * (.75 - .2 * deep)); gl = np.maximum(gl, .55 * lip)
        for k in range(P.get('spit', 5) - 2):      # saliva: it hangs from lip to lip, thin in the middle, and a bead has run down it
            cx = rt.choice((-1, 1)) * (.88 - .62 * rt.random() ** 1.6) * mw; bow = rt.normal() * 13 - .20 * cx; q_ = np.clip((y - t) / np.maximum(b - t, 1), 0, 1); xc = cx + bow * np.sin(np.pi * q_) + (rt.normal() * 30 - .2 * cx) * (q_ - .5); th = .9 + 2.6 * np.abs(q_ - .5) ** 1.5 * 2.2 + 2.1 * np.exp(-((q_ - rt.uniform(.45, .8)) / .035) ** 2) * (rt.random() < .7); s_ = np.exp(-((x - xc) / th) ** 2) * mi * (rt.random() * .3 + .70); hi = np.exp(-((x - xc + .35 * th) / (.45 * th)) ** 2) * mi; col = sm(col, [.36, .33, .30], .62 * s_); col = sm(col, [.78, .76, .72], .55 * hi * s_); d *= 1 - .86 * s_; gl = np.maximum(gl, s_); w += .055 * s_ * deep
        run = np.exp(-((x - P.get('dx', 24) - 4 * np.sin(y / 17.)) / (2.2 + 1.5 * ss(b.max(), b.max() + 60, y))) ** 2) * ss(-2, 6, y - b) * ss(110, 40, y - b) * (o > .3); w += .004 * run; gl = np.maximum(gl, .9 * run); col = sm(col, col * .72, run)
    # ---- the eyes: a wet red rim, a lid with an edge to it
    if eyes: w = (w - .008 * ball) * (1 - wet) + (blur(w, 15) - .004 + .040 * ball) * wet; d = np.maximum(d, .62 * lid * (y < EY + 60)); gl = np.maximum(gl, .85 * lid); col = sm(col, [.40, .16, .13], .60 * lid * (y > EY)); pre = col.copy()
    if P.get('blind'):   # skin has grown over them
        for s in (-1, 1):
            rr = np.hypot((x - s * EX) / 46, (y - EY) / 34); k = ss(1.35, .55, rr); w = w * (1 - .75 * k) + (blur(w, 14) - .030) * .75 * k + .012 * g(x - s * EX, y - EY - 2, 20, 16); an = np.arctan2(y - EY, x - s * EX); pk = (.5 + .5 * np.sin(an * 11 + 2.2 * n2)) ** 2 * np.exp(-((rr - .75) / .42) ** 2); w -= .0070 * pk; col = sm(col, [.30, .17, .20], .55 * k); col = sm(col, [.50, .40, .36], .40 * k * (1 - pk)); d = np.maximum(d, .35 * pk); gl = np.maximum(gl, .45 * k)
    if P.get('throat'):   # what looks out of there
        ey, er = my + J * .52, mw * .60; rr = np.hypot((x - 2) / er, (y - ey) / (er * .80)); k = ss(1.0, .90, rr) * mi * (o > .35); w = w * (1 - k) + (.250 + .075 * np.sqrt(np.clip(1 - rr * rr * .8, 0, 1))) * k; wet = np.maximum(wet, k); d = np.where(k > .02, d * (1 - k), d); fold = np.exp(-((rr - 1.10) / .10) ** 2) * mi * (o > .35); w += .020 * fold; col = sm(col, [.23, .050, .050], .85 * fold); d *= 1 - .75 * fold; gl = np.maximum(gl, .9 * fold); eyes.append((2, ey, er * .93))
    if P.get('holes'):   # something has lived in him
        rh = np.random.default_rng(77); pts = []
        for _ in range(2600):
            hx, hy = 118 + rh.normal() * 40, 372 + rh.normal() * 62; sz = 2.6 + 7.4 * rh.random() ** 1.5 * np.exp(-((hx - 122) ** 2 + (hy - 375) ** 2) / 5200)
            if all(np.hypot(hx - a, hy - b_) > (sz + c_) * 1.16 + .8 for a, b_, c_ in pts) and hx > 44 and np.hypot(hx - EX, hy - EY) > 50 and np.hypot(hx / 1.1, hy - my - J * .5) > mw + 6 + J * .25: pts.append((hx, hy, sz))
        den = np.zeros((H, W))
        for hx, hy, sz in pts:
            sx, sy = x - hx, y - hy; rr = np.hypot(sx * (1 + .12 * np.sin(hx)), sy * (1 + .12 * np.cos(hy))) / sz; h_ = ss(1.02, .78, rr); rim = np.exp(-((rr - 1.22) / .24) ** 2); w += .0052 * rim * min(1, sz / 6); w -= .026 * min(1, sz / 6) * h_; col = sm(col, [.46, .25, .22], .55 * rim); col = sm(col, [.050, .012, .013], .95 * h_); d = np.maximum(d, .62 * h_ * ss(1, .5, rr) + .50 * h_ * (sy < -.15 * sz)); gl = np.maximum(gl, .7 * rim); den = np.maximum(den, ss(3.2, 1.2, rr))
            if sz > 4.6: k = ss(.66, .46, np.hypot(sx + .08 * sz, sy - .16 * sz) / sz); w += .020 * k; col = sm(col, [.60, .55, .42], k * .95); col = sm(col, [.05, .03, .03], ss(.24, .15, np.hypot(sx + .02 * sz, sy - .02 * sz) / sz)); d *= 1 - .9 * k; gl = np.maximum(gl, k)      # and it is not empty
        col = sm(col, [.42, .15, .15], .30 * blur(den, 5))
    if P.get('inside'):   # the hand is pushed up from the neck behind the cheek, and its fingers have come as far as the eye
        tent = np.zeros((H, W)); push = .8 + .4 * o; F_ = [((150, 560), (92, 452), (50, 372), (34, 318), 15), ((168, 545), (128, 428), (88, 350), (72, 338), 16), ((186, 520), (160, 408), (136, 326), (124, 268), 16), ((200, 500), (188, 410), (172, 340), (160, 292), 13)]
        for *pp, rad in F_:
            for k in range(3):
                (ax_, ay), (bx, by) = pp[k], pp[k + 1]; tt = np.clip(((x - ax_) * (bx - ax_) + (y - ay) * (by - ay)) / ((bx - ax_) ** 2 + (by - ay) ** 2), 0, 1); q_ = np.hypot(x - ax_ - tt * (bx - ax_), y - ay - tt * (by - ay)); r1 = rad * (1 + .16 * (np.abs(tt - .5) * 2) ** 3) * (1 - .10 * k); tent = np.maximum(tent, np.sqrt(np.clip(1 - (q_ / r1) ** 2, 0, 1)) * (.62 + .19 * (k + tt)))
        tent = np.maximum(tent, blur(tent, 8) * .95); tent = blur(tent, 2.4) * ss(560, 500, y); w += .044 * tent * push; ed = np.clip(blur(tent, 9) - tent, 0, 1); col = sm(col, [.66, .57, .49], .5 * ss(.35, .75, tent)); col = sm(col, [.24, .10, .14], np.clip(2.8 * ed, 0, .5)); d = np.maximum(d, np.clip(1.6 * ed, 0, .45)); gl = np.maximum(gl, .55 * ss(.3, .7, tent)); 
    if half is not None:   # where they meet they have not grown together
        sd = np.abs(xx - lean + 7 * np.sin(yy / 31.) + 4 * np.sin(yy / 13. + 1)); gp = 3.4 + 2.4 * o + 1.6 * n2; k = ss(1.2, -.8, sd - gp) * (yy > 20); lipk = np.exp(-(np.maximum(sd - gp, 0) / 7) ** 1.5); w += .008 * lipk * (1 - k); w -= .030 * k; col = sm(col, [.40, .13, .12], .62 * lipk); col = sm(col, [.050, .008, .010], k); d = np.maximum(d, .60 * k); gl = np.maximum(gl, .85 * lipk); 
        for k_ in range(13):      # stitches, and half of them have torn out
            sy = 60 + 46 * k_ + 8 * r.normal(); m1 = np.exp(-((yy - sy - .22 * (xx - lean)) / 1.7) ** 2) * ss(17, 13, sd); m1 = m1 * (1 if r.random() < .55 else (sd > 5)); col = sm(col, [.055, .040, .036], .95 * m1); w += .006 * m1; d *= 1 - .7 * m1
        col = np.where(half[..., None], col * [.80, .84, .82], col); eyes = [(cx / 1.10 + 1.8, cy - 6, hw / 1.06) if cx < 0 else (cx / .90 + 5.6, cy + 40 + .05 * (cx / .9), hw / .95) for cx, cy, hw in eyes]
    # ---- hair: wet, and there is not much of it left
    hd = np.zeros((H, W)); im = Image.new('L', (W * 2, H * 2)); dr = ImageDraw.Draw(im); rh = np.random.default_rng(P['seed'] + 7)
    for q0 in range(P.get('hair', 0) // 8):      # wet: it hangs in locks, each coming to a point
        s_ = rh.choice((-1, 1)); a0 = rh.random() ** P.get('part', .75); ln = (150 + 480 * rh.random() ** 1.5) * (.30 + .70 * a0 + .5 * (rh.random() < .12)); ph, fr, am = rh.random() * 6, 45 + 50 * rh.random(), 6 + 12 * rh.random(); tip = rh.normal() * 14
        for _ in range(rh.integers(5, 15)):
            a1 = a0 + rh.normal() * .055; l1 = ln * (.7 + .4 * rh.random()); x0 = s_ * (24 + 158 * np.clip(a1, 0, 1.03)); y0 = 6 + 96 * np.clip(a1, 0, 1.1) ** 2.4; L_ = []; j = rh.normal() * 2
            for k in range(44):
                u = k / 43; v = np.clip(u * l1 / 95, 0, 1); yy_ = y0 * v + (-4) * (1 - v) + l1 * u * .92; L_.append(px(x0 * np.sin(v * 1.571) ** .7 + (am * np.sin(yy_ / fr + ph) + s_ * 10) * u + (tip - s_ * 158 * (a1 - a0)) * u ** 1.5 + j, yy_))
            wd = rh.choice((1, 1, 2, 2, 3))
            for k in range(43): dr.line((L_[k][0] * 2, L_[k][1] * 2, L_[k + 1][0] * 2, L_[k + 1][1] * 2), fill=int(170 + 85 * rh.random()), width=max(1, int(wd * (1.25 - k / 43))))
    hd = blur(np.asarray(im.resize((W, H), Image.LANCZOS)) / 255., .5) * (1 - .8 * mi); wet = wet * (1 - .85 * hd); shd = np.clip(np.roll(blur(hd, 2.5), (4, 3), (0, 1)), 0, 1); col = col * (1 - .45 * shd)[..., None]; col = sm(col, [.045, .036, .034], .93 * np.clip(hd * 1.25, 0, 1)); w += .006 * hd; gl = np.maximum(gl, .55 * hd)
    sil = blur(np.maximum(on * ss(.088, .150, w), mi), 1.6); w = np.maximum(w, .10); w = w * ss(.05, .75, sil)
    if P.get('film'):   # stretched over him: it does not follow into the hollows, it is sucked into the mouth, and it is torn nowhere
        w = .10 + (w - .10) * blur(sil, 12) ** 1.4; orig = blur(w, 1.2); x, y = xx / zoom, 300 + (yy - 300) / zoom; full = np.sqrt(np.clip(1 - (xx / 272) ** 2 - ((yy - 332) / 374) ** 2 - .16 * ss(-1, 2.2, n1) - .05 * n2, 0, 1)); hang = .150 + .160 * full ** .8; under = np.logaddexp(w / .012, hang / .012) * .012; top = N.grey_closing(N.zoom(under, .25, order=1), footprint=np.hypot(*np.mgrid[-13:14, -13:14]) < 13.5); top = blur(np.maximum(N.zoom(top, (H / top.shape[0], W / top.shape[1]), order=1), under), 7); slack = [.55, .38, .26, .16][st]; f_ = blur(under, 2.2) * (1 - slack) + top * slack; suck = ss(4, 40, inm); f_ = np.where(True, f_ * (1 - mi) + (w * .42 + top * .58) * mi, 0); f_ = blur(f_, 2.0); gap = np.clip(f_ - orig, 0, .2)
        # it is drawn tight from every part of him that sticks out, and into the mouth
        an = np.arctan2(y - my - J * .4, x); rm = np.hypot(x / (mw + 14), (y - my - J * .42) / (J * .62 + 24)); tw = (.5 + .5 * np.sin(an * 17 + 1.6 * n1 + 1.1 * np.sin(an * 5))) ** 3; pl = tw * np.exp(-((rm - 1.25) / .55) ** 2); w = f_ - (.0050 + .0100 * o) * pl
        for cx, cy, sp_ in ((0, NY, 13), (-EX, 262, 11), (EX, 262, 11), (-132, 345, 9), (132, 345, 9), (0, CY + J * .92, 13)): a1 = np.arctan2(y - cy, x - cx); q_ = np.hypot(x - cx, y - cy); w -= (.0024 + .0030 * o) * (.5 + .5 * np.sin(a1 * sp_ + 1.3 * n1 + cx)) ** 5 * ss(18, 48, q_) * ss(170, 80, q_)
        ed = ss(.55, .12, full); a2 = np.arctan2(y - 330, x); w -= .009 * ed * (.5 + .5 * np.sin(a2 * 46 + 2.4 * n1)) ** 2; on_ = ss(.04, .42, full); w = np.maximum(w, .10) * on_; touch = ss(.030, .004, gap) * (orig > .12); mb = np.stack([blur(col[..., k], 2.6) for k in range(3)], -1)
        col = mb * .55 + np.array([.56, .50, .43]) * .45; col = sm(col, [.80, .74, .65], .66 * touch * ss(.27, .36, orig)); col = sm(col, [.34, .20, .185], .60 * (1 - touch) * ss(.0, .06, gap)); col = sm(col, [.055, .012, .014], .80 * mi * ss(4, 30, inm)); col = sm(col, [.40, .29, .25], .5 * ed); V3 = blur(vessels(r, [(*px(260 * np.cos(a), 330 + 330 * np.sin(a)), a + 3.14 + r.normal() * .4, 2.6) for a in r.random(17) * 6.3], 3, 5, .22, 6, 46), .8); col = sm(col, [.26, .035, .040], .72 * V3); w += .0030 * blur(V3, 1.2); col *= (1 + .035 * n3 + .03 * micro)[..., None]; col = sm(col, [.62, .55, .47], .30 * pl * (1 - mi)); d = np.clip(.42 * ss(.03, .10, gap) * (1 - touch), 0, 1) * (1 - mi) + mi * .66 * ss(6, 40, inm) + .20 * pl; d = 1 - (1 - d) * ss(.05, .60, full); gl = .72 + .2 * touch + 0 * w; wet = blur(wet, 1.5) * .48; sil = on_
    if eyes:   # the white of an eye: yellow, and what runs through it has burst
        ve = vessels(np.random.default_rng(P['seed'] + 9), [(*px(cx + hw * 1.02 * np.cos(a), cy + hw * .80 * np.sin(a)), a + 3.14 + .3 * np.sin(9 * a), 1.0) for cx, cy, hw in eyes for a in np.arange(26) / 26 * 6.283], 1.0, 4, .34, 2.0, 11); wh = np.ones((H, W, 3)) * [.66, .60, .47]
        for cx, cy, hw in eyes: rr = np.hypot(x - cx, (y - cy) * 1.05) / hw; wh = sm(wh, [.56, .24, .17], .75 * ss(.55, 1.05, rr) * (rr < 1.4)); wh = sm(wh, [.40, .02, .02], .75 * ss(.30, .0, np.hypot((x - cx - hw * .62) / hw, (y - cy - hw * .10) / (hw * .8))) * ss(-.5, .7, n2))
        wh = sm(wh, [.42, .035, .035], .85 * blur(ve, .5)) * (1 + .04 * n3)[..., None]; k = np.clip(wet * (2.0 if P.get('film') else 1), 0, 1) * (1 - .9 * hd); wh *= (1 - .72 * np.clip(1.5 * np.roll(blur(1 - np.clip(wet * 2, 0, 1), 5), 5, 0), 0, 1) * (1 if not P.get('throat') else .6))[..., None] * (.80 if P.get('film') else 1); col = sm(col, 0, k) + wh * k[..., None]; gl = np.maximum(gl, k * .95)
    ao = np.clip((blur(w, 16) - w) / .050, 0, 1) * .55 + np.clip((blur(w, 4.5) - w) / .016, 0, 1) * .35; ao *= (1 - wet) * (1 - .5 * mi); d = 1 - (1 - np.clip(d, 0, 1)) * (1 - np.clip(ao, 0, .85)); d = np.where(wet > .05, d * (1 - .85 * wet), d); w = np.clip(w - .0009 * micro * (1 - wet) * (1 - hd) * .4, 0, .49) * ss(.0, .3, sil); col = np.clip(col, .004, 1); col = np.where((sil < .02)[..., None], .05, col)
    eyes = [(cx * zoom, 300 + (cy - 300) * zoom, hw * zoom) for cx, cy, hw in eyes]
    pl = [(round((cx + (P.get('lean', 0) * (cy - 300))) / (AX * U) + .5, 4), round((cy + 46) / U, 4), round(hw * .98 / (AX * U), 4)) for cx, cy, hw in eyes]; return w, d, wet, col, np.clip(gl, 0, 1), pl
E3 = lambda big, opn, dy=0: (big, opn, dy)
B = lambda **k: k
# bones: how far a landmark is moved (0 1 eyes, 2 nose, 3 mouth, 4 chin, 5 6 jaw, 7 8 temples, 9 crown, 10 11 corners of the jaw, 12 bridge, 13 14 cheekbones, 15 forehead)
WHO = [B(seed=3, tint=[.86, .84, .78], jaw=158, ajar=.34, mw=72, mg=.10, eyes=(E3(1.12, 1.0), E3(1.02, .9)), bones={}, film=1, old=.2, thin=.5, gone=1, spit=0),
       B(seed=5, tint=[.80, .84, .86], jaw=112, ajar=.10, mw=50, eyes=(E3(1.42, 1.30), E3(1.22, 1.18, 3)), bones={3: (0, 16), 4: (0, 44), 5: (36, 0), 6: (-36, 0), 10: (44, 30), 11: (-44, 30), 13: (10, -8), 14: (-10, -8), 2: (0, 18), 7: (10, 0), 8: (-10, 0)}, thin=1.1, old=.25, hair=300, part=1.25, gone=.55, spit=6, lean=.03),
       B(seed=8, tint=[.92, .86, .74], jaw=112, ajar=.16, mw=56, eyes=(E3(1.12, 1.0), E3(.86, .42, 2)), bones={9: (0, 34), 5: (-22, 0), 6: (24, 6), 2: (12, 10), 3: (12, 6), 10: (-20, 0), 11: (22, 4), 0: (6, 0), 1: (-4, 4), 15: (0, 14)}, thin=.7, old=1., holes=1, hair=34, gone=.45, spit=5, twist=-.10),
       B(seed=13, tint=[.88, .84, .82], jaw=150, ajar=.36, mw=64, mg=-.12, eyes=(None, None), bones={12: (0, -14), 2: (0, -24), 3: (0, -20), 4: (0, 10), 13: (-10, 0), 14: (10, 0), 9: (0, -20), 7: (14, 0), 8: (-14, 0)}, blind=1, throat=1, thin=.9, old=.3, hair=26, gone=.62, spit=7),
       B(seed=21, tint=[.90, .86, .82], jaw=104, ajar=.05, mw=50, eyes=(E3(1.18, 1.2), E3(1.36, 1.05, -6)), bones={3: (-14, 0), 4: (-18, 14), 5: (24, 0), 6: (-6, 0), 10: (22, 10), 2: (-6, 6), 0: (-6, 0), 1: (8, 0)}, inside=1, thin=.6, old=.35, hair=120, gone=.5, spit=5, mdx=-14),
       B(seed=34, tint=[.94, .86, .80], jaw=104, ajar=.12, mw=58, eyes=(E3(1.46, 1.22, 2), E3(.80, .92)), bones={3: (0, 4), 2: (0, 6)}, halves=1, thin=.8, old=.6, hair=44, gone=.45, spit=6)]
def light(w, d, wet, col, gl, big=1):   # the lamp of the game, more or less: to look at while working
    k = U * 0 + H; gy, gx = np.gradient(w * k); n = np.stack([-gx * .8, gy * .8, np.ones_like(w)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); l1, l2 = np.array([-.62, .42, .50]), np.array([.90, -.25, .12]); l1 = l1 / np.linalg.norm(l1); l2 = l2 / np.linalg.norm(l2); k1 = np.clip(n @ l1, 0, 1); k2 = np.clip(n @ l2, 0, 1) ** 1.4; h = l1 + [0, 0, 1]; h = h / np.linalg.norm(h); s = np.clip(n @ h, 0, 1) ** 40; c = col ** 2.2; c = c * (k1[..., None] * [1.75, 1.5, 1.32] + k2[..., None] * [.7, .16, .1] + .055) + (s * gl * .35)[..., None]; c *= (1 - np.minimum(.99, d * 1.08))[..., None] * ss(.02, .2, w)[..., None]; return np.clip(c * 1.3, 0, 1) ** (1 / 2.2)
if __name__ == '__main__':
    states = [int(c) for c in (sys.argv[4] if len(sys.argv) > 4 else '0123')]; who = [int(c) for c in (sys.argv[5] if len(sys.argv) > 5 else '012345')]; fit = lambda a, n: np.asarray(Image.fromarray(a.astype('f4')).resize((n, n), Image.LANCZOS)); A = np.zeros((4 * S, 7 * S, 3)); C = np.full((4 * SC, 6 * SC, 4), .05); sheet = []; eyes = {}
    with mp.Pool(4) as pool: R_ = pool.starmap(face, [(i, st) for i in who for st in states])
    for i in who:
        for st in states: w, d, wet, col, gl, pl = R_.pop(0); eyes[i, st] = pl; sheet.append((light(w, d, wet, col, gl) * 255).astype('uint8')); A[st * S:(st + 1) * S, i * S:(i + 1) * S] = np.stack([fit(w, S), fit(d, S), fit(wet, S)], -1); C[st * SC:(st + 1) * SC, i * SC:(i + 1) * SC] = np.stack([fit(col[..., k], SC) for k in range(3)] + [fit(gl, SC)], -1)
    print({k: v for k, v in eyes.items() if k[1] in ((1, 2, 3) if k[0] == 3 else (1,))}); R = len(who); Image.fromarray(np.hstack([np.vstack(sheet[k * len(states):(k + 1) * len(states)]) for k in range(R)])).save(out + '/look.png')
    if len(sys.argv) > 4: sys.exit()
    # the hands, fingers up: pressed flat, spread, clawing, slipping down
    n = S; h = np.load(hand); h = np.where(np.isfinite(h), h, np.nanmin(h)) - np.nanmin(h); h = N.zoom(np.rot90(h, 1), n / 300, order=1)[:n, :n]; h = blur(h, 1.2 * n / 192); h = h / h.max() * .30; y, x = np.mgrid[0:n, 0:n] / n; x = x - .5
    for st, (fan, curl, drag) in enumerate(((0, 0, 0), (.34, .10, 0), (.22, .52, 0), (.12, .20, .30))):
        up = ss(.62, .20, y); X = x / (1 + fan * up); Y1 = np.where(y < .5, .5 - (.5 - y) / (1 - .42 * curl), y); Y1 = Y1 - drag * .10 * np.sin(X * 34 + 1) * up; w = N.map_coordinates(h, [np.clip(Y1, 0, 1) * n, (X + .5) * n], order=1, mode='constant'); w = w * (1 + curl * 1.1 * g(X, y - .34, .5, .10)); w = blur(w, .8 * n / 192) * ss(.99, .72, y) * ss(.5, .42, np.abs(x)) * ss(.0, .03, y); A[st * S:(st + 1) * S, 6 * S:] = np.stack([np.clip(w, 0, .46), np.zeros((S, S)), np.zeros((S, S))], -1)
    q = np.round(np.clip(A[..., 0] / .5, 0, 1) * 4095).astype(int) << 4; lo = (q & 255) | np.round(np.clip(A[..., 2], 0, 1) * 15).astype(int); Image.fromarray(np.stack([q >> 8, lo, np.round(np.clip(A[..., 1], 0, 1) * 63) * 4], -1).astype('uint8')).save(out + '/rift.webp', lossless=True, method=6)
    Image.fromarray((np.clip(C, [0, 0, 0, .12], 1) * 255).astype('uint8'), 'RGBA').save(out + '/rift_hide.webp', quality=80, alpha_quality=60, method=6)
