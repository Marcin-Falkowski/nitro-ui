# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `a2e4168e6f40666ffc6daf5abf7c46b132bb83c9`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47557332300), run:

```sh
git worktree add --detach ../test-head a2e4168e6f40666ffc6daf5abf7c46b132bb83c9
python3 experiment.py experiment.json ../test-head a2e4168e6f40666ffc6daf5abf7c46b132bb83c9 ec92c7d173e702078d7364ae70479f0df16372d560e5ba916927479931650599 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 ec92c7d173e702078d7364ae70479f0df16372d560e5ba916927479931650599 base.json
```
