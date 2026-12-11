# Reproduce the review experiment

The reviewer ran the same files and commands against base `d829200f0b85a82ee53e704512ab7a8c336e6f72` and head `1a482e79a6a8d1a7b650a408cb1568b34cce6613`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48643154319), run:

```sh
git worktree add --detach ../test-head 1a482e79a6a8d1a7b650a408cb1568b34cce6613
python3 experiment.py experiment.json ../test-head 1a482e79a6a8d1a7b650a408cb1568b34cce6613 9abb80ffa3b493ccf3ca1f90a018bf9b9f6364b34efbc980d9593a9ae7808ecf head.json
git worktree add --detach ../test-base d829200f0b85a82ee53e704512ab7a8c336e6f72
python3 experiment.py experiment.json ../test-base d829200f0b85a82ee53e704512ab7a8c336e6f72 9abb80ffa3b493ccf3ca1f90a018bf9b9f6364b34efbc980d9593a9ae7808ecf base.json
```
