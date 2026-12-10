# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48477557082), run:

```sh
git worktree add --detach ../test-head e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b
python3 experiment.py experiment.json ../test-head e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b 2c6e0e050b2aed5118554d13b2c8e9400dcd20c2b0a744b90bc2d51450d4e927 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 2c6e0e050b2aed5118554d13b2c8e9400dcd20c2b0a744b90bc2d51450d4e927 base.json
```
