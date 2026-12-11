# Reviewer-authored device check

The parent of this evidence commit is the tested head `e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7` from PR #974. The comparison used `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=c7d18b36f6a595f7ba6172834f48e7615555034bd686cbe42d1c57595c25cd14`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7` with `android` or `ios` and the target device ID. To compare the base, repeat against `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/48305216826).
