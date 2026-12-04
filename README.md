# Reproduce the review experiment

The reviewer ran the same files and commands against base `4fb4560083a64bc5698ce9edf85e17956a9a331c` and head `9b21d8190c2fa564d5524f3ce0c3fcc0e66b8ef3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385307573), run:

```sh
git worktree add --detach ../test-head 9b21d8190c2fa564d5524f3ce0c3fcc0e66b8ef3
python3 experiment.py experiment.json ../test-head 9b21d8190c2fa564d5524f3ce0c3fcc0e66b8ef3 0a56b2216fe4bde8dbb9f7a8d4be88c2ca47139e64065973ade269baf37cee11 head.json
git worktree add --detach ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c
python3 experiment.py experiment.json ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c 0a56b2216fe4bde8dbb9f7a8d4be88c2ca47139e64065973ade269baf37cee11 base.json
```
