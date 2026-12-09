# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d462c76e77fdb9225004b9da276f9e939e2ec42` and head `e41935765edb628bee25358ce2df04212d8ff8e7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48292259439), run:

```sh
git worktree add --detach ../test-head e41935765edb628bee25358ce2df04212d8ff8e7
python3 experiment.py experiment.json ../test-head e41935765edb628bee25358ce2df04212d8ff8e7 97a4e2196bfb40314d89b744b5368a7f023d929fe709d119b77b72f4720251bb head.json
git worktree add --detach ../test-base 0d462c76e77fdb9225004b9da276f9e939e2ec42
python3 experiment.py experiment.json ../test-base 0d462c76e77fdb9225004b9da276f9e939e2ec42 97a4e2196bfb40314d89b744b5368a7f023d929fe709d119b77b72f4720251bb base.json
```
