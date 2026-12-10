# Reproduce the review experiment

The reviewer ran the same files and commands against base `15f4f48a0e75bb598cec9b18041b18e1a602e3a3` and head `aca70b01d70a7c3e85d10ff28a12ae5869c5868d`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48647149913), run:

```sh
git worktree add --detach ../test-head aca70b01d70a7c3e85d10ff28a12ae5869c5868d
python3 experiment.py experiment.json ../test-head aca70b01d70a7c3e85d10ff28a12ae5869c5868d 5659d08968d317a6304f6136bed86a709c4bcfd3c3ef97b4490e3522c6fa122f head.json
git worktree add --detach ../test-base 15f4f48a0e75bb598cec9b18041b18e1a602e3a3
python3 experiment.py experiment.json ../test-base 15f4f48a0e75bb598cec9b18041b18e1a602e3a3 5659d08968d317a6304f6136bed86a709c4bcfd3c3ef97b4490e3522c6fa122f base.json
```
