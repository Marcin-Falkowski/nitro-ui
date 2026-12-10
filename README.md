# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `6755fb07fa912fad09906c03ec28aae8806b8796`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48296482279), run:

```sh
git worktree add --detach ../test-head 6755fb07fa912fad09906c03ec28aae8806b8796
python3 experiment.py experiment.json ../test-head 6755fb07fa912fad09906c03ec28aae8806b8796 c6eff3a1e494ce208178f11ff9dafe1df2419d1b5a8e2bc9cebffa90d164cc45 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc c6eff3a1e494ce208178f11ff9dafe1df2419d1b5a8e2bc9cebffa90d164cc45 base.json
```
