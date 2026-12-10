# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `3d40342269be1b17bdb48c05443f8a6f6987d069`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48477022430), run:

```sh
git worktree add --detach ../test-head 3d40342269be1b17bdb48c05443f8a6f6987d069
python3 experiment.py experiment.json ../test-head 3d40342269be1b17bdb48c05443f8a6f6987d069 fe84d9054142056ff41305384479be4dec48e98d174abd75ac60901e9eb90d3d head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 fe84d9054142056ff41305384479be4dec48e98d174abd75ac60901e9eb90d3d base.json
```
