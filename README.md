# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `886657ea029c22725d39bc0f48c0da6fd6d8ee37`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47509133906), run:

```sh
git worktree add --detach ../test-head 886657ea029c22725d39bc0f48c0da6fd6d8ee37
python3 experiment.py experiment.json ../test-head 886657ea029c22725d39bc0f48c0da6fd6d8ee37 7a3cbdea5927c8b11f2698e901dd1df7f0388387c9e686cf6a42dc33735491f1 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 7a3cbdea5927c8b11f2698e901dd1df7f0388387c9e686cf6a42dc33735491f1 base.json
```
