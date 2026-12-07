# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `da458323a402bbda4b67876033b2e6ad5613d28d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47784559224), run:

```sh
git worktree add --detach ../test-head da458323a402bbda4b67876033b2e6ad5613d28d
python3 experiment.py experiment.json ../test-head da458323a402bbda4b67876033b2e6ad5613d28d d45faa21914b2e8ec912b47f7811e20f39a5ed489c1a3e99e289543be6137e03 head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 d45faa21914b2e8ec912b47f7811e20f39a5ed489c1a3e99e289543be6137e03 base.json
```
