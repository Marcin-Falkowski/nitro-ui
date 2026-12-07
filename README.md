# Reproduce the review experiment

The reviewer ran the same files and commands against base `482f6381fb3763d54d986bdad15fdf9da3575f60` and head `00264dbc3cc0062526c3e51739c2030753bf4beb`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47781001907), run:

```sh
git worktree add --detach ../test-head 00264dbc3cc0062526c3e51739c2030753bf4beb
python3 experiment.py experiment.json ../test-head 00264dbc3cc0062526c3e51739c2030753bf4beb 3c0bd3d493c105baec26cb9613becb0ebfb11c051a742217e0e5b0d4c56c8a5c head.json
git worktree add --detach ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60
python3 experiment.py experiment.json ../test-base 482f6381fb3763d54d986bdad15fdf9da3575f60 3c0bd3d493c105baec26cb9613becb0ebfb11c051a742217e0e5b0d4c56c8a5c base.json
```
