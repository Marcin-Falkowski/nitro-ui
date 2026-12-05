# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f21a50f508b0246eab6417a00487751751f4809d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47515412614), run:

```sh
git worktree add --detach ../test-head f21a50f508b0246eab6417a00487751751f4809d
python3 experiment.py experiment.json ../test-head f21a50f508b0246eab6417a00487751751f4809d d179c44f3f2557dba4f46f3f9e22467305006581caeb5f1d6c765c1f67cf07cc head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 d179c44f3f2557dba4f46f3f9e22467305006581caeb5f1d6c765c1f67cf07cc base.json
```
