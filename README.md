# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `b6c0675a7389acc3855d1bc28669f2f3e04bd96f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48296200355), run:

```sh
git worktree add --detach ../test-head b6c0675a7389acc3855d1bc28669f2f3e04bd96f
python3 experiment.py experiment.json ../test-head b6c0675a7389acc3855d1bc28669f2f3e04bd96f c2b078c9615d329254b657d2c5ff52a36194e9177814e58798c0294bec9e2ff6 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc c2b078c9615d329254b657d2c5ff52a36194e9177814e58798c0294bec9e2ff6 base.json
```
