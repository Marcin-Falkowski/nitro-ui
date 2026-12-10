# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `82981ea36abcffec935f3a3f6dbd0c807ec09299`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48621494787), run:

```sh
git worktree add --detach ../test-head 82981ea36abcffec935f3a3f6dbd0c807ec09299
python3 experiment.py experiment.json ../test-head 82981ea36abcffec935f3a3f6dbd0c807ec09299 98b8a964bbedffea52a3cf72b8b2880a49ba68b28df32cb5068e4fc0406d3113 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 98b8a964bbedffea52a3cf72b8b2880a49ba68b28df32cb5068e4fc0406d3113 base.json
```
