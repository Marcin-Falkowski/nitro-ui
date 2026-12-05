# Reproduce the review experiment

The reviewer ran the same files and commands against base `ca67df4e92fb32a0d4f2aad5155fc911eaeb6ad7` and head `1e8728d867517992ff95d9b5c15ea571bdaac04e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47380071304), run:

```sh
git worktree add --detach ../test-head 1e8728d867517992ff95d9b5c15ea571bdaac04e
python3 experiment.py experiment.json ../test-head 1e8728d867517992ff95d9b5c15ea571bdaac04e eb830f4d13e61b6114a6d3cd14548852a6963465d41c0a687bf396541f11c6df head.json
git worktree add --detach ../test-base ca67df4e92fb32a0d4f2aad5155fc911eaeb6ad7
python3 experiment.py experiment.json ../test-base ca67df4e92fb32a0d4f2aad5155fc911eaeb6ad7 eb830f4d13e61b6114a6d3cd14548852a6963465d41c0a687bf396541f11c6df base.json
```
