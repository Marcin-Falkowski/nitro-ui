# Reproduce the review experiment

The reviewer ran the same files and commands against base `28be5bdfa14b4c14567d16ed027a598469b2afcc` and head `1325fbf3b88b187407296d6054066b97cec16b6e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47399051966), run:

```sh
git worktree add --detach ../test-head 1325fbf3b88b187407296d6054066b97cec16b6e
python3 experiment.py experiment.json ../test-head 1325fbf3b88b187407296d6054066b97cec16b6e 933d26bdda7bf42cd7eac298ba37fb444995ce24a0793ac1a23de7c697af891e head.json
git worktree add --detach ../test-base 28be5bdfa14b4c14567d16ed027a598469b2afcc
python3 experiment.py experiment.json ../test-base 28be5bdfa14b4c14567d16ed027a598469b2afcc 933d26bdda7bf42cd7eac298ba37fb444995ce24a0793ac1a23de7c697af891e base.json
```
