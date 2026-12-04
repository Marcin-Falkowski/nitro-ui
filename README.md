# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `1936c8acd5724b5ff10feb67c1f6580cd8bb0299`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47383627808), run:

```sh
git worktree add --detach ../test-head 1936c8acd5724b5ff10feb67c1f6580cd8bb0299
python3 experiment.py experiment.json ../test-head 1936c8acd5724b5ff10feb67c1f6580cd8bb0299 380c13a98744ce12123d07015ae5be0c69c3dac0758ae71708d4859137d00504 head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 380c13a98744ce12123d07015ae5be0c69c3dac0758ae71708d4859137d00504 base.json
```
