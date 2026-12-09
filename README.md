# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `88d966d57534c09521e16c3e22f32d7c2a27fd68`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48297836208), run:

```sh
git worktree add --detach ../test-head 88d966d57534c09521e16c3e22f32d7c2a27fd68
python3 experiment.py experiment.json ../test-head 88d966d57534c09521e16c3e22f32d7c2a27fd68 558b6616bd21f1c1123ad2e4cd7a56c2a290e961b12017f40380a08ec721c317 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 558b6616bd21f1c1123ad2e4cd7a56c2a290e961b12017f40380a08ec721c317 base.json
```
