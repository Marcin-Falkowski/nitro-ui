# Reproduce the review experiment

The reviewer ran the same files and commands against base `ff8a643f36152af48e3f2f8ae0b867283715c7c1` and head `23cc804045704360d5562afdb20fb71291358927`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47551809225), run:

```sh
git worktree add --detach ../test-head 23cc804045704360d5562afdb20fb71291358927
python3 experiment.py experiment.json ../test-head 23cc804045704360d5562afdb20fb71291358927 18a9a317b8d3329af5c43b6cc83650d76aaffc4a8a96a2737d697eb12ad21525 head.json
git worktree add --detach ../test-base ff8a643f36152af48e3f2f8ae0b867283715c7c1
python3 experiment.py experiment.json ../test-base ff8a643f36152af48e3f2f8ae0b867283715c7c1 18a9a317b8d3329af5c43b6cc83650d76aaffc4a8a96a2737d697eb12ad21525 base.json
```
