# Reproduce the review experiment

The reviewer ran the same files and commands against base `aba85ae9b6ccab360db6e102a6913e07c7e6885d` and head `7fc20a2a49c7804b33cde0398cbee553a6f87079`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48349300509), run:

```sh
git worktree add --detach ../test-head 7fc20a2a49c7804b33cde0398cbee553a6f87079
python3 experiment.py experiment.json ../test-head 7fc20a2a49c7804b33cde0398cbee553a6f87079 0a348fef7ee89c6837980baa1e13c81ace0e5c0e0d8ca60887c9ae8748c42a8c head.json
git worktree add --detach ../test-base aba85ae9b6ccab360db6e102a6913e07c7e6885d
python3 experiment.py experiment.json ../test-base aba85ae9b6ccab360db6e102a6913e07c7e6885d 0a348fef7ee89c6837980baa1e13c81ace0e5c0e0d8ca60887c9ae8748c42a8c base.json
```
