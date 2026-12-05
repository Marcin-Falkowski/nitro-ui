# Reproduce the review experiment

The reviewer ran the same files and commands against base `f8e201669f17fab669517702bc358b95ba31ed91` and head `565a4463dab780dffb97e3753e220f49e2bf495c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47514710625), run:

```sh
git worktree add --detach ../test-head 565a4463dab780dffb97e3753e220f49e2bf495c
python3 experiment.py experiment.json ../test-head 565a4463dab780dffb97e3753e220f49e2bf495c 4c840e65a43fe1d8c03a27b496778770560d2d934601f4827b70911e582e567c head.json
git worktree add --detach ../test-base f8e201669f17fab669517702bc358b95ba31ed91
python3 experiment.py experiment.json ../test-base f8e201669f17fab669517702bc358b95ba31ed91 4c840e65a43fe1d8c03a27b496778770560d2d934601f4827b70911e582e567c base.json
```
