# Reproduce the review experiment

The reviewer ran the same files and commands against base `fe257bdc7fed923712b4157a579cba55a3b11cab` and head `d358f3e9138520ac277bcbb9ae2d23fa15df2391`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47387583225), run:

```sh
git worktree add --detach ../test-head d358f3e9138520ac277bcbb9ae2d23fa15df2391
python3 experiment.py experiment.json ../test-head d358f3e9138520ac277bcbb9ae2d23fa15df2391 d7c614ec8ea7323a287581ef59909dc1f580d34f97c445220bf91c80773c51ea head.json
git worktree add --detach ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab
python3 experiment.py experiment.json ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab d7c614ec8ea7323a287581ef59909dc1f580d34f97c445220bf91c80773c51ea base.json
```
