set -euo pipefail
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
bun install >"$EVIDENCE_DIR/bun-install.log" 2>&1
cd apps/example/android
./gradlew :app:testDebugUnitTest --tests com.margelo.nitro.renderer.ViewStateClippingTest --stacktrace >"$EVIDENCE_DIR/viewstate-test.log" 2>&1 || { tail -n 120 "$EVIDENCE_DIR/viewstate-test.log"; exit 1; }
