set -euo pipefail
cd packages/nitro-ui-renderer
if [ -f gradlew ]; then chmod +x gradlew; fi
find .. -maxdepth 3 \( -name build.gradle -o -name build.gradle.kts -o -name settings.gradle -o -name settings.gradle.kts \) | sort > "$EVIDENCE_DIR/gradle-files.txt"
find android -maxdepth 4 -type f | sort | sed -n '1,200p' > "$EVIDENCE_DIR/android-files.txt"
