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
"$ROOT/packages/nitro-ui-cli/android/project/gradlew" -p "$FX" help --console=plain > /tmp/nitroui-warmup.log 2>&1 || { tail -40 /tmp/nitroui-warmup.log; exit 1; }
echo warmup ok
