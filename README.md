# Reproduce the review experiment

The reviewer ran the same files and commands against base `d53828c76762d39d0e972eae228399c80a393074` and head `d92e1d022ce365f1a7dfed608af66dccee9330cf`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47533734048), run:

```sh
git worktree add --detach ../test-head d92e1d022ce365f1a7dfed608af66dccee9330cf
python3 experiment.py experiment.json ../test-head d92e1d022ce365f1a7dfed608af66dccee9330cf 1cc575b7e844a73fb8fe89d6e2a4c1d183952e742f2542e3510c563d13a211dc head.json
git worktree add --detach ../test-base d53828c76762d39d0e972eae228399c80a393074
python3 experiment.py experiment.json ../test-base d53828c76762d39d0e972eae228399c80a393074 1cc575b7e844a73fb8fe89d6e2a4c1d183952e742f2542e3510c563d13a211dc base.json
```
