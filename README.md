# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `dc0d4c8bd5312c9f041ace8f1d034c30a829b96e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48360347462), run:

```sh
git worktree add --detach ../test-head dc0d4c8bd5312c9f041ace8f1d034c30a829b96e
python3 experiment.py experiment.json ../test-head dc0d4c8bd5312c9f041ace8f1d034c30a829b96e e2c2661776e67f1b73b6940981fc44894ca70a23aa88d89619b0a24099fbd7f0 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 e2c2661776e67f1b73b6940981fc44894ca70a23aa88d89619b0a24099fbd7f0 base.json
```
