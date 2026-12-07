bun install
bun run prepare-native apps/example
cd apps/example/android && ./gradlew :packages:nitro-ui-runtime:testDebugUnitTestClasses >/dev/null