set -eo pipefail
git submodule update --init --depth 1 packages/nitro-hermes/hermes > "$EVIDENCE_DIR/submodule.log" 2>&1
(yes 2>/dev/null || true) | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' > "$EVIDENCE_DIR/sdk.log" 2>&1 || true
bun install --frozen-lockfile > "$EVIDENCE_DIR/bun.log" 2>&1 || { tail -40 "$EVIDENCE_DIR/bun.log"; exit 1; }
bash scripts/android/setup-maven-mirror.sh
ls apps/example/.nitro/android/paths.properties
cd apps/example/android
ok=0
for i in 1 2 3 4; do
  if timeout 900 ./gradlew :runtime:prepareRobolectricSdk --console=plain > "$EVIDENCE_DIR/robolectric-sdk-$i.log" 2>&1; then ok=1; break; fi
  echo "robolectric sdk attempt $i failed"; grep -E 'What went wrong' -A3 "$EVIDENCE_DIR/robolectric-sdk-$i.log" | head -5
  sleep 20
done
[ "$ok" = 1 ] && echo ROBOLECTRIC_SDK_OK
echo SETUP_OK