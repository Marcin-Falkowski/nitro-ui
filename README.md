# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `204c0e2adf2b8d37ac4e70743f3c596645e4ccd4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47401709788), run:

```sh
git worktree add --detach ../test-head 204c0e2adf2b8d37ac4e70743f3c596645e4ccd4
python3 experiment.py experiment.json ../test-head 204c0e2adf2b8d37ac4e70743f3c596645e4ccd4 9668d234a90322a415ba7646689b115b70d1c7df75eb6891fa0baddabc39f59d head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 9668d234a90322a415ba7646689b115b70d1c7df75eb6891fa0baddabc39f59d base.json
```
