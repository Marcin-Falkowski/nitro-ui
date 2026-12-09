# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `d922fa79ed98f7e4b247b8da5d46c8112d044a99`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48321927197), run:

```sh
git worktree add --detach ../test-head d922fa79ed98f7e4b247b8da5d46c8112d044a99
python3 experiment.py experiment.json ../test-head d922fa79ed98f7e4b247b8da5d46c8112d044a99 e22a44cfa3078473bfff2dedf1b85371eccc8d3eeef8ce5149ac0a9a5cb26962 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc e22a44cfa3078473bfff2dedf1b85371eccc8d3eeef8ce5149ac0a9a5cb26962 base.json
```
