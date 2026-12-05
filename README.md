# Reproduce the review experiment

The reviewer ran the same files and commands against base `4694a9e9ea1cdfa8d4d633fefb496b8000cd7287` and head `2a7bd644ea5a06494bd94062535dd0650c299554`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47512933741), run:

```sh
git worktree add --detach ../test-head 2a7bd644ea5a06494bd94062535dd0650c299554
python3 experiment.py experiment.json ../test-head 2a7bd644ea5a06494bd94062535dd0650c299554 fc2525f2793bfd2dea14c35801ec6f4b131cbaddc4ee7ac9bbe37677b90676c2 head.json
git worktree add --detach ../test-base 4694a9e9ea1cdfa8d4d633fefb496b8000cd7287
python3 experiment.py experiment.json ../test-base 4694a9e9ea1cdfa8d4d633fefb496b8000cd7287 fc2525f2793bfd2dea14c35801ec6f4b131cbaddc4ee7ac9bbe37677b90676c2 base.json
```
