# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `c9db1e0567c0b8258835e51cf54d89f359b139a0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48645406028), run:

```sh
git worktree add --detach ../test-head c9db1e0567c0b8258835e51cf54d89f359b139a0
python3 experiment.py experiment.json ../test-head c9db1e0567c0b8258835e51cf54d89f359b139a0 9147ae47cb7ac5dcab51707cf120ff27d9626c00213497f1daa546bcb297dc17 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb 9147ae47cb7ac5dcab51707cf120ff27d9626c00213497f1daa546bcb297dc17 base.json
```
