# Reproduce the review experiment

The reviewer ran the same files and commands against base `454eaf738cfb48cc8663936dacd8aea6c0fa0c9e` and head `f913ff088418a7177ff72ed0f2a32017d9267df1`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48460902171), run:

```sh
git worktree add --detach ../test-head f913ff088418a7177ff72ed0f2a32017d9267df1
python3 experiment.py experiment.json ../test-head f913ff088418a7177ff72ed0f2a32017d9267df1 135682a324cca24f441b725937a99ae211c2a37703622404d299c0531f1b0e7b head.json
git worktree add --detach ../test-base 454eaf738cfb48cc8663936dacd8aea6c0fa0c9e
python3 experiment.py experiment.json ../test-base 454eaf738cfb48cc8663936dacd8aea6c0fa0c9e 135682a324cca24f441b725937a99ae211c2a37703622404d299c0531f1b0e7b base.json
```
