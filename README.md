# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `899c225c2da48c420fef209a07c252e390fb3270`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48339103277), run:

```sh
git worktree add --detach ../test-head 899c225c2da48c420fef209a07c252e390fb3270
python3 experiment.py experiment.json ../test-head 899c225c2da48c420fef209a07c252e390fb3270 12c8028e8adfc2a5a3938ef9a3fa7ce77255e2f4818ec0bebab4b44bc8b4134d head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 12c8028e8adfc2a5a3938ef9a3fa7ce77255e2f4818ec0bebab4b44bc8b4134d base.json
```
