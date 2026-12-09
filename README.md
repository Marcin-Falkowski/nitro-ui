# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `c5546e1445123b7dd98f517139fc06dc4eb20b7f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48321652686), run:

```sh
git worktree add --detach ../test-head c5546e1445123b7dd98f517139fc06dc4eb20b7f
python3 experiment.py experiment.json ../test-head c5546e1445123b7dd98f517139fc06dc4eb20b7f 4326a8e8d867c85186d669a431fde83db1b9b8f39c536e6fe7cf6016f9b571bf head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 4326a8e8d867c85186d669a431fde83db1b9b8f39c536e6fe7cf6016f9b571bf base.json
```
