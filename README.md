# Reproduce the review experiment

The reviewer ran the same files and commands against base `4fb4560083a64bc5698ce9edf85e17956a9a331c` and head `9b21d8190c2fa564d5524f3ce0c3fcc0e66b8ef3`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47373852315), run:

```sh
git worktree add --detach ../test-head 9b21d8190c2fa564d5524f3ce0c3fcc0e66b8ef3
python3 experiment.py experiment.json ../test-head 9b21d8190c2fa564d5524f3ce0c3fcc0e66b8ef3 2ab28916ef258c4eada64cfa6c9a6948304236fc7096c7c2fff1c15661a51e89 head.json
git worktree add --detach ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c
python3 experiment.py experiment.json ../test-base 4fb4560083a64bc5698ce9edf85e17956a9a331c 2ab28916ef258c4eada64cfa6c9a6948304236fc7096c7c2fff1c15661a51e89 base.json
```
