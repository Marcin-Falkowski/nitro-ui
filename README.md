# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `79c7384d261b16e072bf1eae4efef25b7180cb81`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47601778491), run:

```sh
git worktree add --detach ../test-head 79c7384d261b16e072bf1eae4efef25b7180cb81
python3 experiment.py experiment.json ../test-head 79c7384d261b16e072bf1eae4efef25b7180cb81 f64f0b9a84f43f5d35d9aca9aa977080e91c6d255e3940e763aa21b9620cdb18 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 f64f0b9a84f43f5d35d9aca9aa977080e91c6d255e3940e763aa21b9620cdb18 base.json
```
