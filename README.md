# Reproduce the review experiment

The reviewer ran the same files and commands against base `0742c8cda0de246e90c1fc683d85192cf1dcfefc` and head `e8374622a508a1d495c656938958fb3cc96d09d1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48319558603), run:

```sh
git worktree add --detach ../test-head e8374622a508a1d495c656938958fb3cc96d09d1
python3 experiment.py experiment.json ../test-head e8374622a508a1d495c656938958fb3cc96d09d1 820d2857203a0f44a62b040ae249ecc7d5e92485a4829625981f3367320f28f4 head.json
git worktree add --detach ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc
python3 experiment.py experiment.json ../test-base 0742c8cda0de246e90c1fc683d85192cf1dcfefc 820d2857203a0f44a62b040ae249ecc7d5e92485a4829625981f3367320f28f4 base.json
```
