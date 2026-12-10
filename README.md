# Reproduce the review experiment

The reviewer ran the same files and commands against base `ffda63a6072e090a9db507ca05999399765ec175` and head `07be5bd0c6cf0d9d61edb0b21e543680f0f75a29`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48527895877), run:

```sh
git worktree add --detach ../test-head 07be5bd0c6cf0d9d61edb0b21e543680f0f75a29
python3 experiment.py experiment.json ../test-head 07be5bd0c6cf0d9d61edb0b21e543680f0f75a29 9d908d9ec9b08f6578540a1546c81bb43db7a88363e69466bc0141fbfe88ab88 head.json
git worktree add --detach ../test-base ffda63a6072e090a9db507ca05999399765ec175
python3 experiment.py experiment.json ../test-base ffda63a6072e090a9db507ca05999399765ec175 9d908d9ec9b08f6578540a1546c81bb43db7a88363e69466bc0141fbfe88ab88 base.json
```
