# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `91b6d076795761251f25fdee83e4479e67f9ebec`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385728240), run:

```sh
git worktree add --detach ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec
python3 experiment.py experiment.json ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec d196fd04abb838cd89a4afbb4580d9684f5cec4d98d746f0bac4763c78b7a617 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 d196fd04abb838cd89a4afbb4580d9684f5cec4d98d746f0bac4763c78b7a617 base.json
```
