set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example/android
./gradlew :app:assembleDebugAndroidTest >"$EVIDENCE_DIR/assemble-androidTest.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/assemble-androidTest.log"; exit 1; }
