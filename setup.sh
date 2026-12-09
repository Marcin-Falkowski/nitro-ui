set -e
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --depth 1 packages/nitro-ui-layout-starlight/lynx || git submodule update --init packages/nitro-ui-layout-starlight/lynx
if ! command -v cmake >/dev/null; then export PATH="$(ls -d ${ANDROID_HOME:-$ANDROID_SDK_ROOT}/cmake/*/bin | tail -1):$PATH"; fi
cmake --version | head -1
cmake -S test-harness/starlight-rounding -B build-harness -DCMAKE_BUILD_TYPE=Release > "$EVIDENCE_DIR/cmake.log" 2>&1 || { tail -40 "$EVIDENCE_DIR/cmake.log"; exit 1; }
cmake --build build-harness -j"$(nproc)" > "$EVIDENCE_DIR/build.log" 2>&1 || { grep -m20 -E 'error' "$EVIDENCE_DIR/build.log"; tail -20 "$EVIDENCE_DIR/build.log"; exit 1; }
ls -la build-harness/harness