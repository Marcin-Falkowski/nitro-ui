# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `da458323a402bbda4b67876033b2e6ad5613d28d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47792007633), run:

```sh
git worktree add --detach ../test-head da458323a402bbda4b67876033b2e6ad5613d28d
python3 experiment.py experiment.json ../test-head da458323a402bbda4b67876033b2e6ad5613d28d 4c73b9408ea18b8833a558a19f682e624685d4e74f87ce4d94c3c04abcc7b20f head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 4c73b9408ea18b8833a558a19f682e624685d4e74f87ce4d94c3c04abcc7b20f base.json
```
