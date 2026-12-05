# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `701e58ac00b82e9d0fa7f0eb60510b4ae035e277`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47507716314), run:

```sh
git worktree add --detach ../test-head 701e58ac00b82e9d0fa7f0eb60510b4ae035e277
python3 experiment.py experiment.json ../test-head 701e58ac00b82e9d0fa7f0eb60510b4ae035e277 d2837764ab248bf892dcbe6352f006a0389fc06e269ed69f0807b8a827117ded head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 d2837764ab248bf892dcbe6352f006a0389fc06e269ed69f0807b8a827117ded base.json
```
