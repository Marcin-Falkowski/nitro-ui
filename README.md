# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `260841f0e22549669125166bcc693ed57b5b78f6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47380152999), run:

```sh
git worktree add --detach ../test-head 260841f0e22549669125166bcc693ed57b5b78f6
python3 experiment.py experiment.json ../test-head 260841f0e22549669125166bcc693ed57b5b78f6 bc51e099b22fc0520232b56f3143db4a38f173ff190c5e96acc277059f6e1325 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 bc51e099b22fc0520232b56f3143db4a38f173ff190c5e96acc277059f6e1325 base.json
```
