# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `a2e4168e6f40666ffc6daf5abf7c46b132bb83c9`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47557098207), run:

```sh
git worktree add --detach ../test-head a2e4168e6f40666ffc6daf5abf7c46b132bb83c9
python3 experiment.py experiment.json ../test-head a2e4168e6f40666ffc6daf5abf7c46b132bb83c9 0cc4a24a33e9f8c4345fddc2d485991e4bf9e1b39155ee4266b53de6059d3193 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 0cc4a24a33e9f8c4345fddc2d485991e4bf9e1b39155ee4266b53de6059d3193 base.json
```
