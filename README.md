# Reproduce the review experiment

The reviewer ran the same files and commands against base `2ed35d103a9abe69e498d9ddf69d2b53681f23ac` and head `0e23407cd5044386131617479b98d62cad15f63a`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47369644611), run:

```sh
git worktree add --detach ../test-head 0e23407cd5044386131617479b98d62cad15f63a
python3 experiment.py experiment.json ../test-head 0e23407cd5044386131617479b98d62cad15f63a ba68e4f4026e12dc19da47564359d89403abb5a9a156c402949b5841298fd6d7 head.json
git worktree add --detach ../test-base 2ed35d103a9abe69e498d9ddf69d2b53681f23ac
python3 experiment.py experiment.json ../test-base 2ed35d103a9abe69e498d9ddf69d2b53681f23ac ba68e4f4026e12dc19da47564359d89403abb5a9a156c402949b5841298fd6d7 base.json
```
