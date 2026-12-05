set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
./gradlew :packages:nitro-ui-runtime:android:testDebugUnitTest --tests com.margelo.nitro.core.RuntimeResourcesTest --stacktrace >"$EVIDENCE_DIR/runtime-resources-test.log" 2>&1