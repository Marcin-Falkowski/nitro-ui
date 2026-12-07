# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `b76612c8467401d0a8ffe4d0b1c623e09f5f2dd2`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47782655392), run:

```sh
git worktree add --detach ../test-head b76612c8467401d0a8ffe4d0b1c623e09f5f2dd2
python3 experiment.py experiment.json ../test-head b76612c8467401d0a8ffe4d0b1c623e09f5f2dd2 3769e36a14bd2d21388a7ce47ab47302faa0660620f24b7d610ca29589baacd3 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 3769e36a14bd2d21388a7ce47ab47302faa0660620f24b7d610ca29589baacd3 base.json
```
