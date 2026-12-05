# Reviewer-authored device check

The parent of this evidence commit is the tested head `2e469208b2d3044f13bd3740e55f36484a90fafa` from PR #1207. The comparison used `de71d9d594c8c738a8cbafd3b04de097314cf149`.

From this branch in an isolated test environment:

```sh
git worktree add --detach ../focus-example 2e469208b2d3044f13bd3740e55f36484a90fafa
cp App.tsx ../focus-example/apps/example/src/App.tsx
(cd ../focus-example && git submodule update --init --recursive && bun install --frozen-lockfile)
(cd ../focus-example/apps/example && bun run nitro-ui android --release --build-only)
```

For iOS, use `bun run nitro-ui ios --release --build-only`. Install the built app on a fresh device. Install Maestro 2.13.0. Export `UI_PLAN="$(cat scenario.json)"`, `PROFILE=authored` and `PLAN_ID=f0131e4ff48e2206dc343cd17a6308d765da6cb24897889228f1754ce25e96cb`. Set `RUNNER_TEMP` and `EVIDENCE_DIR` to working directories and run `python3 device.py PLATFORM DEVICE authored 2e469208b2d3044f13bd3740e55f36484a90fafa` with `android` or `ios` and the target device ID. To compare the base, repeat against `de71d9d594c8c738a8cbafd3b04de097314cf149`.

[Builds and device logs](https://github.com/margelo/nitro-ui/actions/runs/47510513036).
