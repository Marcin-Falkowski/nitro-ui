bun install
bun run prepare-native apps/example
cd apps/example/android && ./gradlew :runtime:testDebugUnitTestClasses >/dev/null