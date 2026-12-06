set -euo pipefail
bun install --frozen-lockfile
export GRADLE_USER_HOME="$PWD/.gradle"
mkdir -p "$EVIDENCE_DIR"