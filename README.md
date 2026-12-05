# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47549414183), run:

```sh
git worktree add --detach ../test-head 9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8
python3 experiment.py experiment.json ../test-head 9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8 0c4f0b6ee9f7ba12e17692e6fbcafb89deb5b86410df554712227f7550dcb50d head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 0c4f0b6ee9f7ba12e17692e6fbcafb89deb5b86410df554712227f7550dcb50d base.json
```
