# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f21a50f508b0246eab6417a00487751751f4809d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47515212885), run:

```sh
git worktree add --detach ../test-head f21a50f508b0246eab6417a00487751751f4809d
python3 experiment.py experiment.json ../test-head f21a50f508b0246eab6417a00487751751f4809d 3dbc9890c834eb686eab96508b02647bfdcd5c7949ee8afa166f1462e9825cfd head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 3dbc9890c834eb686eab96508b02647bfdcd5c7949ee8afa166f1462e9825cfd base.json
```
