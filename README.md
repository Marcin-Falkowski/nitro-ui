# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `d86e5ebed1eef71c241b4c5a9a1321e7fb8ed64e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48341964441), run:

```sh
git worktree add --detach ../test-head d86e5ebed1eef71c241b4c5a9a1321e7fb8ed64e
python3 experiment.py experiment.json ../test-head d86e5ebed1eef71c241b4c5a9a1321e7fb8ed64e fcf8364667edea2348c2c40bc141f0c70ab895da346c2329472658bce8694945 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 fcf8364667edea2348c2c40bc141f0c70ab895da346c2329472658bce8694945 base.json
```
