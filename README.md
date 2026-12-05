# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `dc25df4f3904f1045f7f72eab60a2a1fd91ab9b6`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47380022499), run:

```sh
git worktree add --detach ../test-head dc25df4f3904f1045f7f72eab60a2a1fd91ab9b6
python3 experiment.py experiment.json ../test-head dc25df4f3904f1045f7f72eab60a2a1fd91ab9b6 9b22432f62c7371c5f9d73603156d569bc345895330db601a1d414c6f304c13e head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 9b22432f62c7371c5f9d73603156d569bc345895330db601a1d414c6f304c13e base.json
```
