# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `c683250b1657c13bb1cabfa2766fa58dc34ac38a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48323288509), run:

```sh
git worktree add --detach ../test-head c683250b1657c13bb1cabfa2766fa58dc34ac38a
python3 experiment.py experiment.json ../test-head c683250b1657c13bb1cabfa2766fa58dc34ac38a 700cd5d472e5db23e7299e1eefb13b3cf79cac315f64cb1abe12f2f7cfdcafa4 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 700cd5d472e5db23e7299e1eefb13b3cf79cac315f64cb1abe12f2f7cfdcafa4 base.json
```
