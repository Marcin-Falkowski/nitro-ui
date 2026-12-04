# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `cf0ba13cbbca7fd99f36bd60569ae80d8b458eff`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47399669533), run:

```sh
git worktree add --detach ../test-head cf0ba13cbbca7fd99f36bd60569ae80d8b458eff
python3 experiment.py experiment.json ../test-head cf0ba13cbbca7fd99f36bd60569ae80d8b458eff dfb30ce3f4a8fbc0279aa48a5e1d61661a27e9825102a349177ddd98af9e78ae head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 dfb30ce3f4a8fbc0279aa48a5e1d61661a27e9825102a349177ddd98af9e78ae base.json
```
