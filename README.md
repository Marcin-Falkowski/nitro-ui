# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `1e5ca62ddb336c8a59cb5a6098b75ea1b22026a4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47517334101), run:

```sh
git worktree add --detach ../test-head 1e5ca62ddb336c8a59cb5a6098b75ea1b22026a4
python3 experiment.py experiment.json ../test-head 1e5ca62ddb336c8a59cb5a6098b75ea1b22026a4 1510f82e0fb989eb5fcf311d6aefd7f5148b31cc4dc3187afbe3c2a2c44d0543 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 1510f82e0fb989eb5fcf311d6aefd7f5148b31cc4dc3187afbe3c2a2c44d0543 base.json
```
