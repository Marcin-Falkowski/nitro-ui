# Reproduce the review experiment

The reviewer ran the same files and commands against base `3ca2d421c58eed6d979afb0e7ea30d0eca1ca7cc` and head `9925c88a6bc3498e56c9530e4421043646632187`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48302987017), run:

```sh
git worktree add --detach ../test-head 9925c88a6bc3498e56c9530e4421043646632187
python3 experiment.py experiment.json ../test-head 9925c88a6bc3498e56c9530e4421043646632187 220951140b19f4b4e115456194f77f03b0de981738cf22b1016687f79ce8b2e5 head.json
git worktree add --detach ../test-base 3ca2d421c58eed6d979afb0e7ea30d0eca1ca7cc
python3 experiment.py experiment.json ../test-base 3ca2d421c58eed6d979afb0e7ea30d0eca1ca7cc 220951140b19f4b4e115456194f77f03b0de981738cf22b1016687f79ce8b2e5 base.json
```
