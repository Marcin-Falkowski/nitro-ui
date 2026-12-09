# Reproduce the review experiment

The reviewer ran the same files and commands against base `d8ba7ce7bbf3cc90569f990e89a119062e90e571` and head `ad1c6b445da6442f59c1faa80c8ce619cbc23bbc`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48325534967), run:

```sh
git worktree add --detach ../test-head ad1c6b445da6442f59c1faa80c8ce619cbc23bbc
python3 experiment.py experiment.json ../test-head ad1c6b445da6442f59c1faa80c8ce619cbc23bbc 979785959e0e0d6425457462b44b5555a455205b2efb24dbe36d726298711f73 head.json
git worktree add --detach ../test-base d8ba7ce7bbf3cc90569f990e89a119062e90e571
python3 experiment.py experiment.json ../test-base d8ba7ce7bbf3cc90569f990e89a119062e90e571 979785959e0e0d6425457462b44b5555a455205b2efb24dbe36d726298711f73 base.json
```
