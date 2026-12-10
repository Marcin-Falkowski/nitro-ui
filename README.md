# Reproduce the review experiment

The reviewer ran the same files and commands against base `560990694dbb089cb78a8d369fa5f69f1d4fbfd0` and head `23f2e522dd24de2e6e4249031e1a0685fc2e9931`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48532709263), run:

```sh
git worktree add --detach ../test-head 23f2e522dd24de2e6e4249031e1a0685fc2e9931
python3 experiment.py experiment.json ../test-head 23f2e522dd24de2e6e4249031e1a0685fc2e9931 096c7253216b49e510c1702c5fa05a329e05c7d3344457495ec497165e8cad26 head.json
git worktree add --detach ../test-base 560990694dbb089cb78a8d369fa5f69f1d4fbfd0
python3 experiment.py experiment.json ../test-base 560990694dbb089cb78a8d369fa5f69f1d4fbfd0 096c7253216b49e510c1702c5fa05a329e05c7d3344457495ec497165e8cad26 base.json
```
