# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `da458323a402bbda4b67876033b2e6ad5613d28d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47791519165), run:

```sh
git worktree add --detach ../test-head da458323a402bbda4b67876033b2e6ad5613d28d
python3 experiment.py experiment.json ../test-head da458323a402bbda4b67876033b2e6ad5613d28d ceba2d62ff8ccf4888d59075e70f01c320515786361515412d23e6d815a3203c head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 ceba2d62ff8ccf4888d59075e70f01c320515786361515412d23e6d815a3203c base.json
```
