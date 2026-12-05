# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `2e469208b2d3044f13bd3740e55f36484a90fafa`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47510222549), run:

```sh
git worktree add --detach ../test-head 2e469208b2d3044f13bd3740e55f36484a90fafa
python3 experiment.py experiment.json ../test-head 2e469208b2d3044f13bd3740e55f36484a90fafa 4c9c492159fd1e6ed52a7c45d6a2410c827c9fd2e6a8ac796bbe90f50bd3bb70 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 4c9c492159fd1e6ed52a7c45d6a2410c827c9fd2e6a8ac796bbe90f50bd3bb70 base.json
```
