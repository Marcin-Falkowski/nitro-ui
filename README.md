# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `21c37268dc5e8bac76d44003f6878b1b52d61926`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48299154715), run:

```sh
git worktree add --detach ../test-head 21c37268dc5e8bac76d44003f6878b1b52d61926
python3 experiment.py experiment.json ../test-head 21c37268dc5e8bac76d44003f6878b1b52d61926 0d4b6725f280e2acceb62c7ba07290da1fe6d86ec92b9e64570a6195ca8e5a5f head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 0d4b6725f280e2acceb62c7ba07290da1fe6d86ec92b9e64570a6195ca8e5a5f base.json
```
