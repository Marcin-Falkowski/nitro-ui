# Reviewer-authored device check

The parent of this evidence commit is the tested head `de4d83dcf1832f4c786c86ff7fdf43afb6728c43` from PR #1109. The comparison used `d1e2b86b08fbf925d7249ee397598be51bfc0e08`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example de4d83dcf1832f4c786c86ff7fdf43afb6728c43
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=3e2791e5ad94ff68bd7144dc6f58dc74f486b90b12719f87866dbbbfd6d46e20`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored de4d83dcf1832f4c786c86ff7fdf43afb6728c43` with `android` or `ios` and the target device ID. To compare the base, repeat against `d1e2b86b08fbf925d7249ee397598be51bfc0e08`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/47321489686).
