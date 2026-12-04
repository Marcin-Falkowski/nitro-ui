# Reproduce the review experiment

The reviewer ran the same files and commands against base `c2b707a38257a8fbec319ce4cca7eeaced2ce9e3` and head `1f094b1895b077e836b5adffdf843ac0847d2644`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47380900570), run:

```sh
git worktree add --detach ../test-head 1f094b1895b077e836b5adffdf843ac0847d2644
python3 experiment.py experiment.json ../test-head 1f094b1895b077e836b5adffdf843ac0847d2644 3d34169a60b8b29d68d880e99feda5748119f3fff33eeb8d6fb9c34c6e3e348c head.json
git worktree add --detach ../test-base c2b707a38257a8fbec319ce4cca7eeaced2ce9e3
python3 experiment.py experiment.json ../test-base c2b707a38257a8fbec319ce4cca7eeaced2ce9e3 3d34169a60b8b29d68d880e99feda5748119f3fff33eeb8d6fb9c34c6e3e348c base.json
```
