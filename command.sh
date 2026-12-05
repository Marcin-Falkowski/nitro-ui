set -e
mkdir -p "$EVIDENCE_DIR"
status=0
for pkg in packages/react-nitro-core packages/react-nitro-networking packages/react-nitro-renderer; do
  name=$(basename "$pkg")
  log="$EVIDENCE_DIR/$name-build.log"
  echo "== Building $name =="
  if ! (cd "$pkg" && swift build) >"$log" 2>&1; then
    status=1
    echo "BUILD FAILED: $name"
    tail -n 40 "$log"
  else
    echo "BUILD OK: $name"
    tail -n 20 "$log"
  fi
done
exit $status