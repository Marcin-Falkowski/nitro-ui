# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `d92e1d022ce365f1a7dfed608af66dccee9330cf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47533434789), run:

```sh
git worktree add --detach ../test-head d92e1d022ce365f1a7dfed608af66dccee9330cf
python3 experiment.py experiment.json ../test-head d92e1d022ce365f1a7dfed608af66dccee9330cf 5fabb1bd2ce583bfef692c7a1e2f6ee9ee83341be0a7597c9ccb6bc7251ed10d head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 5fabb1bd2ce583bfef692c7a1e2f6ee9ee83341be0a7597c9ccb6bc7251ed10d base.json
```
