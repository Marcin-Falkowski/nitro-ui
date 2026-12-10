#!/usr/bin/env bash
set -euxo pipefail
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$SDK" ]; then echo "ANDROID_HOME is not set"; exit 1; fi
SDKM="$SDK/cmdline-tools/latest/bin/sdkmanager"
AVDM="$SDK/cmdline-tools/latest/bin/avdmanager"
case "$(uname -m)" in aarch64|arm64) ABI=arm64-v8a ;; *) ABI=x86_64 ;; esac
(yes | "$SDKM" --licenses >/dev/null) || true
"$SDKM" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' 'platform-tools' 'emulator' "system-images;android-36;google_apis;$ABI"
if [ -e /dev/kvm ]; then sudo -n chmod 666 /dev/kvm || true; ls -l /dev/kvm; else echo "no /dev/kvm on this runner"; fi
echo no | "$AVDM" create avd -n nitro966 -k "system-images;android-36;google_apis;$ABI" -d pixel_9 --force \
  || echo no | "$AVDM" create avd -n nitro966 -k "system-images;android-36;google_apis;$ABI" -d pixel_6 --force
git submodule update --init --recursive || true
export CC=clang CXX=clang++
bun install --frozen-lockfile
# Warm Debug build of the head checkout so the timed command only rebuilds the renderer module.
cd apps/example
bun run android --build-only --abi "$ABI"
