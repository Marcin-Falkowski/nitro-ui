# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `4edfcdf64547ea1abcd5c6f454c70332e04c26c4`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47782678810), run:

```sh
git worktree add --detach ../test-head 4edfcdf64547ea1abcd5c6f454c70332e04c26c4
python3 experiment.py experiment.json ../test-head 4edfcdf64547ea1abcd5c6f454c70332e04c26c4 88617f15551c02e295cdb60404370c92c1df5d9b4a4a482e64ebc3ce2ec004c1 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 88617f15551c02e295cdb60404370c92c1df5d9b4a4a482e64ebc3ce2ec004c1 base.json
```
