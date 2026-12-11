# Reviewer-authored device check

The parent of this evidence commit is the tested head `a68156e2495593ee020e6ba6eed0e036751240e5` from PR #1257. The comparison used `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example a68156e2495593ee020e6ba6eed0e036751240e5
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=10c126f6d3a5c90457db3e7c4b877c0f63ca806b2fe552a9e43d598243672dac`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored a68156e2495593ee020e6ba6eed0e036751240e5` with `android` or `ios` and the target device ID. To compare the base, repeat against `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/48335221140).
