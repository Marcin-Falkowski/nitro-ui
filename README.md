# Reviewer-authored device check

The parent of this evidence commit is the tested head `930249906ea7cf9d39833812729957c4ff4b2994` from PR #1320. The comparison used `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example 930249906ea7cf9d39833812729957c4ff4b2994
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=10e726b501882d5d5ae905aa2d293ae6942912ed35700c8cf8c22f74c94ce4e5`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored 930249906ea7cf9d39833812729957c4ff4b2994` with `android` or `ios` and the target device ID. To compare the base, repeat against `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/48304810780).
