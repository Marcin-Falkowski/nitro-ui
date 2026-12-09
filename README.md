# Reproduce the review experiment

The reviewer ran the same files and commands against base `ad43f5f14fa3f0adb1d7367c777c91fdd778ddd3` and head `a2cd1462b6f71e589fdb149415888312c857fd11`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48422183720), run:

```sh
git worktree add --detach ../test-head a2cd1462b6f71e589fdb149415888312c857fd11
python3 experiment.py experiment.json ../test-head a2cd1462b6f71e589fdb149415888312c857fd11 b34bb0a202184130ec83505ffedf9c0fce5dc24faabb529969fda375eb7033be head.json
git worktree add --detach ../test-base ad43f5f14fa3f0adb1d7367c777c91fdd778ddd3
python3 experiment.py experiment.json ../test-base ad43f5f14fa3f0adb1d7367c777c91fdd778ddd3 b34bb0a202184130ec83505ffedf9c0fce5dc24faabb529969fda375eb7033be base.json
```
