# Reproduce the review experiment

The reviewer ran the same files and commands against base `1803eaea6560af77b253d9d8dbc3e76851068194` and head `9f98b9a75a1e324ea73b387f6885fc2de3b11751`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48504616808), run:

```sh
git worktree add --detach ../test-head 9f98b9a75a1e324ea73b387f6885fc2de3b11751
python3 experiment.py experiment.json ../test-head 9f98b9a75a1e324ea73b387f6885fc2de3b11751 f227970fb0f8678b6316627a64c0822d1489d1b05b0c6764f10c8b34eeee74e6 head.json
git worktree add --detach ../test-base 1803eaea6560af77b253d9d8dbc3e76851068194
python3 experiment.py experiment.json ../test-base 1803eaea6560af77b253d9d8dbc3e76851068194 f227970fb0f8678b6316627a64c0822d1489d1b05b0c6764f10c8b34eeee74e6 base.json
```
