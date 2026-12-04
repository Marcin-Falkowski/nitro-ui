# Reproduce the review experiment

The reviewer ran the same files and commands against base `9104c94aeff6d4e8e9c62a58a1fabff859af70a1` and head `e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385132391), run:

```sh
git worktree add --detach ../test-head e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7
python3 experiment.py experiment.json ../test-head e4ad52c8bf28018cf7c1d9683cfb97fc7faa41a7 7ebce4b55d80c03191d6245602950f8959dae09022eedeef14886dd854262282 head.json
git worktree add --detach ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1
python3 experiment.py experiment.json ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1 7ebce4b55d80c03191d6245602950f8959dae09022eedeef14886dd854262282 base.json
```
