# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `a49cf3099075d9e1cdc3fdd48a52ad55f65510c3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47533264330), run:

```sh
git worktree add --detach ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3
python3 experiment.py experiment.json ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3 9ab8be1f18f49ced4190eeb31d176c97ad965c6bb46fdc0f1da318806582d81b head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 9ab8be1f18f49ced4190eeb31d176c97ad965c6bb46fdc0f1da318806582d81b base.json
```
