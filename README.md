# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `af9eb397e2119ee1046d00f10e368d6644b1a0a2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48324475262), run:

```sh
git worktree add --detach ../test-head af9eb397e2119ee1046d00f10e368d6644b1a0a2
python3 experiment.py experiment.json ../test-head af9eb397e2119ee1046d00f10e368d6644b1a0a2 027cc5e8ba0024bc19749a6005c6d6ab0a093697e05b1e28d3c18319350c6b20 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 027cc5e8ba0024bc19749a6005c6d6ab0a093697e05b1e28d3c18319350c6b20 base.json
```
