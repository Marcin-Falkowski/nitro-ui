# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `79c7384d261b16e072bf1eae4efef25b7180cb81`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47600886670), run:

```sh
git worktree add --detach ../test-head 79c7384d261b16e072bf1eae4efef25b7180cb81
python3 experiment.py experiment.json ../test-head 79c7384d261b16e072bf1eae4efef25b7180cb81 853bb6a79f7026e9563d294cd23c92fa74de4b2df7464999d1e6ada98c1b748b head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 853bb6a79f7026e9563d294cd23c92fa74de4b2df7464999d1e6ada98c1b748b base.json
```
