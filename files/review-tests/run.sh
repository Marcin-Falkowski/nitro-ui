#!/usr/bin/env bash
set -u
ROOT=$(pwd)
E=${EVIDENCE_DIR:-/tmp/evidence}; mkdir -p "$E"
WORK=$(mktemp -d)
echo "== CLI runs (--no-install) =="
for n in Switch Class Fun Var Int Native When Object SWITCH Typeof MyApp SwitchBoard Record Yield; do
  out=$(cd "$WORK" && bun "$ROOT/packages/create-nitro-ui/src/cli.ts" "$n" --no-install 2>&1); code=$?
  echo "--- $n" >> "$E/cli.log"; echo "$out" >> "$E/cli.log"
  if [ -d "$WORK/$n" ]; then d=yes; ns=$(grep -o 'namespace = "[^"]*"' "$WORK/$n/android/app/build.gradle.kts" 2>/dev/null | head -1); pkg=$(grep -rho '^package [a-z.]*' "$WORK/$n/android/app/src/main/java" 2>/dev/null | head -1); else d=no; ns=; pkg=; fi
  echo "$n exit=$code dir=$d $ns $pkg | $(echo "$out" | tail -1 | cut -c1-150)"
done
echo "== JDK keywords =="
java -version 2>&1 | head -1
java review-tests/Keywords.java > "$E/java-keywords.txt"
echo "java keywords: $(tr '\n' ' ' < "$E/java-keywords.txt")"
if grep -q 'export function validateApplicationId' packages/nitro-ui-cli/src/initializeAndroid.ts; then
  echo "== bun test (head) =="
  JAVA_KEYWORDS="$E/java-keywords.txt" bun test ./review-tests/keywords.test.ts 2>&1 | tee "$E/bun-test.log" | grep -E 'java keywords from JDK|wrongly|pass|fail|error' | head -30
  exit ${PIPESTATUS[0]}
else
  echo "validateApplicationId not present (base); skipping unit test"
fi
