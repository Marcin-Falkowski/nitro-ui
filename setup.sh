set -euo pipefail
cd apps/example/android
chmod +x gradlew
./gradlew -q help >/dev/null
