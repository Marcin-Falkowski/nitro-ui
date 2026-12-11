# Reviewer-authored device check

The parent of this evidence commit is the tested head `82981ea36abcffec935f3a3f6dbd0c807ec09299` from PR #1064. The comparison used `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example 82981ea36abcffec935f3a3f6dbd0c807ec09299
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=f50f94862e072a0d171a47d4629717ff91a67fcfa1b070c637b1185815b6a9e9`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored 82981ea36abcffec935f3a3f6dbd0c807ec09299` with `android` or `ios` and the target device ID. To compare the base, repeat against `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/48645349922).
