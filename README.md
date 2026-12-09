# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `e8374622a508a1d495c656938958fb3cc96d09d1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48330520686), run:

```sh
git worktree add --detach ../test-head e8374622a508a1d495c656938958fb3cc96d09d1
python3 experiment.py experiment.json ../test-head e8374622a508a1d495c656938958fb3cc96d09d1 bb4e68819b3a486b5548d799c31541c584aba554702e8f4fa3ca3e4988d85e6e head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc bb4e68819b3a486b5548d799c31541c584aba554702e8f4fa3ca3e4988d85e6e base.json
```
