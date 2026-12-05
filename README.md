# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `98560694afb95bca1b73f65f1289bb9f7b9a63ad`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47534612361), run:

```sh
git worktree add --detach ../test-head 98560694afb95bca1b73f65f1289bb9f7b9a63ad
python3 experiment.py experiment.json ../test-head 98560694afb95bca1b73f65f1289bb9f7b9a63ad 390b268223b0fd28ba482e09e3d0819ce81d9d4578f9be7716545a03bb3fcef2 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 390b268223b0fd28ba482e09e3d0819ce81d9d4578f9be7716545a03bb3fcef2 base.json
```
