# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `e9a1823dcca0a6b93862b8f70e2794e97e38c8b6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47407335279), run:

```sh
git worktree add --detach ../test-head e9a1823dcca0a6b93862b8f70e2794e97e38c8b6
python3 experiment.py experiment.json ../test-head e9a1823dcca0a6b93862b8f70e2794e97e38c8b6 32e789a187b8292ac1e04c8b1c3ff79e9ac041545a894a50daa5914038b6040a head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 32e789a187b8292ac1e04c8b1c3ff79e9ac041545a894a50daa5914038b6040a base.json
```
