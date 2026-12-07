set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
./gradlew prepareRobolectricSdk >"$EVIDENCE_DIR/setup.log" 2>&1