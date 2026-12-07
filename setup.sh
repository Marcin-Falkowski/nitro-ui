bun install
bun run prepare-native apps/example
cd apps/example/android && ./gradlew :runtime:tasks --all > "$EVIDENCE_DIR/runtime-tasks.txt"
cd apps/example/android && ./gradlew :runtime:compileDebugUnitTestKotlin >/dev/null