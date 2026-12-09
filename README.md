# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `d86e5ebed1eef71c241b4c5a9a1321e7fb8ed64e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48356611800), run:

```sh
git worktree add --detach ../test-head d86e5ebed1eef71c241b4c5a9a1321e7fb8ed64e
python3 experiment.py experiment.json ../test-head d86e5ebed1eef71c241b4c5a9a1321e7fb8ed64e 1de59ddc5c4ef93f11ca12d21cdd1e9a487f568216e9954ef71aae67cacf59ef head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 1de59ddc5c4ef93f11ca12d21cdd1e9a487f568216e9954ef71aae67cacf59ef base.json
```
