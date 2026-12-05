set -euxo pipefail
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive >"$EVIDENCE_DIR/submodules.log" 2>&1
cmake -S tools/starlight-scroll-axis-repro -B "$EVIDENCE_DIR/build" >"$EVIDENCE_DIR/cmake-configure.log" 2>&1
cmake --build "$EVIDENCE_DIR/build" -j2 >"$EVIDENCE_DIR/cmake-build.log" 2>&1 || { tail -n 80 "$EVIDENCE_DIR/cmake-build.log"; exit 1; }