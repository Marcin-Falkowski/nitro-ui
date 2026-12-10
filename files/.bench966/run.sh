#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
export CC=clang CXX=clang++
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
export PATH="$SDK/platform-tools:$SDK/emulator:$PATH"
case "$(uname -m)" in aarch64|arm64) ABI=arm64-v8a ;; *) ABI=x86_64 ;; esac
KT=packages/nitro-ui-renderer/android/src/main/java/com/margelo/nitro/renderer/NitroViewGroup.kt
if ! grep -q hasChildren "$KT"; then echo "checkout does not contain the PR change"; exit 1; fi
cp "$KT" /tmp/bench966-head.kt

ACCEL=on
if [ ! -w /dev/kvm ]; then ACCEL=off; echo "WARNING: /dev/kvm not usable, emulator runs without hardware acceleration"; fi
emulator -avd nitro966 -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -accel "$ACCEL" -memory 4096 -cores 4 > /tmp/bench966-emulator.log 2>&1 &
EMU_PID=$!
SERIAL=emulator-5554
timeout 900 adb -s $SERIAL wait-for-device || { echo "emulator did not appear"; tail -50 /tmp/bench966-emulator.log; exit 1; }
for i in $(seq 1 180); do
  [ "$(adb -s $SERIAL shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
  sleep 5
done
adb -s $SERIAL shell settings put global window_animation_scale 0 || true
adb -s $SERIAL shell settings put global transition_animation_scale 0 || true
adb -s $SERIAL shell settings put global animator_duration_scale 0 || true
adb -s $SERIAL shell input keyevent 82 || true
sleep 20

run_variant() {
  local label=$1
  echo "===== $label: build Debug + harness repro966 ====="
  (cd apps/example && timeout 3600 bun run test:android --device $SERIAL --test-timeout 900000 --launch-timeout 600000 repro966) 2>&1 | tee "/tmp/bench966-$label.log"
}

python3 -I .bench966/revert_to_base.py "$KT" || exit 1
if grep -q hasChildren "$KT"; then echo "base revert failed"; exit 1; fi
run_variant base
cp /tmp/bench966-head.kt "$KT"
grep -q hasChildren "$KT" || { echo "head restore failed"; exit 1; }
run_variant head

echo
echo "===== SUMMARY (time from before render() to after 2 requestAnimationFrame callbacks) ====="
for label in base head; do
  lines=$(grep -oE 'run [0-9]+: commit [0-9]+ ms, first drawn frame [0-9]+ ms, content height [0-9]+' "/tmp/bench966-$label.log" | sort -u)
  n=$(printf '%s\n' "$lines" | grep -c 'run' || true)
  echo "--- $label: samples=$n"
  printf '%s\n' "$lines"
  if [ "$n" -gt 0 ]; then
    printf '%s\n' "$lines" | awk '{d[NR]=$9; c[NR]=$4; h=$13} END {
      n=asort(d, s); m=(n%2)?s[(n+1)/2]:(s[n/2]+s[n/2+1])/2;
      printf "  first drawn frame: min %d ms, median %.0f ms, max %d ms; content height %s\n", s[1], m, s[n], h }'
    printf '%s\n' "$lines" | awk '$2!="1:" {d[++k]=$9} END { if (k>0) { n=asort(d,s); m=(n%2)?s[(n+1)/2]:(s[n/2]+s[n/2+1])/2; printf "  warm runs (2..5) median first drawn frame: %.0f ms over %d samples\n", m, n } }'
  else
    echo "  no timing lines found; see /tmp/bench966-$label.log tail:"; tail -40 "/tmp/bench966-$label.log"
  fi
done

echo
echo "===== ENVIRONMENT ====="
echo "host: $(uname -srm), cpus=$(nproc)"
echo "kvm accel: $ACCEL"
echo "bun: $(bun --version)"
java -version 2>&1 | head -1
echo "emulator: $(emulator -version 2>/dev/null | head -1)"
echo "device: model=$(adb -s $SERIAL shell getprop ro.product.model | tr -d '\r') sdk=$(adb -s $SERIAL shell getprop ro.build.version.sdk | tr -d '\r') abi=$(adb -s $SERIAL shell getprop ro.product.cpu.abi | tr -d '\r')"
echo "build: Debug example app (nitro-ui test harness), ABI $ABI"
kill $EMU_PID 2>/dev/null || true
