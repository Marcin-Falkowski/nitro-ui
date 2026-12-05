# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `a49cf3099075d9e1cdc3fdd48a52ad55f65510c3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47530407355), run:

```sh
git worktree add --detach ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3
python3 experiment.py experiment.json ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3 df000c9cfc1cd4bd84c391d0ea2aee32919b3a929f5d603f4b53e058d2c8eaaf head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 df000c9cfc1cd4bd84c391d0ea2aee32919b3a929f5d603f4b53e058d2c8eaaf base.json
```
