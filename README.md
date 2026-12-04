# Reproduce the review experiment

The reviewer ran the same files and commands against base `fe257bdc7fed923712b4157a579cba55a3b11cab` and head `d358f3e9138520ac277bcbb9ae2d23fa15df2391`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385805165), run:

```sh
git worktree add --detach ../test-head d358f3e9138520ac277bcbb9ae2d23fa15df2391
python3 experiment.py experiment.json ../test-head d358f3e9138520ac277bcbb9ae2d23fa15df2391 4569f48d21c0478fd024c155dd9736cd6fdc18cfee538c95147703bae06f1efd head.json
git worktree add --detach ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab
python3 experiment.py experiment.json ../test-base fe257bdc7fed923712b4157a579cba55a3b11cab 4569f48d21c0478fd024c155dd9736cd6fdc18cfee538c95147703bae06f1efd base.json
```
