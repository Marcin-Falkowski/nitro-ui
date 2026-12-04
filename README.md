# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `ac1738143bf9f8fc0ac063cd2c8956d8c0e98931`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47387891922), run:

```sh
git worktree add --detach ../test-head ac1738143bf9f8fc0ac063cd2c8956d8c0e98931
python3 experiment.py experiment.json ../test-head ac1738143bf9f8fc0ac063cd2c8956d8c0e98931 ea7c7428f6e806144a93989f50416a265ed2da0ec5ce39211e08758262125da9 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 ea7c7428f6e806144a93989f50416a265ed2da0ec5ce39211e08758262125da9 base.json
```
