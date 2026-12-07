set -euxo pipefail
cd packages/nitro-ui-renderer
if [ ! -f gradlew ]; then
  cd ../../apps/example/android
  chmod +x gradlew
  ./gradlew --version > "$EVIDENCE_DIR/gradle-version.txt"
fi