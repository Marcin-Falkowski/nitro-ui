# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48300749875), run:

```sh
git worktree add --detach ../test-head fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd
python3 experiment.py experiment.json ../test-head fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd 2b0df4cbd63f50bcfef2d072622002fa7a5609f14cb4ec51b73cb7079bcbe6de head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 2b0df4cbd63f50bcfef2d072622002fa7a5609f14cb4ec51b73cb7079bcbe6de base.json
```
