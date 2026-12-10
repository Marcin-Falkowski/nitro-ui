# Reproduce the review experiment

The reviewer ran the same files and commands against base `7ca56fe3e984136a40150438e63b14e21cbfe5b7` and head `9608bf63867fe539694d56ff20543e4989351f60`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48458337001), run:

```sh
git worktree add --detach ../test-head 9608bf63867fe539694d56ff20543e4989351f60
python3 experiment.py experiment.json ../test-head 9608bf63867fe539694d56ff20543e4989351f60 404f1e493514a1fe4fc11581d4f346209e29571e8d8c68b276af00cf5294538b head.json
git worktree add --detach ../test-base 7ca56fe3e984136a40150438e63b14e21cbfe5b7
python3 experiment.py experiment.json ../test-base 7ca56fe3e984136a40150438e63b14e21cbfe5b7 404f1e493514a1fe4fc11581d4f346209e29571e8d8c68b276af00cf5294538b base.json
```
