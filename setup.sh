set -e
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --depth 1 packages/nitro-ui-layout-starlight/lynx || git submodule update --init packages/nitro-ui-layout-starlight/lynx
if ! command -v cmake >/dev/null; then brew install cmake >/dev/null 2>&1 || python3 -m pip install --user cmake >/dev/null; export PATH="$HOME/Library/Python/$(python3 -c 'import sys;print(f"{sys.version_info[0]}.{sys.version_info[1]}")')/bin:$PATH"; fi
cmake --version | head -1
clang++ --version | head -1
export CC=clang CXX=clang++
cmake -S test-harness/starlight-rounding -B build-harness -DCMAKE_BUILD_TYPE=Release > "$EVIDENCE_DIR/cmake.log" 2>&1 || { tail -40 "$EVIDENCE_DIR/cmake.log"; exit 1; }
cmake --build build-harness -j"$(sysctl -n hw.ncpu)" > "$EVIDENCE_DIR/build.log" 2>&1 || { grep -m20 -E 'error' "$EVIDENCE_DIR/build.log"; tail -20 "$EVIDENCE_DIR/build.log"; exit 1; }
ls -la build-harness/harness