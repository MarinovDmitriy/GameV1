#!/usr/bin/env bash
# Rebuild the batch-3 mob GLBs (ASSETS.md "Партия 3"). S = folder with the unpacked assets-6/7 archives and the Paragon
# retargeted pack (par/), B = Blender-as-module python (bpy 5.x). Outputs go to $S/fin, then copy into src/assets/mobs.
set -e
S=${S:?set S to the scratch folder}; PY=${PY:-$S/bvenv/bin/python}; T=$(cd "$(dirname "$0")" && pwd)
cd "$S"; mkdir -p mob fin log
R=par/ParagonAnimationsRetargetedToManny; SE=$R/SerathManny; CO=$R/CountessManny; GX=$R/GruxManny
RT="$PY -I $T/retarget.py --"; B="$PY -I $T/build_glb_mob.py --"
# 1) pack FBX → full GLB (mob/*_full.glb, mob/necro.glb) — see pack_to_glb.py header for the material rule syntax
$PY -I $T/pack_to_glb.py -- x7/fbx_blend_textures/fbx_blend_textures/model/sk_monster_4.fbx mob/flayed_full.glb "" \
  "m_body=x7/fbx_blend_textures/fbx_blend_textures/textures/t_body_Base_color.png|x7/fbx_blend_textures/fbx_blend_textures/textures/t_body_Normal_OpenGL.png|0.6,0;m_plank=x7/fbx_blend_textures/fbx_blend_textures/textures/t_plank_Base_color.png|x7/fbx_blend_textures/fbx_blend_textures/textures/t_plank_Normal_OpenGL.png|0.7,0.3"
# (ork_full, zombie_full, demon_full, necro were packed the same way from their FBX + clip files)
# 2) retarget Paragon clips (keep=1 keeps the target's own clips). reaper_src.glb / ghost_src.glb = the pre-batch-3 models:
#    git show 7d21b51:src/assets/mobs/reaper.glb > reaper_src.glb (same for ghost)
$RT reaper_src.glb mob/herald_rt.glb "hover=$SE/RMB_Hover_Loop.FBX,cast=$SE/Cast.FBX,atkA=$SE/Attack/Primary_Attack_A_Medium.FBX,atkB=$SE/Attack/Primary_Attack_D_Medium.FBX,atkC=$SE/Attack/Primary_Attack_B_Medium.FBX,dive=$SE/RMB_Dive.FBX,land=$SE/RMB_Land_Holy.FBX,flap=$SE/Ability/E_Ability_Wing_Flap_Holy.FBX,die=$SE/Death_Fwd.FBX,hit=$SE/HitReact_Front.FBX" 1 "" "Bone_Wing_[LR]_01:X:20:1.0"
$RT ghost_src.glb mob/ghost_rt.glb "atkB=$CO/Attack/Primary_Attack_A_Normal.FBX,atkC=$CO/Attack/Primary_Attack_B_Normal.FBX,hit=$CO/HitReact/Hitreact_Fwd.FBX,cast=$CO/Cast.FBX" 1
$RT mob/necro.glb mob/necro_rt.glb "wF=$R/FengMaoManny/Walk_Fwd.FBX" 1 "" "" "" "walk:clavicle"
$RT mob/flayed_full.glb mob/flayed_rt.glb "idle=$GX/TravelMode_Idle.FBX,run=$GX/Jog/Jog_Fwd.FBX,sprint=$GX/TravelMode_Fwd.FBX,atkA=$GX/Attack/PrimaryAttack_LA.FBX,atkB=$GX/Attack/PrimaryAttack_RA.FBX,atkC=$GX/Attack/PrimaryAttack_LB.FBX,hit=$GX/HitReact/HitReact_Front.FBX,dieA=$GX/Death_A.FBX,dieB=$GX/Death_B.FBX,roar=$GX/Ultimate_Roar.FBX" 1 "" "" bones
# 3) decimate + pick/trim clips (name=action@from-to as fractions) + LOD
$B mob/herald_rt.glb fin/reaper.glb 99999 '*' "idle=idle,hover=hover,cast=cast,atkA=atkA,atkB=atkB,atkC=atkC,dive=dive,land=land,flap=flap,die=die,hit=hit" 1024 512 Material 0 0
$B mob/ghost_rt.glb fin/ghost.glb 99999 '*' "idle=idle,run=run,atk=atk,hover=hover,atkB=atkB,atkC=atkC,hit=hit,cast=cast" 1024 512 Body 0 0
$B mob/necro_rt.glb fin/necro.glb 99999 '*' "idle=idle,run=wF,shuffle=walk,atkA=atkA@0-0.5,cast=cast@0-0.45,roar=roar@0-0.6,hit=hit,wound=wound,die=die@0-0.75" 1024 512 phong 0 1500
$B mob/flayed_rt.glb fin/flayed.glb 4000 '*' "idle=idle,run=run,sprint=sprint,atkA=atkA,atkB=atkB,atkC=atkC,hit=hit,dieA=dieA,dieB=dieB,roar=roar" 1024 512 body 0 1200
$B mob/ork_full.glb fin/ork.glb 5000 '*' "idle=idle,walk=walk,run=run,atkB=atkB@0-0.6,atkC=atkC@0-0.6,roar=roar@0-0.6,wound=wound,die=die@0-0.55" 1024 512 lambert1 0 1500
$B mob/zombie_full.glb fin/zombie.glb 14000 '*' "idle=idle,walk=walk,run=run,slam=hit@0-0.85,leap=atkB@0-0.8,scream=scream@0-0.7,dmg=dmg,dieA=dieA,dieB=dieB" 1024 1024 Body 0 0
$B mob/demon_full.glb fin/demon.glb 99999 '*' "idle=idle1,walk=walk1,run=run1,kick=punch1@0-0.36,claw=punch2@0-0.36,tele=telepathic@0-0.5,throw=throw@0-0.3,shoot=shoot1@0-0.5,hit=getdamage@0-0.35,die=death@0-0.55,leap=jumplong" 1024 512 Demon 0 0
