# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `e8374622a508a1d495c656938958fb3cc96d09d1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48350230222), run:

```sh
git worktree add --detach ../test-head e8374622a508a1d495c656938958fb3cc96d09d1
python3 experiment.py experiment.json ../test-head e8374622a508a1d495c656938958fb3cc96d09d1 eebc224da82557509769adfe538a7199af73a2080d34396785162e7de55ae268 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc eebc224da82557509769adfe538a7199af73a2080d34396785162e7de55ae268 base.json
```
