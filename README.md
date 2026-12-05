# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47550489440), run:

```sh
git worktree add --detach ../test-head 9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8
python3 experiment.py experiment.json ../test-head 9d73302a8ba1e799d8c2cd371fefb4e7bd9bb7a8 ea30ca0e0b3435e78a0326bdb7b0137cd998b4f53cb6b6ec4a265ebcf7743124 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 ea30ca0e0b3435e78a0326bdb7b0137cd998b4f53cb6b6ec4a265ebcf7743124 base.json
```
