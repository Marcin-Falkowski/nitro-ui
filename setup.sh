set -euxo pipefail
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun-install.log"
bun x nitro-ui prepare apps/example > "$EVIDENCE_DIR/nitro-ui-prepare.log"
cd apps/example/android
chmod +x gradlew
./gradlew --version > "$EVIDENCE_DIR/gradle-version.txt"