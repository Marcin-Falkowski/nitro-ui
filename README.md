# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `ecee73ebdbd1a272697068ae311189ab5610d907`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385627103), run:

```sh
git worktree add --detach ../test-head ecee73ebdbd1a272697068ae311189ab5610d907
python3 experiment.py experiment.json ../test-head ecee73ebdbd1a272697068ae311189ab5610d907 464d8466f682703104827ad18e7096c8136f85584655fa9c41c761d70dd13607 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 464d8466f682703104827ad18e7096c8136f85584655fa9c41c761d70dd13607 base.json
```
