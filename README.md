# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48300007936), run:

```sh
git worktree add --detach ../test-head fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd
python3 experiment.py experiment.json ../test-head fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd f12047b7a9eecc6d3962b8dec847a89265cdf8c62e8deb82099aa8545a7f09d6 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc f12047b7a9eecc6d3962b8dec847a89265cdf8c62e8deb82099aa8545a7f09d6 base.json
```
