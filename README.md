# Reproduce the review experiment

The reviewer ran the same files and commands against base `8956faa1498e9748856df5de0b5c72cb14278df6` and head `fe7919ef43f45ca5863ae44d841671a8b6afd8bd`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48317342687), run:

```sh
git worktree add --detach ../test-head fe7919ef43f45ca5863ae44d841671a8b6afd8bd
python3 experiment.py experiment.json ../test-head fe7919ef43f45ca5863ae44d841671a8b6afd8bd 401e8bbacc6426f17d81fec54361042135bfb9fcecd4f4c7f918a397b109fdc9 head.json
git worktree add --detach ../test-base 8956faa1498e9748856df5de0b5c72cb14278df6
python3 experiment.py experiment.json ../test-base 8956faa1498e9748856df5de0b5c72cb14278df6 401e8bbacc6426f17d81fec54361042135bfb9fcecd4f4c7f918a397b109fdc9 base.json
```
