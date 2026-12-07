# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47787392263), run:

```sh
git worktree add --detach ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0
python3 experiment.py experiment.json ../test-head cbd1f5c42eaf5c78daeb95b7a2a4330c5978ffe0 6fa3f023dec4aa99fc740ab83c318d5d225843afe8893965f2a6916db4d1f403 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 6fa3f023dec4aa99fc740ab83c318d5d225843afe8893965f2a6916db4d1f403 base.json
```
