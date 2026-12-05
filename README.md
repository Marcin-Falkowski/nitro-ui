# Reproduce the review experiment

The reviewer ran the same files and commands against base `a5fb9e199419b00b8c641f36bd09877cc622eeec` and head `b869da468db04cbedbc172cdbad84170757a9079`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47461096732), run:

```sh
git worktree add --detach ../test-head b869da468db04cbedbc172cdbad84170757a9079
python3 experiment.py experiment.json ../test-head b869da468db04cbedbc172cdbad84170757a9079 1308d49a2f4dcba22908c61d0c1480c90a2fcafd9dae8fa05845db873ec6c5ac head.json
git worktree add --detach ../test-base a5fb9e199419b00b8c641f36bd09877cc622eeec
python3 experiment.py experiment.json ../test-base a5fb9e199419b00b8c641f36bd09877cc622eeec 1308d49a2f4dcba22908c61d0c1480c90a2fcafd9dae8fa05845db873ec6c5ac base.json
```
