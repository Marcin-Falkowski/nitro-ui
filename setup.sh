set -e
export EVIDENCE_DIR="${EVIDENCE_DIR:-$(pwd)/evidence}"
mkdir -p "$EVIDENCE_DIR"
cd apps/example
bun install --frozen-lockfile >/dev/null
bun run prepare >/dev/null
cd android
chmod +x gradlew
