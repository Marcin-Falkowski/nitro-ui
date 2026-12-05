# Reproduce the review experiment

The reviewer ran the same files and commands against base `78666639ae34ed0ed270d420a405ed40439ae409` and head `31bc652910cc02e5a73b0c9ac2a1e69decb9dc95`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47538498218), run:

```sh
git worktree add --detach ../test-head 31bc652910cc02e5a73b0c9ac2a1e69decb9dc95
python3 experiment.py experiment.json ../test-head 31bc652910cc02e5a73b0c9ac2a1e69decb9dc95 2eb66eb64d1e746943fa545cfb58d3f25af9288653cea374ffb26dc7dcc492ee head.json
git worktree add --detach ../test-base 78666639ae34ed0ed270d420a405ed40439ae409
python3 experiment.py experiment.json ../test-base 78666639ae34ed0ed270d420a405ed40439ae409 2eb66eb64d1e746943fa545cfb58d3f25af9288653cea374ffb26dc7dcc492ee base.json
```
