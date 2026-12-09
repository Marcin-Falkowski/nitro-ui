# Reproduce the review experiment

The reviewer ran the same files and commands against base `9f8863a047f4172ee96b4baa92636fbf4c30f1da` and head `ad520cd0a464de35bf4f9dfcbe742f0415110893`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48356560234), run:

```sh
git worktree add --detach ../test-head ad520cd0a464de35bf4f9dfcbe742f0415110893
python3 experiment.py experiment.json ../test-head ad520cd0a464de35bf4f9dfcbe742f0415110893 07b21a10a521ae23ae3911f54f41846802708a822c6b0cc701d26780f4eb3f49 head.json
git worktree add --detach ../test-base 9f8863a047f4172ee96b4baa92636fbf4c30f1da
python3 experiment.py experiment.json ../test-base 9f8863a047f4172ee96b4baa92636fbf4c30f1da 07b21a10a521ae23ae3911f54f41846802708a822c6b0cc701d26780f4eb3f49 base.json
```
