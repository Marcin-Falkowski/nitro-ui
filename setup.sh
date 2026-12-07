set -euxo pipefail
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
bun packages/nitro-ui-cli/src/bin.js prepare apps/example > "$EVIDENCE_DIR/nitro-ui-prepare.log"
cd apps/example/android
chmod +x gradlew
./gradlew --version > "$EVIDENCE_DIR/gradle-version.txt"