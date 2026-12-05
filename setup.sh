set -euo pipefail
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive
cmake -S test/starlight-rounding -B test/starlight-rounding/build -DCMAKE_BUILD_TYPE=Release >"$EVIDENCE_DIR/cmake-configure.log" 2>&1
cmake --build test/starlight-rounding/build -j2 >"$EVIDENCE_DIR/cmake-build.log" 2>&1