# Reproduce the review experiment

The reviewer ran the same files and commands against base `9104c94aeff6d4e8e9c62a58a1fabff859af70a1` and head `e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47380353087), run:

```sh
git worktree add --detach ../test-head e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7
python3 experiment.py experiment.json ../test-head e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7 0211a90977c61714354dcb1cfa76f266a9517c49e978db4eceac5b019bfe4846 head.json
git worktree add --detach ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1
python3 experiment.py experiment.json ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1 0211a90977c61714354dcb1cfa76f266a9517c49e978db4eceac5b019bfe4846 base.json
```
