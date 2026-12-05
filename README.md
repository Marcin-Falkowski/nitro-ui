# Reproduce the review experiment

The reviewer ran the same files and commands against base `de71d9d594c8c738a8cbafd3b04de097314cf149` and head `a9a35b6e9c3f434b47e0cde4b7649021956d6e51`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47502456951), run:

```sh
git worktree add --detach ../test-head a9a35b6e9c3f434b47e0cde4b7649021956d6e51
python3 experiment.py experiment.json ../test-head a9a35b6e9c3f434b47e0cde4b7649021956d6e51 9227fbce6132f5e539257f00b158685b9008972525e8cc8d7f7287431b63d1a3 head.json
git worktree add --detach ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149
python3 experiment.py experiment.json ../test-base de71d9d594c8c738a8cbafd3b04de097314cf149 9227fbce6132f5e539257f00b158685b9008972525e8cc8d7f7287431b63d1a3 base.json
```
