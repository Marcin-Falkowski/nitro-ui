bun install --frozen-lockfile
bun run prepare-native
bun run build
cd apps/example/android && ./gradlew :app:testDebugUnitTest --no-daemon