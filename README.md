# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47782514874), run:

```sh
git worktree add --detach ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0
python3 experiment.py experiment.json ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0 a4f3129fb4c75b15776c3ff6e53b9700733eb3ec741d339fe62b77c2af86cff5 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a a4f3129fb4c75b15776c3ff6e53b9700733eb3ec741d339fe62b77c2af86cff5 base.json
```
