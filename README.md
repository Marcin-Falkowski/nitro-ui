# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `da458323a402bbda4b67876033b2e6ad5613d28d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47783334271), run:

```sh
git worktree add --detach ../test-head da458323a402bbda4b67876033b2e6ad5613d28d
python3 experiment.py experiment.json ../test-head da458323a402bbda4b67876033b2e6ad5613d28d 6ea66ee5f149c4feb8b174c166706c5ad66c6c44fb4ff5a36590ec8d18ac89db head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 6ea66ee5f149c4feb8b174c166706c5ad66c6c44fb4ff5a36590ec8d18ac89db base.json
```
