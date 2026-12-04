# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47399871106), run:

```sh
git worktree add --detach ../test-head 6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef
python3 experiment.py experiment.json ../test-head 6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef 1ca0ae17cd8752a79563f3d33d1e5027c20005207f2b4749f80842579c4ac28b head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 1ca0ae17cd8752a79563f3d33d1e5027c20005207f2b4749f80842579c4ac28b base.json
```
