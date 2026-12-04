# Reproduce the review experiment

The reviewer ran the same files and commands against base `0317f9108804e85e263d2ee2db491dc226bc8b44` and head `1936c8acd5724b5ff10feb67c1f6580cd8bb0299`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47398282795), run:

```sh
git worktree add --detach ../test-head 1936c8acd5724b5ff10feb67c1f6580cd8bb0299
python3 experiment.py experiment.json ../test-head 1936c8acd5724b5ff10feb67c1f6580cd8bb0299 8f6a1b95bd34c35c88812ffd017d935c044d9d9d8b83b68c9574750eddf6e6da head.json
git worktree add --detach ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44
python3 experiment.py experiment.json ../test-base 0317f9108804e85e263d2ee2db491dc226bc8b44 8f6a1b95bd34c35c88812ffd017d935c044d9d9d8b83b68c9574750eddf6e6da base.json
```
