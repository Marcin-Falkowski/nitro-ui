# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f21a50f508b0246eab6417a00487751751f4809d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47514850761), run:

```sh
git worktree add --detach ../test-head f21a50f508b0246eab6417a00487751751f4809d
python3 experiment.py experiment.json ../test-head f21a50f508b0246eab6417a00487751751f4809d 70519a4711ac6c9e6ceae3335a945db5731f593f3e6fafa771d81b3453823655 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 70519a4711ac6c9e6ceae3335a945db5731f593f3e6fafa771d81b3453823655 base.json
```
