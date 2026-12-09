# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `e8374622a508a1d495c656938958fb3cc96d09d1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48324515900), run:

```sh
git worktree add --detach ../test-head e8374622a508a1d495c656938958fb3cc96d09d1
python3 experiment.py experiment.json ../test-head e8374622a508a1d495c656938958fb3cc96d09d1 65128795184196d38f7e4ec5de821d8887fcd8dd9f820ef0d296dcdee37f4928 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 65128795184196d38f7e4ec5de821d8887fcd8dd9f820ef0d296dcdee37f4928 base.json
```
