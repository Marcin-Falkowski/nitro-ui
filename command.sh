set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun run android --build-only --abi x86_64 >"$EVIDENCE_DIR/android-build.log" 2>&1 || { tail -n 80 "$EVIDENCE_DIR/android-build.log"; exit 1; }
cd apps/example/android
./gradlew testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest >"$EVIDENCE_DIR/viewstate-test.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/viewstate-test.log"; exit 1; }
tail -n 40 "$EVIDENCE_DIR/viewstate-test.log"