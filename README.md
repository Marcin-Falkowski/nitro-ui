# Reproduce the review experiment

The reviewer ran the same files and commands against base `a5fb9e199419b00b8c641f36bd09877cc622eeec` and head `b869da468db04cbedbc172cdbad84170757a9079`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47460421234), run:

```sh
git worktree add --detach ../test-head b869da468db04cbedbc172cdbad84170757a9079
python3 experiment.py experiment.json ../test-head b869da468db04cbedbc172cdbad84170757a9079 c0dcef68d13bba39032d96764df48c50693c821068cd1c9f077e95d351c1fed8 head.json
git worktree add --detach ../test-base a5fb9e199419b00b8c641f36bd09877cc622eeec
python3 experiment.py experiment.json ../test-base a5fb9e199419b00b8c641f36bd09877cc622eeec c0dcef68d13bba39032d96764df48c50693c821068cd1c9f077e95d351c1fed8 base.json
```
