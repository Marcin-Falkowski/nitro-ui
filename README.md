# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `c15fc2cfd3e7aa0b7f41900def53f12d7241188e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47551889638), run:

```sh
git worktree add --detach ../test-head c15fc2cfd3e7aa0b7f41900def53f12d7241188e
python3 experiment.py experiment.json ../test-head c15fc2cfd3e7aa0b7f41900def53f12d7241188e 24ca0e6cdc4ee518a2f877cf5fcee2ce0cacb9fd4dce854a4c8544b632a1a616 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 24ca0e6cdc4ee518a2f877cf5fcee2ce0cacb9fd4dce854a4c8544b632a1a616 base.json
```
