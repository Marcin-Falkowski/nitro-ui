cd apps/example
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
bun run test:android -- --device emulator-5554 text-layout | tee "$EVIDENCE_DIR/text-layout.log"