# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `a49cf3099075d9e1cdc3fdd48a52ad55f65510c3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47528004863), run:

```sh
git worktree add --detach ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3
python3 experiment.py experiment.json ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3 d9bb3b3caac7b7c99959c4a96b86c45d0e026d4c6f528db65b39678ebcee1b56 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 d9bb3b3caac7b7c99959c4a96b86c45d0e026d4c6f528db65b39678ebcee1b56 base.json
```
