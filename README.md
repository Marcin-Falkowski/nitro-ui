# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `2e469208b2d3044f13bd3740e55f36484a90fafa`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47510042484), run:

```sh
git worktree add --detach ../test-head 2e469208b2d3044f13bd3740e55f36484a90fafa
python3 experiment.py experiment.json ../test-head 2e469208b2d3044f13bd3740e55f36484a90fafa 84649479ca85679c11fd15c75987ebd58fee5fda6538688b7609882407631176 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 84649479ca85679c11fd15c75987ebd58fee5fda6538688b7609882407631176 base.json
```
