# Paragon clips of the sculpt bosses. cut = seconds of the source, speed = playback, hit = blaze moments (clip seconds), pairs = lag / lift / forward of extra arm pairs; rags = how much the hip cloth leans on the thighs; gait = the walk is built by sculpt_walk.py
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
T_, G, Y, A, R, C_, U = 'terramanny/', 'GreystoneManny/', 'YinManny/', 'AuroraManny/', 'RevenantManny/', 'CrunchManny/', 'GruxManny/'
MAN = {'pelvis': .9, 'neck_01': .8, 'head': .8}
CLIPS.update({
 'horn': dict(idle=T_ + 'Idle.FBX', gain={**MAN, 'spine_01': .85, 'spine_02': .85}, floor=.02, clips={
    't_idle': dict(src=T_ + 'Idle.FBX', loop=True, cut=(0, 4)), 't_walk': dict(loop=True, gait=dict(v=.80, T=1.2, duty=.57, wide=1.15, toe=10, give=4, lift=.07, drop=.01, bob=.016, lat=.02, lean=4, croll=6, cyaw=9, nod=6, arm=18, elbow=8, fold=-20, droop=25, open=6)),
    't_a': dict(src=T_ + 'Attack/Primary_Melee_A_slow.FBX'), 't_b': dict(src=T_ + 'Attack/Primary_Melee_B_slow.FBX'), 't_c': dict(src=T_ + 'Attack/Primary_Melee_C_slow.FBX'), 't_d': dict(src=T_ + 'Attack/Primary_Melee_D_slow.FBX'),
    't_e': dict(src=T_ + 'Ability/E_ability.FBX'), 't_rmb': dict(src=T_ + 'RMB_melee.FBX'), 't_q': dict(src=T_ + 'Q_swing_B.FBX'), 't_ri': dict(src=T_ + 'R_Intro.FBX'), 't_cast': dict(src=T_ + 'Cast.FBX'), 't_die': dict(src=T_ + 'Death.FBX', lowz=.5), 't_hit': dict(src=T_ + 'HitReact_Front.FBX')}),
 'duke': dict(rags=.8, idle=G + 'IdleAO/Idle.FBX', gain=MAN, clips={
    'g_idle': dict(src=G + 'IdleAO/Idle.FBX', loop=True, cut=(0, 4)), 'g_walk': dict(loop=True, gait=dict(v=.83, T=1.14, duty=.57, heel=20, push=44, off=.48, toe=8, lift=.045, hang=.2, drop=.005, bob=.01, croll=2, cyaw=6, nod=2.5, head=.9, arm=16, elbow=12)),
    'g_a': dict(src=G + 'Attack/Attack_A_Slow.FBX'), 'g_b': dict(src=G + 'Attack/Attack_B_Slow.FBX'), 'g_c': dict(src=G + 'Attack/Attack_C_Slow.FBX'), 'g_d': dict(src=G + 'Attack/Attack_D_Slow.FBX'),
    'g_e': dict(src=G + 'Ability/Ability_E.FBX'), 'g_q': dict(src=G + 'Ability/Ability_Q.FBX'), 'g_cast': dict(src=G + 'Cast.FBX'), 'g_die': dict(src=G + 'Death.FBX', lowz=.5), 'g_hit': dict(src=G + 'HitReact_Front.FBX')}),
 'count': dict(idle=Y + 'Idle_Combat.FBX', gain=MAN, floor=.012, clips={
    'y_idle': dict(src=Y + 'Idle_Combat.FBX', loop=True, cut=(0, 4)), 'y_walk': dict(loop=True, drag=(0, .25, 0), gait=dict(v=.88, T=1.06, duty=.57, heel=14, push=42, off=.5, wide=.85, toe=5, lift=.035, drop=.01, bob=.004, lat=.007, yaw=5, list=2, lean=4, cyaw=4, croll=1, nod=1, head=.95, arm=6, elbow=5)),
    'y_a': dict(src=Y + 'Attack/Primary_Attack_A_Slow.FBX'), 'y_b': dict(src=Y + 'Attack/Primary_Attack_B_Slow.FBX'), 'y_c': dict(src=Y + 'Attack/Primary_Attack_C_Slow.FBX'), 'y_d': dict(src=Y + 'Attack/Primary_Attack_D_Slow.FBX'),
    'y_r': dict(src=Y + 'Ability/R_Ability.FBX'), 'y_ei': dict(src=Y + 'Ability/E_Ability_Intro.FBX'), 'y_ea': dict(src=Y + 'Attack/E_Ability_Attack_A.FBX'), 'y_rmb': dict(src=Y + 'RMB.FBX'), 'y_q': dict(src=Y + 'Q_Targeting_Loop.FBX', loop=True), 'y_cast': dict(src=Y + 'Cast.FBX'), 'y_die': dict(src=Y + 'Death.FBX', lowz=.5), 'y_hit': dict(src=Y + 'HitReact_Front.FBX')}),
 'hunter': dict(idle=R + 'Idle.FBX', gain=MAN, floor=.01, clips={
    'r_idle': dict(src=R + 'Idle.FBX', loop=True, cut=(0, 4)), 'r_walk': dict(src=R + 'Jog/Jog_Fwd.FBX', loop=True, drag=(0, .2, 0)),
    'r_fire': dict(src=R + 'Attack/Primary_Fire_Slow.FBX'), 'r_rmb': dict(src=R + 'RMB.FBX'), 'r_e': dict(src=R + 'Ability/E_Ability.FBX'), 'r_e2': dict(src=R + 'Ability/E_Ability_V2.FBX'), 'r_q': dict(src=R + 'Ability/Q_Ability.FBX'), 'r_ql': dict(src=R + 'Ability/Q_Ability_Targeting_Loop.FBX', loop=True), 'r_r': dict(src=R + 'Ability/R_Ability.FBX'), 'r_rl': dict(src=R + 'Ability/R_Ability_Targeting_Loop.FBX', loop=True),
    'r_cast': dict(src=R + 'Cast.FBX'), 'r_die': dict(src=R + 'Death_Backward.FBX', lowz=.5), 'r_hit': dict(src=R + 'HitReact_Front.FBX')}),
 'wing': dict(rags=.8, idle=A + 'Idle.FBX', gain=MAN, floor=.02, clips={
    'a_idle': dict(src=A + 'Idle.FBX', loop=True, cut=(0, 4)), 'a_walk': dict(loop=True, gait=dict(v=.90, T=1.16, duty=.57, heel=-16, push=40, off=.5, wide=.6, toe=2, lift=.09, peak=.5, hang=.4, drop=.03, lat=.01, bob=.008, yaw=9, lean=8, cyaw=10, croll=3, nod=3, head=.9, arm=9, elbow=6, back=-10, fold=-5, droop=-14, open=4, wing=7)),
    'a_a': dict(src=A + 'Attacks/Primary_Attack_Slow_A.FBX', hit=[.3]), 'a_b': dict(src=A + 'Attacks/Primary_Attack_Slow_B.FBX', hit=[.3]), 'a_c': dict(src=A + 'Attacks/Primary_Attack_Slow_C.FBX', hit=[.3]), 'a_d': dict(src=A + 'Attacks/Primary_Attack_Slow_D.FBX', hit=[.3]),
    'a_e': dict(src=A + 'Abilities/Ability_E.FBX', hit=[.4]), 'a_q': dict(src=A + 'Abilities/Ability_Q.FBX', hit=[.4]), 'a_r': dict(src=A + 'Abilities/Ability_R_InPlace.FBX', hit=[.5]), 'a_rmb': dict(src=A + 'Abilities/Ability_RMB_Fwd.FBX', hit=[.3]), 'a_rt': dict(src=A + 'Abilities/Ability_R_Targeting.FBX', loop=True, hit=[.5]),
    'a_cast': dict(src=A + 'Cast.FBX', hit=[.4]), 'a_die': dict(src=A + 'Death.FBX', lowz=.25), 'a_hit': dict(src=A + 'HitReacts/HitReact_Front.FBX')}),
 'tyrant': dict(rags=.8, idle=U + 'TravelMode_Idle.FBX', gain={**MAN, 'spine_01': .7, 'spine_03': .8, 'head': .6}, floor=.02, view=2, clips={
    'u_idle': dict(src=U + 'TravelMode_Idle.FBX', loop=True, cut=(0, 3)), 'u_walk': dict(loop=True, gait=dict(v=.94, T=1.2, duty=.58, flat=14, wide=1.05, toe=10, heel=8, push=32, give=5, lift=.07, bob=.02, lat=.026, croll=7, cyaw=10, nod=5, arm=12, elbow=10, back=(28, -24), droop=15)),
    'u_a': dict(src=U + 'Attack/PrimaryAttack_LA.FBX'), 'u_b': dict(src=U + 'Attack/PrimaryAttack_RA.FBX'), 'u_c': dict(src=U + 'Attack/PrimaryAttack_LB.FBX'), 'u_four': dict(src=U + 'Attack/PrimaryAttack_FourStrikes.FBX'), 'u_pain': dict(src=U + 'Ability/DoublePain.FBX'), 'u_roar': dict(src=U + 'Ultimate_Roar.FBX'), 'u_cast': dict(src=U + 'Cast.FBX'), 'u_ko': dict(src=U + 'Stampede_Knockup.FBX'),
    'u_die': dict(src=U + 'Death_A.FBX', lowz=.5), 'u_hit': dict(src=U + 'HitReact/HitReact_Front.FBX')}),
 'clutch': dict(idle=C_ + 'Idle_Combat.FBX', gain={**MAN, 'spine_01': .7, 'spine_02': .8, 'spine_03': .8, 'head': .5}, pairs={'B': (.15, 6, 10)}, floor=.02, view=2, clips={
    'c_idle': dict(src=C_ + 'Idle_Combat.FBX', loop=True, cut=(0, 4)), 'c_walk': dict(loop=True, gait=dict(v=.80, T=1.2, duty=.6, flat=17, wide=1.15, toe=8, heel=10, push=36, off=.5, lift=.06, drop=.01, bob=.016, lat=.028, croll=8, cyaw=9, nod=5, arm=12, elbow=8, limp=.12, belly=14)),
    'c_a': dict(src=C_ + 'Ability/Ability_Combo_01.FBX'), 'c_b': dict(src=C_ + 'Ability/Ability_Combo_02.FBX'), 'c_c': dict(src=C_ + 'Ability/Ability_Combo_03.FBX'), 'c_d': dict(src=C_ + 'Ability/Ability_Combo_04.FBX'),
    'c_up': dict(src=C_ + 'Ability/Ability_Uppercut.FBX'), 'c_gut': dict(src=C_ + 'Ability/Ability_GutPunch.FBX'), 'c_hook': dict(src=C_ + 'Ability/Ability_Hook_Empowered.FBX'), 'c_dash': dict(src=C_ + 'Ability/Ability_DashingCross.FBX'), 'c_cast': dict(src=C_ + 'Cast.FBX'), 'c_start': dict(src=C_ + 'LevelStart_Alt.FBX', cut=(0, 3.2)),
    'c_die': dict(src=C_ + 'Death_A.FBX', lowz=.5), 'c_hit': dict(src=C_ + 'HitReact/HitReact_Front.FBX')}),
})
