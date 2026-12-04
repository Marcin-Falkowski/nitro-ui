# Reproduce the review experiment

The reviewer ran the same files and commands against base `18dc77d7c92e1ddd2133eac082e2d17be5892d83` and head `2fc69cf4d6f58aa6628e560012d32077fe9b8222`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47360913418), run:

```sh
git worktree add --detach ../test-head 2fc69cf4d6f58aa6628e560012d32077fe9b8222
python3 experiment.py experiment.json ../test-head 2fc69cf4d6f58aa6628e560012d32077fe9b8222 550b206afd6ac99ab61c856cd25181345fbaa54d7b5a87688ec15ef21d26d5bd head.json
git worktree add --detach ../test-base 18dc77d7c92e1ddd2133eac082e2d17be5892d83
python3 experiment.py experiment.json ../test-base 18dc77d7c92e1ddd2133eac082e2d17be5892d83 550b206afd6ac99ab61c856cd25181345fbaa54d7b5a87688ec15ef21d26d5bd base.json
```
