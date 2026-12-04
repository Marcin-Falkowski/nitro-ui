# Reproduce the review experiment

The reviewer ran the same files and commands against base `1710fd693ab8653c58f5cb33ede8857d1cf0ba4e` and head `30864cbed61907d1bf903b114c2172dee858382f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47379960829), run:

```sh
git worktree add --detach ../test-head 30864cbed61907d1bf903b114c2172dee858382f
python3 experiment.py experiment.json ../test-head 30864cbed61907d1bf903b114c2172dee858382f e8f7668706b82bdd1fa7f4911439905c3913704f9cf08ddd1b97fcf10c657ff9 head.json
git worktree add --detach ../test-base 1710fd693ab8653c58f5cb33ede8857d1cf0ba4e
python3 experiment.py experiment.json ../test-base 1710fd693ab8653c58f5cb33ede8857d1cf0ba4e e8f7668706b82bdd1fa7f4911439905c3913704f9cf08ddd1b97fcf10c657ff9 base.json
```
