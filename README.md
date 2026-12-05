# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `0c4f72eadac64f791213ffffe399cda49888957f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506629904), run:

```sh
git worktree add --detach ../test-head 0c4f72eadac64f791213ffffe399cda49888957f
python3 experiment.py experiment.json ../test-head 0c4f72eadac64f791213ffffe399cda49888957f a09ee03d6d9ffdb1753f72d77f7102212e94b747f61a8750e833c74a58c6d821 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 a09ee03d6d9ffdb1753f72d77f7102212e94b747f61a8750e833c74a58c6d821 base.json
```
