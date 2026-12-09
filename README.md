# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `899c225c2da48c420fef209a07c252e390fb3270`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48328176645), run:

```sh
git worktree add --detach ../test-head 899c225c2da48c420fef209a07c252e390fb3270
python3 experiment.py experiment.json ../test-head 899c225c2da48c420fef209a07c252e390fb3270 344b334f4deb5c39bb9fab49a0975c2390fc78cb988a713dbc457ffd1ab22deb head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 344b334f4deb5c39bb9fab49a0975c2390fc78cb988a713dbc457ffd1ab22deb base.json
```
