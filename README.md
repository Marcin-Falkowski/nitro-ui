# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `899c225c2da48c420fef209a07c252e390fb3270`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48326144103), run:

```sh
git worktree add --detach ../test-head 899c225c2da48c420fef209a07c252e390fb3270
python3 experiment.py experiment.json ../test-head 899c225c2da48c420fef209a07c252e390fb3270 13b79caf8747f61855f5622736fc65b5527a5da8dc481ffa03e3cdf77f6f9864 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 13b79caf8747f61855f5622736fc65b5527a5da8dc481ffa03e3cdf77f6f9864 base.json
```
