# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `5dedb14f8fd10c0f2c1aa47e983eb2d980ed74af`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48644960190), run:

```sh
git worktree add --detach ../test-head 5dedb14f8fd10c0f2c1aa47e983eb2d980ed74af
python3 experiment.py experiment.json ../test-head 5dedb14f8fd10c0f2c1aa47e983eb2d980ed74af 7b0da6931a12a037a810b9db5637ae728ff987af123c4d5078900424ead53796 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 7b0da6931a12a037a810b9db5637ae728ff987af123c4d5078900424ead53796 base.json
```
