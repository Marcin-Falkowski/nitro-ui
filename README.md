# Reproduce the review experiment

The reviewer ran the same files and commands against base `28be5bdfa14b4c14567d16ed027a598469b2afcc` and head `1325fbf3b88b187407296d6054066b97cec16b6e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47401679374), run:

```sh
git worktree add --detach ../test-head 1325fbf3b88b187407296d6054066b97cec16b6e
python3 experiment.py experiment.json ../test-head 1325fbf3b88b187407296d6054066b97cec16b6e 5b893c88bf1eb6bb195995fdaf1eccf4c343c4516ed40ba65b88fee8f1290343 head.json
git worktree add --detach ../test-base 28be5bdfa14b4c14567d16ed027a598469b2afcc
python3 experiment.py experiment.json ../test-base 28be5bdfa14b4c14567d16ed027a598469b2afcc 5b893c88bf1eb6bb195995fdaf1eccf4c343c4516ed40ba65b88fee8f1290343 base.json
```
