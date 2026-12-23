#!/usr/bin/env bash
# Boss clips (v0.22): Paragon animations → our own mob rigs, then injected into the game GLBs (meshes/textures untouched).
#   S = scratch folder, PY = bpy python, P = ParagonAnimationsRetargetedToManny, IN = plain (non-meshopt) copies of the mob GLBs
#   GT = a folder with injectclips.mjs next to node_modules/@gltf-transform. Results: $S/out/*.glb → src/assets/mobs
set -e
T=$(cd "$(dirname "$0")" && pwd); RT="$PY -I $T/retarget.py --"; mkdir -p "$S/rt" "$S/out"; O=$S/rt
G=$P/gideonManny M=$P/MurielManny V=$P/morigoshManny K=$P/KwangManny N=$P/NarbashManny L=$P/KallariManny F=$P/FengMaoManny
want() { [ -z "$ONLY" ] || [[ ",$ONLY," == *",$1,"* ]]; }
( want bishop && FINGERS=idle@0 $RT $IN/witch.glb $O/bishop.glb "b_idle=$G/TravelMode_Hover_Idle.FBX,b_glide=$G/TravelMode_Hover_Fwd.FBX,b_thrust=$G/Burden_slow.FBX,b_rift=$G/CosmicRift.FBX,b_slam=$G/Attack/portal_blast_medium.FBX,b_hole=$G/BlackHole_Loop.FBX,b_cast=$G/Attack/RMB_Cast.FBX,b_die=$G/Death_Back.FBX" 1 > $O/bishop.log 2>&1 ) &
# standing and gliding he carries the crozier upright (STAFF)
( want bishop && STAFF=r FINGERS=idle@0 $RT $IN/witch.glb $O/bishop2.glb "b_idle=$G/TravelMode_Hover_Idle.FBX,b_glide=$G/TravelMode_Hover_Fwd.FBX" 1 > $O/bishop2.log 2>&1 ) &
( want choir && FINGERS=bi_idle@0.5 $RT $IN/witch.glb $O/choir.glb "c_idle=$M/Travel_Idle.FBX,c_sing=$M/ConsecratedGround_Cast.FBX,c_prep=$M/ConsecratedGround_Prepare.FBX,c_castA=$M/Primary_Fire_A_Slow_V1.FBX,c_castB=$M/Primary_Fire_B_Slow_V1.FBX" 1 > $O/choir.log 2>&1 ) &
( want verdigris && FINGERS=bi_idle@0.5 $RT $IN/witch.glb $O/verdigris.glb "v_idle2=$V/Idle_Short.FBX,v_jog=$V/Jog/Jog_Fwd.FBX,v_hex=$V/Ability/Ability_E.FBX,v_brew=$V/Ability/Ability_Q.FBX,v_heave=$V/Ability/Ability_RMB.FBX,v_flingA=$V/Attack/PrimaryAttack_A_Slow.FBX,v_flingB=$V/Attack/PrimaryAttack_C_Slow.FBX" 1 > $O/verdigris.log 2>&1 ) &
( want bellwarden && FINGERS=atkA@0 $RT $IN/knight.glb $O/bellwarden.glb "k_idle=$K/Idle.FBX,k_jog=$K/Jog/Jog_Fwd.FBX,k_a=$K/Attack/PrimaryAttack_A_Slow.FBX,k_b=$K/Attack/PrimaryAttack_B_Slow.FBX,k_c=$K/Attack/PrimaryAttack_C_Slow.FBX,k_d=$K/Attack/PrimaryAttack_D_Slow.FBX,k_throw=$K/Ability/Ability_Q_Throw.FBX,k_r=$K/Ability/Ability_R.FBX,k_ri=$K/Ability/Ability_R_Intro.FBX" 1 > $O/bellwarden.log 2>&1 ) &
wait
( want penitent && FINGERS=idle@0 $RT $IN/zombie.glb $O/penitent.glb "n_idle=$N/Idle_combat.FBX,n_1=$N/Attack/Primary_Swing1_Slow.FBX,n_2=$N/Attack/Primary_Swing2_Slow.FBX,n_3=$N/Attack/Primary_Swing3_Slow.FBX,n_ri=$N/Ability/R_Ability_Intro.FBX,n_stun=$N/Stun_Start.FBX,n_th=$N/Ability/RMB_Ability_Throw.FBX" 1 > $O/penitent.log 2>&1 ) &
DM="upperarm.l:Arm1.L;forearm.l:Arm2.L;thigh.l:Leg1.L;calf.l:Leg2.L;upperarm.r:Arm1.R;forearm.r:Arm2.R;thigh.r:Leg1.R;calf.r:Leg2.R"
( want unlit && LIMB="Foot.L:Leg3.L;Foot.R:Leg3.R;Hand.L:Arm2.L;Hand.R:Arm2.R" $RT $IN/demon.glb $O/unlit.glb "l_idle=$L/Idle_Combat.FBX,l_walk=$L/WalkSneaky_Fwd.FBX,l_run=$L/Jog/Jog_Fwd.FBX,l_a=$L/Attack/Attack_Melee_A.FBX,l_b=$L/Attack/Attack_Melee_B.FBX,l_c=$L/Attack/Attack_Melee_C.FBX,l_ult=$L/Ability/Ability_Ultimate.FBX,l_mark=$L/Ability/Ability_MarkedForDeath_Cast.FBX,l_cast=$L/Cast.FBX,l_rec=$L/RecallRecovery.FBX,l_dieB=$L/Death_B.FBX" 1 "$DM" > $O/unlit.log 2>&1 ) &
( want herald && $RT $IN/reaper.glb $O/herald.glb "f_a=$F/Attack/Primary_A.FBX,f_b=$F/Attack/Primary_B.FBX,f_c=$F/Attack/Primary_C.FBX,f_d=$F/Attack/Primary_D.FBX,f_ma=$F/Attack/Melee_A_Med_InPlace.FBX,f_mb=$F/Attack/Melee_B_Med_InPlace.FBX,f_slow=$F/SlowAbility.FBX,f_cast=$F/Cast.FBX,f_ult2=$F/Ultimate_V2.FBX" 1 "" "Bone_Wing_[LR]_01:X:20:1.0" > $O/herald.log 2>&1 ) &
wait
cd "$GT"; I="node injectclips.mjs"; B=${BASE:-$IN}   # BASE = the mob GLBs before this script (git show a5c9e69:src/assets/mobs/…)
WK=idle,run,sprint,bi_ring,p_throw,hit,dieA,dieB,dieC; W1=b_idle,b_glide,b_thrust,b_rift,b_slam,b_hole,b_cast,b_die; W2=c_idle,c_sing,c_prep,c_castA,c_castB
same() { echo "$1" | tr , '\n' | sed 's/.*/&=&/' | paste -sd,; }
$I $B/witch.glb $O/bishop.glb $S/out/w0.glb $WK $(same b_thrust,b_rift,b_slam,b_hole,b_cast,b_die); $I $S/out/w0.glb $O/bishop2.glb $S/out/w1.glb $WK,$W1 $(same b_idle,b_glide); $I $S/out/w1.glb $O/choir.glb $S/out/w2.glb $WK,$W1 $(same $W2)
$I $S/out/w2.glb $O/verdigris.glb $S/out/witch.glb $WK,$W1,$W2 v_idle=v_idle2,$(same v_jog,v_hex,v_brew,v_heave,v_flingA,v_flingB); rm $S/out/w0.glb $S/out/w1.glb $S/out/w2.glb
$I $B/knight.glb $O/bellwarden.glb $S/out/knight.glb idle,run,sprint,atkA,atkB,atkC,block,hit,dieA,dieB,w_idle,w_run,w_atkA,w_atkB,w_atkC,w_hit,bw_charge $(same k_idle,k_jog,k_a,k_b,k_c,k_d,k_throw,k_r,k_ri)
$I $B/zombie.glb $O/penitent.glb $S/out/zombie.glb idle,walk,leap,dmg,dieA,dieB $(same n_idle,n_1,n_2,n_3,n_ri,n_stun,n_th)
$I $B/demon.glb $O/unlit.glb $S/out/demon.glb idle,hit $(same l_idle,l_walk,l_run,l_a,l_b,l_c,l_ult,l_mark,l_cast,l_dieB),l_rec=l_rec@0.25-2.9
$I $B/reaper.glb $O/herald.glb $S/out/reaper.glb idle,hover,cast,atkA,atkB,atkC,dive,land,flap,die,hit $(same f_a,f_b,f_c,f_d,f_ma,f_mb,f_slow,f_cast,f_ult2)
