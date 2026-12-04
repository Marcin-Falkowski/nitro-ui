set -euo pipefail
if [ -f .gitmodules ]; then git submodule update --init --recursive; fi
cd apps/example/android
./gradlew --no-daemon :app:assembleDebug