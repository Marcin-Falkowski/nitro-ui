# Reproduce the review experiment

The reviewer ran the same files and commands against base `9104c94aeff6d4e8e9c62a58a1fabff859af70a1` and head `8e4482cf3ba59055a25bd582916fc2d227041401`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47400967939), run:

```sh
git worktree add --detach ../test-head 8e4482cf3ba59055a25bd582916fc2d227041401
python3 experiment.py experiment.json ../test-head 8e4482cf3ba59055a25bd582916fc2d227041401 819dbfd1b5ac05f2100e150be2e703d9bbc1cf22e66724c5b0b45326ead1cd7a head.json
git worktree add --detach ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1
python3 experiment.py experiment.json ../test-base 9104c94aeff6d4e8e9c62a58a1fabff859af70a1 819dbfd1b5ac05f2100e150be2e703d9bbc1cf22e66724c5b0b45326ead1cd7a base.json
```
