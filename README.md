# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f6b412226825239415706d8fd80d4b0570031d68`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47502442597), run:

```sh
git worktree add --detach ../test-head f6b412226825239415706d8fd80d4b0570031d68
python3 experiment.py experiment.json ../test-head f6b412226825239415706d8fd80d4b0570031d68 8889f52e2ce247ab2dec6f31ee5d7120e19ae075186bb532c28592c1f9cf605c head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 8889f52e2ce247ab2dec6f31ee5d7120e19ae075186bb532c28592c1f9cf605c base.json
```
