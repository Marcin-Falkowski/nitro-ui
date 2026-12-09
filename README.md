# Reproduce the review experiment

The reviewer ran the same files and commands against base `9f8863a047f4172ee96b4baa92636fbf4c30f1da` and head `ad520cd0a464de35bf4f9dfcbe742f0415110893`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48362294429), run:

```sh
git worktree add --detach ../test-head ad520cd0a464de35bf4f9dfcbe742f0415110893
python3 experiment.py experiment.json ../test-head ad520cd0a464de35bf4f9dfcbe742f0415110893 e7c0d19711a0d68ff567701ba1b61a286e3c17a4357989c9554343435378d5b6 head.json
git worktree add --detach ../test-base 9f8863a047f4172ee96b4baa92636fbf4c30f1da
python3 experiment.py experiment.json ../test-base 9f8863a047f4172ee96b4baa92636fbf4c30f1da e7c0d19711a0d68ff567701ba1b61a286e3c17a4357989c9554343435378d5b6 base.json
```
