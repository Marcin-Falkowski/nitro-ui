# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `ac1738143bf9f8fc0ac063cd2c8956d8c0e98931`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47386144047), run:

```sh
git worktree add --detach ../test-head ac1738143bf9f8fc0ac063cd2c8956d8c0e98931
python3 experiment.py experiment.json ../test-head ac1738143bf9f8fc0ac063cd2c8956d8c0e98931 bc2f2c1fb448a9fd83704bafde75df7b47ca473baa7ef68c472d59a4ffc344d5 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 bc2f2c1fb448a9fd83704bafde75df7b47ca473baa7ef68c472d59a4ffc344d5 base.json
```
