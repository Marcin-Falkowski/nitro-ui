# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `88d966d57534c09521e16c3e22f32d7c2a27fd68`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48296898361), run:

```sh
git worktree add --detach ../test-head 88d966d57534c09521e16c3e22f32d7c2a27fd68
python3 experiment.py experiment.json ../test-head 88d966d57534c09521e16c3e22f32d7c2a27fd68 5e882f10d16289a1da7f5005e2ba666180ba208e00df6223d82a5e95ae6afa6f head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 5e882f10d16289a1da7f5005e2ba666180ba208e00df6223d82a5e95ae6afa6f base.json
```
