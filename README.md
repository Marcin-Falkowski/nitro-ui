# Text input device check

The parent of this evidence commit is the tested head `2a6f37e882d20edbdcdc6588ea124408bb47b51e` from PR #1077. The comparison used `b5e62a9c6ab9c0852dc13c4e57ef0224821a4874`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example 2a6f37e882d20edbdcdc6588ea124408bb47b51e
cp FocusProbe.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE focus 2a6f37e882d20edbdcdc6588ea124408bb47b51e` with `android` or `ios` and the target device ID. To compare the base, repeat against `b5e62a9c6ab9c0852dc13c4e57ef0224821a4874`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/47226466303).
