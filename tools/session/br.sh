#!/bin/bash
# at most two browsers at once on this machine: br.sh <command...>
. "$(dirname "$0")/env.sh"
while :; do for i in 1 2; do exec 9>"$S/br.$i.lock"; if flock -n 9; then "$@"; exit $?; fi; done; sleep 1; done
