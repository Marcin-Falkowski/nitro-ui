# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f21a50f508b0246eab6417a00487751751f4809d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47514610562), run:

```sh
git worktree add --detach ../test-head f21a50f508b0246eab6417a00487751751f4809d
python3 experiment.py experiment.json ../test-head f21a50f508b0246eab6417a00487751751f4809d 29316da7447172bd27b801702eab6afabb58a2716cdc51325016e4b91f72c997 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 29316da7447172bd27b801702eab6afabb58a2716cdc51325016e4b91f72c997 base.json
```
