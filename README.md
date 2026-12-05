# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `a49cf3099075d9e1cdc3fdd48a52ad55f65510c3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47530277378), run:

```sh
git worktree add --detach ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3
python3 experiment.py experiment.json ../test-head a49cf3099075d9e1cdc3fdd48a52ad55f65510c3 f7a6443f05e68ce2fbcc028c320c35b0cfb2b62e12cdeb6d670da696357e785e head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 f7a6443f05e68ce2fbcc028c320c35b0cfb2b62e12cdeb6d670da696357e785e base.json
```
