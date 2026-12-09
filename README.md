# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `f6ed71e7d1f34ca6765565bffa0e3f74772cca95`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48325029410), run:

```sh
git worktree add --detach ../test-head f6ed71e7d1f34ca6765565bffa0e3f74772cca95
python3 experiment.py experiment.json ../test-head f6ed71e7d1f34ca6765565bffa0e3f74772cca95 6fa85d25379aa6bb5bdc57286c13f633ee0286319736e36bb73cd4d25b2ea344 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 6fa85d25379aa6bb5bdc57286c13f633ee0286319736e36bb73cd4d25b2ea344 base.json
```
