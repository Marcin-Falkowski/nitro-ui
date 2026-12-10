#!/usr/bin/env bash
set -uo pipefail
EV="${EVIDENCE_DIR:-/tmp/evidence}"
mkdir -p "$EV"
echo '== bun test =='
bun test ./pr-tests/preview.test.ts 2>&1 | tee "$EV/bun-test.txt"
BUN_RC=${PIPESTATUS[0]}
echo "bun test exit: $BUN_RC"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
AAPT2=$(ls -d "$SDK"/build-tools/*/aapt2 2>/dev/null | sort -V | tail -1)
JAR=$(ls -d "$SDK"/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1)
echo "aapt2=$AAPT2 jar=$JAR"
if [ -z "$AAPT2" ] || [ -z "$JAR" ]; then echo 'HARNESS: aapt2 or android.jar missing'; exit 2; fi
W=$(mktemp -d)
RES=pr-tests/out/.nitro/android/widgets-res
find "$RES" -type f | sort | tee "$EV/generated-files.txt"
cp -r "$RES" "$EV/widgets-res" 2>/dev/null
"$AAPT2" compile --dir "$RES" -o "$W/gen.zip" > "$EV/aapt2-compile-gen.txt" 2>&1; echo "compile gen exit: $?"
"$AAPT2" compile --dir pr-tests/stubres -o "$W/stub.zip" > "$EV/aapt2-compile-stub.txt" 2>&1; echo "compile stub exit: $?"
INPUTS=("$W/gen.zip" "$W/stub.zip")
LIBRES=packages/nitro-ui-widgets/android/src/main/res
if [ -d "$LIBRES" ]; then
  "$AAPT2" compile --dir "$LIBRES" -o "$W/lib.zip" > "$EV/aapt2-compile-lib.txt" 2>&1; echo "compile lib res exit: $?"
  INPUTS+=("$W/lib.zip")
else
  echo 'library res dir absent (expected on base)'
fi
"$AAPT2" link -I "$JAR" --manifest pr-tests/AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 35 -o "$W/out.apk" "${INPUTS[@]}" > "$EV/aapt2-link.txt" 2>&1
LINK_RC=$?
echo "link exit: $LINK_RC"
tail -n 20 "$EV/aapt2-link.txt"
if [ $LINK_RC -eq 0 ]; then
  "$AAPT2" dump xmltree --file res/xml/nitro_widget_alpha.xml "$W/out.apk" > "$EV/provider-alpha.txt" 2>&1
  grep -E 'previewLayout|initialLayout' "$EV/provider-alpha.txt"
  "$AAPT2" dump xmltree --file res/layout/nitro_widget_alpha_preview.xml "$W/out.apk" > "$EV/preview-alpha.txt" 2>&1
  grep -E 'background|text\(' "$EV/preview-alpha.txt" | head
  "$AAPT2" dump resources "$W/out.apk" > "$EV/resources.txt" 2>&1
  grep -E 'nitro_widget_chronometer|nitro_chronometer|_preview' "$EV/resources.txt" | head -n 20
fi
if [ $BUN_RC -ne 0 ] || [ $LINK_RC -ne 0 ]; then exit 1; fi
