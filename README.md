# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `090a5f9f22c8ea69ea2ea356eb6e290b18c6c460`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48307847172), run:

```sh
git worktree add --detach ../test-head 090a5f9f22c8ea69ea2ea356eb6e290b18c6c460
python3 experiment.py experiment.json ../test-head 090a5f9f22c8ea69ea2ea356eb6e290b18c6c460 e30fc86d11e9a3e01f0f338ca6def791adc6761a02f4217c9ea337584f00d768 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc e30fc86d11e9a3e01f0f338ca6def791adc6761a02f4217c9ea337584f00d768 base.json
```
