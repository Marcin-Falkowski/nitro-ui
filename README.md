# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `cf0ba13cbbca7fd99f36bd60569ae80d8b458eff`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47398435922), run:

```sh
git worktree add --detach ../test-head cf0ba13cbbca7fd99f36bd60569ae80d8b458eff
python3 experiment.py experiment.json ../test-head cf0ba13cbbca7fd99f36bd60569ae80d8b458eff fb3bbda873038d28db046260f095a0e2d6cd4865ab081e345f916e94cd630a40 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 fb3bbda873038d28db046260f095a0e2d6cd4865ab081e345f916e94cd630a40 base.json
```
