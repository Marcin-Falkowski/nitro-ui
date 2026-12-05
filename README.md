# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `f21a50f508b0246eab6417a00487751751f4809d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47515041929), run:

```sh
git worktree add --detach ../test-head f21a50f508b0246eab6417a00487751751f4809d
python3 experiment.py experiment.json ../test-head f21a50f508b0246eab6417a00487751751f4809d eb93c1652ca563110385091dfd2abd286a0bddce67687a364f04b0e8d970db81 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 eb93c1652ca563110385091dfd2abd286a0bddce67687a364f04b0e8d970db81 base.json
```
