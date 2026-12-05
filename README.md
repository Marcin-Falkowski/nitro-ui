# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `4f1eab3a856edbaf8354b451a6c436b63ce0c774`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47460026937), run:

```sh
git worktree add --detach ../test-head 4f1eab3a856edbaf8354b451a6c436b63ce0c774
python3 experiment.py experiment.json ../test-head 4f1eab3a856edbaf8354b451a6c436b63ce0c774 fd0a61b0d26e5cf486b234bde09e3fafa58edb7505e79c6fa6b32879e173cd71 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 fd0a61b0d26e5cf486b234bde09e3fafa58edb7505e79c6fa6b32879e173cd71 base.json
```
