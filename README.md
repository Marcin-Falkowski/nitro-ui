# Reproduce the review experiment

The reviewer ran the same files and commands against base `a3ca21e5c76a35706dea724dcb9dd45a700de65e` and head `9ee90305111fd19fc033213c4db8673aa6ab2f19`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48349063852), run:

```sh
git worktree add --detach ../test-head 9ee90305111fd19fc033213c4db8673aa6ab2f19
python3 experiment.py experiment.json ../test-head 9ee90305111fd19fc033213c4db8673aa6ab2f19 985841534586a2f249f6cc9389c3370d787d042e539134d9e58f2a5ba168bf66 head.json
git worktree add --detach ../test-base a3ca21e5c76a35706dea724dcb9dd45a700de65e
python3 experiment.py experiment.json ../test-base a3ca21e5c76a35706dea724dcb9dd45a700de65e 985841534586a2f249f6cc9389c3370d787d042e539134d9e58f2a5ba168bf66 base.json
```
