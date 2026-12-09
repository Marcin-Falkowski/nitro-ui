# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48303146282), run:

```sh
git worktree add --detach ../test-head fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd
python3 experiment.py experiment.json ../test-head fadba7a5cc8b206e1620025a7ea61a5dfbcf21dd 1adf70ddbcb122bf2071b789629d0f50f0fe2422f5f27998ae0ac43f0ed0eee6 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 1adf70ddbcb122bf2071b789629d0f50f0fe2422f5f27998ae0ac43f0ed0eee6 base.json
```
