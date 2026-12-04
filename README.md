# Reproduce the review experiment

The reviewer ran the same files and commands against base `9104c94aeff6d4e8e9c62a58a1fabff859af70a1` and head `8e4482cf3ba59055a25bd582916fc2d227041401`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47399193354), run:

```sh
git worktree add --detach ../test-head 8e4482cf3ba59055a25bd582916fc2d227041401
python3 experiment.py experiment.json ../test-head 8e4482cf3ba59055a25bd582916fc2d227041401 413f49f5afd043bffb5eef54b71368ba09b8f16e247af71ec2a5be0c38a01aa9 head.json
git worktree add --detach ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1
python3 experiment.py experiment.json ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1 413f49f5afd043bffb5eef54b71368ba09b8f16e247af71ec2a5be0c38a01aa9 base.json
```
