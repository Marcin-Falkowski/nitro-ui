# Reproduce the review experiment

The reviewer ran the same files and commands against base `fc21646aaaa28ac730af143a845ca7d2ec59e002` and head `3ec4f9fa99c7d70ff4d57ba04698d1853b481828`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47379448685), run:

```sh
git worktree add --detach ../test-head 3ec4f9fa99c7d70ff4d57ba04698d1853b481828
python3 experiment.py experiment.json ../test-head 3ec4f9fa99c7d70ff4d57ba04698d1853b481828 f1868f32e9c7b4cf57f393e48046e0bad15a40a65df03a00d9c4e1b92ee041f1 head.json
git worktree add --detach ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002
python3 experiment.py experiment.json ../test-base fc21646aaaa28ac730af143a845ca7d2ec59e002 f1868f32e9c7b4cf57f393e48046e0bad15a40a65df03a00d9c4e1b92ee041f1 base.json
```
