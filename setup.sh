set -e
mkdir -p "$EVIDENCE_DIR"
git submodule update --init --recursive --depth 1 packages/nitro-hermes/hermes packages/nitro-networking/third-party/mbedtls packages/nitro-networking/third-party/libwebsockets packages/nitro-ui-layout-yoga/yoga packages/nitro-ui-core/third-party/ada packages/nitro-ui-core/third-party/simdutf-swift > "$EVIDENCE_DIR/submodules.log" 2>&1 || { tail -40 "$EVIDENCE_DIR/submodules.log"; exit 1; }
bun install --frozen-lockfile > "$EVIDENCE_DIR/install.log" 2>&1 || { tail -40 "$EVIDENCE_DIR/install.log"; exit 1; }
cd apps/example
bun run nitro-ui ios --build-only > "$EVIDENCE_DIR/build.log" 2>&1 || { tail -100 "$EVIDENCE_DIR/build.log"; exit 1; }
echo BUILD_OK