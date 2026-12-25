# source tools/session/env.sh : repo root in $R, a scratch folder in $S, global node modules for Playwright
R="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"; S="${SCRATCH:-/tmp/lastbell}"; mkdir -p "$S"; NODE_PATH="$(npm root -g)"; export R S NODE_PATH
