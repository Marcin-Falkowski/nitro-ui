#!/usr/bin/env bash
set -u
ROOT=$(pwd)
FX=$ROOT/nitroui-fixture
GW=$ROOT/packages/nitro-ui-cli/android/project/gradlew
EV=${EVIDENCE_DIR:-$ROOT/evidence}; mkdir -p "$EV"
IMG=$FX/app/src/assets/images
step=0; fail=0
check() {
  local name="$1" expected="$2"
  step=$((step+1))
  local log="$EV/step$step.log"
  "$GW" -p "$FX" :runtime:bundleDebugJavaScript --console=plain --stacktrace > "$log" 2>&1; local rc=$?
  if [ $rc -ne 0 ]; then echo "step $step [$name]: GRADLE FAILED rc=$rc"; grep -m5 -A3 'What went wrong\|Caused by' "$log"; tail -30 "$log"; exit 2; fi
  local line; line=$(grep '> Task :runtime:bundleDebugJavaScript' "$log" | tail -1)
  if [ -z "$line" ]; then echo "step $step [$name]: task line missing"; exit 2; fi
  local got=RUN; if echo "$line" | grep -q 'UP-TO-DATE'; then got=UP-TO-DATE; fi
  local status=PASS; if [ "$got" != "$expected" ]; then status=FAIL; fail=1; fi
  printf '%-2s %-38s expected=%-10s got=%-10s %s\n' "$step" "$name" "$expected" "$got" "$status" | tee -a "$EV/summary.txt"
}
check 'initial build' RUN
check 'no edit' UP-TO-DATE
printf 'webp-v1' > "$IMG/probe.webp";            check 'add probe.webp' RUN
check 'no edit after webp' UP-TO-DATE
printf 'webp-v2' > "$IMG/probe.webp";            check 'change probe.webp' RUN
printf 'png-v1' > "$IMG/PROBE.PNG";              check 'add PROBE.PNG' RUN
printf 'png-v2' > "$IMG/PROBE.PNG";              check 'change PROBE.PNG' RUN
printf 'jpeg' > "$IMG/other.JPEG";               check 'add other.JPEG' RUN
rm "$IMG/other.JPEG";                            check 'remove other.JPEG' RUN
printf '<svg/>' > "$IMG/icon.Svg";               check 'add icon.Svg' RUN
printf 'webp' > "$IMG/ProbeImage.WEBP";          check 'add ProbeImage.WEBP' RUN
printf 'jpg-v2' > "$IMG/landscape.jpg";          check 'change landscape.jpg (control)' RUN
printf 'notes' > "$IMG/notes.txt";               check 'add notes.txt (not an input)' UP-TO-DATE
printf 'gif' > "$IMG/anim.gif";                  check 'add anim.gif (not imported)' UP-TO-DATE
mkdir -p "$FX/app/node_modules/pkg"; printf 'w' > "$FX/app/node_modules/pkg/x.webp"; check 'add node_modules/pkg/x.webp (excluded)' UP-TO-DATE
mkdir -p "$FX/app/android/res"; printf 'p' > "$FX/app/android/res/y.PNG"; check 'add android/res/y.PNG (excluded)' UP-TO-DATE
echo "fake bun invocations: $(wc -l < "$ROOT/nitroui-fixture-tools/runs.log")"
if [ $fail -ne 0 ]; then echo 'RESULT: some expectations failed'; exit 1; fi
echo 'RESULT: all expectations met'
