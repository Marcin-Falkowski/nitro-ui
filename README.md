# Reproduce the review experiment

The reviewer ran the same files and commands against base `9104c94aeff6d4e8e9c62a58a1fabff859af70a1` and head `33795ed2476041a0692d225b6981033c410d2105`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47403440606), run:

```sh
git worktree add --detach ../test-head 33795ed2476041a0692d225b6981033c410d2105
python3 experiment.py experiment.json ../test-head 33795ed2476041a0692d225b6981033c410d2105 f5d4c0b55c861f0a02c1be3507454b806e51e97e6f8cb05e724a9df5a3969fa5 head.json
git worktree add --detach ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1
python3 experiment.py experiment.json ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1 f5d4c0b55c861f0a02c1be3507454b806e51e97e6f8cb05e724a9df5a3969fa5 base.json
```
