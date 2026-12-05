# Reproduce the review experiment

The reviewer ran the same files and commands against base `0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c` and head `d92db254af9abaeb64d4e806d766d7e8915278e0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47506069042), run:

```sh
git worktree add --detach ../test-head d92db254af9abaeb64d4e806d766d7e8915278e0
python3 experiment.py experiment.json ../test-head d92db254af9abaeb64d4e806d766d7e8915278e0 981fa3ebfb8207691dd8130e5c8e3f54f412f041fd93fc859212a3f49de6a93e head.json
git worktree add --detach ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c
python3 experiment.py experiment.json ../test-base 0d9e73041e70aa69c02b0d92dcfa1020b24d3e2c 981fa3ebfb8207691dd8130e5c8e3f54f412f041fd93fc859212a3f49de6a93e base.json
```
