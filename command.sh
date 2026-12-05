cd apps/example && bun install && bun run android --release --build-only --abi arm64-v8a
mkdir -p "${EVIDENCE_DIR:-evidence}"
cp android/app/build.gradle.kts "${EVIDENCE_DIR:-evidence}/app-build.gradle.kts"
cp src/performance/scenarios/imageCache.tsx "${EVIDENCE_DIR:-evidence}/imageCache.tsx"