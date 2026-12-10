# Reproduce the review experiment

The reviewer ran the same files and commands against base `560990694dbb089cb78a8d369fa5f69f1d4fbfd0` and head `23f2e522dd24de2e6e4249031e1a0685fc2e9931`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48531838300), run:

```sh
git worktree add --detach ../test-head 23f2e522dd24de2e6e4249031e1a0685fc2e9931
python3 experiment.py experiment.json ../test-head 23f2e522dd24de2e6e4249031e1a0685fc2e9931 bd7a801baa91c08af8bea3dee96aedbe4575b896404d0c8c9ff55cb8bd94dd10 head.json
git worktree add --detach ../test-base 560990694dbb089cb78a8d369fa5f69f1d4fbfd0
python3 experiment.py experiment.json ../test-base 560990694dbb089cb78a8d369fa5f69f1d4fbfd0 bd7a801baa91c08af8bea3dee96aedbe4575b896404d0c8c9ff55cb8bd94dd10 base.json
```
