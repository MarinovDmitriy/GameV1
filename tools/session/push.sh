#!/bin/bash
# push.sh draft|release <file with the commit message>. draft: without docs/, the player's build stays as it is. release: with docs/, only with five green suites.
. "$(dirname "$0")/env.sh"; M="$(realpath "$2")"; cd "$R"; [ -s "$M" ] || { echo "no message file"; exit 1; }
if [ "$1" = release ]; then [ "$(cat "$S"/f_*.log 2>/dev/null | grep -c '^exit 0')" = 5 ] || { echo "NOT GREEN"; exit 1; }; git add -A src tests tools wip docs package.json ./*.md
elif [ "$1" = draft ]; then git checkout -q -- docs; git clean -fdq docs/assets; git add -A src tests tools wip package.json ./*.md
else echo "draft or release"; exit 1; fi
git commit -qF "$M"; B=claude/sayo-dev
for i in 1 2 3 4; do git push -q origin $B; [ "$(git ls-remote origin $B | cut -f1)" = "$(git rev-parse HEAD)" ] && { echo "PUSHED $(git rev-parse --short HEAD)"; break; }; sleep $((i*3)); done; git status --short | head -4
