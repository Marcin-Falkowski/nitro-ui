# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `5e5b9972f7332062d12d2e7c5be4c104a6172afd`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47599573333), run:

```sh
git worktree add --detach ../test-head 5e5b9972f7332062d12d2e7c5be4c104a6172afd
python3 experiment.py experiment.json ../test-head 5e5b9972f7332062d12d2e7c5be4c104a6172afd be14e1bb3cbf8165b0d7a59ebdebe214088a51eddaa83d9ebf3b132955c57d0e head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 be14e1bb3cbf8165b0d7a59ebdebe214088a51eddaa83d9ebf3b132955c57d0e base.json
```
