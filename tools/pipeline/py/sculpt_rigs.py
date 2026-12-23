# Joints and weight capsules of the unrigged boss sculpts (v0.25), in the normalised space of sculpt_prep: height 1, feet on z=0, facing -Y.
# bones: name: (head, tail, parent); caps: extra capsules (bone, p0, p1, radius) besides each bone's own; rad: radius of the bone's capsule
def mir(d):
    o = dict(d)
    for k, (h, t, p) in d.items():
        if k.endswith('_l'): f = lambda v: (-v[0], v[1], v[2]); o[k[:-2] + '_r'] = (f(h), f(t), p[:-2] + '_r' if p.endswith('_l') else p)
    return o
def chain(name, pts, parent):
    return {f'{name}{i + 1}': (pts[i], pts[i + 1], parent if i == 0 else f'{name}{i}') for i in range(len(pts) - 1)}

BEAST = dict(
    bones={**mir({
        'pelvis': ((0, -.09, .40), (0, -.10, .47), ''), 'spine_01': ((0, -.10, .47), (0, -.13, .55), 'pelvis'), 'spine_02': ((0, -.13, .55), (0, -.17, .63), 'spine_01'),
        'spine_03': ((0, -.17, .63), (0, -.24, .70), 'spine_02'), 'neck_01': ((0, -.24, .70), (0, -.31, .74), 'spine_03'), 'head': ((0, -.31, .74), (0, -.42, .68), 'neck_01'),
        'clavicle_l': ((.08, -.17, .64), (.21, -.17, .62), 'spine_03'), 'upperarm_l': ((.21, -.17, .62), (.37, -.20, .43), 'clavicle_l'), 'lowerarm_l': ((.37, -.20, .43), (.45, -.32, .20), 'upperarm_l'), 'hand_l': ((.45, -.32, .20), (.43, -.34, .06), 'lowerarm_l'),
        'thigh_l': ((.065, -.10, .37), (.105, -.19, .22), 'pelvis'), 'calf_l': ((.105, -.19, .22), (.11, -.05, .10), 'thigh_l'), 'foot_l': ((.11, -.05, .10), (.115, -.14, .02), 'calf_l'), 'ball_l': ((.115, -.14, .02), (.12, -.20, .01), 'foot_l')}),
        **chain('tail', [(0, -.06, .35), (0, .02, .28), (0, .10, .22), (0, .20, .185), (0, .32, .115), (0, .48, .095)], 'pelvis')},
    rad={'pelvis': .075, 'spine_01': .08, 'spine_02': .13, 'spine_03': .16, 'neck_01': .10, 'head': .08, 'clavicle': .10, 'upperarm': .085, 'lowerarm': .075, 'hand': .06, 'thigh': .05, 'calf': .035, 'foot': .03, 'ball': .03, 'tail': .035},
    caps=[('head', (s * a[0], a[1], a[2]), (s * b[0], b[1], b[2]), .035) for s in (1, -1) for a, b in (
        ((.05, -.32, .85), (.27, -.28, .97)), ((.27, -.28, .97), (.41, -.27, .89)), ((.41, -.27, .89), (.31, -.38, .77)), ((.08, -.33, .75), (.25, -.30, .84)), ((.25, -.30, .84), (.33, -.33, .70)), ((.33, -.33, .70), (.17, -.46, .65)))]
        + [('head', (0, -.38, .80), (0, -.44, .62), .08), ('pelvis', (0, -.12, .42), (0, -.08, .36), .06), ('hand_l', (.45, -.32, .16), (.39, -.31, .13), .03), ('hand_r', (-.45, -.32, .16), (-.39, -.31, .13), .03)],
    smooth=14, dyn={'tail': dict(k=.10, damp=.80, wind=.10, per=2.4)})

def skirtL(sx, x0=0.0): return None
W = {'pelvis': ((.01, .11, .56), (.01, .105, .63), ''), 'spine_01': ((.01, .105, .63), (.01, .10, .69), 'pelvis'), 'spine_02': ((.01, .10, .69), (.01, .105, .75), 'spine_01'), 'spine_03': ((.01, .105, .75), (.02, .12, .835), 'spine_02'),
     'neck_01': ((.02, .12, .835), (.03, .115, .875), 'spine_03'), 'head': ((.03, .115, .875), (.03, .11, 1.0), 'neck_01'),
     'clavicle_l': ((.03, .12, .81), (.09, .11, .80), 'spine_03'), 'upperarm_l': ((.09, .11, .80), (.10, -.04, .815), 'clavicle_l'), 'lowerarm_l': ((.10, -.04, .815), (.115, -.19, .845), 'upperarm_l'), 'hand_l': ((.115, -.19, .845), (.165, -.245, .86), 'lowerarm_l'), 'fing_l': ((.165, -.245, .86), (.20, -.31, .875), 'hand_l'),
     'clavicle_r': ((0, .12, .81), (-.07, .10, .805), 'spine_03'), 'upperarm_r': ((-.07, .10, .805), (-.10, -.03, .845), 'clavicle_r'), 'lowerarm_r': ((-.10, -.03, .845), (-.135, -.17, .89), 'upperarm_r'), 'hand_r': ((-.135, -.17, .89), (-.165, -.235, .93), 'lowerarm_r'), 'fing_r': ((-.165, -.235, .93), (-.19, -.30, .96), 'hand_r')}
for n, sx in (('l', 1), ('r', -1)):
    W.update(chain(f'gownF{n}_', [(sx * .05, .07, .52), (sx * .06, .085, .36), (sx * .065, .13, .20), (sx * .07, .21, .05)], 'pelvis'))
    W.update(chain(f'gownB{n}_', [(sx * .05, .17, .52), (sx * .07, .20, .36), (sx * .075, .26, .20), (sx * .08, .33, .08)], 'pelvis'))
W.update(chain('veil', [(.03, .17, .88), (.03, .20, .76), (.03, .215, .64), (.03, .225, .52)], 'head'))
W['crystal'] = ((.30, -.02, .80), (.30, -.02, .90), 'pelvis'); W['blaze'] = ((.30, -.02, .80), (.30, -.02, .90), 'crystal')
WIDOW = dict(bones=W, rad={'pelvis': .09, 'spine_01': .10, 'spine_02': .08, 'spine_03': .09, 'neck_01': .06, 'head': .07, 'clavicle': .05, 'upperarm': .035, 'lowerarm': .03, 'hand': .03, 'fing': .03, 'gown': .05, 'veil': .03},
    caps=[('head', (.03, .13, .96), (.03, .16, .86), .07), ('veil1', (.03, .17, .83), (.03, .20, .74), .06)], noskin=('crystal', 'blaze'),
    smooth=22, dyn={'gown': dict(k=.14, damp=.82, wind=.10, per=3.1), 'veil': dict(k=.16, damp=.80, wind=.08, per=2.6)})

S = {'pelvis': ((0, -.01, .60), (0, -.015, .67), ''), 'spine_01': ((0, -.015, .67), (0, -.02, .72), 'pelvis'), 'spine_02': ((0, -.02, .72), (0, -.02, .78), 'spine_01'), 'spine_03': ((0, -.02, .78), (0, -.01, .85), 'spine_02'),
     'neck_01': ((0, -.01, .85), (0, -.02, .885), 'spine_03'), 'head': ((0, -.02, .885), (0, -.03, .97), 'neck_01'), 'grow_l': ((.045, .02, .85), (.09, .07, .99), 'spine_03'),
     'clavicle_l': ((.03, -.01, .82), (.08, -.01, .82), 'spine_03'), 'upperarm_l': ((.08, -.01, .82), (.21, -.01, .82), 'clavicle_l'), 'lowerarm_l': ((.21, -.01, .82), (.335, -.01, .822), 'upperarm_l'), 'hand_l': ((.335, -.01, .822), (.395, -.015, .822), 'lowerarm_l'),
     'clavicleB_l': ((.03, .01, .84), (.08, .015, .85), 'spine_03'), 'upperarmB_l': ((.08, .015, .85), (.21, .025, .872), 'clavicleB_l'), 'lowerarmB_l': ((.21, .025, .872), (.335, .045, .892), 'upperarmB_l'), 'handB_l': ((.335, .045, .892), (.40, .05, .90), 'lowerarmB_l'),
     'clavicleC_l': ((.03, -.015, .75), (.07, -.015, .74), 'spine_02'), 'upperarmC_l': ((.07, -.015, .74), (.21, -.015, .738), 'clavicleC_l'), 'lowerarmC_l': ((.21, -.015, .738), (.335, -.015, .737), 'upperarmC_l'), 'handC_l': ((.335, -.015, .737), (.395, -.015, .736), 'lowerarmC_l')}
S = mir(S)
import math
for i in range(8):
    a = i * math.pi / 4; c, s = math.sin(a), -math.cos(a)
    S.update(chain(f'gown{"abcdefgh"[i]}_', [(c * r, s * r - .01, z) for r, z in ((.055, .58), (.095, .42), (.135, .24), (.185, .03))], 'pelvis'))
SIX = dict(bones=S, rad={'pelvis': .08, 'spine': .08, 'neck_01': .03, 'head': .045, 'clavicle': .04, 'upperarm': .03, 'lowerarm': .025, 'hand': .025, 'gown': .05, 'grow': .03},
    caps=[('grow_l', (.06, .03, .87), (.115, .05, .92), .03), ('grow_r', (-.06, .03, .87), (-.115, .05, .92), .03)], smooth=16, dyn={'gown': dict(k=.17, damp=.80, wind=.07, per=2.8), 'grow': dict(k=.3, damp=.85, wind=.12, per=1.9)})

def human(spine, neck, head, arm, leg, extra):   # spine: 5 points pelvis … top of the chest
    b = {'pelvis': (spine[0], spine[1], ''), 'spine_01': (spine[1], spine[2], 'pelvis'), 'spine_02': (spine[2], spine[3], 'spine_01'), 'spine_03': (spine[3], spine[4], 'spine_02'), 'neck_01': (neck[0], neck[1], 'spine_03'), 'head': (head[0], head[1], 'neck_01'),
         'clavicle_l': ((arm[0][0] * .3, arm[0][1], arm[0][2] + .01), arm[0], 'spine_03'), 'upperarm_l': (arm[0], arm[1], 'clavicle_l'), 'lowerarm_l': (arm[1], arm[2], 'upperarm_l'), 'hand_l': (arm[2], arm[3], 'lowerarm_l'),
         'thigh_l': (leg[0], leg[1], 'pelvis'), 'calf_l': (leg[1], leg[2], 'thigh_l'), 'foot_l': (leg[2], leg[3], 'calf_l'), 'ball_l': (leg[3], leg[4], 'foot_l')}
    return {**mir(b), **extra}
def two(name, pts, parent='pelvis'): return {**chain(name + 'l', pts, parent), **chain(name + 'r', [(-p[0], p[1], p[2]) for p in pts], parent)}
def sym(caps): return caps + [(b[:-2] + '_r' if b.endswith('_l') else b.replace('coatl', 'coatr'), (-p[0], p[1], p[2]), (-q[0], q[1], q[2]), r) for b, p, q, r in caps]
R_MAN = {'pelvis': .08, 'spine': .1, 'neck_01': .045, 'head': .06, 'clavicle': .05, 'upperarm': .045, 'lowerarm': .035, 'hand': .035, 'thigh': .05, 'calf': .04, 'foot': .035, 'ball': .035, 'coat': .035}
COAT = dict(k=.16, damp=.80, wind=.07, per=2.9)

COUNT = dict(bones=human([(0, -.09, .51), (0, -.09, .58), (0, -.09, .66), (0, -.09, .74), (0, -.09, .85)], [(0, -.09, .86), (0, -.10, .90)], [(0, -.10, .90), (0, -.12, .99)],
        [(.105, -.06, .81), (.145, -.06, .645), (.14, -.13, .49), (.13, -.16, .42)], [(.045, -.10, .50), (.05, -.13, .28), (.055, -.115, .06), (.06, -.17, .02), (.06, -.22, .015)],
        {**two('coatf', [(.085, -.155, .50), (.095, -.15, .34), (.105, -.135, .18), (.125, -.12, .04)]), **two('coats', [(.12, -.06, .50), (.135, -.05, .34), (.155, -.04, .18), (.2, -.02, .02)]), **two('coatb', [(.05, .0, .52), (.06, .03, .34), (.075, .05, .18), (.09, .13, .02)])}),
    rad=R_MAN, caps=sym([('spine_03', (.05, -.07, .87), (.09, -.10, .90), .045), ('spine_03', (0, -.035, .90), (.05, -.04, .91), .035)]), smooth=9, cut=(('lowerarm', 'hand', 'upperarm'), ('coat', 'pelvis', 'spine_01', 'thigh')), dyn={'coat': COAT})
HUNTER = dict(bones=human([(0, .01, .50), (0, .01, .57), (0, .01, .65), (0, .01, .73), (0, .01, .83)], [(0, .01, .84), (0, .0, .89)], [(0, 0, .89), (0, -.01, .99)],
        [(.095, .005, .82), (.185, .01, .67), (.255, -.03, .56), (.285, -.055, .50)], [(.045, .0, .48), (.08, .0, .28), (.095, .02, .06), (.095, -.05, .02), (.095, -.095, .015)],
        {**two('coatf', [(.075, -.055, .48), (.10, -.065, .36), (.125, -.055, .25)]), **two('coats', [(.105, .02, .48), (.125, .03, .36), (.145, .02, .26)]), **two('coatb', [(.04, .075, .48), (.05, .09, .36), (.06, .10, .27)])}),
    rad=R_MAN, caps=sym([('spine_03', (.06, 0, .87), (.1, -.01, .91), .05)]), smooth=10, dyn={'coat': COAT}, noskin=())
HORN = dict(bones=human([(0, .0, .48), (0, .0, .56), (0, .0, .64), (0, .01, .72), (0, .01, .80)], [(0, .0, .80), (0, -.06, .84)], [(0, -.06, .84), (0, -.13, .80)],
        [(.125, .01, .76), (.195, .0, .615), (.30, -.07, .485), (.34, -.13, .38)], [(.065, .0, .45), (.115, -.075, .27), (.125, .0, .13), (.125, -.045, .03), (.13, -.12, .01)], chain('tail', [(0, .06, .49), (0, .11, .465), (0, .17, .435)], 'pelvis')),
    rad={**R_MAN, 'spine': .13, 'pelvis': .09, 'upperarm': .055, 'lowerarm': .045, 'thigh': .06, 'calf': .05, 'tail': .03}, smooth=14,
    caps=sym([('head', (.03, -.08, .88), (.11, -.09, .91), .04), ('head', (.11, -.09, .91), (.12, -.08, .96), .04), ('head', (.12, -.08, .96), (.04, -.07, 1.0), .04), ('hand_l', (.30, -.08, .46), (.28, -.10, .40), .03)]), dyn={'tail': dict(k=.2, damp=.8, wind=.06, per=2.2)})
CLUTCH = dict(bones={**human([(0, -.19, .36), (0, -.23, .44), (0, -.26, .52), (0, -.28, .60), (0, -.29, .72)], [(0, -.33, .67), (0, -.38, .67)], [(0, -.38, .67), (0, -.52, .66)],
        [(.17, -.28, .65), (.31, -.33, .575), (.42, -.42, .45), (.42, -.54, .27)], [(.09, -.22, .42), (.14, -.33, .35), (.125, -.21, .13), (.12, -.32, .07), (.12, -.47, .02)], chain('tail', [(0, -.12, .33), (0, .0, .26), (0, .12, .205), (0, .25, .18), (0, .38, .17), (0, .56, .22)], 'pelvis')),
        **mir({'clavicleB_l': ((.03, -.27, .52), (.07, -.29, .52), 'spine_01'), 'upperarmB_l': ((.07, -.29, .52), (.09, -.43, .49), 'clavicleB_l'), 'lowerarmB_l': ((.09, -.43, .49), (.085, -.46, .39), 'upperarmB_l'), 'handB_l': ((.085, -.46, .39), (.06, -.42, .31), 'lowerarmB_l')})},
    rad={**R_MAN, 'pelvis': .07, 'spine': .10, 'spine_03': .17, 'head': .07, 'upperarm': .06, 'lowerarm': .06, 'hand': .06, 'thigh': .07, 'calf': .045, 'upperarmB': .025, 'lowerarmB': .025, 'handB': .025, 'clavicleB': .03, 'tail': .05}, smooth=8,
    caps=sym([('lowerarm_l', (.32, -.36, .54), (.22, -.44, .42), .05), ('spine_03', (.12, -.30, .78), (.2, -.28, .88), .1)]), dyn={'tail': dict(k=.17, damp=.68, wind=.08, per=2.6, lim=26)})
# rigs that came with bones: ours ← theirs (weights of bones not named here go up to the nearest named ancestor)
def frm(m, ends=None): return dict(m, _ends=ends or {})
def lr(m, a, b): return {**{k + '_l': v % a for k, v in m.items()}, **{k + '_r': v % b for k, v in m.items()}}
WING = dict(own={'pelvis': 'Bassin', 'spine_01': 'Dos_1', 'spine_02': 'Dos_3', 'spine_03': 'Dos_4', 'neck_01': 'Cou_1', 'head': 'Tete', **lr({'clavicle': 'Clavicule_%s', 'upperarm': 'Bras_%s', 'lowerarm': 'Avant_Bras_%s', 'hand': 'Main_%s', 'thigh': 'Cuisse_%s', 'calf': 'Jambe_%s', 'foot': 'Pied_%s', 'ball': 'Orteils_%s'}, 'G', 'D'),
        **{f'wing{s}{i}': f'Aile_{t}_{i}' for s, t in (('l', 'G'), ('r', 'D')) for i in range(1, 7)}, **{f'tail{i}': f'Queue_{i}' for i in range(1, 9)}}, smooth=6, dyn={'tail': dict(k=.14, damp=.8, wind=.14, per=2.0)})
DUKE = dict(own={n: n for n in ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [f'{b}_{s}' for s in 'lr' for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]}, dyn={})
TYRANT = dict(own={'pelvis': 'belt', 'spine_01': 'center', 'spine_03': 'chest', 'neck_01': 'neck1', 'head': 'head1', 'jaw': 'jaw_low_1', **lr({'clavicle': 'shoulder_%s1', 'upperarm': 'shoulder_%s2', 'lowerarm': 'arm_%s1', 'hand': 'palm_%s1', 'thigh': 'leg_%s2', 'calf': 'leg_%s3', 'foot': 'leg_%s5', 'ball': 'foot_%s1'}, 'l', 'r'),
        **{f'tailc{i}': f'tail{i}' for i in (1, 2, 3)}, **{f'tail{s}{i}': f'tail{i}{s}' for s in 'lr' for i in (1, 2, 3, 4)}}, parent={'spine_01': 'pelvis'}, dyn={'tail': dict(k=.17, damp=.68, wind=.09, per=2.5, lim=26)})
RIGS = {'beast': BEAST, 'widow': WIDOW, 'six': SIX, 'count': COUNT, 'hunter': HUNTER, 'horn': HORN, 'clutch': CLUTCH, 'wing': WING, 'duke': DUKE, 'tyrant': TYRANT}
