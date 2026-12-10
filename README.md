# Reviewer-authored device check

The parent of this evidence commit is the tested head `53e3fdf19582acbf4d8b071684b024aad5edd188` from PR #1301. The comparison used `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example 53e3fdf19582acbf4d8b071684b024aad5edd188
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=f27b36c329436ab9b6a3736294b1cb09a119d0d6d25d18864bb9e698508f043a`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored 53e3fdf19582acbf4d8b071684b024aad5edd188` with `android` or `ios` and the target device ID. To compare the base, repeat against `0742c8cda0de246e90c1fc683d85192cf1dcfefc`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/48295824279).
