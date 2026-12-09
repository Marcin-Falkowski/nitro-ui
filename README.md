# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `af9eb397e2119ee1046d00f10e368d6644b1a0a2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48339584006), run:

```sh
git worktree add --detach ../test-head af9eb397e2119ee1046d00f10e368d6644b1a0a2
python3 experiment.py experiment.json ../test-head af9eb397e2119ee1046d00f10e368d6644b1a0a2 ea49578acaa5c2bfd5d5ca278fcb74c37fe1ae619ce4d4473cb36eda4baab09c head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc ea49578acaa5c2bfd5d5ca278fcb74c37fe1ae619ce4d4473cb36eda4baab09c base.json
```
