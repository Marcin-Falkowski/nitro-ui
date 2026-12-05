# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c` and head `4f5a6c548014ada07002b24542a948aec8c5ac5c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506081665), run:

```sh
git worktree add --detach ../test-head 4f5a6c548014ada07002b24542a948aec8c5ac5c
python3 experiment.py experiment.json ../test-head 4f5a6c548014ada07002b24542a948aec8c5ac5c 8a9890628ebc4eca1fce66ded2872a5995cab44f9f4aed0594c549b8f855344f head.json
git worktree add --detach ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c
python3 experiment.py experiment.json ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c 8a9890628ebc4eca1fce66ded2872a5995cab44f9f4aed0594c549b8f855344f base.json
```
