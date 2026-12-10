# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `de9c1e2f73369bb7be51d82823e80360362228f0`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48462997022), run:

```sh
git worktree add --detach ../test-head de9c1e2f73369bb7be51d82823e80360362228f0
python3 experiment.py experiment.json ../test-head de9c1e2f73369bb7be51d82823e80360362228f0 7f6788df9a04488bab63ecf5806fb1189314afcfce555e12355f37935813d5bb head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 7f6788df9a04488bab63ecf5806fb1189314afcfce555e12355f37935813d5bb base.json
```
