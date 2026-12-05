# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `14ce3e861d08d02d9f477365e49a44cc80b3f26b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47552586083), run:

```sh
git worktree add --detach ../test-head 14ce3e861d08d02d9f477365e49a44cc80b3f26b
python3 experiment.py experiment.json ../test-head 14ce3e861d08d02d9f477365e49a44cc80b3f26b 9d6e8c5d2b8f9a9e610bed693561116ca74780952ff3e0f02e9b82b8eeb19214 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 9d6e8c5d2b8f9a9e610bed693561116ca74780952ff3e0f02e9b82b8eeb19214 base.json
```
