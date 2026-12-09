# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `b6c0675a7389acc3855d1bc28669f2f3e04bd96f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48297723300), run:

```sh
git worktree add --detach ../test-head b6c0675a7389acc3855d1bc28669f2f3e04bd96f
python3 experiment.py experiment.json ../test-head b6c0675a7389acc3855d1bc28669f2f3e04bd96f 34f01f69d64349036506b5c3ba8201bd7e8d0c84e0949a70c6f0cc8687dc2fd3 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 34f01f69d64349036506b5c3ba8201bd7e8d0c84e0949a70c6f0cc8687dc2fd3 base.json
```
