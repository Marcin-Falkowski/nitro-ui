# Reviewer-authored device check

The parent of this evidence commit is the tested head `9d284ec7c739705a1cb2bd8ac4c60004b3bd4b8d` from PR #1302. The comparison used `9cdc2fc9d18c58bd9e5c0ac10a1e1179c43aad58`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example 9d284ec7c739705a1cb2bd8ac4c60004b3bd4b8d
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=9e5546d257b168ec926dc7ce683502cccd54416fc62cd87cdde54de4406166ff`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored 9d284ec7c739705a1cb2bd8ac4c60004b3bd4b8d` with `android` or `ios` and the target device ID. To compare the base, repeat against `9cdc2fc9d18c58bd9e5c0ac10a1e1179c43aad58`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/48295854194).
