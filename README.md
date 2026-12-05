# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c` and head `4f5a6c548014ada07002b24542a948aec8c5ac5c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506854107), run:

```sh
git worktree add --detach ../test-head 4f5a6c548014ada07002b24542a948aec8c5ac5c
python3 experiment.py experiment.json ../test-head 4f5a6c548014ada07002b24542a948aec8c5ac5c ef4c2ce9bdc9278a4cdc2d863c23fad689fb186b1677ce521b22f10c93e771f7 head.json
git worktree add --detach ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c
python3 experiment.py experiment.json ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c ef4c2ce9bdc9278a4cdc2d863c23fad689fb186b1677ce521b22f10c93e771f7 base.json
```
