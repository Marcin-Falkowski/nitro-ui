# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `88c6caab8d06805e82e1f45e962cf620c57c7112`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48650924171), run:

```sh
git worktree add --detach ../test-head 88c6caab8d06805e82e1f45e962cf620c57c7112
python3 experiment.py experiment.json ../test-head 88c6caab8d06805e82e1f45e962cf620c57c7112 5c83d7e6cfa33dcf06b71daef3115858eb0e90a40a573ae8a2fecc9ca74bedcf head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 5c83d7e6cfa33dcf06b71daef3115858eb0e90a40a573ae8a2fecc9ca74bedcf base.json
```
