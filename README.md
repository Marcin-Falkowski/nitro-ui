# Reproduce the review experiment

The reviewer ran the same files and commands against base `28be5bdfa14b4c14567d16ed027a598469b2afcc` and head `1325fbf3b88b187407296d6054066b97cec16b6e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47400108725), run:

```sh
git worktree add --detach ../test-head 1325fbf3b88b187407296d6054066b97cec16b6e
python3 experiment.py experiment.json ../test-head 1325fbf3b88b187407296d6054066b97cec16b6e b20673e1ac16d5c9e878dff8079121435abc31bec02d803be02ae1cb3b25efe6 head.json
git worktree add --detach ../test-base 28be5bdfa14b4c14567d16ed027a598469b2afcc
python3 experiment.py experiment.json ../test-base 28be5bdfa14b4c14567d16ed027a598469b2afcc b20673e1ac16d5c9e878dff8079121435abc31bec02d803be02ae1cb3b25efe6 base.json
```
