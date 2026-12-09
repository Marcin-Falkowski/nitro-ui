#!/usr/bin/env bash
set -e
ROOT=$(pwd)
FX=$ROOT/nitroui-fixture
SDK=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
echo "sdk.dir=$SDK" > "$FX/local.properties"
mkdir -p "$FX/config" "$FX/tools/cli/src" "$FX/tools/bundler/src" "$FX/app/src/assets/images"
printf 'export const x = 1\n' > "$FX/app/src/index.ts"
printf 'jpg-v1' > "$FX/app/src/assets/images/landscape.jpg"
cat > "$FX/config/packages.json" <<EOF
{"projectRoot":"$FX/app","cliDirectory":"$FX/tools/cli","bundlerDirectory":"$FX/tools/bundler","bun":"$ROOT/nitroui-fixture-tools/fake-bun.sh","hermescPath":"/nonexistent/hermesc","shermesPath":"/nonexistent/shermes","packages":{},"modules":[]}
EOF
SM="$SDK/cmdline-tools/latest/bin/sdkmanager"
if [ -x "$SM" ]; then
  yes | "$SM" --licenses > /dev/null 2>&1 || true
  "$SM" 'platforms;android-36' 'build-tools;35.0.0' > /dev/null 2>&1 || echo 'sdkmanager install failed (continuing)'
fi
EV=${EVIDENCE_DIR:-$ROOT/evidence}; mkdir -p "$EV"
GW="$ROOT/packages/nitro-ui-cli/android/project/gradlew"
for attempt in 1 2 3 4 5 6; do
  if "$GW" -p "$FX" help --console=plain --stacktrace > "$EV/warmup$attempt.log" 2>&1; then
    echo "warmup ok (attempt $attempt)"; exit 0
  fi
  if grep -q '429\|Too Many Requests\|Could not GET\|Could not resolve\|timed out\|Connection reset' "$EV/warmup$attempt.log"; then
    echo "warmup attempt $attempt failed on network; retrying"; "$GW" -p "$FX" --stop > /dev/null 2>&1 || true; sleep $((attempt * 30)); continue
  fi
  grep -n -m5 -A3 'Caused by\|What went wrong' "$EV/warmup$attempt.log"; tail -20 "$EV/warmup$attempt.log"; exit 1
done
echo 'warmup failed after retries'; grep -n -m3 -A2 'What went wrong\|429' "$EV/warmup6.log"; exit 1
