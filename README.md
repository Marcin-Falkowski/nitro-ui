# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `91b6d076795761251f25fdee83e4479e67f9ebec`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47399607342), run:

```sh
git worktree add --detach ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec
python3 experiment.py experiment.json ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec 8ebd2966fb95868529a77bfacad0b1f1504c813c01c1c66401f5df72e5ae036a head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 8ebd2966fb95868529a77bfacad0b1f1504c813c01c1c66401f5df72e5ae036a base.json
```
