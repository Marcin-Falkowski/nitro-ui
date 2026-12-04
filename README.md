# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `e9a1823dcca0a6b93862b8f70e2794e97e38c8b6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47415624812), run:

```sh
git worktree add --detach ../test-head e9a1823dcca0a6b93862b8f70e2794e97e38c8b6
python3 experiment.py experiment.json ../test-head e9a1823dcca0a6b93862b8f70e2794e97e38c8b6 824fc4bfdc1de71635b90e70155f2d88579d9781e2eb73b375e9bd9295c20d74 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 824fc4bfdc1de71635b90e70155f2d88579d9781e2eb73b375e9bd9295c20d74 base.json
```
