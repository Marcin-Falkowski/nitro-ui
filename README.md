# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `91b6d076795761251f25fdee83e4479e67f9ebec`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47401506379), run:

```sh
git worktree add --detach ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec
python3 experiment.py experiment.json ../test-head 91b6d076795761251f25fdee83e4479e67f9ebec 357a37485580ba35fc6a008efe80de10157b174e38c8093a20db655e94712152 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 357a37485580ba35fc6a008efe80de10157b174e38c8093a20db655e94712152 base.json
```
