# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `c15fc2cfd3e7aa0b7f41900def53f12d7241188e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47550357323), run:

```sh
git worktree add --detach ../test-head c15fc2cfd3e7aa0b7f41900def53f12d7241188e
python3 experiment.py experiment.json ../test-head c15fc2cfd3e7aa0b7f41900def53f12d7241188e 2dcbd03256e613d437bbf6c139f9cdb4eba9524067c8ed4d2a80f31b5dbecbde head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 2dcbd03256e613d437bbf6c139f9cdb4eba9524067c8ed4d2a80f31b5dbecbde base.json
```
