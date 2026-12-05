set -e
mkdir -p "$EVIDENCE_DIR"
for pkg in packages/react-nitro-core packages/react-nitro-networking packages/react-nitro-renderer; do
  echo "Resolving $(basename "$pkg")" | tee -a "$EVIDENCE_DIR/setup.log"
  (cd "$pkg" && swift package resolve) >>"$EVIDENCE_DIR/setup.log" 2>&1
done