# Reproduce the review experiment

The reviewer ran the same files and commands against base `3a1b7cff305da646fb4ffc4b09cfa6fa8e3f2ea0` and head `796a654fdd370be409c215e6b12cd1e3b379ef2a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47386556307), run:

```sh
git worktree add --detach ../test-head 796a654fdd370be409c215e6b12cd1e3b379ef2a
python3 experiment.py experiment.json ../test-head 796a654fdd370be409c215e6b12cd1e3b379ef2a 40a7bfc87165de1b18f201e295af9075bec82acba9468c79041861c984d4cfb4 head.json
git worktree add --detach ../test-base 3a1b7cff305da646fb4ffc4b09cfa6fa8e3f2ea0
python3 experiment.py experiment.json ../test-base 3a1b7cff305da646fb4ffc4b09cfa6fa8e3f2ea0 40a7bfc87165de1b18f201e295af9075bec82acba9468c79041861c984d4cfb4 base.json
```
