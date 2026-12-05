# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47551028636), run:

```sh
git worktree add --detach ../test-head 9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8
python3 experiment.py experiment.json ../test-head 9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8 e94cce41b4658a72c848d039bf3a815547870df610a75bd112f08c6d584511cb head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 e94cce41b4658a72c848d039bf3a815547870df610a75bd112f08c6d584511cb base.json
```
