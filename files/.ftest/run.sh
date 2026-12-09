#!/usr/bin/env bash
set -u
REPO=$(pwd)
EVIDENCE_DIR=${EVIDENCE_DIR:-$REPO/evidence}
mkdir -p "$EVIDENCE_DIR"
BASE=$(mktemp -d)
mkdir -p "$BASE/bin"
cat > "$BASE/bin/adb" <<'EOF'
#!/bin/sh
case "$*" in
  devices) printf 'List of devices attached\nemulator-5554\tdevice\n\n' ;;
  *getprop*) echo 'Fake Pixel' ;;
  *logcat*) sleep 20 ;;
esac
EOF
chmod +x "$BASE/bin/adb"

fail=0
port=18181
for spec in rootentry:index.tsx deep:src/app/index.tsx default:src/index.tsx; do
  name=${spec%%:*}; entry=${spec#*:}
  W="$BASE/$name/workspace"; app="$W/myapp"
  mkdir -p "$app/node_modules/.bin" "$(dirname "$app/$entry")"
  echo 'export default 1' > "$app/$entry"
  out="$BASE/$name.out"; : > "$out"
  cat > "$app/node_modules/.bin/nitro-ui" <<'EOF'
#!/bin/sh
echo "fake nitro-ui cwd=$(pwd) args=$*" >> "$FTEST_OUT"
EOF
  chmod +x "$app/node_modules/.bin/nitro-ui"
  port=$((port+1))
  ( cd "$app" && FTEST_OUT="$out" PATH="$BASE/bin:$PATH" NITRO_DEV_SERVER_URL="http://localhost:$port" \
    timeout 120 bun --preload "$REPO/.ftest/preload.ts" "$REPO/packages/bundler/src/dev.ts" "$app/$entry" \
      --ios-project "$app/ios/App.xcodeproj" --ios-scheme App --react-compiler false --root "$app" --plugins '[]' \
      < /dev/null > "$EVIDENCE_DIR/$name.devserver.log" 2>&1 )
  code=$?
  echo "== case $name (entry=$entry) dev.ts exit=$code"
  sed "s#$BASE#<tmp>#g" "$out"
  if grep -q "fake nitro-ui cwd=$app args=android --device emulator-5554" "$out"; then
    echo "PASS $name: nitro-ui ran in <app>"
  else
    echo "FAIL $name: expected nitro-ui to run in <tmp>/$name/workspace/myapp"; fail=1
    if ! grep -q startTerminal "$out"; then echo "  (harness: startTerminal never reached; dev server log tail:)"; tail -5 "$EVIDENCE_DIR/$name.devserver.log"; fi
  fi
  cp "$out" "$EVIDENCE_DIR/$name.out"
done
exit $fail
