# Reproduce the review experiment

The reviewer ran the same files and commands against base `70d1fbbd531ff49e495dc5f402f528f4f5f7ffb0` and head `0cd119f5cdfb2b2b1283ec3a4c684df6bebe44f2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48416000795), run:

```sh
git worktree add --detach ../test-head 0cd119f5cdfb2b2b1283ec3a4c684df6bebe44f2
python3 experiment.py experiment.json ../test-head 0cd119f5cdfb2b2b1283ec3a4c684df6bebe44f2 4d57318f04d69d0691857dfc8ec5694a09bef6be505423aed834b7c023e8d089 head.json
git worktree add --detach ../test-base 70d1fbbd531ff49e495dc5f402f528f4f5f7ffb0
python3 experiment.py experiment.json ../test-base 70d1fbbd531ff49e495dc5f402f528f4f5f7ffb0 4d57318f04d69d0691857dfc8ec5694a09bef6be505423aed834b7c023e8d089 base.json
```
