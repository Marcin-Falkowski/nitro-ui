set -euxo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/.review-evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install
bun run prepare-native
