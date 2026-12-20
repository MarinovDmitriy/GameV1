cd /tmp/claude-0/s/383047419889/scratchpad
R=par/all/ParagonAnimationsRetargetedToManny K=KhaimeraManny G=GruxManny C=CrunchManny X=RiktorManny V=CountessManny Y=GreystoneManny M=minionsManny
CL="idle=$K/Idle_NonAdditive,run=$K/Jog/Jog_Fwd,sprint=$K/TravelMode_Fwd,atkA=$K/Melee_A,atkB=$K/Melee_B,atkC=$K/Melee_C,hit=$K/HitReact_Front,dieA=gideonManny/Death_Fwd,dieB=gideonManny/Death_Back,dieC=KallariManny/Death_A,dieD=KallariManny/Death_B"
CL="$CL,j_idle=$G/TravelMode_Idle,j_run=$G/Jog/Jog_Fwd,j_sprint=$G/TravelMode_Fwd,j_atkA=$G/Attack/PrimaryAttack_LA,j_atkB=$G/Attack/PrimaryAttack_RA,j_atkC=$G/Attack/PrimaryAttack_LB,j_atkD=$G/Attack/PrimaryAttack_RB,j_hit=$G/HitReact/HitReact_Front,j_dieA=$G/Death_A,j_dieB=$G/Death_B,j_dieC=DrongoManny/Death"
CL="$CL,c_idle=$C/Idle_Combat_Var1,c_run=$C/Jog/Jog_Fwd,c_sprint=$C/Sprint/Sprint_Fwd,c_atkA=$C/Ability/Ability_Combo_01,c_atkB=$C/Ability/Ability_Combo_02,c_atkC=$C/Ability/Ability_Combo_03,c_atkD=$C/Ability/Ability_Uppercut,c_hit=$C/HitReact/HitReact_Front,c_die=$C/Death_A,c_dieB=BelicaManny/Death/Death_A,c_dieC=BelicaManny/Death/Death_B"
CL="$CL,b_idle=$X/Idle_Combat,b_run=$X/Jog/Jog_Fwd,b_hit=$X/HitReact/HitReact_Front"
CL="$CL,u_idle=$V/IDleAO/Idle_Straight,u_run=$V/Jog/Jog_Fwd,u_cast=$V/Cast,u_strike=$V/Ability/Ability_E,u_swipe=$V/Attack/Primary_Attack_A_Normal,u_hit=$V/HitReact/Hitreact_Fwd,u_die=DekkerManny/Death_Bwd"
CL="$CL,g_idle=$Y/IdleAO/Idle,g_run=$Y/Jog/Jog_Fwd,g_slam=$Y/Attack/Attack_D_Slow,g_cast=$Y/Cast,g_stomp=$Y/Jump_Melee,g_hit=$Y/HitReact_Front,g_die=$Y/Death"
bvenv/bin/python -I /home/user/GameV1/tools/blender/build_mob.py -- a2/x/mutant/sk_mutant.fbx $R mob/mutant.glb 5000 body_lp "$CL" > s2/mut.log 2>&1
CL2=$(python3 -c "
import json,struct
b=open('mob/mutant.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); print(','.join(a['name']+'='+a['name'] for a in j['animations']))")
bvenv/bin/python -I /home/user/GameV1/tools/blender/build_glb_mob.py -- mob/mutant.glb mob/mt/mutant.glb 99999 body "$CL2" 1024 512 Body 0 1500 >> s2/mut.log 2>&1
grep -E "MOB_BUILD|LOD_BUILD|rror|MISSING" s2/mut.log
