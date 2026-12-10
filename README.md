# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48478129886), run:

```sh
git worktree add --detach ../test-head e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b
python3 experiment.py experiment.json ../test-head e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b 2fca897948a4dd4614f4ab235bd42df78766e09404c74f09022a2d2642d7d19e head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 2fca897948a4dd4614f4ab235bd42df78766e09404c74f09022a2d2642d7d19e base.json
```
