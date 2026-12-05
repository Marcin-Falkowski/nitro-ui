# Reproduce the review experiment

The reviewer ran the same files and commands against base `ff8a643f36152af48e3f2f8ae0b867283715c7c1` and head `23cc804045704360d5562afdb20fb71291358927`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47555185796), run:

```sh
git worktree add --detach ../test-head 23cc804045704360d5562afdb20fb71291358927
python3 experiment.py experiment.json ../test-head 23cc804045704360d5562afdb20fb71291358927 0b25b5d0fc718cafa5015209960c4e46a2dbe73e99e2575f66e0f528e3bb1eaf head.json
git worktree add --detach ../test-base ff8a643f36152af48e3f2f8ae0b867283715c7c1
python3 experiment.py experiment.json ../test-base ff8a643f36152af48e3f2f8ae0b867283715c7c1 0b25b5d0fc718cafa5015209960c4e46a2dbe73e99e2575f66e0f528e3bb1eaf base.json
```
