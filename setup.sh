bun install
bun run prepare-native apps/example
cd packages/nitro-ui-runtime/android && ./gradlew testDebugUnitTestClasses >/dev/null