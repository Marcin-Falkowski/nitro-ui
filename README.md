# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `1803eaea6560af77b253d9d8dbc3e76851068194`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48503989450), run:

```sh
git worktree add --detach ../test-head 1803eaea6560af77b253d9d8dbc3e76851068194
python3 experiment.py experiment.json ../test-head 1803eaea6560af77b253d9d8dbc3e76851068194 ce07c43e7de60cdfbf152cdc844c8cf3dfb330a7781d7099edf4d0d6385bf9d0 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 ce07c43e7de60cdfbf152cdc844c8cf3dfb330a7781d7099edf4d0d6385bf9d0 base.json
```
