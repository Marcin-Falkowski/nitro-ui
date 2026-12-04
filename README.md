# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47401573376), run:

```sh
git worktree add --detach ../test-head 6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef
python3 experiment.py experiment.json ../test-head 6f5dc6d64038f3d8c69c54c8ecf9646d9e934cef 47c8a7f7706cb313d9e8c2153e361d377d0563d099683ba22355c18e90106f4f head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 47c8a7f7706cb313d9e8c2153e361d377d0563d099683ba22355c18e90106f4f base.json
```
