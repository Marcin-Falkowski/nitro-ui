set -euo pipefail
bash tmp/monorepo-repro.sh
cd repro
bun install > "$EVIDENCE_DIR/bun-install.log" 2>&1