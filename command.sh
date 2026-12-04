mkdir -p "$EVIDENCE_DIR"
bun test packages/bundler/test/platformResolve.test.ts | tee "$EVIDENCE_DIR/bundler-platform-resolve.txt"
bunx tsc -p packages/nitro-ui-cli/test/moduleSuffixes.test.json --pretty false | tee "$EVIDENCE_DIR/cli-module-suffixes.txt"