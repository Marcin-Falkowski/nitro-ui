# Reproduce the review experiment

The reviewer ran the same files and commands against base `419c33fcaca25edc5e9bee3d887608e48dc7eb50` and head `b6fcda8a1ebab0d762814e1d08757ba3ae68f893`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48549507672), run:

```sh
git worktree add --detach ../test-head b6fcda8a1ebab0d762814e1d08757ba3ae68f893
python3 experiment.py experiment.json ../test-head b6fcda8a1ebab0d762814e1d08757ba3ae68f893 a12351f3106d57a25001174aa7fc104fdd16077d18be19694c0731604449fb0e head.json
git worktree add --detach ../test-base 419c33fcaca25edc5e9bee3d887608e48dc7eb50
python3 experiment.py experiment.json ../test-base 419c33fcaca25edc5e9bee3d887608e48dc7eb50 a12351f3106d57a25001174aa7fc104fdd16077d18be19694c0731604449fb0e base.json
```
