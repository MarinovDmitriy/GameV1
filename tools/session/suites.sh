#!/bin/bash
# the five browser suites before a release, 6-7 minutes: suites.sh [coop|fr|save|smoke|soft ...]. Logs: $S/f_<name>.log, the last line is "exit 0". Build first, never build while they run.
. "$(dirname "$0")/env.sh"; cd "$R"; exec 8>"$S/br.1.lock"; flock 8; exec 7>"$S/br.2.lock"; flock 7
r(){ case $1 in coop) set -- $1 tests/coop.mjs;; fr) set -- $1 tests/friends.mjs;; save) set -- $1 tests/save.mjs;; smoke) set -- $1 tests/smoke.mjs play;; soft) set -- $1 tests/softlock.mjs;; *) echo "unknown suite $1"; return 1;; esac
  n=$1; shift; timeout 900 node "$@" > "$S/f_$n.log" 2>&1; echo "exit $?" >> "$S/f_$n.log"; }
if [ $# -gt 0 ]; then for n in "$@"; do rm -f "$S/f_$n.log"; r $n; done; else rm -f "$S"/f_*.log; r coop; r fr; (r save) & (r smoke; r soft) & wait; fi
grep '^exit' "$S"/f_*.log; grep -h FAIL "$S"/f_*.log | cut -c1-250; exit 0
