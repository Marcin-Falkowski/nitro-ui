# Reproduce the review experiment

The reviewer ran the same files and commands against base `9104c94aeff6d4e8e9c62a58a1fabff859af70a1` and head `e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47398154046), run:

```sh
git worktree add --detach ../test-head e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7
python3 experiment.py experiment.json ../test-head e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7 72e15cb181aefce8828fdea40021bece26ea36c1a8607e0e1c2ab2df31dd446f head.json
git worktree add --detach ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1
python3 experiment.py experiment.json ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1 72e15cb181aefce8828fdea40021bece26ea36c1a8607e0e1c2ab2df31dd446f base.json
```
