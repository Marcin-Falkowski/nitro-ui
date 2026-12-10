# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48476034761), run:

```sh
git worktree add --detach ../test-head e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b
python3 experiment.py experiment.json ../test-head e8a12df2def3cd6fe2b4d4b1a904f135b618ec1b 70a9614546c2ae44670ca170088ff28c114e14b5ddb8526edea7184a4e2f2615 head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 70a9614546c2ae44670ca170088ff28c114e14b5ddb8526edea7184a4e2f2615 base.json
```
