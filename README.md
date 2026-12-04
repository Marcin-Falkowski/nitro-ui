# Reproduce the review experiment

The reviewer ran the same files and commands against base `1710fd693ab8653c58f5cb33ede8857d1cf0ba4e` and head `30864cbed61907d1bf903b114c2172dee858382f`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47382120596), run:

```sh
git worktree add --detach ../test-head 30864cbed61907d1bf903b114c2172dee858382f
python3 experiment.py experiment.json ../test-head 30864cbed61907d1bf903b114c2172dee858382f da5379de5cde5afa692cb0bba5b96ce6591ead8a772b9f892e15624d3a5b10aa head.json
git worktree add --detach ../test-base 1710fd693ab8653c58f5cb33ede8857d1cf0ba4e
python3 experiment.py experiment.json ../test-base 1710fd693ab8653c58f5cb33ede8857d1cf0ba4e da5379de5cde5afa692cb0bba5b96ce6591ead8a772b9f892e15624d3a5b10aa base.json
```
