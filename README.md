# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `d922fa79ed98f7e4b247b8da5d46c8112d044a99`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48327489264), run:

```sh
git worktree add --detach ../test-head d922fa79ed98f7e4b247b8da5d46c8112d044a99
python3 experiment.py experiment.json ../test-head d922fa79ed98f7e4b247b8da5d46c8112d044a99 54ca4ccb85241fc4dc8daa028aa1366c12af8ab60e97d97bacaac9875fcdebfe head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 54ca4ccb85241fc4dc8daa028aa1366c12af8ab60e97d97bacaac9875fcdebfe base.json
```
