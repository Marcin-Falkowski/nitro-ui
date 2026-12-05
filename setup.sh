bun install --frozen-lockfile
bun run nitro-ui prepare apps/example
cd apps/example/android && ./gradlew :app:testDebugUnitTest --no-daemon