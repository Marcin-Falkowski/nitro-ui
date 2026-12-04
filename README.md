# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `91b6d076795761251f25fdee83e4479e67f9ebec`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47381822519), run:

```sh
git worktree add --detach ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec
python3 experiment.py experiment.json ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec ecc0a0a9ea934f3765ec0d7a9cc328bfde12fa3baa04b96f52c9dbe306c47b9d head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 ecc0a0a9ea934f3765ec0d7a9cc328bfde12fa3baa04b96f52c9dbe306c47b9d base.json
```
