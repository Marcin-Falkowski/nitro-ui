# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `3d40342269be1b17bdb48c05443f8a6f6987d069`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48476055779), run:

```sh
git worktree add --detach ../test-head 3d40342269be1b17bdb48c05443f8a6f6987d069
python3 experiment.py experiment.json ../test-head 3d40342269be1b17bdb48c05443f8a6f6987d069 1a9636349e27cf38ccf6e98ed827750d4f10a9ff2630e079f53a95c9cf5b63c9 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 1a9636349e27cf38ccf6e98ed827750d4f10a9ff2630e079f53a95c9cf5b63c9 base.json
```
