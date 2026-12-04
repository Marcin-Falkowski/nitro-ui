# Reproduce the review experiment

The reviewer ran the same files and commands against base `d1e2b86b08fbf925d7249ee397598be51bfc0e08` and head `4f522e118ccac711bec365a96cd6d8f2e796b133`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47314439105), run:

```sh
git worktree add --detach ../test-head 4f522e118ccac711bec365a96cd6d8f2e796b133
python3 experiment.py experiment.json ../test-head 4f522e118ccac711bec365a96cd6d8f2e796b133 aff31b0b03414359dc7b61c3623f2e356ece81eb24f97c98961a8fc5a6497a65 head.json
git worktree add --detach ../test-base d1e2b86b08fbf925d7249ee397598be51bfc0e08
python3 experiment.py experiment.json ../test-base d1e2b86b08fbf925d7249ee397598be51bfc0e08 aff31b0b03414359dc7b61c3623f2e356ece81eb24f97c98961a8fc5a6497a65 base.json
```
