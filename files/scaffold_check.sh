#!/usr/bin/env bash
set -u
OUT="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$OUT"
WORK=$(mktemp -d)
for NAME in MyApp A X1 Fun Example; do
  echo "=== $NAME ==="
  bun packages/create-nitro-ui/src/cli.ts "$WORK/$NAME" --no-install > "$OUT/scaffold-$NAME.log" 2>&1
  echo "exit=$?"
  tail -n 3 "$OUT/scaffold-$NAME.log" | head -n 3
  D="$WORK/$NAME"
  [ -d "$D/android" ] || { echo 'no android dir'; continue; }
  echo -n 'gradle: '; grep -hoE '(namespace|applicationId) *= *"[^"]*"' "$D/android/app/build.gradle.kts" | tr '\n' ' '; echo
  echo -n 'kotlin: '; find "$D/android/app/src/main/java" -name '*.kt' | sed "s#$D/android/app/src/main/java/##" | tr '\n' ' '; echo
  echo -n 'kotlin package: '; grep -h '^package' $(find "$D/android/app/src/main/java" -name '*.kt') | tr '\n' ' '; echo
  echo -n 'ios: '; grep -ho 'PRODUCT_BUNDLE_IDENTIFIER = [^;]*' "$D/ios/NitroUI.xcodeproj/project.pbxproj" | sort -u | tr '\n' ' '; echo
  echo -n 'leftover placeholders: '; grep -rlE '__APPLICATION_ID__|__BUNDLE_IDENTIFIER__|__PACKAGE_PATH__' "$D" 2>/dev/null | wc -l
  echo -n 'com.example occurrences (excluding node_modules): '; grep -rI 'com\.example' "$D" --exclude-dir=node_modules 2>/dev/null | wc -l
  grep -rIn 'com\.example' "$D" --exclude-dir=node_modules 2>/dev/null | head -n 5
done
