# Reproduce the review experiment

The reviewer ran the same files and commands against base `c2b707a38257a8fbec319ce4cca7eeaced2ce9e3` and head `1f094b1895b077e836b5adffdf843ac0847d2644`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47385104004), run:

```sh
git worktree add --detach ../test-head 1f094b1895b077e836b5adffdf843ac0847d2644
python3 experiment.py experiment.json ../test-head 1f094b1895b077e836b5adffdf843ac0847d2644 3412c0af6a59fe1e3bf636d47c616d96324bd175b200532a519b3cfff83e47e7 head.json
git worktree add --detach ../test-base c2b707a38257a8fbec319ce4cca7eeaced2ce9e3
python3 experiment.py experiment.json ../test-base c2b707a38257a8fbec319ce4cca7eeaced2ce9e3 3412c0af6a59fe1e3bf636d47c616d96324bd175b200532a519b3cfff83e47e7 base.json
```
