set -euxo pipefail
bun install --frozen-lockfile >"$EVIDENCE_DIR/bun-install.log" 2>&1
cmake -S review-tests/starlight-rounding -B "$EVIDENCE_DIR/build" >"$EVIDENCE_DIR/cmake-configure.log" 2>&1
cmake --build "$EVIDENCE_DIR/build" -j2 >"$EVIDENCE_DIR/cmake-build.log" 2>&1