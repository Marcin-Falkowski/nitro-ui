# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `ecee73ebdbd1a272697068ae311189ab5610d907`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47387341876), run:

```sh
git worktree add --detach ../test-head ecee73ebdbd1a272697068ae311189ab5610d907
python3 experiment.py experiment.json ../test-head ecee73ebdbd1a272697068ae311189ab5610d907 c32c906443ec3365340d71f2023abc1fd002aa6e4307be2fa0a8df699243c54f head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 c32c906443ec3365340d71f2023abc1fd002aa6e4307be2fa0a8df699243c54f base.json
```
