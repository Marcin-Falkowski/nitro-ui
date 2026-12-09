# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `899c225c2da48c420fef209a07c252e390fb3270`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48329499837), run:

```sh
git worktree add --detach ../test-head 899c225c2da48c420fef209a07c252e390fb3270
python3 experiment.py experiment.json ../test-head 899c225c2da48c420fef209a07c252e390fb3270 c4437bd83fabb743f6c02859e5f8b665cee93039a998848a31fe2e5d879c1fa6 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc c4437bd83fabb743f6c02859e5f8b665cee93039a998848a31fe2e5d879c1fa6 base.json
```
