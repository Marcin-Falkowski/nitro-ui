cd apps/example && bun install && bun run android --release --build-only --abi arm64-v8a && cd ../..
EVIDENCE_DIR="${EVIDENCE_DIR:-evidence}" mkdir -p "$EVIDENCE_DIR"
python3 - <<'PY' > "$EVIDENCE_DIR/next-step.txt"
print('Built benchmark APK. Next direct check is to install and run scripts/performance/run.py --pairs 1 --fixed --suite on an Android device/emulator, because the new scenario verifies native bitmap colors through adb broadcasts.')
PY