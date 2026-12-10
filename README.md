# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `ba5fec07172d2216f8777e1cc2e66cfe3a479877`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48475057466), run:

```sh
git worktree add --detach ../test-head ba5fec07172d2216f8777e1cc2e66cfe3a479877
python3 experiment.py experiment.json ../test-head ba5fec07172d2216f8777e1cc2e66cfe3a479877 fe7c268dc521ef3700feff39757416040344a41aa7c8f8196a1beeba89f9c5a6 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 fe7c268dc521ef3700feff39757416040344a41aa7c8f8196a1beeba89f9c5a6 base.json
```
