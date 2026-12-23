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
RIGS = {'beast': BEAST, 'widow': WIDOW, 'six': SIX}
