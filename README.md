# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `19983b7b2d9ebe161d97ebcac0cd82108b692a2b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47533903192), run:

```sh
git worktree add --detach ../test-head 19983b7b2d9ebe161d97ebcac0cd82108b692a2b
python3 experiment.py experiment.json ../test-head 19983b7b2d9ebe161d97ebcac0cd82108b692a2b 7e5a278c2b8cfb1b78bfd8717ee276b0605e1caf39a8466959884189dff2a556 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 7e5a278c2b8cfb1b78bfd8717ee276b0605e1caf39a8466959884189dff2a556 base.json
```
