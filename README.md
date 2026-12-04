# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `ecee73ebdbd1a272697068ae311189ab5610d907`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47381184871), run:

```sh
git worktree add --detach ../test-head ecee73ebdbd1a272697068ae311189ab5610d907
python3 experiment.py experiment.json ../test-head ecee73ebdbd1a272697068ae311189ab5610d907 4c405cd0adb51006f8051ec6fe18e9491b10e16e6bd0f001527ad331447149b1 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 4c405cd0adb51006f8051ec6fe18e9491b10e16e6bd0f001527ad331447149b1 base.json
```
