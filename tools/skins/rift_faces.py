# The people inside "They Are Closer" (src/combat/vmRift.js): six heads, four states each (asleep, awake, moaning, screaming), and hands.
#   python -I rift_faces.py <dir with c_*.npy depth maps of heads of the game's own models, h_zb.npy of its hand> <out dir> [states] [who]
# Every one of them is nearly an ordinary face, and exactly one thing about it is wrong. The eyes are left without a pupil: the game puts it in, turned on whoever is looking.
# Out: rift.webp, lossless: R and the high half of G = height, the low half of G = how much of an eye it is, B = how dark it is in there; and the places of the eyes, printed.
import sys, numpy as np; from PIL import Image; from scipy import ndimage as N; from scipy.interpolate import RBFInterpolator
src, out = sys.argv[1:3]; S = 256; Z = 1; n = S * Z; K = n / 192; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); g = lambda x, y, cx, cy, a, b, p=1.: np.exp(-((((x - cx) / a) ** 2 + ((y - cy) / b) ** 2) ** p))
y, x = np.mgrid[0:n, 0:n] / n; x = (x - .5) * .90; y = y * 1.22 - .035      # a cell holds more than a head: these are long, and their jaws come down to the breast
def seg(ax, ay, bx, by, w, X=None, Y=None):   # a crease from a to b, thin at both ends
    X = x if X is None else X; Y = y if Y is None else Y; dx, dy = bx - ax, by - ay; q = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = np.hypot(X - ax - q * dx, Y - ay - q * dy); return np.exp(-(d / w) ** 2) * np.sin(np.pi * np.clip(q * .9 + .05, 0, 1)) ** .6
EX, EY, NY, MY, CY, TX = .132, .42, .585, .690, .845, .275
CAN = [(-EX, EY), (EX, EY), (0, NY), (0, MY), (0, CY), (-TX, EY), (TX, EY), (-.17, .72), (.17, .72)]
# eyes l r, nose tip, mouth, chin, temples l r, jaw l r: in shares of the picture
LM = {'count': [(.355, .375), (.68, .375), (.50, .59), (.505, .665), (.51, .80), (.24, .375), (.775, .375), (.345, .69), (.66, .69)],
      'hunter': [(.36, .43), (.64, .43), (.50, .595), (.50, .705), (.50, .92), (.24, .43), (.76, .43), (.32, .76), (.68, .76)],
      'ghost': [(.385, .375), (.655, .385), (.545, .57), (.575, .745), (.58, .90), (.27, .39), (.81, .39), (.40, .78), (.74, .78)],
      'witch': [(.345, .37), (.625, .37), (.475, .61), (.44, .765), (.45, .89), (.17, .39), (.745, .39), (.30, .77), (.60, .77)],
      'partner': [(.365, .43), (.635, .43), (.50, .655), (.50, .755), (.485, .935), (.19, .43), (.83, .43), (.32, .79), (.67, .79)],
      'demon': [(.33, .53), (.67, .53), (.50, .68), (.50, .79), (.50, .945), (.20, .53), (.82, .53), (.36, .80), (.66, .80)]}
def base(nm, sm):
    global x, y; X0, Y0 = x, y; y, x = np.mgrid[0:n, 0:n] / n; x = x - .5
    try: return _base(nm, sm)
    finally: x, y = X0, Y0
def _base(nm, sm):
    d = np.load(f'{src}/c_{nm}.npy'); m = d.shape[0]; d = np.where(np.isfinite(d), d, np.nanpercentile(d, 3)); f = RBFInterpolator(np.array(CAN), np.array(LM[nm]), kernel='thin_plate_spline', smoothing=1e-4)
    q = f(np.stack([x[::4, ::4].ravel(), y[::4, ::4].ravel()], -1)).reshape(n // 4, n // 4, 2); q = np.stack([N.zoom(q[..., k], 4, order=1) for k in (0, 1)], -1); w = N.map_coordinates(N.gaussian_filter(d, 1.5), [q[..., 1] * m, q[..., 0] * m], order=1, mode='nearest')
    s = abs(LM[nm][1][0] - LM[nm][0][0]) / (2 * EX); w = w / s; w -= np.median(w[int(.5 * n):int(.6 * n), int(.45 * n):int(.55 * n)]); e = np.sqrt((x / .33) ** 2 + ((y - .46) / .44) ** 2); dome = .38 * np.sqrt(np.clip(1 - e * e, 0, 1)) - .40   # what is behind the cheeks, hair and hats: a plain skull
    w = np.clip(w, dome - .05, dome + .16); cut = {'partner': (.43, .33), 'hunter': (.31, .20), 'ghost': (.36, .22), 'witch': (.34, .22)}.get(nm, (.16, .06)); k = ss(*cut, y); at = np.median(w[int((cut[0] + .01) * n):int((cut[0] + .04) * n), int(.42 * n):int(.58 * n)] - dome[int((cut[0] + .01) * n):int((cut[0] + .04) * n), int(.42 * n):int(.58 * n)]); w = w * (1 - k) + (dome + np.clip(at, -.02, .05)) * k; w = N.gaussian_filter(w, sm * K)
    if nm in ('ghost', 'partner'):   # her mouth stood open, he wore a hat: that part is another's
        o = _base('witch' if nm == 'ghost' else 'count', sm); k = ss(.585, .665, y) if nm == 'ghost' else ss(.47, .395, y); band = slice(int(.61 * n), int(.64 * n)) if nm == 'ghost' else slice(int(.42 * n), int(.45 * n)); c = slice(int(.40 * n), int(.60 * n)); o = o + np.median(w[band, c]) - np.median(o[band, c]); w = w * (1 - k) + o * k
    for cx, cy, a, b in ((-EX, EY, .075, .045), (EX, EY, .075, .045), (0, MY, .12, .055)):   # healed over
        k = g(x, y, cx, cy, a, b, 2); w = w * (1 - k) + N.gaussian_filter(w, 15 * K) * k
    return w
EYE = []; WET = []; AT = []
def face(nm, st, P):
    """st 0 asleep, 1 awake, 2 moaning, 3 screaming"""
    EYE.clear(); WET.clear(); AT.clear()
    r = np.random.default_rng(P.get('seed', 1)); w0 = base(nm, P.get('sm', 2.4)); J = [0, .040, .135, .235][st] * P.get('jaw', 1); wide = [0, .1, .45, 1][st]; L = MY; tw = P.get('twist', 0) * wide
    Y = np.where(y < L, y, np.where(y < L + J, L + (y - L) / max(J, 1e-6) * .008, y - J + .008)); Y = np.minimum(Y, .999); squash = 1 + (.20 * ss(L - .10, L + J + .12, y) - .05) * wide; X = (x + tw * .10 * ss(.55, .95, y)) * squash + P.get('skew', 0) * (y - .5) * .12
    w = N.map_coordinates(w0, [np.clip(Y, 0, .999) * n, (X * 1.10 + .5) * n], order=1, mode='nearest'); d = np.zeros((n, n)); old = P.get('old', 0); thin = P.get('thin', 0)
    # the hollow cheeks, the bone over them, the cords that hold the jaw
    for s in (-1, 1):
        w -= (.030 + .045 * thin + .030 * wide) * g(X, Y, s * .175, .635 + J * .3, .060, .105); w += (.014 + .020 * thin) * g(X, Y, s * .195, .505, .075, .030)
        w -= (.010 + .016 * old + .020 * wide) * seg(s * .058, .575, s * (.108 + .012 * wide), .690 + J * .7, .011, X, y); w += .010 * wide * seg(s * .085, .600, s * .150, .74 + J * .8, .016, X, y)
        if wide > .3:
            for k in range(3): w += .007 * wide * seg(s * (.150 + .028 * k), .60 + .02 * k, s * (.115 + .034 * k), .80 + J * .8, .0075, X, y)
    kn = P.get('knit', 1) * (.25 + .75 * wide)
    for s in (-1, 1): w += .026 * kn * g(X * .85 + s * (Y - .355) * -.45, Y, s * .072, .362 - .012 * P.get('fear', 0), .070, .017); w -= .015 * kn * seg(s * .022, .315, s * .030, .385, .0075, X, Y)
    for k in range(5): a = .235 + .027 * k; w -= (.0045 + .0085 * old) * (.35 + .65 * wide) * seg(-.15 + .02 * r.normal(), a + .008 * r.normal(), .15 + .02 * r.normal(), a + .008 * r.normal(), .0065, X, Y + .035 * X * X * 8 - .01)
    if old:
        for s in (-1, 1):
            for k in range(5): w -= .0075 * old * seg(s * .185, .425 + .012 * k, s * (.245 + .01 * k), .385 + .035 * k, .0055, X, Y); w -= .008 * old * seg(s * .155, .56 + .022 * k, s * (.185 + .008 * k), .69 + .02 * k + J * .4, .0065, X, y)
    # the eyes
    for i, s in enumerate((-1, 1)):
        ey = EY + s * P.get('eskew', 0); big = P.get('eye', 1) * (P.get('odd', 1) if s > 0 else 1); a, b = .064 * big, (.034 + .016 * [0, .3, .7, 1][st]) * big; op = [0, .75, .95, 1.15][st] * P.get('open', 1) if P.get('blind') is None else 0; sq = P.get('squeeze', 0) * wide; op *= 1 - .75 * sq
        if P.get('real'): w -= (.030 + .020 * thin) * g(X, Y, s * EX, ey, .085, .052); d += .16 * g(X, Y, s * EX, ey + .008, .080, .048, 1.2); continue
        w -= (.052 + .034 * thin) * g(X, Y, s * EX, ey, .088, .062); d += .50 * g(X, Y, s * EX, ey + .006, .078, .054, 1.3)      # the socket
        if P.get('blind'):   # skin has grown over it, and something under it moves
            w -= .020 * g(X, Y, s * EX, ey, .075, .042); w += .010 * g(X, Y, s * EX, ey + .004, .034, .026) * (1 + .6 * wide); 
            for k in range(6): an = k * 1.05 + .4 * s; w -= .0045 * seg(s * EX + .018 * np.cos(an), ey + .012 * np.sin(an), s * EX + .070 * np.cos(an), ey + .046 * np.sin(an), .0055, X, Y)
            d += .28 * g(X, Y, s * EX, ey, .055, .032); continue
        w += .038 * g(X, Y, s * EX, ey, a * .92, b * 1.25, 1.4)       # the ball behind the lids
        dr = (.10 + .42 * P.get('fear', .35) * wide) * s; Ye = Y - ey - dr * (X - s * EX) + .9 * (X - s * EX) ** 2 / a * .16; q = np.sqrt(((X - s * EX) / a) ** 2 + (Ye / (b * (.22 + .95 * op) * (1 + .10 * np.sin((X - s * EX) * 38 + s + r.random() * 3) + .05 * np.sin((X - s * EX) * 97 + s)))) ** 2)
        if op < .1: w -= .014 * np.exp(-((Y - ey - .010 + .9 * (X - s * EX) ** 2 / a * .30) / .0048) ** 2) * np.exp(-((X - s * EX) / (a * .95)) ** 4); w -= .009 * np.exp(-((Y - ey + .026 - 1.5 * (X - s * EX) ** 2) / .0060) ** 2) * np.exp(-((X - s * EX) / (a * 1.1)) ** 4); d += .25 * np.exp(-((Y - ey - .010) / .006) ** 2) * np.exp(-((X - s * EX) / a) ** 4)
        else:
            h = np.exp(-q ** 3.2); w -= .110 * op ** .5 * h; w += .014 * np.exp(-((q - 1.22) / .18) ** 2); d += (.55 + .45 * op) * np.exp(-(q * 1.0) ** 3.2) * 1.3
            if P.get('ball', (1, 1))[i > 0]:   # the eye itself: sunk, dry, turned on the one who is looking, with next to nothing left of the iris
                bx, by = s * EX - s * .004, ey + .003 + .006 * P.get('fear', 0); br = .0335 * big; rr = np.hypot(X - bx, (Y - by) * 1.02) / br; ball = ss(1.05, .80, rr) * ss(1.02, .72, q); lid = ss(-.95, .10, (Y - by) / br) * (1 - .35 * ss(.4, 1, (Y - by) / br))
                w += .078 * op ** .5 * np.sqrt(np.clip(1 - (rr * .92) ** 2, 0, 1)) * ball; EYE.append((ball * lid * (.92 - .30 * rr ** 2), np.hypot(X - bx + s * .002, Y - by) / br))
        w -= .010 * (.4 + .6 * old + .3 * thin) * np.exp(-((Y - ey - .052 + 1.6 * (X - s * EX) ** 2) / .0075) ** 2) * np.exp(-((X - s * EX) / .060) ** 4)
        if sq:
            for k in range(4): w -= .011 * sq * seg(s * (EX + .050), ey + .004, s * (EX + .118), ey - .042 + .030 * k, .0055, X, Y)
    # the nose: nostrils, wings drawn up
    for s in (-1, 1): w -= .024 * g(X, y, s * .024, NY + .012, .014, .0085); d += .55 * g(X, y, s * .024, NY + .013, .013, .008); w -= .010 * (.5 + wide) * seg(s * .050, .545, s * .058, .600, .008, X, y)
    # the mouth
    my = L + J * .50; mw = P.get('mouth', 1) * (.078 + .004 * wide); sl = P.get('slant', 0)
    yy = y - my - sl * X
    if P.get('grin'):   # shut, polite, and far too long: it goes on up the cheeks to under the eyes
        G = .078 + .105 * [.35, .75, .92, 1][st]; ax = np.abs(X); yc = L + .012 - 1.75 * np.clip(ax - .040, 0, None) ** 1.35; dy = Y - yc; on = ss(G + .012, G - .02, ax); gp = (.0035 + .011 * wide) * np.clip(1 - .55 * (ax / G) ** 2, .1, 1)
        w += .016 * np.exp(-((np.abs(dy) - gp - .011) / .010) ** 2) * on; h_ = np.exp(-(np.abs(dy) / np.maximum(gp + .0035, 1e-4)) ** 3.5) * on; w -= .030 * h_; d += .80 * h_
        if wide > .3:
            tw_ = .0135; tt = np.abs(((ax + .5 * tw_) / tw_) % 1 - .5) * 2; a_ = ss(1.0, .72, tt) * h_ * ss(gp * 1.15, gp * .75, np.abs(dy)); w += .021 * a_; d *= 1 - .70 * a_
        for s_ in (-1, 1):
            for q_ in range(3): w -= .011 * seg(s_ * (G + .008 + .012 * q_), L - .150 + .012 * q_, s_ * (G + .012 + .014 * q_), L - .045 + .02 * q_, .0055, X, Y)
            w += .020 * g(X, Y, s_ * .150, .545, .050, .030)
    elif P.get('sewn'):   # it would scream, and cannot
        ga = [.001, .003, .010, .019][st]; pull = 1 + .5 * np.abs(np.sin((X / mw) * np.pi * 2.5)); q = np.sqrt((X / (mw * 1.16)) ** 2 + (yy / (ga * pull * .8 + .003)) ** 2); w += .016 * g(X, yy, 0, 0, mw * 1.2, .030 + ga); w -= (.020 + .9 * ga) * np.exp(-q ** 2.6); d += .9 * np.exp(-(q * 1.05) ** 4) * (.5 + .5 * wide)
        for s in (-1, 1): w += .020 * wide * g(X, y, s * .135, .715, .050, .050)
        for k in range(5):
            cx = (k - 2) / 2.2 * mw; a = seg(cx - .007, my + sl * cx - .026 - ga, cx + .007, my + sl * cx + .026 + ga, .0052); w = w + .013 * a; d = d * (1 - np.clip(a, 0, 1))
            for u in (-1, 1): w -= .012 * g(X, y, cx + u * .007, my + sl * cx + u * (.028 + ga), .0065, .0055)
    elif st == 0 or J < .01: w += .013 * g(X, yy, 0, -.012, mw * .9, .012) + .016 * g(X, yy, 0, .016, mw * .8, .014); w -= .017 * np.exp(-((yy + .10 * np.abs(X) - .004) / .0052) ** 2) * np.exp(-(X / (mw * 1.08)) ** 4); d += .35 * np.exp(-((yy + .10 * np.abs(X) - .004) / .007) ** 2) * np.exp(-(X / mw) ** 4)
    else:
        hh = J * .60 + .012; q = (np.abs(X / (mw * (1 - .18 * np.clip(-yy / hh, -1, 1)))) ** 2.3 + np.abs(yy / hh) ** 2.3) ** (1 / 2.3); q *= 1 + .055 * np.sin(np.arctan2(yy, X) * 5 + 2 * r.random()) + .035 * np.sin(np.arctan2(yy, X) * 11 + 5 * r.random()); w -= (.09 + .62 * J) * np.exp(-q ** 3.4); w += .015 * np.exp(-((q - 1.20) / .17) ** 2); d += np.exp(-(q * 1.0) ** 5)
        # corners torn back into the cheeks; strings of skin that have not given way yet
        for s in (-1, 1): t_ = seg(s * mw * .85, my - hh * .25, s * (mw + .055 * wide + .01), my - hh * .55 - .03 * wide, .0095, X, y); w -= .040 * wide * t_; d += .85 * wide * t_
        rs = np.random.default_rng(P.get('seed', 1) + 90)
        for u, m_, ln_ in ((-1, 7, .30), (1, 6, .20)):      # what is left of the teeth: long, because the gums have gone back; no two alike
            for k in range(m_):
                if rs.random() < P.get('gone', .22): rs.random(3); continue
                cx = ((k + .5) / m_ - .5) * 1.62 * mw + rs.normal() * .002; le = hh * ln_ * (.75 + .5 * rs.random()) * (1 - .5 * (cx / mw) ** 2); hw_ = 1.62 * mw / m_ * (.33 + .10 * rs.random()); e0 = my + sl * cx + u * hh * (1 - .30 * (cx / mw) ** 2) * .97; t = (y - e0) * -u / le; cx2 = cx + rs.normal() * .10 * hw_ * t
                a_ = ss(1.25, .85, np.abs(X - cx2) / (hw_ * (1 - .30 * np.clip(t, 0, 1)))) * ss(-.25, .0, t) * ss(1.06, .92, t) * min(1, wide * 1.5); w += (.045 + .38 * J) * .8 * a_ * (1 - .25 * np.clip(t, 0, 1)); d *= 1 - a_ * (.62 - .30 * np.clip(1 - t, 0, 1))
        for k in range(P.get('strings', 2)): u = rs.uniform(-.75, .75) * mw; v_ = u + rs.uniform(-.018, .018); a_ = np.exp(-((X - u - (v_ - u) * (yy / hh * .5 + .5) ) / ((.0022 + .0030 * rs.random()) + .0100 * np.abs(yy / hh) ** 2.4)) ** 2) * (np.abs(yy) < hh * 1.02) * wide; w += (.05 + .50 * J) * .62 * a_; d *= 1 - .80 * np.clip(a_, 0, 1)
        w -= .009 * wide * np.exp(-((q - 1.62) / .14) ** 2)
    # ---- the one thing that is wrong with each of them
    def orb(cx, cy, a, b, look=(0, 0), pup=((0, 0),), big=1., yy_=None):
        nonlocal w, d
        YY = Y if yy_ is None else yy_; u = (X - cx) / a; v = (YY - cy) / b; lid = np.sqrt(np.clip(1 - u * u, 0, 1)); q = np.where(np.abs(u) < 1, np.abs(v) / np.maximum(lid, .05), 9); inn = ss(1.02, .90, q); br = a * .98; rr0 = np.hypot(X - cx, YY - cy) / br; ball = inn * ss(1.1, .9, rr0)
        up_ = YY - cy + b * lid; w += (.013 * np.exp(-((up_ + .012) / .009) ** 2) - .010 * np.exp(-((up_ + .030) / .007) ** 2)) * np.exp(-(u / 1.05) ** 6) + .009 * np.exp(-((YY - cy - b * lid - .009) / .008) ** 2) * np.exp(-(u / 1.02) ** 6) - .010 * np.exp(-((YY - cy - b * lid - .030) / .008) ** 2) * np.exp(-(u / .9) ** 4) - .014 * inn; w += .030 * np.sqrt(np.clip(1 - (rr0 * .9) ** 2, 0, 1)) * ball; d = d * (1 - inn) + inn * (.10 + .70 * ss(.78, 1.0, q) + .30 * ss(.0, -.9, v) + .16 * np.clip(rr0, 0, 1) ** 3)
        WET.append(inn); AT.append((cx, cy, a, b, look)); d = np.maximum(d, np.exp(-((q - 1.04) / .13) ** 2) * (np.abs(u) < 1) * np.where(v < 0, .62, .34) * np.sqrt(np.clip(1 - u * u, 0, 1)))
    if P.get('real'):
        op_ = [.10, .85, 1.0, 1.25][st] * P.get('stare', 1)
        for i_, s_ in enumerate((-1, 1)):
            if P['real'][i_]: orb(s_ * EX * P.get('gap', 1), EY + s_ * P.get('eskew', 0), .056, .026 * op_ + .002, look=P.get('look', ((0, 0), (0, 0)))[i_], pup=P['pup'][i_] if P.get('pup') else ((0, 0),), big=P.get('pin', .8))
    if P.get('holes') and st >= 0:   # it is full of holes, like something that has been lived in
        rh = np.random.default_rng(77); pts = []
        for _ in range(900):
            hx, hy = .128 + rh.normal() * .052, .545 + rh.normal() * .080; sz = .0050 + .0085 * rh.random() ** 1.6 * np.exp(-((hx - .13) ** 2 + (hy - .55) ** 2) / .012)
            if all(np.hypot(hx - a, hy - b) > (sz + c) * 1.28 for a, b, c in pts) and .035 < hx < .235 and .36 < hy < .72: pts.append((hx, hy, sz))
        for hx, hy, sz in pts:
            q = np.hypot((X - hx) * (1 + .15 * np.sin(hx * 900)), Y - hy) / sz; w += .0050 * np.exp(-((q - 1.18) / .22) ** 2); h_ = ss(1.0, .72, q); w -= .024 * h_; d = np.maximum(d, .97 * h_)
            if sz > .0095: k_ = ss(.62, .40, np.hypot(X - hx, Y - hy - sz * .12) / sz); w += .016 * k_; d = np.where(k_ > .02, d * (1 - k_) + .30 * k_, d)      # and it is not empty
    if P.get('throat') and J > .05:   # no eyes where they should be. There is one, though
        orb(0, my + .006, mw * .86, J * .60 * .66, look=(0, -.10), big=1.1, yy_=y); w += .02 * g(X, y, 0, my, mw * .8, J * .4)
    if P.get('twice'):   # everything a second time, a little lower. One does not know which of them to look at
        for s_ in (-1, 1): orb(s_ * EX * .98 + .006, EY + .092, .050, .023 + .006 * wide, look=(-s_ * .10, -.05)); w -= .010 * np.exp(-((Y - EY - .050 + .8 * (X - s_ * EX) ** 2) / .006) ** 2) * np.exp(-((X - s_ * EX) / .055) ** 4)
        for s_ in (-1, 1): w -= .020 * g(X, y, s_ * .022, NY + .066, .012, .007); d += .7 * g(X, y, s_ * .022, NY + .067, .011, .0065)
        w += .020 * g(X, y, 0, NY + .040, .030, .024)
    if P.get('inside'):   # somebody's fingers, between the skin and the skull
        acc = np.zeros((n, n))
        for cx_, cy_, an_, sc_ in ((.285, .60, 3.30, 1.0), (-.10, .10, 1.25, .92)):      # a hand from the side, over the cheek; another over the crown
            for q_, (off, ln_, spr) in enumerate(((-.060, .150, -.30), (-.022, .185, -.08), (.018, .180, .10), (.056, .140, .30))):
                a0 = an_ + spr; bx_, by_ = cx_ - np.sin(an_) * off * sc_, cy_ + np.cos(an_) * off * sc_; a1 = a0 + .22 * (1 if cx_ > 0 else -1); mx_, my_ = bx_ + np.cos(a0) * ln_ * .55 * sc_, by_ + np.sin(a0) * ln_ * .55 * sc_; ex_, ey_ = mx_ + np.cos(a1) * ln_ * .45 * sc_, my_ + np.sin(a1) * ln_ * .45 * sc_
                for (xa, ya, xb, yb, r0, r1) in ((bx_, by_, mx_, my_, .0165, .0160), (mx_, my_, ex_, ey_, .0165, .0115)):
                    dx, dy_ = xb - xa, yb - ya; u = np.clip(((X - xa) * dx + (Y - ya) * dy_) / (dx * dx + dy_ * dy_), 0, 1); q = np.hypot(X - xa - u * dx, Y - ya - u * dy_) / ((r0 + (r1 - r0) * u) * 1.35); acc = np.maximum(acc, .034 * np.sqrt(np.clip(1 - q * q, 0, 1)))
                acc = np.maximum(acc, .040 * np.sqrt(np.clip(1 - (np.hypot(X - mx_, Y - my_) / .025) ** 2, 0, 1)))
        tent = np.maximum(acc, N.gaussian_filter(acc, 9 * K) * 1.25); w += N.gaussian_filter(tent, 2.2 * K) * (.85 + .75 * wide)      # the skin does not follow them into the gaps
    # skin that has dried on a scream: it runs in folds toward every hole
    ph = 3 * N.gaussian_filter(r.normal(size=(n, n)), 22 * K) * 22 * K; dry = P.get('dry', 1); mq = np.hypot(X / (mw + .02), yy / (J * .60 + .035)); an = np.arctan2(yy / (J * .6 + .035), X / (mw + .02)); w -= (.0030 + .0100 * wide) * dry * (.5 + .5 * np.sin(an * 21 + ph)) ** 2 * np.exp(-((mq - 1.75) / .62) ** 2) * (P.get('sewn') is None or st < 9)
    for s in (-1, 1): ex, ey2 = X - s * EX, (Y - EY) * 1.35; q2 = np.hypot(ex, ey2) / .075; w -= (.0022 + .0052 * wide) * dry * (.5 + .5 * np.sin(np.arctan2(ey2, ex) * 15 + ph * 1.3)) ** 2 * np.exp(-((q2 - 1.55) / .45) ** 2)
    w -= .0060 * dry * (.4 + .6 * wide) * (.5 + .5 * np.sin(X * 150 + ph * 2 + Y * 9)) ** 2 * ss(.60, .80, y) * ss(.20, .12, np.abs(X)) * ss(1.2, 1.5, mq)
    f = sum(N.zoom(r.normal(size=(int(6 * 2 ** k) + 3,) * 2), n / (6 * 2 ** k + 2), order=3)[:n, :n] * .6 ** k for k in range(5)); w += .0050 * f * (1 + .6 * old); cr = N.gaussian_filter(r.normal(size=(n, n)), 1.7 * K) * 1.7 * K - N.gaussian_filter(r.normal(size=(n, n)), 4 * K) * 2 * K; w += .0058 * dry * cr; w = N.gaussian_filter(w, .9 * K)
    hd = np.zeros((n, n)); rh = np.random.default_rng(P.get('seed', 1) + 7)
    for _ in range(P.get('hair', 0)):      # wet, and there is not much of it left
        s_ = rh.choice((-1, 1)); x0_ = s_ * (.02 + .24 * rh.random() ** .7); y1_ = .20 + .75 * rh.random() ** 1.6 * (.25 + .75 * abs(x0_) / .26); t = np.clip((y - .02) / (y1_ - .02), 0, 1); c_ = x0_ * (.35 + .75 * np.sqrt(t)) + .012 * np.sin(y * (9 + 9 * rh.random()) + 6 * rh.random()) + s_ * .02 * t * rh.random(); hd = np.maximum(hd, np.exp(-((x - c_) / ((.0022 + .0045 * rh.random()) * (1.15 - t))) ** 2) * (y < y1_))
    e = np.sqrt((X / (.290 - (.010 + .035 * thin) * ss(.42, .72, y))) ** 2 + ((y - .455) / np.where(y < .455, .40, .420 + J * .92)) ** 2); e = e + .05 * N.gaussian_filter(r.normal(size=(n, n)), 9 * K) * 9 * K; k = 1 - ss(.70, 1.10, e); w = np.clip(w + .40, 0, None) * k
    for s in (-1, 1): w += .030 * (.4 + .6 * wide) * seg(s * .150, .80 + J * .5, s * .070, .995, .020, x, y) * (1 - k * .8)      # the neck strains
    w = np.clip(w, 0, .46); ao = np.clip((N.gaussian_filter(w, 11 * K) - w) / .050, 0, 1) * .75 + np.clip((N.gaussian_filter(w, 3.2 * K) - w) / .014, 0, 1) * .45      # what lies lower than what is round it gets no light
    D = 1 - (1 - np.clip(d, 0, 1)) * (1 - np.clip(ao, 0, .9))
    for lit, rr in EYE: D = D * (1 - lit) + lit * np.maximum(.12, np.maximum(.96 * ss(.27, .15, rr), .34 * ss(.62, .30, rr)))
    wet = np.max(WET, axis=0) if WET else np.zeros((n, n)); D = D * k; wet = wet * (1 - .8 * hd); D = np.maximum(D, .93 * hd * ss(0, .1, w)); w = w + .010 * hd * ss(0, .1, w)
    pl = [(cx / (1 - .05 * wide * (cy < .6)), cy + (my - MY - J * .5) * 0, a) for cx, cy, a, _, _ in AT]
    if P.get('small'):      # a small face in the middle of a great deal of head
        cy = .56; z_ = P['small']; f = z_; mp = lambda a: N.map_coordinates(a, [np.clip((cy + (y - cy) * f + .035) / 1.22, 0, .999) * n, np.clip(x * f / .90 + .5, 0, .999) * n], order=1); lo = N.gaussian_filter(w, 22 * K); wob = 1 + .10 * np.sin(np.arctan2(y - cy, x) * 3 + 1) + .05 * np.sin(np.arctan2(y - cy, x) * 7); in_ = ss(.86, .36, np.hypot(x * f / .33, (y - cy) * f / .44) * wob)
        w = N.gaussian_filter(w, 26 * K) * 1.10 * ss(.0, .10, w) + (mp(w) - mp(lo)) * in_ * .85 + .0035 * N.gaussian_filter(r.normal(size=(n, n)), 5 * K) * 5 * K * ss(.05, .2, w); D = np.maximum(mp(D) * in_, .93 * hd * ss(0, .1, w)); wet = mp(wet) * in_; w = np.clip(w, 0, .46); pl = [(a / z_, cy + (b - cy) / z_, c / z_) for a, b, c in pl]
    PLACE[:] = [(round(a / .90 + .5, 4), round((b + .035) / 1.22, 4), round(c / .90, 4)) for a, b, c in pl]; return w, D, wet
PLACE = []
WHO = [('count', dict(seed=3, small=1.95, knit=.0, jaw=.10, mouth=.8, strings=0, gone=1, thin=.15, real=(1, 1), stare=1.15, pin=.8, dry=.2, hair=9)),
       ('ghost', dict(seed=5, thin=.35, real=(1, 1), stare=1.35, gap=1.12, pin=.62, pup=(((-.42, -.04), (.40, .08)), ((-.36, .10), (.44, -.08))), knit=.1, mouth=.62, jaw=.30, strings=0, gone=1, sm=3.4, dry=.3, hair=46)),
       ('hunter', dict(seed=8, holes=1, old=.7, thin=.35, real=(1, 0), stare=1.2, pin=.7, mouth=.80, jaw=.40, gone=.5, strings=0, sm=3.6, dry=.4, hair=16)),
       ('demon', dict(seed=13, real=(0, 0), throat=1, thin=.10, mouth=1.10, jaw=.92, knit=.0, strings=0, gone=1, sm=5, dry=.35, hair=12)),
       ('witch', dict(seed=21, inside=1, real=(1, 1), stare=1.3, look=((.30, .10), (-.02, .34)), pin=.75, knit=.3, mouth=.8, jaw=.02, thin=.2, sm=3.8, dry=.3, hair=60)),
       ('partner', dict(seed=34, twice=1, real=(1, 1), stare=1.05, knit=.1, mouth=.72, jaw=.45, thin=.3, gone=.6, strings=0, sm=3.2, dry=.35, hair=26))]
if __name__ == '__main__':
    A = np.zeros((4 * S, 7 * S, 3)); dn = lambda a: a.reshape(S, Z, S, Z).mean((1, 3)); states = [int(c) for c in (sys.argv[3] if len(sys.argv) > 3 else '0123')]; who = [int(c) for c in (sys.argv[4] if len(sys.argv) > 4 else '012345')]
    if len(sys.argv) > 3:      # a part of it, to be put together by a run without states
        for i in who:
            for st in states: a = face(*WHO[i][:1], st, WHO[i][1]); np.save(f'{out}/part_{i}{st}.npy', np.stack(a, -1)); print(i, st, PLACE, flush=True)
        sys.exit()
    for i in who:
        for st in states: A[st * S:(st + 1) * S, i * S:(i + 1) * S] = np.load(f'{out}/part_{i}{st}.npy')
    # the hands, fingers up: pressed flat, spread, clawing, slipping down
    h = np.load(src + '/h_zb.npy'); h = np.where(np.isfinite(h), h, np.nanmin(h)) - np.nanmin(h); h = N.zoom(np.rot90(h, 1), n / 300, order=1)[:n, :n]; h = N.gaussian_filter(h, 1.2 * K); h = h / h.max() * .30; top = h.max(1); a0 = int(np.argmax(top > .06))
    y, x = np.mgrid[0:n, 0:n] / n; x = x - .5
    for st, (fan, curl, drag) in enumerate(((0, 0, 0), (.34, .10, 0), (.22, .52, 0), (.12, .20, .30))):
        r = np.random.default_rng(st); Y = y; X = x; up = ss(.62, .20, Y); X = X / (1 + fan * up) ; Y1 = np.where(Y < .5, .5 - (.5 - Y) / (1 - .42 * curl), Y); Y1 = Y1 - drag * .10 * np.sin(X * 34 + 1) * up; w = N.map_coordinates(h, [np.clip(Y1, 0, 1) * n, (X + .5) * n], order=1, mode='constant'); w = w * (1 + curl * 1.1 * g(X, Y, 0, .34, .5, .10)); 
        k = ss(.99, .72, Y) * ss(.5, .42, np.abs(x)) * ss(.0, .03, y); w = N.gaussian_filter(w, .8 * K) * k; A[st * S:(st + 1) * S, 6 * S:] = np.stack([dn(np.clip(w, 0, .46)), np.zeros((S, S)), np.zeros((S, S))], -1)
    q = np.round(np.clip(A[..., 0] / .5, 0, 1) * 4095).astype(int) << 4; lo = (q & 255) | np.round(np.clip(A[..., 2], 0, 1) * 15).astype(int); Image.fromarray(np.stack([q >> 8, lo, np.round(np.clip(A[..., 1], 0, 1) * 63) * 4], -1).astype('uint8')).save(out + '/rift.webp', lossless=True, method=6); np.save(out + '/atlas3.npy', A); print('heights', [round(float(A[:, i * S:(i + 1) * S, 0].max()), 3) for i in range(7)])
