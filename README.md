# Reproduce the review experiment

The reviewer ran the same files and commands against base `2549b00d606618885d98f92d9e4e8327307b16f1` and head `9f8863a047f4172ee96b4baa92636fbf4c30f1da`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48346545025), run:

```sh
git worktree add --detach ../test-head 9f8863a047f4172ee96b4baa92636fbf4c30f1da
python3 experiment.py experiment.json ../test-head 9f8863a047f4172ee96b4baa92636fbf4c30f1da 2e2adbcab8ebe24c7a59da9ecb0ba23dfdf7d4b4c00c2f8e8a84759b2e31efe1 head.json
git worktree add --detach ../test-base 2549b00d606618885d98f92d9e4e8327307b16f1
python3 experiment.py experiment.json ../test-base 2549b00d606618885d98f92d9e4e8327307b16f1 2e2adbcab8ebe24c7a59da9ecb0ba23dfdf7d4b4c00c2f8e8a84759b2e31efe1 base.json
```
