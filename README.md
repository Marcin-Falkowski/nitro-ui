# Reproduce the review experiment

The reviewer ran the same files and commands against base `a5fb9e199419b00b8c641f36bd09877cc622eeec` and head `b869da468db04cbedbc172cdbad84170757a9079`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47459960646), run:

```sh
git worktree add --detach ../test-head b869da468db04cbedbc172cdbad84170757a9079
python3 experiment.py experiment.json ../test-head b869da468db04cbedbc172cdbad84170757a9079 c71660cf6e472fcb05949f56452922155f244c47e3c0f30c12b655eec8e8c177 head.json
git worktree add --detach ../test-base a5fb9e199419b00b8c641f36bd09877cc622eeec
python3 experiment.py experiment.json ../test-base a5fb9e199419b00b8c641f36bd09877cc622eeec c71660cf6e472fcb05949f56452922155f244c47e3c0f30c12b655eec8e8c177 base.json
```
