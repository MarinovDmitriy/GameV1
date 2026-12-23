# Paragon clips of the sculpt bosses. cut = seconds of the source, speed = playback, hit = blaze moments (clip seconds), pairs = lag / lift / forward of extra arm pairs
S, F, H = 'steelmanny/', 'FeyManny/', 'PhaseManny/'
CLIPS = {
 'beast': dict(idle=S + 'Steel_Idle_Combat.FBX', gain={'pelvis': .8, 'spine_01': .7, 'spine_02': .75, 'spine_03': .85, 'neck_01': .7, 'head': .7, 'clavicle': .7}, floor=.02, view=1.9, clips={
    's_idle': dict(src=S + 'Steel_Idle_Combat.FBX', loop=True, cut=(0, 3)),
    's_walk': dict(src=S + 'Steel_Walk_Fwd_Combat.FBX', loop=True), 's_run': dict(src=S + 'Steel_Run_Fwd_Combat.FBX', loop=True),
    's_a': dict(src=S + 'Attack/Steel_Attack_Melee_A_Slow.FBX'), 's_b': dict(src=S + 'Attack/Steel_Attack_Melee_B_Slow.FBX'), 's_c': dict(src=S + 'Attack/Steel_Attack_Melee_C_Slow.FBX'),
    's_break': dict(src=S + 'Attack/Steel_Attack_GuardBreak_A.FBX'), 's_smash': dict(src=S + 'Ability/Steel_Ability_GroundSmash_End.FBX'), 's_dive': dict(src=S + 'Ability/Steel_Ability_ShieldDive.FBX'), 's_rec': dict(src=S + 'Ability/Steel_Ability_ShieldDive_Recover.FBX'),
    's_lower': dict(src=S + 'Ability/Steel_Ability_CowCatcher_Start.FBX'), 's_charge': dict(src=S + 'Ability/Steel_Ability_CowCatcher_Charge.FBX', loop=True), 's_gore': dict(src=S + 'Ability/Steel_Ability_CowCatcher_End.FBX'),
    's_bash': dict(src=S + 'Ability/Steel_Ability_Bash.FBX'), 's_roar': dict(src=S + 'Emote_Taunt_Bow_T1.FBX'), 's_die': dict(src=S + 'Steel_Death_B.FBX'), 's_hit': dict(src=S + 'Steel_HitReact_Front.FBX')}),
 'widow': dict(idle=F + 'Idle_Travel.FBX', gain={'pelvis': .7, 'spine_01': .8, 'spine_02': .8, 'spine_03': .9, 'neck_01': .7, 'head': .7, 'clavicle': .8}, clips={
    'm_idle': dict(src=F + 'Idle.FBX', loop=True, cut=(0, 5)), 'm_glide': dict(src=F + 'Travel_Fwd.FBX', loop=True, drag=(0, .5, 0)),
    'm_a': dict(src=F + 'Ability/Ability_LMB_A_Slow.FBX', hit=[.2]), 'm_b': dict(src=F + 'Ability/Ability_LMB_B_Slow.FBX', hit=[.2]),
    'm_q': dict(src=F + 'Ability/Ability_Q.FBX', hit=[.4]), 'm_e': dict(src=F + 'Ability/Ability_E.FBX', hit=[.3]), 'm_r': dict(src=F + 'Ability/Ability_R.FBX', hit=[.4]), 'm_ri': dict(src=F + 'Ability/Ability_R_Intro.FBX', hit=[1.1]),
    'm_rmb': dict(src=F + 'Ability/Ability_RMB.FBX', hit=[.3]), 'm_cast': dict(src=F + 'Cast.FBX', hit=[.3]), 'm_wail': dict(src=F + 'Stunned_Loop.FBX', loop=True, hit=[1.5]), 'm_die': dict(src=F + 'Death_Fwd.FBX', floor=.03), 'm_hit': dict(src=F + 'Hitreact/HitReact_Fwd.FBX', cut=(0, 1))}),
 'six': dict(idle=H + 'Idle_Straight.FBX', gain={'pelvis': .6, 'spine_01': .8, 'spine_02': .8, 'spine_03': .9, 'head': .8, 'clavicle': .7}, pairs={'B': (.12, 38, -12), 'C': (.24, -20, 6)}, floor=.01, clips={
    'x_idle': dict(src=H + 'Idle.FBX', loop=True, cut=(0, 4)), 'x_glide': dict(src=H + 'Jog/Jog_Fwd.FBX', loop=True, drag=(0, .35, 0)),
    'x_a': dict(src=H + 'Attack/Primary_Attack_A_Slow.FBX'), 'x_b': dict(src=H + 'Attack/Primary_Attack_B_Slow.FBX'), 'x_c': dict(src=H + 'Attack/Primary_Attack_C_Slow.FBX'), 'x_d': dict(src=H + 'Attack/Primary_Attack_D_Slow.FBX'),
    'x_throw': dict(src=H + 'RMB_Throw.FBX'), 'x_pull': dict(src=H + 'RMB_Pull.FBX'), 'x_loop': dict(src=H + 'R_Ability_Loop.FBX', loop=True), 'x_ri': dict(src=H + 'R_Ability_Intro.FBX', cut=(.55, 2)), 'x_q': dict(src=H + 'Ability/Ability_Q.FBX'), 'x_alt': dict(src=H + 'Ability/Ability_R_Alt.FBX'),
    'x_die': dict(src=H + 'Death_Fwd_Proto.FBX', lowz=.45), 'x_hit': dict(src=H + 'HitReact_Fwd.FBX', cut=(0, .9))}),
}
