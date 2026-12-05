set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive >"$EVIDENCE_DIR/submodules.log" 2>&1 || true
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
bun run nitro-ui prepare >"$EVIDENCE_DIR/prepare.log" 2>&1
./gradlew :packages:nitro-ui-runtime:android:testDebugUnitTestClasses --stacktrace >"$EVIDENCE_DIR/test-classes.log" 2>&1