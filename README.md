# Reproduce the review experiment

The reviewer ran the same files and commands against base `ff8a643f36152af48e3f2f8ae0b867283715c7c1` and head `23cc804045704360d5562afdb20fb71291358927`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47554875859), run:

```sh
git worktree add --detach ../test-head 23cc804045704360d5562afdb20fb71291358927
python3 experiment.py experiment.json ../test-head 23cc804045704360d5562afdb20fb71291358927 6bdfad30594dba8b64f6c5778f9fff7a8a90cb0fb564b136abca7ead3a971b28 head.json
git worktree add --detach ../test-base ff8a643f36152af48e3f2f8ae0b867283715c7c1
python3 experiment.py experiment.json ../test-base ff8a643f36152af48e3f2f8ae0b867283715c7c1 6bdfad30594dba8b64f6c5778f9fff7a8a90cb0fb564b136abca7ead3a971b28 base.json
```
