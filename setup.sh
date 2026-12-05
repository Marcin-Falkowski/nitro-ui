set -euo pipefail
cd packages/nitro-ui-runtime/android
# Prepare repo-specific Android config/dependencies used by this module's Gradle build.
if [ -f ../../nitro-ui-cli/android/project/gradlew ]; then :; fi
cd ../../..
bun install --frozen-lockfile >/dev/null
bun run nitro-ui prepare >/dev/null
cd packages/nitro-ui-runtime/android