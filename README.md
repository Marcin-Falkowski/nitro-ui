# Reproduce the review experiment

The reviewer ran the same files and commands against base `3ca2d421c58eed6d979afb0e7ea30d0eca1ca7cc` and head `9925c88a6bc3498e56c9530e4421043646632187`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48302073942), run:

```sh
git worktree add --detach ../test-head 9925c88a6bc3498e56c9530e4421043646632187
python3 experiment.py experiment.json ../test-head 9925c88a6bc3498e56c9530e4421043646632187 7b0e6964a762e3bba79504d303faf56bcce5119a8c8535154847dd7b59561b72 head.json
git worktree add --detach ../test-base 3ca2d421c58eed6d979afb0e7ea30d0eca1ca7cc
python3 experiment.py experiment.json ../test-base 3ca2d421c58eed6d979afb0e7ea30d0eca1ca7cc 7b0e6964a762e3bba79504d303faf56bcce5119a8c8535154847dd7b59561b72 base.json
```
