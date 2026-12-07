# Reproduce the review experiment

The reviewer ran the same files and commands against base `139f688ff615cf681df1ef999a36f08eb89f186a` and head `9436628f38a70f8f1b0b836b06e24656fcb43d36`.
In a disposable checkout with the same toolchain as the [test jobs](https://github.com/margelo/nitro-ui/actions/runs/47780425777), run:

```sh
git worktree add --detach ../test-head 9436628f38a70f8f1b0b836b06e24656fcb43d36
python3 experiment.py experiment.json ../test-head 9436628f38a70f8f1b0b836b06e24656fcb43d36 7310154bd6f7d67f1b441b5b51df8a9165558b68b6e83ca1fc04feb35a7b64d0 head.json
git worktree add --detach ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a
python3 experiment.py experiment.json ../test-base 139f688ff615cf681df1ef999a36f08eb89f186a 7310154bd6f7d67f1b441b5b51df8a9165558b68b6e83ca1fc04feb35a7b64d0 base.json
```
