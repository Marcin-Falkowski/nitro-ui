# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `f014c3a814e11740cc675fb4b7c19170aca83b11`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48319168387), run:

```sh
git worktree add --detach ../test-head f014c3a814e11740cc675fb4b7c19170aca83b11
python3 experiment.py experiment.json ../test-head f014c3a814e11740cc675fb4b7c19170aca83b11 046cd6cc74ab22e9667f0e9e4f49a848b47c0fc90dd95c03553b5a324241feb8 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 046cd6cc74ab22e9667f0e9e4f49a848b47c0fc90dd95c03553b5a324241feb8 base.json
```
