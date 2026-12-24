#!/bin/bash
# Rebuild the v0.25 bosses from their source sculpts:  rebuild_sculpts.sh <python with bpy> <sources dir> <ParagonAnimationsRetargetedToManny dir> <work dir> [id ...]
# Sources (not in the repository): one directory per sculpt, named as below. Each step is documented at the top of its script.
set -e; PY=$1; C=$2; A=$3; O=$4; shift 4; H=$(cd "$(dirname "$0")" && pwd); D=$H/py; G=$(cd "$H/../../src/assets" && pwd); mkdir -p "$O"
run() { # rig id, game file, source, triangles, yaw, textures
  "$PY" -I "$D/sculpt_prep.py" "$3" "$O/$1" "$4" "$5"; "$PY" -I "$D/sculpt_dress.py" "$1" "$O/$1.blend" "$O/$1_d.blend" "$6"
  "$PY" -I "$D/sculpt_rig.py" "$1" "$O/$1_d.blend" "$O/$1_r.blend"; "$PY" -I "$D/sculpt_anim.py" -- "$1" "$O/$1_r.blend" "$G/mobs/$2.glb" "$A"
  (cd "$H/gt" && node strikes.mjs "$G/mobs/$2.glb" "$G/mobs/$2.glb" "strikes/$2.mjs"); }   # the hand-keyed strikes
for w in "${@:-count horn wing duke clutch hunter tyrant}"; do for id in $w; do case $id in
  count) run count count "$C/coat/scene.usdc" 24000 0 "$C/coat/0";;
  horn) run horn horn "$C/blackdemon/demonunwrapped.OBJ" 24000 0 "$C/blackdemon/textures";;
  wing) ONLY='Corps_LP|Yeux_LP' BONES=0.01 OFF=0,0.046,0.205 run wing wing "$C/blooddemon/source/pose_Complet.fbx" 24000 0 "$C/blooddemon/textures";;
  duke) run duke duke "$C/monsterue/f.fbx" 24000 0 "$C";;
  clutch) run clutch clutch "$C/fourhands/f.fbx" 26000 "${CLUTCH_YAW:-0}" "$C";;
  tyrant) run tyrant tyrant "$C/demonbase/f.fbx" 24000 180 "$C";;
  hunter) (cd "$H/../.." && node tools/glb2obj.mjs src/assets/weapons/cinder.glb "$O/cinder.obj"); run hunter hunter "$C/vampset/source/vampire set.glb" 17000 180 "$O";;
  *) echo "stag, widow and sixfold: same four steps with the rigs beast, widow, six, then gt/strikes.mjs";;
esac; done; done
