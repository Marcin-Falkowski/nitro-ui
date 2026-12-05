git submodule update --init --recursive
mkdir -p "$EVIDENCE_DIR"
cmake -S packages/nitro-ui-layout-starlight/tests -B build/starlight-test -DCMAKE_BUILD_TYPE=Release >"$EVIDENCE_DIR/cmake-configure.log" 2>&1
cmake --build build/starlight-test --target rendered_frame_regression >"$EVIDENCE_DIR/cmake-build.log" 2>&1