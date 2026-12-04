set -euo pipefail
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bunx nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
test -f apps/example/.nitro/android/paths.properties
sed -n '1,120p' apps/example/.nitro/android/paths.properties >"$EVIDENCE_DIR/paths.properties.txt"
