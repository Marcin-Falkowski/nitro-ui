# Reproduce the review experiment

The reviewer ran the same files and commands against base `e5523228e9892c9521d7e2a390d3705c16047edf` and head `fae9a44a1cff8a5ee3e4a5fa10c14bcae423baa3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48313286564), run:

```sh
git worktree add --detach ../test-head fae9a44a1cff8a5ee3e4a5fa10c14bcae423baa3
python3 experiment.py experiment.json ../test-head fae9a44a1cff8a5ee3e4a5fa10c14bcae423baa3 e915f2c484abcb593f3396d39db04b4b84c077c8e0ca048fffefbd5aff187b90 head.json
git worktree add --detach ../test-base e5523228e9892c9521d7e2a390d3705c16047edf
python3 experiment.py experiment.json ../test-base e5523228e9892c9521d7e2a390d3705c16047edf e915f2c484abcb593f3396d39db04b4b84c077c8e0ca048fffefbd5aff187b90 base.json
```
