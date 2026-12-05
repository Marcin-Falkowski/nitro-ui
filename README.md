# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `a2f22f261377c426fca4592a5fec6ae7c0ba416b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47556459934), run:

```sh
git worktree add --detach ../test-head a2f22f261377c426fca4592a5fec6ae7c0ba416b
python3 experiment.py experiment.json ../test-head a2f22f261377c426fca4592a5fec6ae7c0ba416b 39f7008b9ad5964137d210ab8bbfe5778488b4331652bf790b58417ee67c6140 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 39f7008b9ad5964137d210ab8bbfe5778488b4331652bf790b58417ee67c6140 base.json
```
