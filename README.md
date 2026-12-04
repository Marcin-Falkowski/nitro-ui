# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `e9a1823dcca0a6b93862b8f70e2794e97e38c8b6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47412401063), run:

```sh
git worktree add --detach ../test-head e9a1823dcca0a6b93862b8f70e2794e97e38c8b6
python3 experiment.py experiment.json ../test-head e9a1823dcca0a6b93862b8f70e2794e97e38c8b6 4ebc5a86bc1dbc85a2c36ca2691e3ada46271fbfe846dd9c26bc4e9f48ae3228 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 4ebc5a86bc1dbc85a2c36ca2691e3ada46271fbfe846dd9c26bc4e9f48ae3228 base.json
```
