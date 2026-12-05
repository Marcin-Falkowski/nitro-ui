# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `d92e1d022ce365f1a7dfed608af66dccee9330cf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47534333764), run:

```sh
git worktree add --detach ../test-head d92e1d022ce365f1a7dfed608af66dccee9330cf
python3 experiment.py experiment.json ../test-head d92e1d022ce365f1a7dfed608af66dccee9330cf e6fee7e9465b0b0d8ee583b773dfc0e3a58faa5a116a36a5ec9e5e8733223739 head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 e6fee7e9465b0b0d8ee583b773dfc0e3a58faa5a116a36a5ec9e5e8733223739 base.json
```
