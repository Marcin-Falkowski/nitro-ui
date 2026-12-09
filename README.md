# Reproduce the review experiment

The reviewer ran the same files and commands against base `50db7e4d83db7fbb56f5cda03d493ff795235a70` and head `dc0d4c8bd5312c9f041ace8f1d034c30a829b96e`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/48358099768), run:

```sh
git worktree add --detach ../test-head dc0d4c8bd5312c9f041ace8f1d034c30a829b96e
python3 experiment.py experiment.json ../test-head dc0d4c8bd5312c9f041ace8f1d034c30a829b96e 8a6246cf9b776352faafd840d67778b5680d721007ba4d5679b01364d193836f head.json
git worktree add --detach ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70
python3 experiment.py experiment.json ../test-base 50db7e4d83db7fbb56f5cda03d493ff795235a70 8a6246cf9b776352faafd840d67778b5680d721007ba4d5679b01364d193836f base.json
```
