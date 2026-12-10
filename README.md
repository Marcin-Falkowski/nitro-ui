# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `5dedb14f8fd10c0f2c1aa47e983eb2d980ed74af`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48648567587), run:

```sh
git worktree add --detach ../test-head 5dedb14f8fd10c0f2c1aa47e983eb2d980ed74af
python3 experiment.py experiment.json ../test-head 5dedb14f8fd10c0f2c1aa47e983eb2d980ed74af 1b3f21e0def4460d6c6c237821bca521e4813f3e15220762b3b5b4641d8a410e head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 1b3f21e0def4460d6c6c237821bca521e4813f3e15220762b3b5b4641d8a410e base.json
```
