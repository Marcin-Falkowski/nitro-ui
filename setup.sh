set -e
mkdir -p "${EVIDENCE_DIR:-/tmp/evidence}"
python3 scripts/performance/prepare.py . candidate
bun install --ignore-scripts > "${EVIDENCE_DIR:-/tmp/evidence}/install.log" 2>&1 || { tail -40 "${EVIDENCE_DIR:-/tmp/evidence}/install.log"; exit 1; }
bun run prepare-native > "${EVIDENCE_DIR:-/tmp/evidence}/prepare-native.log" 2>&1 || { tail -40 "${EVIDENCE_DIR:-/tmp/evidence}/prepare-native.log"; exit 1; }