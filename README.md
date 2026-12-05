# Reproduce the review experiment

The reviewer ran the same files and commands against base `9c5e1be2684bf7085adcb7ea595d3e28764d17b0` and head `5fa61098033bb455c584de09c67123566b35edd8`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47552854239), run:

```sh
git worktree add --detach ../test-head 5fa61098033bb455c584de09c67123566b35edd8
python3 experiment.py experiment.json ../test-head 5fa61098033bb455c584de09c67123566b35edd8 9052492c6d483a164a4c54833d8c0778e40265521c6ce777c8bb098c1e56cba7 head.json
git worktree add --detach ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0
python3 experiment.py experiment.json ../test-base 9c5e1be2684bf7085adcb7ea595d3e28764d17b0 9052492c6d483a164a4c54833d8c0778e40265521c6ce777c8bb098c1e56cba7 base.json
```
