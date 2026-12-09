# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `d37cfa6e1cf3961daaab0c0d8cb32176f656e2f0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48296233131), run:

```sh
git worktree add --detach ../test-head d37cfa6e1cf3961daaab0c0d8cb32176f656e2f0
python3 experiment.py experiment.json ../test-head d37cfa6e1cf3961daaab0c0d8cb32176f656e2f0 930e4a9aa1cd131bff4a9bd2fd789807aebc6fdfcb8415187f310d07ecb5bbb6 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 930e4a9aa1cd131bff4a9bd2fd789807aebc6fdfcb8415187f310d07ecb5bbb6 base.json
```
