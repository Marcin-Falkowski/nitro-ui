bun install
bun run prepare-native apps/example
cd apps/example/android && ./gradlew :runtime:compileDebugUnitTestKotlin > "$EVIDENCE_DIR/compile-runtime-test.log"