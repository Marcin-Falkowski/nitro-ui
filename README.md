# Reproduce the review experiment

The reviewer ran the same files and commands against base `f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb` and head `5c904ad3dc8fab08cc56a9d40e4eaedcd035be91`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48764879429), run:

```sh
git worktree add --detach ../test-head 5c904ad3dc8fab08cc56a9d40e4eaedcd035be91
python3 experiment.py experiment.json ../test-head 5c904ad3dc8fab08cc56a9d40e4eaedcd035be91 c922a7e2640ce1d465e70f3d462c8ad37d2bfd6fffc36593cbfe1c12178e9d63 head.json
git worktree add --detach ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb
python3 experiment.py experiment.json ../test-base f3adbd8c00dbcb0dc277ddf1629c5026d6cf76fb c922a7e2640ce1d465e70f3d462c8ad37d2bfd6fffc36593cbfe1c12178e9d63 base.json
```
