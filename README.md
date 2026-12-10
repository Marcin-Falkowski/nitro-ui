# Reproduce the review experiment

The reviewer ran the same files and commands against base `35f65ac73c0fd17a9550387ac871984a24821ba1` and head `19759d08a6b7dba726bf5fdf32dfe8d440fc3358`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48493067899), run:

```sh
git worktree add --detach ../test-head 19759d08a6b7dba726bf5fdf32dfe8d440fc3358
python3 experiment.py experiment.json ../test-head 19759d08a6b7dba726bf5fdf32dfe8d440fc3358 a4fb34f8a91622e590b8e4b735e3b27a63e87f336faa4489057195531a51612f head.json
git worktree add --detach ../test-base 35f65ac73c0fd17a9550387ac871984a24821ba1
python3 experiment.py experiment.json ../test-base 35f65ac73c0fd17a9550387ac871984a24821ba1 a4fb34f8a91622e590b8e4b735e3b27a63e87f336faa4489057195531a51612f base.json
```
