# Reproduce the review experiment

The reviewer ran the same files and commands against base `e6a9efa8f440c5c49ba95c8164494fe58c1546bc` and head `e865e087019fe0820ab37af66f7dce9250d5722c`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47378632084), run:

```sh
git worktree add --detach ../test-head e865e087019fe0820ab37af66f7dce9250d5722c
python3 experiment.py experiment.json ../test-head e865e087019fe0820ab37af66f7dce9250d5722c bf619fba2291d3e549f4079e09d240e7f7c4b733e307e9ec396f4e49c71de496 head.json
git worktree add --detach ../test-base e6a9efa8f440c5c49ba95c8164494fe58c1546bc
python3 experiment.py experiment.json ../test-base e6a9efa8f440c5c49ba95c8164494fe58c1546bc bf619fba2291d3e549f4079e09d240e7f7c4b733e307e9ec396f4e49c71de496 base.json
```
