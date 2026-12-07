bun install
bun run prepare-native apps/example
cd apps/example/android && ./gradlew :runtime:tasks --all > "$EVIDENCE_DIR/runtime-tasks.txt"
cd ../../packages/nitro-ui-runtime/android && ../../..//apps/example/android/gradlew testDebugUnitTestClasses >/dev/null