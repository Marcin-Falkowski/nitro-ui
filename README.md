# Reproduce the review experiment

The reviewer ran the same files and commands against base `18dc77d7c92e1ddd2133eac082e2d17be5892d83` and head `2fc69cf4d6f58aa6628e560012d32077fe9b8222`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47362959934), run:

```sh
git worktree add --detach ../test-head 2fc69cf4d6f58aa6628e560012d32077fe9b8222
python3 experiment.py experiment.json ../test-head 2fc69cf4d6f58aa6628e560012d32077fe9b8222 babde2b28a1ee44665c8f8837477f83688efda08076e56bb4dda347b6d198696 head.json
git worktree add --detach ../test-base 18dc77d7c92e1ddd2133eac082e2d17be5892d83
python3 experiment.py experiment.json ../test-base 18dc77d7c92e1ddd2133eac082e2d17be5892d83 babde2b28a1ee44665c8f8837477f83688efda08076e56bb4dda347b6d198696 base.json
```
