# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `ac1738143bf9f8fc0ac063cd2c8956d8c0e98931`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47380230209), run:

```sh
git worktree add --detach ../test-head ac1738143bf9f8fc0ac063cd2c8956d8c0e98931
python3 experiment.py experiment.json ../test-head ac1738143bf9f8fc0ac063cd2c8956d8c0e98931 b34d80ffb03e5ba0129c9e1e878e64c367479aba6a1e7d62340dce13c226b25d head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 b34d80ffb03e5ba0129c9e1e878e64c367479aba6a1e7d62340dce13c226b25d base.json
```
