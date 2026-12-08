#!/usr/bin/env bash
# The canvas against a real Ghost (Story 7.34, NFR-6(c3)), in the render matrix's image. IT WRITES TO T1 (ghost6.inflozo.com): it
# changes the theme there and puts it back. On a computer it runs on the owner's go, in the main session
# (tools/probe/RESET-PROTOCOL.md); on GitHub, every night (R-322).
#
#   pnpm fidelity                          every design
#   pnpm fidelity a17 a4/13                these categories and designs
#   pnpm fidelity --tonight                the date's designs (.github/workflows/fidelity.yml)
#   pnpm fidelity routes                   the Routes Manager's pages, under a collection — the staff token, so never on GitHub
#   pnpm fidelity --restore                T1's theme put back after a run that died
#   pnpm fidelity --approve <case> "why"   the owner's yes to a difference (R-323)
#   FIDELITY_MINUTES=300 pnpm fidelity     a longer run than its 45 minutes: one is about half a minute a design
#
# Exit 0 means the control was caught, every design matched its canvas at the matrix's 1%, and T1 wears what it wore, read back.
# The sheet and, for a difference, its three pictures are in tools/fidelity/test-results/.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
IMAGE="inflozo-matrix"
NAME="inflozo-fidelity"
cd "$REPO"

if [ "${1:-}" = "--approve" ]; then
  shift
  exec node tools/fidelity/approve.mjs "$@"
fi

log="$(mktemp)"
docker build -t "$IMAGE" tools/matrix >"$log" 2>&1 || { cat "$log" >&2; rm -f "$log"; echo "the image did not build — see the log above (tools/matrix/Dockerfile)" >&2; exit 1; }
rm -f "$log"
# the keys by NAME alone (`-e NAME`), so no value is ever an argument
inside() {
  docker run --rm --init --ipc=host --name "$NAME" --user "$(id -u):$(id -g)" -e HOME=/tmp -e CI \
    -e GHOST6_URL -e GHOST6_ADMIN_API_KEY -e GHOST6_CONTENT_API_KEY -e FIDELITY_MINUTES -e FIDELITY_ARGS \
    -v "$REPO:/repo" -w /repo "$IMAGE" "$@"
}
# a run whose shell was killed can leave its container going: it is stopped first, or it would upload over what is put back
restore() { docker rm -f "$NAME" >/dev/null 2>&1 || true; inside node tools/fidelity/t1.mjs --restore; }

if [ "${1:-}" = "--restore" ]; then
  restore
  exit
fi

# the matrix's own refusal: the Playwright installed must be the one its image was built for
want="$(sed -nE 's#^FROM mcr\.microsoft\.com/playwright:v([0-9.]+)-.*#\1#p' tools/matrix/Dockerfile)"
have="$(node -p "require('./node_modules/@playwright/test/package.json').version")"
[ "$want" = "$have" ] || { echo "DRIFT: the image is Playwright $want (tools/matrix/Dockerfile) and the repository installed @playwright/test $have (package.json)." >&2; exit 1; }
if [ -n "$(docker ps -q -f "name=^$NAME\$")" ]; then
  echo "a run is already going on this computer; pnpm fidelity --restore stops it and puts T1's theme back" >&2
  exit 1
fi
export FIDELITY_ARGS="$*"
# THE SECOND STEP, however the run ended: it knows T1's theme from the file saved before the first write, and there is none once
# the run has put it back itself
ended() {
  status=$?
  trap - EXIT INT TERM
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  if [ -f tools/fidelity/.t1-state.json ]; then restore || status=1; fi
  [ "$status" -eq 0 ] || status=1
  sheet=tools/fidelity/test-results/sheet.txt
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ] && [ -f "$sheet" ]; then { echo '```'; cat "$sheet"; echo '```'; } >> "$GITHUB_STEP_SUMMARY"; fi
  exit "$status"
}
trap ended EXIT
trap 'exit 130' INT TERM
rm -f tools/fidelity/test-results/sheet.txt
inside node node_modules/@playwright/test/cli.js test -c tools/fidelity/playwright.config.mjs
