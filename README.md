# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47402300078), run:

```sh
git worktree add --detach ../test-head 6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef
python3 experiment.py experiment.json ../test-head 6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef 0e2f3c140bd7c9cc05bf5e3975c5ee0c57201f17d77c257ffb9c1e31f7d86314 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 0e2f3c140bd7c9cc05bf5e3975c5ee0c57201f17d77c257ffb9c1e31f7d86314 base.json
```
