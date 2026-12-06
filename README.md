# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `79c7384d261b16e072bf1eae4efef25b7180cb81`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47601437126), run:

```sh
git worktree add --detach ../test-head 79c7384d261b16e072bf1eae4efef25b7180cb81
python3 experiment.py experiment.json ../test-head 79c7384d261b16e072bf1eae4efef25b7180cb81 db9f4f98cc32f15cf5a473ddd79004a2691915389c43768f520916a8a7b777f7 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 db9f4f98cc32f15cf5a473ddd79004a2691915389c43768f520916a8a7b777f7 base.json
```
