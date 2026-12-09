# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `40869ff862aaf54b1f02ffdcaf7ed9be47d0290d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48299492489), run:

```sh
git worktree add --detach ../test-head 40869ff862aaf54b1f02ffdcaf7ed9be47d0290d
python3 experiment.py experiment.json ../test-head 40869ff862aaf54b1f02ffdcaf7ed9be47d0290d db2738ba9d3cc4077d5ac834217270594e62a3f2b6de152eab0d2fa44bfbb198 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc db2738ba9d3cc4077d5ac834217270594e62a3f2b6de152eab0d2fa44bfbb198 base.json
```
