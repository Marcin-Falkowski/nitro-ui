# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `c5546e1445123b7dd98f517139fc06dc4eb20b7f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48324082186), run:

```sh
git worktree add --detach ../test-head c5546e1445123b7dd98f517139fc06dc4eb20b7f
python3 experiment.py experiment.json ../test-head c5546e1445123b7dd98f517139fc06dc4eb20b7f 5b221327c5b1c733fce0cd1b86058159c8fff139943e60f05033fe36c6133e52 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 5b221327c5b1c733fce0cd1b86058159c8fff139943e60f05033fe36c6133e52 base.json
```
