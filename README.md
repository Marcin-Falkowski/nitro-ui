# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `20968bd50fd8eabf4ca02ee62f0ca68d2780cd2d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47502218113), run:

```sh
git worktree add --detach ../test-head 20968bd50fd8eabf4ca02ee62f0ca68d2780cd2d
python3 experiment.py experiment.json ../test-head 20968bd50fd8eabf4ca02ee62f0ca68d2780cd2d 4774a98986e86c079a50ac2ef7c862f38f118679710db00a1a1924769eed0552 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 4774a98986e86c079a50ac2ef7c862f38f118679710db00a1a1924769eed0552 base.json
```
