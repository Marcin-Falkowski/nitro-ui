# Reproduce the review experiment

The reviewer ran the same files and commands against base `85e829b1118b2a20a80d518edc2a6e420c09c60e` and head `d125578e22ebd6fa943253af4a0a32f2a8ee4c40`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48766708234), run:

```sh
git worktree add --detach ../test-head d125578e22ebd6fa943253af4a0a32f2a8ee4c40
python3 experiment.py experiment.json ../test-head d125578e22ebd6fa943253af4a0a32f2a8ee4c40 96e1428aa5f085112d156ae916312001ebf899a8dea09db4979302a851bdb271 head.json
git worktree add --detach ../test-base 85e829b1118b2a20a80d518edc2a6e420c09c60e
python3 experiment.py experiment.json ../test-base 85e829b1118b2a20a80d518edc2a6e420c09c60e 96e1428aa5f085112d156ae916312001ebf899a8dea09db4979302a851bdb271 base.json
```
