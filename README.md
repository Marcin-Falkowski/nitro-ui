# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `2e469208b2d3044f13bd3740e55f36484a90fafa`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47507547340), run:

```sh
git worktree add --detach ../test-head 2e469208b2d3044f13bd3740e55f36484a90fafa
python3 experiment.py experiment.json ../test-head 2e469208b2d3044f13bd3740e55f36484a90fafa 24c47380a5e0c5459428fb1f7f85ed310b5eb8a4edb1e968662020ec7031b410 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 24c47380a5e0c5459428fb1f7f85ed310b5eb8a4edb1e968662020ec7031b410 base.json
```
