set -euo pipefail
export EVIDENCE_DIR="$PWD/evidence"
mkdir -p "$EVIDENCE_DIR"
# Inspect package wiring and patch package-local MMKV root for an isolated temp directory if supported by current platform code.
sed -n '1,160p' packages/nitro-mmkv/ios/MMKVPlatform.mm > "$EVIDENCE_DIR/ios-MMKVPlatform.mm.txt"
sed -n '1,160p' packages/nitro-mmkv/cpp/include/NitroStorage/HybridMMKV.hpp > "$EVIDENCE_DIR/HybridMMKV.hpp.txt"
